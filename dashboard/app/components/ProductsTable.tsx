"use client";

import { useEffect, useState } from "react";
import * as XLSX from "xlsx";

interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  url: string;
  image_url: string;
  stores: { name: string } | null;
  latest_price: {
    current_price: number;
    original_price: number | null;
    discount_pct: number | null;
    in_stock: boolean;
  } | null;
  // Set when the product wasn't seen in the last 30 days
  last_known_price?: { current_price: number; scraped_at: string } | null;
}

type SortKey = "name" | "brand" | "store" | "price" | "discount";
type SortDir = "asc" | "desc";

interface Props {
  store: string;
  category: string;
  products: any[];
  loading: boolean;
  onSelectProduct: (id: string) => void;
  selectedProduct: string | null;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}

function formatTL(n: number) {
  return n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₺";
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return (
    <span className={`ml-1 text-[10px] ${active ? "text-slate-600" : "text-slate-300"}`}>
      {active ? (dir === "asc" ? "↑" : "↓") : "↕"}
    </span>
  );
}

export default function ProductsTable({ store, category, products, loading, onSelectProduct, selectedProduct }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("discount");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const PAGE_SIZE = 30;

  useEffect(() => {
    setPage(1);
    setShowAll(false);
  }, [category, store, query]);

  const q = query.trim().toLocaleLowerCase("tr-TR");
  const filtered: Product[] = ((store && store !== "all"
    ? products.filter((p: any) => p.stores?.name?.toLowerCase() === store.toLowerCase())
    : products) as Product[]).filter(
    (p) => !q || `${p.name ?? ""} ${p.brand ?? ""}`.toLocaleLowerCase("tr-TR").includes(q)
  );

  function exportExcel() {
    const rows = sorted.map((p) => ({
      Name: p.name,
      Store: p.stores?.name ?? p.brand,
      Category: p.category,
      "Price (₺)": p.latest_price?.current_price ?? p.last_known_price?.current_price ?? "",
      "Price Date": p.last_known_price ? formatDate(p.last_known_price.scraped_at) : "",
      "Original Price (₺)": p.latest_price?.original_price ?? "",
      "Discount (%)": p.latest_price?.discount_pct != null ? Math.round(p.latest_price.discount_pct) : "",
      "In Stock": p.latest_price?.in_stock ? "Yes" : "No",
      URL: p.url,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, `pia-${category}-${store === "all" ? "all-stores" : store}.xlsx`);
  }

  function handleSort(key: SortKey) {
    setPage(1);
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const sorted = [...filtered].sort((a, b) => {
    let av: string | number = 0;
    let bv: string | number = 0;
    if (sortKey === "name") { av = a.name; bv = b.name; }
    else if (sortKey === "brand") { av = a.brand; bv = b.brand; }
    else if (sortKey === "store") { av = a.stores?.name ?? ""; bv = b.stores?.name ?? ""; }
    else if (sortKey === "price") { av = a.latest_price?.current_price ?? a.last_known_price?.current_price ?? Infinity; bv = b.latest_price?.current_price ?? b.last_known_price?.current_price ?? Infinity; }
    else if (sortKey === "discount") { av = a.latest_price?.discount_pct ?? -1; bv = b.latest_price?.discount_pct ?? -1; }
    const cmp = typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number);
    return sortDir === "asc" ? cmp : -cmp;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paginated = showAll ? sorted : sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function ThCell({ label, col }: { label: string; col: SortKey }) {
    return (
      <th
        className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-400 cursor-pointer select-none hover:text-slate-600 transition-colors whitespace-nowrap"
        onClick={() => handleSort(col)}
      >
        {label}
        <SortIcon active={sortKey === col} dir={sortDir} />
      </th>
    );
  }

  return (
    <div className="bg-surface rounded-lg border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-slate-600">
          Products{" "}
          {!loading && (
            <span className="text-slate-400 font-normal normal-case ml-1">
              {filtered.length} tracked
            </span>
          )}
        </h2>
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products…"
            className="w-40 px-3 py-1.5 text-xs rounded border border-slate-300 text-slate-700 bg-white hover:border-slate-400 focus:outline-none focus:border-slate-400 transition-all"
          />
          {(sortKey !== "discount" || sortDir !== "desc") && (
            <button
              onClick={() => { setSortKey("discount"); setSortDir("desc"); setPage(1); }}
              className="text-[10px] text-slate-400 hover:text-slate-600 transition-colors border border-slate-200 rounded px-2 py-1 hover:border-slate-300"
            >
              ↺ Reset sort
            </button>
          )}
          {selectedProduct && (
            <button
              onClick={() => onSelectProduct("")}
              className="text-[10px] text-slate-400 hover:text-slate-600 transition-colors"
            >
              ✕ clear selection
            </button>
          )}
          {!loading && filtered.length > 0 && (
            <button
              onClick={exportExcel}
              className="text-[10px] text-slate-500 hover:text-slate-700 transition-colors border border-slate-200 rounded px-2 py-1 hover:border-slate-300"
            >
              ↓ Download
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-10 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-slate-400 py-10 text-center">
            {q ? `No products match "${query.trim()}".` : "No products yet — run the scraper first."}
          </p>
        ) : (
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 w-10" />
                <ThCell label="Name" col="name" />
                <ThCell label="Store" col="store" />
                <ThCell label="Price" col="price" />
                <ThCell label="Discount" col="discount" />
                <th className="w-6" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map((p) => {
                const isSelected = p.id === selectedProduct;
                const price = p.latest_price?.current_price;
                const lastKnown = p.last_known_price;
                const origPrice = p.latest_price?.original_price;
                const disc = p.latest_price?.discount_pct;
                return (
                  <tr
                    key={p.id}
                    onClick={() => onSelectProduct(p.id)}
                    className={`cursor-pointer transition-colors group ${
                      isSelected
                        ? "bg-accent/5 border-l-2 border-l-accent/50"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="pl-3 py-2">
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          referrerPolicy="no-referrer"
                          alt=""
                          className="w-8 h-8 object-cover rounded bg-slate-100"
                          onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
                        />
                      ) : (
                        <div className="w-8 h-8 rounded bg-slate-100" />
                      )}
                    </td>
                    <td className="px-3 py-2 max-w-[220px]">
                      <p className="truncate text-slate-700 font-medium">{p.name}</p>
                    </td>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{p.stores?.name ?? p.brand}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {price != null ? (
                        <div>
                          <span className="font-semibold text-slate-900 tabular-nums">{formatTL(price)}</span>
                          {origPrice && origPrice > price && (
                            <span className="ml-1.5 text-slate-400 line-through tabular-nums text-[10px]">
                              {formatTL(origPrice)}
                            </span>
                          )}
                        </div>
                      ) : lastKnown ? (
                        <div title="Not seen on the store in the last 30 days">
                          <span className="text-slate-400 tabular-nums">{formatTL(lastKnown.current_price)}</span>
                          <span className="block text-[10px] text-slate-400">last seen {formatDate(lastKnown.scraped_at)}</span>
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {disc != null && disc > 0 ? (
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-accent/10 text-accent tabular-nums">
                          -{Math.round(disc)}%
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="pr-3 py-2 w-20">
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium border border-slate-200 text-slate-500 hover:border-accent hover:text-accent bg-white"
                      >
                        Open ↗
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {!loading && totalPages > 1 && (
        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">
              {showAll
                ? `All ${sorted.length} products`
                : `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, sorted.length)} of ${sorted.length}`}
            </span>
            <button
              onClick={() => { setShowAll((v) => !v); setPage(1); }}
              className="text-[11px] text-slate-400 hover:text-slate-600 underline underline-offset-2 transition-colors"
            >
              {showAll ? "Paginate" : "Show all"}
            </button>
          </div>
          {!showAll && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-2.5 py-1 text-[11px] rounded border border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                ← Prev
              </button>
              <span className="px-2 text-[11px] text-slate-500">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-2.5 py-1 text-[11px] rounded border border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                Next →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
