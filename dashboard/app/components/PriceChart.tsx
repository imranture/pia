"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface HistoryPoint {
  id: number;
  scraped_at: string;
  current_price: number;
  original_price: number | null;
  discount_pct: number | null;
  in_stock: boolean;
}

interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  url: string;
  stores: { name: string };
}

interface Props {
  productId: string;
  onClose?: () => void;
}

const DAYS_OPTIONS = [7, 14, 30, 60, 90, 365];

function fmt(n: number) {
  return n.toLocaleString("tr-TR", { minimumFractionDigits: 2 }) + " ₺";
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-md px-3 py-2 text-xs shadow-sm">
      <p className="text-slate-400 mb-1">
        {new Date(label).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}
      </p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-semibold">
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  );
};

export default function PriceChart({ productId, onClose }: Props) {
  const [product, setProduct] = useState<Product | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    fetch(`/api/history/${productId}?days=${days}`)
      .then((r) => r.json())
      .then((d) => {
        setProduct(d.product);
        setHistory(d.history ?? []);
      })
      .finally(() => setLoading(false));
  }, [productId, days]);

  const chartData = history.map((h) => ({
    date: h.scraped_at,
    current: Number(h.current_price),
    original: h.original_price ? Number(h.original_price) : undefined,
  }));

  const hasOriginal = chartData.some((d) => d.original !== undefined);

  const minPrice = chartData.length
    ? Math.floor(Math.min(...chartData.map((d) => d.current)) * 0.95)
    : 0;
  const maxPrice = chartData.length
    ? Math.ceil(Math.max(...chartData.map((d) => d.original ?? d.current)) * 1.05)
    : 100;

  if (!productId) return null;

  return (
    <div className="bg-surface rounded-lg border border-slate-200">
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {product ? (
            <>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest">
                {product.stores?.name && product.stores.name !== product.brand
                  ? `${product.brand} · ${product.stores.name}`
                  : product.stores?.name ?? product.brand}
              </p>
              <h3 className="text-sm font-semibold text-slate-800 leading-tight truncate max-w-xs">
                {product.name}
              </h3>
            </>
          ) : (
            <div className="h-8 w-48 rounded bg-slate-100 animate-pulse" />
          )}
        </div>
        <div className="flex gap-1 shrink-0">
          {DAYS_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-2 py-1 text-[10px] rounded border transition-all ${
                days === d
                  ? "border-accent/60 text-accent bg-accent/8"
                  : "border-slate-200 text-slate-400 hover:border-slate-300"
              }`}
            >
              {d}d
            </button>
          ))}
          {product && (
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 px-2 py-1 text-[10px] rounded border border-slate-200 text-slate-400 hover:text-slate-600 hover:border-slate-300 transition-all"
            >
              ↗
            </a>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="ml-1 px-2 py-1 text-[10px] rounded border border-slate-200 text-slate-400 hover:text-slate-600 hover:border-slate-300 transition-all"
              aria-label="Close price chart"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="h-52 rounded bg-slate-100 animate-pulse" />
        ) : chartData.length === 0 ? (
          <div className="h-52 flex items-center justify-center">
            <p className="text-xs text-slate-400">No price history in this window</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
              <XAxis
                dataKey="date"
                tickFormatter={(v) =>
                  new Date(v).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })
                }
                tick={{ fill: "rgba(100,116,139,1)", fontSize: 10 }}
                axisLine={{ stroke: "rgba(0,0,0,0.08)" }}
                tickLine={false}
              />
              <YAxis
                domain={[minPrice, maxPrice]}
                tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`}
                tick={{ fill: "rgba(100,116,139,1)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip content={<CustomTooltip />} />
              {hasOriginal && (
                <Line
                  type="stepAfter"
                  dataKey="original"
                  name="Original"
                  stroke="rgba(100,116,139,0.4)"
                  strokeWidth={1.5}
                  strokeDasharray="5 3"
                  dot={false}
                  connectNulls
                />
              )}
              <Line
                type="stepAfter"
                dataKey="current"
                name="Current"
                stroke="#059669"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: "#059669" }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
