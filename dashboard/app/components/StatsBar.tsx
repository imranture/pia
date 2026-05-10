"use client";

interface Props {
  category: string;
  store: string;
  products: any[];
  loading: boolean;
}

interface Stat {
  label: string;
  value: string;
  sub?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  men_shirts:    "👔 Men's Shirts",
  men_pants:     "👖 Men's Pants",
  men_tshirts:   "👕 Men's T-Shirts",
  women_dresses: "👗 Women's Dresses",
  women_skirts:  "🩱 Women's Skirts",
  women_pants:   "👖 Women's Pants",
  women_tshirts: "👚 Women's T-Shirts",
};

export default function StatsBar({ category, store, products, loading }: Props) {
  const filtered = store && store !== "all"
    ? products.filter((p: any) => p.stores?.name?.toLowerCase() === store.toLowerCase())
    : products;

  const withPrice = filtered.filter((p: any) => p.latest_price?.current_price != null);
  const withDiscount = withPrice.filter((p: any) => (p.latest_price?.discount_pct ?? 0) > 0);
  const avgPrice = withPrice.length
    ? withPrice.reduce((s: number, p: any) => s + Number(p.latest_price.current_price), 0) / withPrice.length
    : 0;
  const avgDiscount = withDiscount.length
    ? withDiscount.reduce((s: number, p: any) => s + Number(p.latest_price.discount_pct), 0) / withDiscount.length
    : 0;
  const storeCount = new Set(filtered.map((p: any) => p.stores?.name).filter(Boolean)).size;

  const placeholders: Stat[] = [
    { label: "Products Tracked", value: "—" },
    { label: "Avg Price", value: "—" },
    { label: "On Sale", value: "—" },
    { label: "Category", value: "—" },
  ];

  const stats: Stat[] = loading ? [] : [
    {
      label: "Products Tracked",
      value: filtered.length.toString(),
      sub: `across ${storeCount} store${storeCount !== 1 ? "s" : ""}`,
    },
    {
      label: "Avg Price",
      value: avgPrice > 0
        ? avgPrice.toLocaleString("tr-TR", { maximumFractionDigits: 0 }) + " ₺"
        : "—",
      sub: "current avg",
    },
    {
      label: "On Sale",
      value: withDiscount.length > 0 ? withDiscount.length.toString() : "—",
      sub: withDiscount.length > 0
        ? `avg ${Math.round(avgDiscount)}% off`
        : "no discounts",
    },
    {
      label: "Category",
      value: CATEGORY_LABELS[category] ?? category,
      sub: "",
    },
  ];

  const items = loading ? placeholders : stats;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {items.map((s) => (
        <div
          key={s.label}
          className="bg-surface rounded-lg border border-slate-200 px-4 py-3"
        >
          <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">{s.label}</p>
          <p className="text-2xl font-bold tabular-nums text-slate-900 leading-none">{s.value}</p>
          {s.sub && <p className="text-[11px] text-slate-400 mt-1">{s.sub}</p>}
        </div>
      ))}
    </div>
  );
}
