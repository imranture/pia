"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface Props {
  store: string;
  category: string;
  products: any[];
  loading: boolean;
}

const BUCKETS = [
  { label: "<300₺",     min: 0,    max: 300  },
  { label: "300–600₺",  min: 300,  max: 600  },
  { label: "600–1k₺",   min: 600,  max: 1000 },
  { label: "1k–1.5k₺",  min: 1000, max: 1500 },
  { label: "1.5k₺+",    min: 1500, max: Infinity },
];

const STORE_COLORS: Record<string, string> = {
  Koton: "#000",
  DeFacto: "#259400",
  "LC Waikiki": "#1f4ab7",
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded px-3 py-2 text-xs shadow-sm">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.fill }}>
          {p.name}: {p.value} products
        </p>
      ))}
    </div>
  );
};

export default function PriceSegments({ store, products, loading }: Props) {
  const displayProducts = store && store !== "all"
    ? products.filter((p: any) => p.stores?.name?.toLowerCase() === store.toLowerCase())
    : products;

  const storeNames = [...new Set(
    displayProducts.map((p: any) => p.stores?.name).filter(Boolean)
  )] as string[];

  const chartData = BUCKETS.map((bucket) => {
    const row: Record<string, any> = { bucket: bucket.label };
    for (const s of storeNames) {
      row[s] = displayProducts.filter((p: any) => {
        const price = p.latest_price?.current_price;
        return (
          p.stores?.name === s &&
          price != null &&
          price >= bucket.min &&
          price < bucket.max
        );
      }).length;
    }
    return row;
  });

  return (
    <div className="bg-surface rounded-lg border border-slate-200">
      <div className="px-4 py-3 border-b border-slate-200">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-600">
          Price Segments{" "}
          <span className="text-slate-400 font-normal normal-case ml-1">products per range</span>
        </h2>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="h-48 rounded bg-slate-100 animate-pulse" />
        ) : storeNames.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">No data available</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
              <XAxis
                dataKey="bucket"
                tick={{ fill: "rgba(100,116,139,1)", fontSize: 9 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "rgba(100,116,139,1)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={24}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
              <Legend
                iconType="circle"
                iconSize={6}
                wrapperStyle={{ fontSize: 10, paddingTop: 8 }}
              />
              {storeNames.map((s) => (
                <Bar
                  key={s}
                  dataKey={s}
                  fill={STORE_COLORS[s] ?? "#059669"}
                  radius={[2, 2, 0, 0]}
                  maxBarSize={20}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
