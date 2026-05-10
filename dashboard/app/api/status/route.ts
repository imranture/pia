import { NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase";

export const revalidate = 60;

export async function GET() {
  const db = serverClient();

  const { data } = await db
    .from("scrape_runs")
    .select("finished_at, status, store_name, products_scraped")
    .order("finished_at", { ascending: false })
    .limit(5);

  const lastSuccess = data?.find((r) => r.status === "success");

  let label = "Never scraped";
  if (lastSuccess?.finished_at) {
    const diffMs = Date.now() - new Date(lastSuccess.finished_at).getTime();
    const diffH = Math.floor(diffMs / 3_600_000);
    const diffM = Math.floor((diffMs % 3_600_000) / 60_000);
    label =
      diffH > 0
        ? `${diffH}h ${diffM}m ago`
        : `${diffM}m ago`;
  }

  return NextResponse.json({
    last_scraped: lastSuccess?.finished_at ?? null,
    last_scraped_label: label,
    recent_runs: data ?? [],
  });
}
