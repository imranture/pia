"use client";

import { useEffect, useState } from "react";

const CATEGORIES = [
  { key: "men_shirts",    label: "Shirts (M)" },
  { key: "men_pants",     label: "Pants (M)" },
  { key: "men_tshirts",   label: "T-Shirts (M)" },
  { key: "women_dresses", label: "Dresses" },
  { key: "women_skirts",  label: "Skirts" },
  { key: "women_pants",   label: "Pants (W)" },
  { key: "women_tshirts", label: "T-Shirts (W)" },
];

const STORE_COLORS: Record<string, string> = {
  Koton: "#000000",
  DeFacto: "#259400",
  "LC Waikiki": "#1f4ab7",
};

const STORE_ORDER = ["Koton", "DeFacto", "LC Waikiki"];

export default function CategoryCoverage({ activeCategory }: { activeCategory: string }) {
  const [matrix, setMatrix] = useState<Record<string, Record<string, number>>>({});
  const [stores, setStores] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setLoading(true);
    fetch("/api/category-counts", { cache: "no-store" })
      .then((r) => r.json())
      .then((m: Record<string, Record<string, number>>) => {
        setMatrix(m);
        setStores(STORE_ORDER.filter((s) => s in m));
      })
      .finally(() => setLoading(false));
  }, [tick]);

  const maxCount = Math.max(
    1,
    ...Object.values(matrix).flatMap((cats) => Object.values(cats))
  );

  return (
    <div className="bg-surface rounded-lg border border-slate-200">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-600">
          Category Coverage{" "}
          <span className="text-slate-400 font-normal normal-case ml-1">products per store</span>
        </h2>
        <button
          onClick={() => setTick((t) => t + 1)}
          disabled={loading}
          className="text-[10px] text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-40"
          title="Refresh"
        >
          ↺
        </button>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="h-48 rounded bg-slate-100 animate-pulse" />
        ) : stores.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">No data available</p>
        ) : (
          <table className="w-full text-[11px]">
            <thead>
              <tr>
                <th className="text-left pb-3 pr-3 text-slate-400 font-medium" />
                {stores.map((s) => (
                  <th
                    key={s}
                    className="pb-3 px-1 font-semibold text-center whitespace-nowrap"
                    style={{ color: STORE_COLORS[s] ?? "#059669" }}
                  >
                    {s === "LC Waikiki" ? "LCW" : s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CATEGORIES.map((cat) => (
                <tr
                  key={cat.key}
                  className={cat.key === activeCategory ? "bg-indigo-50" : ""}
                >
                  <td className={`py-1.5 pr-3 whitespace-nowrap rounded-l ${cat.key === activeCategory ? "text-indigo-600 font-semibold" : "text-slate-500"}`}>
                    {cat.label}
                  </td>
                  {stores.map((s) => {
                    const count = matrix[s]?.[cat.key] ?? 0;
                    const intensity = count > 0 ? 0.12 + (count / maxCount) * 0.5 : 0;
                    const hex = STORE_COLORS[s] ?? "#059669";
                    const bgAlpha = Math.round(intensity * 255).toString(16).padStart(2, "0");
                    return (
                      <td key={s} className="py-1.5 px-1 text-center rounded">
                        {count > 0 ? (
                          <span
                            className="inline-block rounded px-2 py-0.5 tabular-nums font-semibold min-w-[2rem]"
                            style={{
                              backgroundColor: hex + bgAlpha,
                              color: intensity > 0.38 ? "#fff" : hex,
                            }}
                          >
                            {count}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
