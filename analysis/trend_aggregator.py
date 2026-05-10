"""Compute 7-day and 30-day rolling average prices per category and detect trend."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone

from db.client import DBClient


def run(db: DBClient) -> list[dict]:
    cutoff_30d = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()

    result = (
        db.client.table("price_history")
        .select("current_price, scraped_at, products(category)")
        .gte("scraped_at", cutoff_30d)
        .order("scraped_at", desc=False)
        .execute()
    )

    now = datetime.now(timezone.utc)
    cutoff_7d = now - timedelta(days=7)

    by_category: dict[str, list[tuple[datetime, float]]] = defaultdict(list)
    for row in result.data:
        product = row.get("products") or {}
        category = product.get("category") or "unknown"
        try:
            ts = datetime.fromisoformat(row["scraped_at"].replace("Z", "+00:00"))
            price = float(row["current_price"])
            by_category[category].append((ts, price))
        except Exception:
            continue

    trends: list[dict] = []
    for category, entries in by_category.items():
        prices_30d = [p for _, p in entries]
        prices_7d = [p for ts, p in entries if ts >= cutoff_7d]

        if not prices_30d:
            continue

        avg_30d = sum(prices_30d) / len(prices_30d)
        avg_7d = sum(prices_7d) / len(prices_7d) if prices_7d else avg_30d

        # Trend: compare first-half vs second-half of 30d window
        mid = len(prices_30d) // 2
        if mid > 0:
            first_half_avg = sum(prices_30d[:mid]) / mid
            second_half_avg = sum(prices_30d[mid:]) / len(prices_30d[mid:])
            diff_pct = (second_half_avg - first_half_avg) / first_half_avg * 100 if first_half_avg else 0
            if diff_pct > 2:
                trend = "up"
            elif diff_pct < -2:
                trend = "down"
            else:
                trend = "flat"
            trend_pct = round(diff_pct, 1)
        else:
            trend = "flat"
            trend_pct = 0.0

        trends.append(
            {
                "category": category,
                "avg_7d": round(avg_7d, 2),
                "avg_30d": round(avg_30d, 2),
                "trend": trend,
                "trend_pct": trend_pct,
                "sample_count": len(prices_30d),
            }
        )

    trends.sort(key=lambda x: x["category"])
    return trends


if __name__ == "__main__":
    from db.client import DBClient as _DB

    for t in run(_DB()):
        arrow = {"up": "▲", "down": "▼", "flat": "→"}[t["trend"]]
        print(
            f"{arrow} {t['category']:25s}  7d:{t['avg_7d']:8.2f} TL  "
            f"30d:{t['avg_30d']:8.2f} TL  ({t['trend_pct']:+.1f}%)"
        )
