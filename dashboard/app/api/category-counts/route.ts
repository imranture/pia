import { NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase";

export const revalidate = 300;

const CATEGORIES = [
  "men_shirts", "men_pants", "men_tshirts",
  "women_dresses", "women_skirts", "women_pants", "women_tshirts",
];

export async function GET() {
  const db = serverClient();

  const { data: stores, error } = await db.from("stores").select("id, name");
  if (error || !stores?.length) return NextResponse.json({});

  const requests = stores.flatMap((store) =>
    CATEGORIES.map(async (cat) => {
      const { count } = await db
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true)
        .eq("store_id", store.id)
        .eq("category", cat);
      return { store: store.name, category: cat, count: count ?? 0 };
    })
  );

  const results = await Promise.all(requests);

  const matrix: Record<string, Record<string, number>> = {};
  for (const { store, category, count } of results) {
    if (!matrix[store]) matrix[store] = {};
    matrix[store][category] = count;
  }

  return NextResponse.json(matrix);
}
