import { NextRequest, NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase";

export const revalidate = 300;

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { searchParams } = new URL(request.url);
  const days = Math.min(parseInt(searchParams.get("days") || "30"), 365);
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();

  const db = serverClient();

  const { data: product, error: productError } = await db
    .from("products")
    .select("id, name, brand, category, url, image_url, stores(name)")
    .eq("id", params.id)
    .single();

  if (productError) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const { data: history, error: historyError } = await db
    .from("price_history")
    .select("id, scraped_at, current_price, original_price, discount_pct, in_stock")
    .eq("product_id", params.id)
    .gte("scraped_at", cutoff)
    .order("scraped_at", { ascending: true });

  if (historyError) return NextResponse.json({ error: historyError.message }, { status: 500 });

  return NextResponse.json({ product, history: history ?? [] });
}
