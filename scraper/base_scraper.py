import random
import re
import time
from abc import ABC, abstractmethod
from pathlib import Path

DEBUG_DIR = Path(__file__).parent.parent / "debug"

VIEWPORTS = [
    {"width": 1920, "height": 1080},
    {"width": 1440, "height": 900},
    {"width": 1366, "height": 768},
    {"width": 1280, "height": 800},
]

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
]

COOKIE_DISMISS_SELECTORS = [
    "#onetrust-accept-btn-handler",
    "button[id*='accept']",
    "button[class*='accept-all']",
    "button[class*='cookie-accept']",
    "[data-testid='cookie-accept']",
    ".cookie-consent-accept",
]


def parse_turkish_price(price_str: str) -> float | None:
    """Convert price string to float. Handles both Turkish ('1.299,90 TL') and
    English decimal ('1299.90 TL') formats used by different retailers."""
    if not price_str:
        return None
    cleaned = re.sub(r"[^\d,.]", "", price_str.strip())
    if not cleaned:
        return None

    has_comma = "," in cleaned
    has_period = "." in cleaned

    if has_comma and has_period:
        if cleaned.rfind(",") > cleaned.rfind("."):
            # Turkish: "1.299,90" → period=thousands, comma=decimal
            cleaned = cleaned.replace(".", "").replace(",", ".")
        else:
            # English: "1,299.90" → comma=thousands, period=decimal
            cleaned = cleaned.replace(",", "")
    elif has_comma and not has_period:
        # "699,99" → comma is decimal separator
        cleaned = cleaned.replace(",", ".")
    elif has_period and not has_comma:
        parts = cleaned.split(".")
        if len(parts) == 2 and len(parts[1]) == 3:
            # "1.699" → period is thousands separator (3 digits after = thousands)
            cleaned = cleaned.replace(".", "")
        # else: "1699.99" → period is decimal, leave as-is

    try:
        val = float(cleaned)
        # Max realistic price for TR fashion items is ~9,999 TL
        return val if 0 < val <= 9_999 else None
    except ValueError:
        return None


def _save_debug(page, label: str):
    """Dump page HTML and a screenshot to debug/ for inspection."""
    try:
        DEBUG_DIR.mkdir(exist_ok=True)
        slug = re.sub(r"[^a-z0-9]", "_", label.lower())
        html_path = DEBUG_DIR / f"{slug}.html"
        png_path = DEBUG_DIR / f"{slug}.png"
        html_path.write_text(page.content(), encoding="utf-8")
        page.screenshot(path=str(png_path), full_page=False)
        print(f"  [debug] saved {html_path.name} + {png_path.name}")
    except Exception as e:
        print(f"  [debug] could not save debug files: {e}")


class BaseScraper(ABC):
    def __init__(self, store_id: int, category: str, max_pages: int = 5):
        self.store_id = store_id
        self.category = category
        self.max_pages = max_pages
        self.user_agent = random.choice(USER_AGENTS)
        self.viewport = random.choice(VIEWPORTS)

    @abstractmethod
    def get_listing_url(self, page_num: int) -> str:
        """Return the paginated listing URL for the category."""

    @abstractmethod
    def parse_products(self, page) -> list[dict]:
        """Extract product data from the current page. Return list of dicts."""

    def human_delay(self, min_s: float = 1.2, max_s: float = 3.5):
        time.sleep(random.uniform(min_s, max_s))

    def human_scroll(self, page):
        """Scroll down the page in random increments to simulate reading."""
        try:
            total_height = page.evaluate("document.body.scrollHeight")
            current = 0
            while current < total_height:
                step = random.randint(300, 700)
                current = min(current + step, total_height)
                page.evaluate(f"window.scrollTo(0, {current})")
                time.sleep(random.uniform(0.08, 0.3))
        except Exception:
            pass

    def human_mouse_move(self, page):
        """Move the mouse to a random position before interaction."""
        try:
            x = random.randint(100, self.viewport["width"] - 100)
            y = random.randint(100, self.viewport["height"] - 100)
            page.mouse.move(x, y)
        except Exception:
            pass

    def dismiss_overlays(self, page):
        """Accept cookies or dismiss consent banners."""
        for selector in COOKIE_DISMISS_SELECTORS:
            try:
                btn = page.locator(selector).first
                if btn.is_visible(timeout=1500):
                    btn.click()
                    time.sleep(0.6)
                    return
            except Exception:
                continue

    def run(self) -> list[dict]:
        """Paginate through listing pages and collect all product dicts."""
        from playwright.sync_api import sync_playwright

        all_products: list[dict] = []

        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--disable-blink-features=AutomationControlled",
                    "--no-sandbox",
                    "--disable-dev-shm-usage",
                    "--disable-http2",          # avoids HTTP/2 fingerprinting blocks
                ],
            )
            context = browser.new_context(
                user_agent=self.user_agent,
                viewport=self.viewport,
                extra_http_headers={
                    "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7",
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
                },
            )
            page = context.new_page()
            page.add_init_script(
                "Object.defineProperty(navigator, 'webdriver', {get: () => undefined})"
            )

            for page_num in range(1, self.max_pages + 1):
                url = self.get_listing_url(page_num)
                try:
                    print(f"  [{self.__class__.__name__}] Page {page_num}: {url}")
                    # 'domcontentloaded' avoids timeout on heavy resource loads;
                    # each scraper's wait_for_selector handles JS hydration.
                    page.goto(url, wait_until="domcontentloaded", timeout=45_000)
                    # Extra wait for JS frameworks to hydrate
                    self.human_delay(2.5, 4.0)
                    self.dismiss_overlays(page)
                    self.human_mouse_move(page)
                    self.human_scroll(page)
                    self.human_delay(1.0, 2.0)

                    products = self.parse_products(page)
                    if not products:
                        label = f"{self.__class__.__name__}_page{page_num}"
                        print(f"  [{self.__class__.__name__}] No products on page {page_num} — saving debug snapshot.")
                        _save_debug(page, label)
                        break
                    all_products.extend(products)
                    print(f"  [{self.__class__.__name__}] Got {len(products)} products (total: {len(all_products)})")
                    self.human_delay(2.0, 4.0)
                except Exception as e:
                    print(f"  [{self.__class__.__name__}] Error on page {page_num}: {e}")
                    _save_debug(page, f"{self.__class__.__name__}_error_page{page_num}")
                    break

            browser.close()

        return all_products
