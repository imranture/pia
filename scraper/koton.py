import re

from scraper.base_scraper import BaseScraper, parse_turkish_price

BASE_URL = "https://www.koton.com"

CATEGORY_URLS = {
    "men_shirts":    "erkek-gomlek",
    "men_pants":     "erkek-pantolon",
    "men_tshirts":   "erkek-tisort",
    "women_dresses": "kadin-elbise",
    "women_skirts":  "kadin-etek",
    "women_pants":   "kadin-pantolon",
    "women_tshirts": "kadin-tisort",
}


class KotonScraper(BaseScraper):
    def __init__(self, category: str = "men_shirts", max_pages: int = 5):
        super().__init__(store_id=1, category=category, max_pages=max_pages)

    def get_listing_url(self, page_num: int) -> str:
        return f"{BASE_URL}/{CATEGORY_URLS[self.category]}?page={page_num}"

    def parse_products(self, page) -> list[dict]:
        products: list[dict] = []
        images_found = 0
        images_missing = 0

        try:
            page.wait_for_selector(
                "[class*='product-item'], [class*='ProductItem'], "
                "[class*='product-card'], [class*='ProductCard']",
                timeout=25_000,
            )
            cards = page.locator(
                "[class*='product-item'], [class*='ProductItem'], "
                "[class*='product-card'], [class*='ProductCard']"
            ).all()
        except Exception as e:
            print(f"  [Koton] Could not find product cards: {e}")
            return products

        for card in cards:
            try:
                link_el = card.locator("a").first
                href = link_el.get_attribute("href") if link_el.count() else ""
                if href and href.startswith("http"):
                    url = href
                elif href and href.startswith("/"):
                    url = f"{BASE_URL}{href}"
                else:
                    url = href

                external_id = ""
                if url:
                    # Prefer ?productId= / ?id= query params when present
                    m = re.search(r"[?&](?:productId|id)=([A-Z0-9\-]+)", url, re.IGNORECASE)
                    if m:
                        external_id = m.group(1)
                    else:
                        # Use the last URL path segment — unique per product page
                        external_id = url.rstrip("/").split("/")[-1].split("?")[0]

                name_el = card.locator(
                    "[class*='product-name'], [class*='ProductName'], "
                    "[class*='product-title'], [class*='title'], h3, h2"
                ).first
                name = name_el.inner_text().strip() if name_el.count() else ""

                image_url = ""
                # Try multiple img selectors with different attributes
                for img_selector in ["img", "[class*='product-image'] img", "[class*='image'] img"]:
                    img_el = card.locator(img_selector).first
                    if img_el.count():
                        # Try src, data-src, data-lazy-src in order
                        for attr in ["src", "data-src", "data-lazy-src"]:
                            candidate = img_el.get_attribute(attr) or ""
                            if candidate:
                                image_url = candidate
                                break
                        if image_url:
                            break

                # Handle relative URLs and ensure absolute
                if image_url:
                    if image_url.startswith("http"):
                        pass  # Already absolute
                    elif image_url.startswith("//"):
                        image_url = "https:" + image_url
                    elif image_url.startswith("/"):
                        image_url = f"{BASE_URL}{image_url}"
                    else:
                        # Relative URL without leading slash — attempt to construct absolute
                        image_url = f"{BASE_URL}/{image_url}" if not image_url.startswith("#") else ""

                if image_url:
                    images_found += 1
                else:
                    images_missing += 1

                current_price_el = card.locator(
                    "[class*='sale-price'], [class*='SalePrice'], "
                    "[class*='discounted'], [class*='current-price'], "
                    "[class*='new-price']"
                ).first
                original_price_el = card.locator(
                    "[class*='original-price'], [class*='OriginalPrice'], "
                    "[class*='old-price'], [class*='strike'], [class*='list-price']"
                ).first

                if not current_price_el.count():
                    current_price_el = card.locator("[class*='price']").first

                current_price = (
                    parse_turkish_price(current_price_el.inner_text())
                    if current_price_el.count()
                    else None
                )
                original_price = (
                    parse_turkish_price(original_price_el.inner_text())
                    if original_price_el.count()
                    else None
                )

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
                        "brand": "Koton",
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
                print(f"  [Koton] Card parse error: {e}")
                continue

        if images_found + images_missing > 0:
            coverage = round(images_found / (images_found + images_missing) * 100, 1)
            print(f"  [Koton] Image coverage: {images_found}/{images_found + images_missing} ({coverage}%)")

        return products
