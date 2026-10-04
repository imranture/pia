import random
import sys
import time
from pathlib import Path

# Allow `python scraper/run.py` from the project root in addition to `python -m scraper.run`
sys.path.insert(0, str(Path(__file__).parent.parent))

from db.client import DBClient
from scraper.defacto import DefactoScraper
from scraper.koton import KotonScraper
from scraper.lcwaikiki import LCWaikikiScraper

ALL_CATEGORIES = [
    "men_shirts",
    "men_pants",
    "men_tshirts",
    "women_dresses",
    "women_skirts",
    "women_pants",
    "women_tshirts",
]

SCRAPERS = [
    *[KotonScraper(cat)      for cat in ALL_CATEGORIES],
    *[DefactoScraper(cat)    for cat in ALL_CATEGORIES],
    *[LCWaikikiScraper(cat)  for cat in ALL_CATEGORIES],
]


def run_one(scraper, db: DBClient) -> dict:
    store_label = f"{type(scraper).__name__.replace('Scraper', '')}/{scraper.category}"
    run_id = db.log_scrape_run(store_label)
    stats = {"products_scraped": 0, "products_new": 0, "products_updated": 0}

    try:
        print(f"\n[{store_label}] Starting scrape...")
        products = scraper.run()

        # Deduplicate by external_id — keeps first occurrence per product
        seen: set[str] = set()
        unique_products = []
        for p in products:
            eid = p.get("external_id", "")
            if eid and eid not in seen:
                seen.add(eid)
                unique_products.append(p)
        if len(products) != len(unique_products):
            print(f"  [{store_label}] Deduped {len(products)} → {len(unique_products)} products")
        products = unique_products

        for product in products:
            try:
                product_id = db.upsert_product(scraper.store_id, product)
                latest = db.get_latest_price(product_id)

                price_changed = latest is None or abs(
                    float(latest["current_price"]) - product["current_price"]
                ) > 0.01

                # Snapshot every run so the dashboard's 30-day window always has
                # a latest price, even when it hasn't changed.
                db.insert_price_snapshot(product_id, product)
                if price_changed:
                    if latest is None:
                        stats["products_new"] += 1
                    else:
                        stats["products_updated"] += 1

                stats["products_scraped"] += 1
            except Exception as e:
                print(f"  [{store_label}] DB error for '{product.get('name', '?')}': {e}")

        # A store that yields nothing is blocked or broken, not healthy.
        db.finish_scrape_run(
            run_id, stats, "success" if stats["products_scraped"] else "failed"
        )
        print(
            f"[{store_label}] Done — scraped:{stats['products_scraped']} "
            f"new:{stats['products_new']} updated:{stats['products_updated']}"
        )
    except Exception as e:
        stats["error_message"] = str(e)
        db.finish_scrape_run(run_id, stats, "failed")
        print(f"[{store_label}] FAILED: {e}", file=sys.stderr)

    return stats


def main():
    # CLI: python -m scraper.run [store] [category]
    # Examples:
    #   python -m scraper.run                    → all stores, all categories
    #   python -m scraper.run koton              → all Koton categories
    #   python -m scraper.run men_pants          → all stores, men's pants only
    #   python -m scraper.run defacto men_pants  → DeFacto, men's pants only
    args = [a.lower() for a in sys.argv[1:]]

    scrapers = SCRAPERS
    for arg in args:
        scrapers = [
            s for s in scrapers
            if arg in type(s).__name__.lower() or arg in s.category
        ]

    if args and not scrapers:
        available_stores = "Koton, DeFacto, LCWaikiki"
        print(
            f"No scrapers matched {sys.argv[1:]}.\n"
            f"Stores: {available_stores}\n"
            f"Categories: {', '.join(ALL_CATEGORIES)}",
            file=sys.stderr,
        )
        sys.exit(1)

    db = DBClient()
    total = {"products_scraped": 0, "products_new": 0, "products_updated": 0}

    for i, scraper in enumerate(scrapers):
        stats = run_one(scraper, db)
        for k in total:
            total[k] += stats.get(k, 0)

        if i < len(scrapers) - 1:
            pause = random.uniform(5, 10)
            print(f"\nPausing {pause:.1f}s before next site...")
            time.sleep(pause)

    print(
        f"\n=== All done — total scraped:{total['products_scraped']} "
        f"new:{total['products_new']} updated:{total['products_updated']} ==="
    )


if __name__ == "__main__":
    main()
