"""Entry point for all analysis scripts. Writes JSON reports to reports/."""

import json
import os
from datetime import datetime, timezone
from pathlib import Path

from db.client import DBClient
from analysis import discount_detector, price_delta, trend_aggregator

REPORTS_DIR = Path(__file__).parent.parent / "reports"


def main():
    REPORTS_DIR.mkdir(exist_ok=True)
    db = DBClient()
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")

    print("Running price_delta analysis...")
    deltas = price_delta.run(db)
    _write(REPORTS_DIR / "price_delta.json", {"generated_at": timestamp, "movers": deltas})
    print(f"  → {len(deltas)} products with significant price moves")

    print("Running discount_detector analysis...")
    discounts = discount_detector.run(db)
    _write(REPORTS_DIR / "discounts.json", {"generated_at": timestamp, **discounts})
    print(f"  → {discounts['total_products']} products with deep discounts")

    print("Running trend_aggregator analysis...")
    trends = trend_aggregator.run(db)
    _write(REPORTS_DIR / "trends.json", {"generated_at": timestamp, "trends": trends})
    print(f"  → {len(trends)} categories tracked")

    print(f"\nReports written to {REPORTS_DIR}/")


def _write(path: Path, data: dict):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
