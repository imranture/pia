"""Detect products with significant price changes between their last two snapshots."""

from collections import defaultdict

from db.client import DBClient


def run(db: DBClient, threshold_pct: float = 5.0) -> list[dict]:
    result = (
        db.client.table("price_history")
        .select(
            "product_id, current_price, scraped_at, "
            "products(name, brand, url, stores(name))"
        )
        .order("scraped_at", desc=True)
        .limit(5000)
        .execute()
    )

    by_product: dict[str, list] = defaultdict(list)
    for row in result.data:
        by_product[row["product_id"]].append(row)

    movers: list[dict] = []
    for product_id, rows in by_product.items():
        if len(rows) < 2:
            continue
        latest, prev = rows[0], rows[1]
        old_price = float(prev["current_price"])
        new_price = float(latest["current_price"])
        if old_price == 0:
            continue
        delta_pct = (new_price - old_price) / old_price * 100
        if abs(delta_pct) < threshold_pct:
            continue

        product = latest.get("products") or {}
        store = (product.get("stores") or {}).get("name", "")
        movers.append(
            {
                "product_id": product_id,
                "name": product.get("name", ""),
                "brand": product.get("brand", ""),
                "store": store,
                "old_price": old_price,
                "new_price": new_price,
                "delta_pct": round(delta_pct, 2),
                "url": product.get("url", ""),
            }
        )

    # Largest drop first
    movers.sort(key=lambda x: x["delta_pct"])
    return movers


if __name__ == "__main__":
    from db.client import DBClient as _DB

    results = run(_DB())
    for r in results[:20]:
        sign = "▼" if r["delta_pct"] < 0 else "▲"
        print(
            f"{sign} {r['delta_pct']:+.1f}%  {r['name']} ({r['brand']}) "
            f"[{r['store']}]  {r['old_price']:.2f} → {r['new_price']:.2f} TL"
        )
