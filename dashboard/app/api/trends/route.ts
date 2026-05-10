import { NextRequest, NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase";

export const revalidate = 600;

interface TrendPoint {
  ts: number;
  price: number;
  category: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  const db = serverClient();
  const cutoff30d = new Date(Date.now() - 30 * 86_400_000).toISOString();

  let q = db
    .from("price_history")
    .select("current_price, scraped_at, products(category)")
    .gte("scraped_at", cutoff30d)
    .order("scraped_at", { ascending: true })
    .limit(10000);

  if (category) {
    // Filter via RPC isn't easy; filter client-side
  }

  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const cutoff7d = Date.now() - 7 * 86_400_000;
  const byCategory: Record<string, TrendPoint[]> = {};

  for (const row of data ?? []) {
    const cat: string = (row as any).products?.category ?? "unknown";
    if (category && cat !== category) continue;
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push({
      ts: new Date(row.scraped_at).getTime(),
      price: Number(row.current_price),
      category: cat,
    });
  }

  const trends = Object.entries(byCategory).map(([cat, points]) => {
    const all = points.map((p) => p.price);
    const week = points.filter((p) => p.ts >= cutoff7d).map((p) => p.price);
    const avg30d = avg(all);
    const avg7d = avg(week.length ? week : all);

    const mid = Math.floor(all.length / 2);
    let trendPct = 0;
    let trend: "up" | "down" | "flat" = "flat";
    if (mid > 0) {
      const firstHalf = avg(all.slice(0, mid));
      const secondHalf = avg(all.slice(mid));
      trendPct = firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0;
      trend = trendPct > 2 ? "up" : trendPct < -2 ? "down" : "flat";
    }

    return {
      category: cat,
      avg_7d: round2(avg7d),
      avg_30d: round2(avg30d),
      trend,
      trend_pct: round2(trendPct),
      sample_count: all.length,
    };
  });

  // Also fetch last scrape time
  const { data: lastRun } = await db
    .from("scrape_runs")
    .select("finished_at, status, store_name")
    .eq("status", "success")
    .order("finished_at", { ascending: false })
    .limit(1);

  return NextResponse.json({
    trends: trends.sort((a, b) => a.category.localeCompare(b.category)),
    last_scraped: lastRun?.[0]?.finished_at ?? null,
  });
}

function avg(arr: number[]): number {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
