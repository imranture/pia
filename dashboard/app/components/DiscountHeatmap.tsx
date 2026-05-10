"use client";

import { useEffect, useState } from "react";

interface HeatmapData {
  brands: string[];
  stores: string[];
  matrix: { brand: string; values: (number | null)[] }[];
}

interface Props {
  category: string;
}

function discountColor(pct: number | null): string {
  if (pct === null) return "rgba(0,0,0,0.03)";
  const intensity = Math.min(pct / 60, 1);
  const alpha = 0.08 + intensity * 0.6;
  const r = Math.round(0 + intensity * 0);
  const g = Math.round(77 + intensity * (255 - 77));
  const b = Math.round(58 + intensity * (136 - 58));
  return `rgba(${r}, ${g}, ${b}, ${alpha + 0.1})`;
}

function discountTextColor(pct: number | null): string {
  if (pct === null) return "rgba(0,0,0,0.2)";
  return pct > 40 ? "#059669" : pct > 20 ? "rgba(0,0,0,0.65)" : "rgba(0,0,0,0.4)";
}

export default function DiscountHeatmap({ category }: Props) {
  const [data, setData] = useState<HeatmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tooltip, setTooltip] = useState<{
    brand: string;
    store: string;
    pct: number;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/heatmap?category=${encodeURIComponent(category)}`)
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, [category]);

  return (
    <div className="bg-surface rounded-lg border border-slate-200">
      <div className="px-4 py-3 border-b border-slate-200">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-600">
          Discount Heatmap{" "}
          <span className="text-slate-400 font-normal normal-case ml-1">
            brand × store, avg %
          </span>
        </h2>
      </div>

      <div className="p-4 overflow-x-auto">
        {loading ? (
          <div className="h-40 rounded bg-slate-100 animate-pulse" />
        ) : !data || data.brands.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">
            No discount data yet — run a scrape first.
          </p>
        ) : (
          <div className="relative">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr>
                  <th className="text-left pb-2 pr-3 text-slate-400 font-medium w-32 min-w-[8rem]">
                    Brand
                  </th>
                  {data.stores.map((s) => (
                    <th key={s} className="pb-2 px-1 text-slate-400 font-medium text-center">
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.matrix.map((row) => (
                  <tr key={row.brand}>
                    <td className="py-0.5 pr-3 text-slate-600 font-medium truncate max-w-[8rem]">
                      {row.brand || "Unknown"}
                    </td>
                    {row.values.map((val, si) => (
                      <td
                        key={si}
                        className="py-0.5 px-1 text-center"
                        onMouseEnter={(e) =>
                          val !== null &&
                          setTooltip({
                            brand: row.brand,
                            store: data.stores[si],
                            pct: val,
                            x: e.clientX,
                            y: e.clientY,
                          })
                        }
                        onMouseLeave={() => setTooltip(null)}
                      >
                        <div
                          className="rounded text-[11px] font-semibold tabular-nums py-1 px-2 transition-all cursor-default"
                          style={{
                            backgroundColor: discountColor(val),
                            color: discountTextColor(val),
                          }}
                        >
                          {val !== null ? `${val}%` : "—"}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Scale legend */}
            <div className="mt-4 flex items-center gap-2">
              <span className="text-[10px] text-slate-400">0%</span>
              <div className="h-2 flex-1 rounded overflow-hidden">
                <div
                  className="h-full w-full"
                  style={{
                    background:
                      "linear-gradient(to right, rgba(0,77,58,0.15), rgba(0,200,100,0.4), #059669)",
                  }}
                />
              </div>
              <span className="text-[10px] text-slate-400">60%+</span>
            </div>
          </div>
        )}
      </div>

      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs shadow-lg"
          style={{ left: tooltip.x + 12, top: tooltip.y - 8 }}
        >
          <span className="text-slate-500">{tooltip.brand}</span>
          <span className="text-slate-300 mx-1">·</span>
          <span className="text-slate-700">{tooltip.store}</span>
          <span className="ml-2 font-bold text-accent">{tooltip.pct}%</span>
        </div>
      )}
    </div>
  );
}
