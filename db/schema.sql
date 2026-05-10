-- Stores: the e-commerce sites we scrape
CREATE TABLE stores (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  base_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Products: one row per unique product per store
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id INT REFERENCES stores(id),
  external_id TEXT NOT NULL,
  name TEXT NOT NULL,
  brand TEXT,
  category TEXT,
  url TEXT NOT NULL,
  image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  first_seen_at TIMESTAMPTZ DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(store_id, external_id)
);

-- Price history: one row per scrape per product (only when price changes)
CREATE TABLE price_history (
  id BIGSERIAL PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  scraped_at TIMESTAMPTZ DEFAULT NOW(),
  current_price NUMERIC(10, 2) NOT NULL,
  original_price NUMERIC(10, 2),
  discount_pct NUMERIC(5, 2),
  in_stock BOOLEAN DEFAULT TRUE
);

-- Scrape runs: metadata for each GitHub Actions run
CREATE TABLE scrape_runs (
  id BIGSERIAL PRIMARY KEY,
  started_at TIMESTAMPTZ NOT NULL,
  finished_at TIMESTAMPTZ,
  store_name TEXT NOT NULL,
  products_scraped INT DEFAULT 0,
  products_new INT DEFAULT 0,
  products_updated INT DEFAULT 0,
  status TEXT DEFAULT 'running',
  error_message TEXT
);

-- Indexes for dashboard query performance
CREATE INDEX idx_price_history_product_id ON price_history(product_id);
CREATE INDEX idx_price_history_scraped_at ON price_history(scraped_at DESC);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_brand ON products(brand);
CREATE INDEX idx_products_store_id ON products(store_id);

-- Seed stores
INSERT INTO stores (name, base_url) VALUES
  ('Trendyol', 'https://www.trendyol.com'),
  ('Hepsiburada', 'https://www.hepsiburada.com'),
  ('LC Waikiki', 'https://www.lcwaikiki.com');
