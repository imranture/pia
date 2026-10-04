"use client";

import { useEffect, useState } from "react";
import CategoryCoverage from "./components/CategoryCoverage";
import DiscountCoverage from "./components/DiscountCoverage";
import PriceRange from "./components/PriceRange";
import PriceSegments from "./components/PriceSegments";
import FeaturedDeals from "./components/FeaturedDeals";
import FilterBar from "./components/FilterBar";
import PriceChart from "./components/PriceChart";
import ProductsTable from "./components/ProductsTable";
import StatsBar from "./components/StatsBar";
import TopMovers from "./components/TopMovers";

export default function Dashboard() {
  const [store, setStore] = useState("all");
  const [category, setCategory] = useState("men_shirts");
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [hasMovers, setHasMovers] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setStatusLabel(d.last_scraped_label));
  }, []);

  // Clear selected product when filters change so the chart doesn't stay stale
  useEffect(() => {
    setSelectedProduct(null);
  }, [store, category]);

  useEffect(() => {
    setAllProducts([]);
    setProductsLoading(true);
    fetch(`/api/products?category=${category}&limit=3000`)
      .then((r) => r.json())
      .then((d) => setAllProducts(Array.isArray(d) ? d : []))
      .finally(() => setProductsLoading(false));
  }, [category]);

  return (
    <main className="min-h-screen bg-bg text-slate-900">
      {/* ── Header ── */}
      <header className="sticky top-0 z-30 bg-slate-800 border-b border-slate-700">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <button
            onClick={() => { setStore("all"); setCategory("men_shirts"); setSelectedProduct(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            className="flex items-baseline gap-3 hover:opacity-80 transition-opacity shrink-0"
          >
            <span className="text-3xl font-black tracking-tight text-white">PIA</span>
            <span className="text-[13px] text-slate-400 font-normal hidden sm:block">Turkish Fashion Price Tracker</span>
          </button>
          <div className="flex items-center gap-4 shrink-0">
            <button
  onClick={() => setShowAbout(true)}
  className="bg-teal-200 text-teal text-sm font-medium hover:bg-teal-300 border border-slate-200 hover:border-slate-300 rounded px-3 py-1 transition-colors"
>
  About
</button>
          </div>
        </div>
      </header>

      {/* ── About modal ── */}
      {showAbout && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
          onClick={() => setShowAbout(false)}
        >
          <div
            className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-black text-slate-900">PIA</h2>
                <p className="text-xs text-slate-400 mt-0.5">Price Intelligence App · Turkish Fashion</p>
              </div>
              <button onClick={() => setShowAbout(false)} className="text-slate-300 hover:text-slate-500 transition-colors text-lg leading-none">✕</button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              PIA tracks product prices across Turkey's three largest fashion retailers —{" "}
              <span className="font-semibold text-slate-800">Koton</span>,{" "}
              <span className="font-semibold" style={{ color: "#259400" }}>DeFacto</span>, and{" "}
              <span className="font-semibold" style={{ color: "#1f4ab7" }}>LC Waikiki</span> — across 7 categories
              including men's and women's shirts, pants, t-shirts, dresses, and skirts.
              Prices are scraped weekly and stored historically so you can spot real discounts,
              not just store-reported ones.
            </p>

            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">How to use</h3>
              <ul className="text-sm text-slate-600 space-y-1.5">
                <li><span className="font-medium text-slate-700">Filter</span> — select a store and category at the top to narrow the view.</li>
                <li><span className="font-medium text-slate-700">Search</span> — use the search box in the products table header to find products by name or brand within the selected store and category.</li>
                <li><span className="font-medium text-slate-700">Products table</span> — browse all tracked products, sort by price or discount, open on the store site, or download as Excel.</li>
                <li><span className="font-medium text-slate-700">Price history</span> — click any product row to see its price trend over time.</li>
                <li><span className="font-medium text-slate-700">Best Deals</span> — products with a real price drop vs their 30-day high, shown at the top.</li>
                <li><span className="font-medium text-slate-700">Sidebar charts</span> — compare price ranges, price segments, discount rates, and category depth across stores.</li>
              </ul>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[10px] text-slate-400">© {new Date().getFullYear()} Imran Ture</span>
              <button
                onClick={() => setShowAbout(false)}
                className="text-xs font-medium text-accent hover:opacity-80 transition-opacity"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* ── KPI Stats ── */}
        <StatsBar category={category} store={store} products={allProducts} loading={productsLoading} />

        {/* ── Filters ── */}
        <FilterBar
          store={store}
          setStore={setStore}
          category={category}
          setCategory={setCategory}
        />

        {/* ── Featured Deals ── */}
        <FeaturedDeals
          category={category}
          store={store}
          products={allProducts}
          onSelectProduct={(id) => setSelectedProduct(id)}
        />

        {/* ── Price Chart (full-width, only when a product is selected) ── */}
        {selectedProduct && (
          <div>
            <PriceChart productId={selectedProduct} onClose={() => setSelectedProduct(null)} />
          </div>
        )}

        {/* ── Main grid: Products table + Sidebar ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-5 items-start">
          <ProductsTable
            store={store}
            category={category}
            products={allProducts}
            loading={productsLoading}
            onSelectProduct={(id) => setSelectedProduct(id || null)}
            selectedProduct={selectedProduct}
          />

          <div className="space-y-5">
            <PriceRange store={store} category={category} products={allProducts} loading={productsLoading} />
            <PriceSegments store={store} category={category} products={allProducts} loading={productsLoading} />
            <DiscountCoverage store={store} category={category} products={allProducts} loading={productsLoading} />
            <CategoryCoverage activeCategory={category} />
          </div>
        </div>

        {/* ── Top Movers (full-width, only shown when data exists) ── */}
        <div className={hasMovers ? "block" : "hidden"}>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              Price Movers
            </h2>
            <div className="h-px flex-1 bg-slate-200" />
          </div>
          <TopMovers
            store={store}
            category={category}
            onSelectProduct={(id) => setSelectedProduct(id)}
            onHasData={setHasMovers}
          />
        </div>

        {/* Hidden TopMovers just to fire the onHasData callback when movers are absent */}
        {!hasMovers && (
          <div className="hidden">
            <TopMovers
              store={store}
              category={category}
              onSelectProduct={() => {}}
              onHasData={setHasMovers}
            />
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-200 mt-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
          <span>PIA — Price Intelligence App · Next.js + Supabase + Playwright</span>
          <span className="text-slate-300">
            Prices are collected once a week
            {statusLabel && <span> · last scraped {statusLabel}</span>}
          </span>
          <span>© {new Date().getFullYear()} Imran Ture</span>
        </div>
      </footer>
    </main>
  );
}
