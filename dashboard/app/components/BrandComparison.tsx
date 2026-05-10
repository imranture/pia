"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface Props {
  store: string;
  category: string;
}

interface BrandData {
  brand: string;
  avg_price: number;
  count: number;
  store: string;
}

const STORE_COLORS: Record<string, string> = {
  Koton: "#000000",
  DeFacto: "#259400",
  "LC Waikiki": "#1f43bc",
  default: "#059669",
};

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-slate-800">{d.brand}</p>
      <p className="text-slate-400">{d.store}</p>
      <p className="text-accent font-bold mt-0.5">
        {d.avg_price.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺ avg
      </p>
      <p className="text-slate-400">{d.count} products</p>
    </div>
  );
};

export default function BrandComparison({ store, category }: Props) {
  const [data, setData] = useState<BrandData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const q = new URLSearchParams({ category, limit: "200" });
    if (store && store !== "all") q.set("store", store);
    fetch(`/api/products?${q}`)
      .then((r) => r.json())
      .then((products: any[]) => {
        if (!Array.isArray(products)) return;

        const acc: Record<string, { sum: number; count: number; store: string }> = {};
        for (const p of products) {
          const price = p.latest_price?.current_price;
          if (!price || !p.brand) continue;
          const key = `${p.brand}||${p.stores?.name}`;
          if (!acc[key]) acc[key] = { sum: 0, count: 0, store: p.stores?.name ?? "" };
          acc[key].sum += Number(price);
          acc[key].count += 1;
        }

        const rows: BrandData[] = Object.entries(acc)
          .map(([key, v]) => ({
            brand: key.split("||")[0],
            avg_price: Math.round((v.sum / v.count) * 100) / 100,
            count: v.count,
            store: v.store,
          }))
          .filter((r) => r.count >= 2)
          .sort((a, b) => b.avg_price - a.avg_price)
          .slice(0, 15);

        setData(rows);
      })
      .finally(() => setLoading(false));
  }, [store, category]);

  return (
    <div className="bg-surface rounded-lg border border-slate-200">
      <div className="px-4 py-3 border-b border-slate-200">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-600">
          Brand Avg Price{" "}
          <span className="text-slate-400 font-normal normal-case ml-1">top 15</span>
        </h2>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="h-48 rounded bg-slate-100 animate-pulse" />
        ) : data.length === 0 ? (
          <p className="text-xs text-slate-400 py-12 text-center">No data available</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(0,0,0,0.06)"
                horizontal={false}
              />
              <XAxis
                type="number"
                tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`}
                tick={{ fill: "rgba(100,116,139,1)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="brand"
                width={90}
                tick={{ fill: "rgba(71,85,105,1)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
              <Bar dataKey="avg_price" radius={[0, 3, 3, 0]}>
                {data.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={STORE_COLORS[entry.store] ?? STORE_COLORS.default}
                    opacity={0.85}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
