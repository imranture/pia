import { NextRequest, NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase";

export const revalidate = 300;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const hours = Math.min(parseInt(searchParams.get("hours") || "24"), 168);
  const direction = searchParams.get("direction"); // "up" | "down" | null = both
  const limit = Math.min(parseInt(searchParams.get("limit") || "10"), 50);

  const db = serverClient();
  const cutoff = new Date(Date.now() - hours * 3_600_000).toISOString();
  // Extend window by 8 days to capture the previous weekly snapshot
  const cutoffPrev = new Date(Date.now() - (hours + 192) * 3_600_000).toISOString();

  const { data, error } = await db
    .from("price_history")
    .select(
      "product_id, current_price, scraped_at, " +
      "products(id, name, brand, category, url, image_url, stores(name))"
    )
    .gte("scraped_at", cutoffPrev)
    .order("scraped_at", { ascending: false })
    .limit(5000);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Group by product, sorted desc by time
  const byProduct: Record<string, any[]> = {};
  for (const row of (data ?? []) as any[]) {
    if (!byProduct[row.product_id]) byProduct[row.product_id] = [];
    byProduct[row.product_id].push(row);
  }

  const movers: any[] = [];
  for (const [, rows] of Object.entries(byProduct)) {
    if (rows.length < 2) continue;

    // Latest snapshot must be within the requested window
    const latest = rows[0];
    if (new Date(latest.scraped_at).getTime() < new Date(cutoff).getTime()) continue;

    // Find the oldest snapshot from before the window as baseline
    const baseline = rows[rows.length - 1];
    const oldPrice = Number(baseline.current_price);
    const newPrice = Number(latest.current_price);
    if (oldPrice === 0) continue;

    const deltaPct = ((newPrice - oldPrice) / oldPrice) * 100;
    if (Math.abs(deltaPct) < 1) continue;
    if (direction === "down" && deltaPct >= 0) continue;
    if (direction === "up" && deltaPct <= 0) continue;

    const product = latest.products ?? {};
    const store = product.stores?.name ?? "";

    movers.push({
      product_id: latest.product_id,
      name: product.name ?? "",
      brand: product.brand ?? "",
      category: product.category ?? "",
      store,
      image_url: product.image_url ?? "",
      url: product.url ?? "",
      old_price: oldPrice,
      new_price: newPrice,
      delta_pct: Math.round(deltaPct * 10) / 10,
    });
  }

  // Sort: drops first (most negative), then rises (most positive)
  movers.sort((a, b) => a.delta_pct - b.delta_pct);

  const drops = movers.filter((m) => m.delta_pct < 0).slice(0, limit);
  const rises = movers.filter((m) => m.delta_pct > 0).slice(-limit).reverse();

  return NextResponse.json({ drops, rises, hours });
}
