"use client";

interface Product {
  id: string;
  name: string;
  brand: string;
  stores: { name: string } | null;
  image_url: string;
  url: string;
  latest_price: {
    current_price: number;
    original_price: number | null;
    discount_pct: number | null;
  } | null;
}

interface Props {
  category: string;
  store: string;
  products: any[];
  onSelectProduct: (id: string) => void;
}

function formatTL(n: number) {
  return n.toLocaleString("tr-TR", { maximumFractionDigits: 2 }) + " ₺";
}

export default function FeaturedDeals({ store, products, onSelectProduct }: Props) {
  const filtered = store && store !== "all"
    ? products.filter((p: any) => p.stores?.name?.toLowerCase() === store.toLowerCase())
    : products;

  const deals: Product[] = filtered
    .filter((p: any) => (p.latest_price?.discount_pct ?? 0) > 0)
    .sort((a: any, b: any) => (b.latest_price?.discount_pct ?? 0) - (a.latest_price?.discount_pct ?? 0))
    .slice(0, 5);

  if (deals.length === 0) return null;

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
          Best Deals Right Now
        </h2>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
        {deals.map((p) => {
          const price = p.latest_price!.current_price;
          const orig = p.latest_price!.original_price;
          const disc = p.latest_price!.discount_pct!;
          return (
            <button
              key={p.id}
              onClick={() => onSelectProduct(p.id)}
              className="flex-shrink-0 w-48 bg-surface border border-slate-200 rounded-lg p-3 text-left hover:border-accent/40 hover:bg-surface2 transition-all group"
            >
              <div className="flex items-start gap-2.5 mb-2.5">
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    referrerPolicy="no-referrer"
                    alt=""
                    className="w-12 h-12 object-cover rounded bg-slate-100 shrink-0"
                    onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
                  />
                ) : (
                  <div className="w-12 h-12 rounded bg-slate-100 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-400">{p.stores?.name ?? p.brand}</p>
                  <p className="text-xs font-medium text-slate-700 leading-tight line-clamp-2 mt-0.5">
                    {p.name}
                  </p>
                </div>
              </div>

              <div className="flex items-end justify-between">
                <div>
                  <p className="text-base font-bold text-slate-900 tabular-nums leading-none">
                    {formatTL(price)}
                  </p>
                  {orig && (
                    <p className="text-[10px] text-slate-400 line-through tabular-nums mt-0.5">
                      {formatTL(orig)}
                    </p>
                  )}
                </div>
                <span className="text-sm font-bold text-accent bg-accent/10 px-2 py-0.5 rounded">
                  -{Math.round(disc)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
