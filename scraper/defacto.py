import re

from scraper.base_scraper import BaseScraper, parse_turkish_price

BASE_URL = "https://www.defacto.com.tr"

CATEGORY_URLS = {
    "men_shirts":    "https://www.defacto.com.tr/erkek-gomlek",
    "men_pants":     "https://www.defacto.com.tr/arama?fx_sb1=280&fx_sb2=12330",
    "men_tshirts":   "https://www.defacto.com.tr/arama?fx_sb1=280&fx_sb2=12034",
    "women_dresses": "https://www.defacto.com.tr/arama?fx_sb1=280&fx_sb2=12109",
    "women_skirts":  "https://www.defacto.com.tr/arama?fx_sb1=280&fx_sb2=12280",
    "women_pants":   "https://www.defacto.com.tr/arama?fx_sb1=280&fx_sb2=12025",
    "women_tshirts": "https://www.defacto.com.tr/arama?fx_sb1=280&fx_sb2=12103",
}


class DefactoScraper(BaseScraper):
    def __init__(self, category: str = "men_shirts", max_pages: int = 5):
        super().__init__(store_id=2, category=category, max_pages=max_pages)

    def get_listing_url(self, page_num: int) -> str:
        base = CATEGORY_URLS[self.category]
        sep = "&" if "?" in base else "?"
        return f"{base}{sep}Page={page_num}"

    def parse_products(self, page) -> list[dict]:
        products: list[dict] = []

        # Detect bot-redirect: DeFacto serves a newsletter page instead of a 403
        if page.locator("input[type='email']").count() and not page.locator(".product-card").count():
            print("  [DeFacto] Bot redirect detected (newsletter page) — stopping.")
            return products

        try:
            # Use exact class selector — [class*='product-card'] also matches inner
            # elements like product-card__action-button, causing wrong card detection
            page.wait_for_selector("div.product-card", timeout=25_000)
            cards = page.locator("div.product-card").all()
        except Exception as e:
            print(f"  [DeFacto] Could not find product cards: {e}")
            return products

        for card in cards:
            try:
                name_el = card.locator("a.product-card__title--name").first
                if not name_el.count():
                    continue
                name = name_el.get_attribute("title") or name_el.inner_text().strip()
                href = name_el.get_attribute("href") or ""
                url = f"{BASE_URL}{href}" if href.startswith("/") else href

                # ID is the trailing number in the URL slug: /slim-fit-gomlek-3410091
                external_id = ""
                m = re.search(r"-(\d{5,})$", href.rstrip("/"))
                if m:
                    external_id = m.group(1)

                img_el = card.locator("img").first
                image_url = ""
                if img_el.count():
                    src = img_el.get_attribute("data-src") or img_el.get_attribute("src") or ""
                    image_url = ("https:" + src) if src.startswith("//") else src

                # Sale price: .base-price.campaing-base-price
                # Regular price: .first-line .base-price (no sale badge)
                # Original price (when on sale): .second-line .base-price
                sale_el = card.locator(".base-price.campaing-base-price").first
                if sale_el.count():
                    current_price = parse_turkish_price(sale_el.inner_text())
                    orig_el = card.locator(".second-line .base-price").first
                    original_price = parse_turkish_price(orig_el.inner_text()) if orig_el.count() else None
                else:
                    price_el = card.locator(".first-line .base-price").first
                    current_price = parse_turkish_price(price_el.inner_text()) if price_el.count() else None
                    original_price = None

                discount_pct = None
                if original_price and current_price and original_price > current_price:
                    discount_pct = round(
                        (original_price - current_price) / original_price * 100, 2
                    )

                if not external_id or not name or current_price is None:
                    continue

                products.append(
                    {
                        "external_id": external_id,
                        "name": name,
                        "brand": "DeFacto",
                        "category": self.category,
                        "url": url,
                        "image_url": image_url,
                        "current_price": current_price,
                        "original_price": original_price,
                        "discount_pct": discount_pct,
                        "in_stock": True,
                    }
                )
            except Exception as e:
                print(f"  [DeFacto] Card parse error: {e}")
                continue

        return products
