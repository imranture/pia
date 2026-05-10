"use client";

interface Props {
  store: string;
  category: string;
  products: any[];
  loading: boolean;
}

interface StoreRow {
  name: string;
  total: number;
  onSale: number;
  pct: number;
  color: string;
}

const STORE_COLORS: Record<string, string> = {
  Koton: "#000",
  DeFacto: "#259400",
  "LC Waikiki": "#1f4ab7",
};

export default function DiscountCoverage({ store, products, loading }: Props) {
  const displayProducts = store && store !== "all"
    ? products.filter((p: any) => p.stores?.name?.toLowerCase() === store.toLowerCase())
    : products;

  const byStore: Record<string, { total: number; onSale: number }> = {};
  for (const p of displayProducts) {
    const name = p.stores?.name;
    if (!name) continue;
    if (!byStore[name]) byStore[name] = { total: 0, onSale: 0 };
    byStore[name].total++;
    if ((p.latest_price?.discount_pct ?? 0) > 0) byStore[name].onSale++;
  }

  const rows: StoreRow[] = Object.entries(byStore)
    .map(([name, d]) => ({
      name,
      total: d.total,
      onSale: d.onSale,
      pct: d.total > 0 ? Math.round((d.onSale / d.total) * 100) : 0,
      color: STORE_COLORS[name] ?? "#059669",
    }))
    .sort((a, b) => b.pct - a.pct);

  return (
    <div className="bg-surface rounded-lg border border-slate-200">
      <div className="px-4 py-3 border-b border-slate-200">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-600">
          Discount Coverage{" "}
          <span className="text-slate-400 font-normal normal-case ml-1">% on sale</span>
        </h2>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-9 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">No data available</p>
        ) : (
          <div className="space-y-4">
            {rows.map((s) => (
              <div key={s.name}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-slate-700">{s.name}</span>
                  <span className="text-xs font-semibold tabular-nums" style={{ color: s.color }}>
                    {s.pct}%
                    <span className="text-[10px] text-slate-400 font-normal ml-1.5">
                      {s.onSale}/{s.total}
                    </span>
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${s.pct}%`, backgroundColor: s.color, opacity: 0.65 }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
