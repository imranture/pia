import os
from datetime import datetime, timezone

from dotenv import load_dotenv
from supabase import Client, create_client

load_dotenv()

_client: Client | None = None


def _get_client() -> Client:
    global _client
    if _client is None:
        url = os.environ["SUPABASE_URL"]
        key = os.environ["SUPABASE_KEY"]
        _client = create_client(url, key)
    return _client


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class DBClient:
    def __init__(self):
        self.client = _get_client()

    def upsert_product(self, store_id: int, product: dict) -> str:
        """Insert or update product. Returns product UUID."""
        data = {
            "store_id": store_id,
            "external_id": product["external_id"],
            "name": product["name"],
            "brand": product.get("brand"),
            "category": product.get("category"),
            "url": product["url"],
            "image_url": product.get("image_url"),
            "is_active": True,
            "last_seen_at": _now(),
        }
        result = (
            self.client.table("products")
            .upsert(data, on_conflict="store_id,external_id")
            .execute()
        )
        return result.data[0]["id"]

    def insert_price_snapshot(self, product_id: str, product: dict):
        """Insert a new row into price_history."""
        data = {
            "product_id": product_id,
            "scraped_at": _now(),
            "current_price": product["current_price"],
            "original_price": product.get("original_price"),
            "discount_pct": product.get("discount_pct"),
            "in_stock": product.get("in_stock", True),
        }
        self.client.table("price_history").insert(data).execute()

    def get_latest_price(self, product_id: str) -> dict | None:
        """Fetch the most recent price_history row for a product."""
        result = (
            self.client.table("price_history")
            .select("*")
            .eq("product_id", product_id)
            .order("scraped_at", desc=True)
            .limit(1)
            .execute()
        )
        return result.data[0] if result.data else None

    def log_scrape_run(self, store_name: str) -> int:
        """Create a scrape_runs row, return its ID."""
        data = {
            "started_at": _now(),
            "store_name": store_name,
            "status": "running",
        }
        result = self.client.table("scrape_runs").insert(data).execute()
        return result.data[0]["id"]

    def finish_scrape_run(self, run_id: int, stats: dict, status: str):
        """Update scrape_runs with final stats."""
        data = {
            "finished_at": _now(),
            "products_scraped": stats.get("products_scraped", 0),
            "products_new": stats.get("products_new", 0),
            "products_updated": stats.get("products_updated", 0),
            "status": status,
            "error_message": stats.get("error_message"),
        }
        self.client.table("scrape_runs").update(data).eq("id", run_id).execute()
