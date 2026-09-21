"use client";

import { useEffect, useState } from "react";

interface Mover {
  product_id: string;
  name: string;
  brand: string;
  store: string;
  image_url: string;
  url: string;
  old_price: number;
  new_price: number;
  delta_pct: number;
}

interface Props {
  store: string;
  category: string;
  onSelectProduct: (id: string) => void;
  onHasData?: (has: boolean) => void;
}

function formatTL(n: number) {
  return n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";
}

function MoverRow({
  mover,
  onSelect,
  isSelected,
}: {
  mover: Mover;
  onSelect: () => void;
  isSelected: boolean;
}) {
  const isDown = mover.delta_pct < 0;
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left px-3 py-2.5 rounded transition-all border ${
        isSelected
          ? "border-accent/50 bg-accent/5"
          : "border-transparent hover:border-slate-200 hover:bg-slate-50"
      }`}
    >
      <div className="flex items-start gap-2.5">
        {mover.image_url ? (
          <img
            src={mover.image_url}
            referrerPolicy="no-referrer"
            alt={mover.name}
            className="w-10 h-10 object-cover rounded shrink-0 bg-slate-100"
            onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
          />
        ) : (
          <div className="w-10 h-10 rounded bg-slate-100 shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs text-slate-400 font-medium truncate">{mover.brand}</p>
          <p className="text-sm font-medium leading-tight truncate text-slate-800">{mover.name}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-slate-400 line-through">{formatTL(mover.old_price)}</span>
            <span className="text-sm font-bold text-slate-900">{formatTL(mover.new_price)}</span>
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-1">
          <span
            className={`text-sm font-bold tabular-nums ${
              isDown ? "text-drop" : "text-rise"
            }`}
          >
            {isDown ? "▼" : "▲"} {Math.abs(mover.delta_pct).toFixed(1)}%
          </span>
          <span className="text-[10px] text-slate-400">{mover.store}</span>
        </div>
      </div>
    </button>
  );
}

export default function TopMovers({ store, category, onSelectProduct, onHasData }: Props) {
  const [drops, setDrops] = useState<Mover[]>([]);
  const [rises, setRises] = useState<Mover[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch("/api/movers?hours=168&limit=8")
      .then((r) => r.json())
      .then((d) => {
        const filterStore = (arr: Mover[]) =>
          store && store !== "all"
            ? arr.filter((m) => m.store.toLowerCase() === store.toLowerCase())
            : arr;
        const filteredDrops = filterStore(d.drops ?? []);
        const filteredRises = filterStore(d.rises ?? []);
        setDrops(filteredDrops);
        setRises(filteredRises);
        onHasData?.(filteredDrops.length + filteredRises.length > 0);
      })
      .finally(() => setLoading(false));
  }, [store, category]);

  const handleSelect = (id: string) => {
    setSelected(id);
    onSelectProduct(id);
  };

  return (
    <div className="bg-surface rounded-lg border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-600">
          Top Movers <span className="text-slate-400 font-normal normal-case ml-1">7d</span>
        </h2>
      </div>

      {loading ? (
        <div className="p-4 space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 rounded bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : drops.length === 0 && rises.length === 0 ? (
        <div className="px-4 py-8 text-center">
          <p className="text-xs text-slate-400 leading-relaxed">
            No price changes yet.
          </p>
          <p className="text-[10px] text-slate-300 mt-1 leading-relaxed">
            Movers appear after the scraper has run at least twice for the same products.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {/* Drops */}
          <div className="p-2">
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-drop/70">
              Biggest Drops
            </p>
            {drops.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400">No drops detected</p>
            ) : (
              drops.map((m) => (
                <MoverRow
                  key={m.product_id}
                  mover={m}
                  onSelect={() => handleSelect(m.product_id)}
                  isSelected={selected === m.product_id}
                />
              ))
            )}
          </div>

          {/* Rises */}
          <div className="p-2">
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-rise/70">
              Biggest Rises
            </p>
            {rises.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400">No rises detected</p>
            ) : (
              rises.map((m) => (
                <MoverRow
                  key={m.product_id}
                  mover={m}
                  onSelect={() => handleSelect(m.product_id)}
                  isSelected={selected === m.product_id}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
