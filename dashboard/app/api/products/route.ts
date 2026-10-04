import { NextRequest, NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase";

export const revalidate = 300; // 5 min ISR

const WINDOW_DAYS = 30;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const store = searchParams.get("store");
  const category = searchParams.get("category");
  // Without a category filter (e.g. CategoryCoverage) we skip price history and
  // raise the cap so all stores/categories fit in one response.
  const withPrices = !!category;
  const limit = Math.min(parseInt(searchParams.get("limit") || "50"), withPrices ? 5000 : 20000);

  const db = serverClient();

  // PostgREST caps a response at 1,000 rows, and several categories hold more
  // active products than that, so page through them. Order by (store_id, id)
  // to keep paging stable.
  const PAGE = 1000;
  const products: any[] = [];
  while (products.length < limit) {
    let q = db
      .from("products")
      .select("id, name, brand, category, url, image_url, store_id, stores(id, name)")
      .eq("is_active", true)
      .order("store_id", { ascending: true })
      .order("id", { ascending: true })
      .range(products.length, Math.min(products.length + PAGE, limit) - 1);

    if (category) q = q.eq("category", category);

    const { data: page, error } = await q;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!page?.length) break;
    products.push(...page);
    if (page.length < PAGE) break;
  }

  if (!products.length) return NextResponse.json([]);

  const filtered = store && store !== "all"
    ? products.filter((p: any) => p.stores?.name?.toLowerCase() === store.toLowerCase())
    : products;

  // No category filter → caller only needs store+category counts, skip price history
  if (!withPrices) {
    return NextResponse.json(filtered.map((p: any) => ({ ...p, latest_price: null })));
  }

  const ids = filtered.map((p: any) => p.id);
  const cutoff = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();

  // Batch IDs to avoid PostgREST URL length limits (~8 KB cap on query strings).
  // 600 UUIDs in one IN clause exceeds the limit; 100 per batch stays well under.
  const BATCH = 100;
  const batches: string[][] = [];
  for (let i = 0; i < ids.length; i += BATCH) batches.push(ids.slice(i, i + BATCH));

  const batchResults = await Promise.all(
    batches.map((batch) =>
      db.from("price_history")
        .select("product_id, current_price, in_stock, scraped_at")
        .in("product_id", batch)
        .gte("scraped_at", cutoff)
        .order("scraped_at", { ascending: false })
    )
  );
  const allPrices = batchResults.flatMap((r) => r.data ?? []);

  // Per product: latest snapshot + 30-day price high
  const latestPrice: Record<string, any> = {};
  const priceHigh: Record<string, number> = {};

  for (const row of allPrices ?? []) {
    if (!latestPrice[row.product_id]) {
      latestPrice[row.product_id] = row;
    }
    const p = Number(row.current_price);
    if (!priceHigh[row.product_id] || p > priceHigh[row.product_id]) {
      priceHigh[row.product_id] = p;
    }
  }

  // Products not seen within the window (delisted, or past the scraped pages):
  // fetch their last known price with no cutoff. At most ~8 rows per product,
  // so 100 IDs per batch stays under PostgREST's 1,000-row response cap.
  const staleIds = ids.filter((id: string) => !latestPrice[id]);
  const staleBatches: string[][] = [];
  for (let i = 0; i < staleIds.length; i += BATCH) staleBatches.push(staleIds.slice(i, i + BATCH));
  const staleResults = await Promise.all(
    staleBatches.map((batch) =>
      db.from("price_history")
        .select("product_id, current_price, scraped_at")
        .in("product_id", batch)
        .order("scraped_at", { ascending: false })
    )
  );
  const lastKnown: Record<string, any> = {};
  for (const row of staleResults.flatMap((r) => r.data ?? [])) {
    if (!lastKnown[row.product_id]) lastKnown[row.product_id] = row;
  }

  const result = filtered.map((p: any) => {
    const latest = latestPrice[p.id];
    if (!latest) {
      const known = lastKnown[p.id];
      return {
        ...p,
        latest_price: null,
        last_known_price: known
          ? { current_price: Number(known.current_price), scraped_at: known.scraped_at }
          : null,
      };
    }

    const current = Number(latest.current_price);
    const high = priceHigh[p.id] ?? current;
    const discountPct = high > current
      ? Math.round(((high - current) / high) * 1000) / 10
      : null;

    return {
      ...p,
      latest_price: {
        current_price: current,
        original_price: high > current ? high : null,
        discount_pct: discountPct,
        in_stock: latest.in_stock,
        scraped_at: latest.scraped_at,
      },
    };
  });

  return NextResponse.json(result);
}
