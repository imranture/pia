"""Flag products with discount >= threshold and group by brand / store."""

from collections import defaultdict

from db.client import DBClient


def run(db: DBClient, min_discount: float = 30.0) -> dict:
    result = (
        db.client.table("price_history")
        .select(
            "product_id, discount_pct, scraped_at, "
            "products(name, brand, category, stores(name))"
        )
        .gte("discount_pct", min_discount)
        .order("scraped_at", desc=True)
        .limit(2000)
        .execute()
    )

    # Keep only the latest snapshot per product
    seen: set[str] = set()
    deep_discounts: list[dict] = []
    for row in result.data:
        pid = row["product_id"]
        if pid in seen:
            continue
        seen.add(pid)
        product = row.get("products") or {}
        store = (product.get("stores") or {}).get("name", "")
        deep_discounts.append(
            {
                "product_id": pid,
                "name": product.get("name", ""),
                "brand": product.get("brand", ""),
                "category": product.get("category", ""),
                "store": store,
                "discount_pct": float(row["discount_pct"]),
            }
        )

    # Group by brand
    by_brand: dict[str, list] = defaultdict(list)
    for item in deep_discounts:
        by_brand[item["brand"]].append(item)

    summary: dict[str, dict] = {}
    for brand, items in by_brand.items():
        avg_disc = sum(i["discount_pct"] for i in items) / len(items)
        max_disc = max(i["discount_pct"] for i in items)
        summary[brand] = {
            "count": len(items),
            "avg_discount_pct": round(avg_disc, 1),
            "max_discount_pct": round(max_disc, 1),
            "stores": list({i["store"] for i in items}),
            "products": items,
        }

    return {
        "threshold": min_discount,
        "total_products": len(deep_discounts),
        "by_brand": dict(sorted(summary.items(), key=lambda x: -x[1]["avg_discount_pct"])),
    }


if __name__ == "__main__":
    from db.client import DBClient as _DB

    data = run(_DB())
    print(f"Products with ≥{data['threshold']}% discount: {data['total_products']}")
    for brand, info in list(data["by_brand"].items())[:10]:
        print(
            f"  {brand or '(unknown)':30s}  avg:{info['avg_discount_pct']:5.1f}%  "
            f"max:{info['max_discount_pct']:5.1f}%  n={info['count']}"
        )
