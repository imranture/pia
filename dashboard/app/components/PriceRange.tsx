"use client";

interface Props {
  store: string;
  category: string;
  products: any[];
  loading: boolean;
}

interface StoreStats {
  name: string;
  min: number;
  avg: number;
  max: number;
  count: number;
  color: string;
}

const STORE_COLORS: Record<string, string> = {
  Koton: "#000",
  DeFacto: "#259400",
  "LC Waikiki": "#1f4ab7",
};

function formatTL(n: number) {
  return n.toLocaleString("tr-TR", { maximumFractionDigits: 0 }) + " ₺";
}

export default function PriceRange({ store, products, loading }: Props) {
  const displayProducts = store && store !== "all"
    ? products.filter((p: any) => p.stores?.name?.toLowerCase() === store.toLowerCase())
    : products;

  const byStore: Record<string, number[]> = {};
  for (const p of displayProducts) {
    const price = p.latest_price?.current_price;
    const name = p.stores?.name;
    if (!price || !name) continue;
    if (!byStore[name]) byStore[name] = [];
    byStore[name].push(Number(price));
  }

  const stats: StoreStats[] = Object.entries(byStore).map(([name, prices]) => ({
    name,
    min: Math.min(...prices),
    avg: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
    max: Math.max(...prices),
    count: prices.length,
    color: STORE_COLORS[name] ?? "#059669",
  })).sort((a, b) => a.avg - b.avg);

  const globalMax = stats.length ? Math.max(...stats.map((s) => s.max)) : 1;

  return (
    <div className="bg-surface rounded-lg border border-slate-200">
      <div className="px-4 py-3 border-b border-slate-200">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-600">
          Price Range{" "}
          <span className="text-slate-400 font-normal normal-case ml-1">by store</span>
        </h2>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : stats.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">No data available</p>
        ) : (
          <div className="space-y-5">
            {stats.map((s) => {
              const minPct = (s.min / globalMax) * 100;
              const maxPct = (s.max / globalMax) * 100;
              const avgPct = (s.avg / globalMax) * 100;
              return (
                <div key={s.name}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-slate-700">{s.name}</span>
                    <span className="text-[10px] text-slate-400">{s.count} products</span>
                  </div>
                  <div className="relative h-2 bg-slate-100 rounded-full">
                    <div
                      className="absolute h-full rounded-full opacity-30"
                      style={{
                        left: `${minPct}%`,
                        width: `${maxPct - minPct}%`,
                        backgroundColor: s.color,
                      }}
                    />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-white shadow-sm"
                      style={{ left: `calc(${avgPct}% - 6px)`, backgroundColor: s.color }}
                    />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-[10px] text-slate-400">{formatTL(s.min)}</span>
                    <span className="text-[10px] font-medium" style={{ color: s.color }}>
                      avg {formatTL(s.avg)}
                    </span>
                    <span className="text-[10px] text-slate-400">{formatTL(s.max)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
