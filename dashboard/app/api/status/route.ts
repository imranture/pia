import { NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase";

export const revalidate = 60;

export async function GET() {
  const db = serverClient();

  const { data } = await db
    .from("scrape_runs")
    .select("finished_at, store_name, products_scraped")
    .eq("status", "success")
    .order("finished_at", { ascending: false })
    .limit(1);

  const lastSuccess = data?.[0] ?? null;

  let label = "Never scraped";
  if (lastSuccess?.finished_at) {
    const diffMs = Date.now() - new Date(lastSuccess.finished_at).getTime();
    const diffH = Math.floor(diffMs / 3_600_000);
    const diffM = Math.floor((diffMs % 3_600_000) / 60_000);
    // Scrapes run weekly, so days read better than a three-digit hour count.
    const diffD = Math.floor(diffH / 24);
    label =
      diffD > 0
        ? `${diffD} ${diffD === 1 ? "day" : "days"} ago`
        : diffH > 0
        ? `${diffH}h ${diffM}m ago`
        : `${diffM}m ago`;
  }

  return NextResponse.json({
    last_scraped: lastSuccess?.finished_at ?? null,
    last_scraped_label: label,
    recent_runs: data ?? [],
  });
}
