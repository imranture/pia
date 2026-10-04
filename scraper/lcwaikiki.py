import os
import random
import re
import time

import requests
from bs4 import BeautifulSoup

from scraper.base_scraper import BaseScraper, USER_AGENTS, parse_turkish_price

BASE_URL = "https://www.lcw.com"

CATEGORY_URLS = {
    "men_shirts":    "https://www.lcw.com/erkek-gomlek-t-158",
    "men_pants":     "https://www.lcw.com/erkek-pantolon-t-260",
    "men_tshirts":   "https://www.lcw.com/erkek-tisort-t-345",
    "women_dresses": "https://www.lcw.com/elbise-t-149",
    "women_skirts":  "https://www.lcw.com/kadin-etek-t-161",
    "women_pants":   "https://www.lcw.com/kadin-pantolon-t-263",
    "women_tshirts": "https://www.lcw.com/kadin-tisort-t-348",
}


class LCWaikikiScraper(BaseScraper):
    def __init__(self, category: str = "men_shirts", max_pages: int = 1):
        # lcw.com returns all products on the first page — one request is enough
        super().__init__(store_id=3, category=category, max_pages=max_pages)

    def get_listing_url(self, page_num: int) -> str:
        return f"{CATEGORY_URLS[self.category]}?page={page_num}"

    def parse_products(self, page) -> list[dict]:
        # Unused — run() is overridden to use requests instead of Playwright
        return []

    def run(self) -> list[dict]:
        listing_url = CATEGORY_URLS[self.category]
        headers = {
            "User-Agent": random.choice(USER_AGENTS),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8",
        }

        html = ""
        if not os.environ.get("LCW_FORCE_READER"):
            try:
                resp = requests.get(listing_url, headers=headers, timeout=30)
                resp.raise_for_status()
                html = resp.text
                print("  [LCWaikiki] Fetched directly")
            except Exception as e:
                print(f"  [LCWaikiki] HTTP request failed: {e}")

        if not html:
            # lcw.com returns 403 to GitHub Actions IPs; the reader fetches the
            # page from its own servers and returns the same HTML.
            try:
                resp = requests.get(
                    f"https://r.jina.ai/{listing_url}",
                    headers={"x-return-format": "html"},
                    timeout=90,
                )
                resp.raise_for_status()
                html = resp.text
                print("  [LCWaikiki] Fetched via reader")
            except Exception as e:
                print(f"  [LCWaikiki] Reader request failed: {e}")
                return []

        time.sleep(random.uniform(1.0, 2.0))

        soup = BeautifulSoup(html, "html.parser")
        cards = soup.select("div.product-card")
        if not cards:
            print("  [LCWaikiki] No product cards found in HTML.")
            return []

        products: list[dict] = []
        for card in cards:
            try:
                a = card.select_one("a[href]")
                if not a:
                    continue

                href = a.get("href", "")
                # Some cards link to the outfit ("Kombini") page, whose canonical
                # URL is the plain product page.
                if href.endswith("-mix-match"):
                    href = href[: -len("-mix-match")]
                url = href if href.startswith("http") else f"{BASE_URL}{href}"
                # Use the URL slug as the unique ID — it's guaranteed unique per product
                # page. data-optionid is a variant/color ID that can appear on multiple
                # category pages, causing cross-category overwrites on upsert.
                slug = href.rstrip("/").split("/")[-1].split("?")[0]
                external_id = slug if slug else a.get("data-optionid", "")

                name_el = card.select_one(".product-description")
                name = name_el.get_text(strip=True) if name_el else ""

                img = card.select_one("img")
                image_url = (img.get("src") or img.get("data-src") or "") if img else ""

                current_price_el = card.select_one(".current-price")
                current_price = parse_turkish_price(current_price_el.get_text()) if current_price_el else None

                original_price_el = card.select_one(".original-price, .price-old, [class*='original']")
                original_price = parse_turkish_price(original_price_el.get_text()) if original_price_el else None

                discount_pct = None
                if original_price and current_price and original_price > current_price:
                    discount_pct = round((original_price - current_price) / original_price * 100, 2)

                if not external_id or not name or current_price is None:
                    continue

                products.append({
                    "external_id": external_id,
                    "name": name,
                    "brand": "LC Waikiki",
                    "category": self.category,
                    "url": url,
                    "image_url": image_url,
                    "current_price": current_price,
                    "original_price": original_price,
                    "discount_pct": discount_pct,
                    "in_stock": True,
                })
            except Exception as e:
                print(f"  [LCWaikiki] Card parse error: {e}")
                continue

        print(f"  [LCWaikiki] Got {len(products)} products")
        return products
