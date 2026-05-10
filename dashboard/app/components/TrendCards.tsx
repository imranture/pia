"use client";

import { useEffect, useState } from "react";

interface TrendItem {
  category: string;
  avg_7d: number;
  avg_30d: number;
  trend: "up" | "down" | "flat";
  trend_pct: number;
  sample_count: number;
}

const CATEGORY_LABELS: Record<string, string> = {
  men_shirts: "Men's Shirts",
};

function TrendArrow({ trend }: { trend: "up" | "down" | "flat" }) {
  if (trend === "up") return <span className="text-[#4488ff]">▲</span>;
  if (trend === "down") return <span className="text-[#ff4444]">▼</span>;
  return <span className="text-white/30">→</span>;
}

export default function TrendCards() {
  const [trends, setTrends] = useState<TrendItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/trends")
      .then((r) => r.json())
      .then((d) => setTrends(d.trends ?? []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex gap-3">
        {[1].map((i) => (
          <div key={i} className="flex-1 h-20 rounded-lg bg-surface animate-pulse border border-white/5" />
        ))}
      </div>
    );
  }

  if (!trends.length) {
    return (
      <div className="flex gap-3">
        <div className="flex-1 min-w-[160px] bg-surface rounded-lg border border-white/8 px-4 py-3">
          <p className="text-[10px] uppercase tracking-widest text-white/25 mb-1">Trend Data</p>
          <p className="text-xs text-white/20 leading-relaxed">
            Not enough history yet — accumulates over ~7 days.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      {trends.map((t) => (
        <div
          key={t.category}
          className="flex-1 min-w-[160px] bg-surface rounded-lg border border-white/8 px-4 py-3"
        >
          <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">
            {CATEGORY_LABELS[t.category] ?? t.category}
          </p>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-lg font-bold tabular-nums">
                {t.avg_7d.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}
                <span className="text-xs font-normal text-white/40 ml-0.5">₺</span>
              </p>
              <p className="text-[10px] text-white/30">7d avg</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold">
                <TrendArrow trend={t.trend} />
              </p>
              <p
                className={`text-xs font-semibold tabular-nums ${
                  t.trend === "down"
                    ? "text-[#ff4444]"
                    : t.trend === "up"
                    ? "text-[#4488ff]"
                    : "text-white/30"
                }`}
              >
                {t.trend_pct > 0 ? "+" : ""}
                {t.trend_pct}%
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
