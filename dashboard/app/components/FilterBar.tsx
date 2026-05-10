"use client";

const STORES = ["all", "Koton", "DeFacto", "LC Waikiki"] as const;

const STORE_COLORS: Record<string, string> = {
  Koton: "#000",
  DeFacto: "#259400",
  "LC Waikiki": "#1f4ab7",
};
const CATEGORIES = [
  { value: "men_shirts",    label: "👔 Men's Shirts" },
  { value: "men_pants",     label: "👖 Men's Pants" },
  { value: "men_tshirts",   label: "👕 Men's T-Shirts" },
  { value: "women_dresses", label: "👗 Women's Dresses" },
  { value: "women_skirts",  label: "🩱 Women's Skirts" },
  { value: "women_pants",   label: "👖 Women's Pants" },
  { value: "women_tshirts", label: "👚 Women's T-Shirts" },
] as const;

interface Props {
  store: string;
  setStore: (s: string) => void;
  category: string;
  setCategory: (c: string) => void;
}

export default function FilterBar({ store, setStore, category, setCategory }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1">
        {STORES.map((s) => {
          const color = STORE_COLORS[s];
          const isActive = store === s;
          return (
            <button
              key={s}
              onClick={() => setStore(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded border transition-all ${
                isActive ? "text-white" : "bg-white border-slate-300 text-slate-500 hover:border-slate-400 hover:text-slate-700"
              }`}
              style={isActive ? { backgroundColor: color ?? "#6c7c7c", borderColor: color ?? "#6c7c7c" } : undefined}
            >
              {s === "all" ? "All Stores" : s}
            </button>
          );
        })}
      </div>

      <div className="h-4 w-px bg-slate-200 hidden sm:block" />

      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="px-3 py-1.5 text-xs font-medium rounded border border-slate-300 text-slate-700 bg-white hover:border-slate-400 focus:outline-none focus:border-slate-400 transition-all cursor-pointer"
      >
        {CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
    </div>
  );
}
