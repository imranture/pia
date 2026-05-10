import { NextRequest, NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase";

export const revalidate = 600;

const WINDOW_DAYS = 30;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  const db = serverClient();
  const cutoff = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();

  const { data, error } = await db
    .from("price_history")
    .select(
      "product_id, current_price, scraped_at, " +
      "products(brand, category, stores(name))"
    )
    .gte("scraped_at", cutoff)
    .order("scraped_at", { ascending: false })
    .limit(10000);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Per product: latest snapshot and 30-day price high
  const latestByProduct: Record<string, any> = {};
  const highByProduct: Record<string, number> = {};

  for (const row of (data ?? []) as any[]) {
    if (!latestByProduct[row.product_id]) {
      latestByProduct[row.product_id] = row;
    }
    const p = Number(row.current_price);
    if (!highByProduct[row.product_id] || p > highByProduct[row.product_id]) {
      highByProduct[row.product_id] = p;
    }
  }

  // Compute real discount per product and group into cells
  const cells: { brand: string; store: string; discount: number }[] = [];

  for (const [productId, row] of Object.entries(latestByProduct)) {
    const product = (row as any).products ?? {};
    const cat = product.category ?? "";
    if (category && cat !== category) continue;

    const brand = product.brand ?? "";
    const store = product.stores?.name ?? "";
    if (!brand || !store) continue;

    const current = Number((row as any).current_price);
    const high = highByProduct[productId] ?? current;
    if (high <= current) continue; // no observed discount

    const discountPct = ((high - current) / high) * 100;
    cells.push({ brand, store, discount: discountPct });
  }

  // Aggregate: avg scraped discount per (brand, store)
  const acc: Record<string, { sum: number; count: number }> = {};
  for (const c of cells) {
    const key = `${c.brand}|||${c.store}`;
    if (!acc[key]) acc[key] = { sum: 0, count: 0 };
    acc[key].sum += c.discount;
    acc[key].count += 1;
  }

  const brands = [...new Set(cells.map((c) => c.brand))].sort();
  const stores = [...new Set(cells.map((c) => c.store))].sort();

  const matrix = brands.map((brand) => ({
    brand,
    values: stores.map((store) => {
      const key = `${brand}|||${store}`;
      const entry = acc[key];
      return entry ? Math.round((entry.sum / entry.count) * 10) / 10 : null;
    }),
  }));

  return NextResponse.json({ brands, stores, matrix });
}
