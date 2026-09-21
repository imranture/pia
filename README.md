# PIA — Price Intelligence App

Price tracker for Turkish fashion e-commerce: **Koton**, **DeFacto**, and **LC Waikiki**. Detects real discounts (vs. 30-day price high), tracks price history, and surfaces trends on a polished dashboard.

## Stack

| Layer | Tool |
|-------|------|
| Scraper | Python + Playwright |
| Scheduler | GitHub Actions (weekly cron) |
| Database | Supabase (PostgreSQL) |
| Analysis | Python scripts |
| Frontend | Next.js 14 + Tailwind CSS |
| Hosting | Vercel |

**Cost: $0/month** — everything runs on free tiers.

---

## Categories tracked

- 👔 Men's Shirts
- 👖 Men's Pants
- 👕 Men's T-Shirts
- 👗 Women's Dresses
- 🩱 Women's Skirts
- 👖 Women's Pants
- 👚 Women's T-Shirts

---

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Open the SQL editor and run `db/schema.sql` (creates tables + seeds stores)
3. In **Settings → API**, copy your **Project URL**, **anon key**, and **service role key**
4. Enable Row Level Security — anon role gets SELECT-only on all tables; service role is used by the scraper

### 2. Environment variables

```bash
# Project root — used by the scraper
cp .env.example .env
# Fill in SUPABASE_URL and SUPABASE_KEY (service role key)

# Dashboard
cp dashboard/.env.local.example dashboard/.env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### 3. Python scraper

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
playwright install chromium

# Scrape everything
python -m scraper.run

# Scrape a single store or category
python -m scraper.run koton
python -m scraper.run men_pants
python -m scraper.run defacto women_dresses

# Run analysis
python -m analysis.run_all
```

### 4. Dashboard

```bash
cd dashboard
npm install
npm run dev        # http://localhost:3000
```

### 5. GitHub Actions

Add these secrets in **Settings → Secrets → Actions**:
- `SUPABASE_URL`
- `SUPABASE_KEY` — use the **service role** key (scraper writes to the DB)

The scraper runs automatically at **02:00 UTC (05:00 Istanbul)** every day.
Trigger manually from the **Actions** tab via `workflow_dispatch`.

### 6. Vercel deployment

1. Import the repo and set **Root Directory** to `dashboard`
2. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Deploy — Vercel auto-deploys on every push to `main`

---

## Project structure

```
pia/
├── scraper/           # Playwright scrapers (Koton, DeFacto, LC Waikiki)
├── analysis/          # Price delta, discount detection, trend aggregation
├── db/                # Supabase client + schema
├── dashboard/         # Next.js 14 app
│   └── app/
│       ├── api/       # Route handlers (products, history, status, …)
│       └── components/# UI components
├── .github/workflows/ # Weekly cron job
└── requirements.txt
```

---

## Dashboard features

| Component | Description |
|---|---|
| **Stats Bar** | Products tracked, avg price, on-sale count, active category |
| **Featured Deals** | Top 5 products with the deepest real discount right now |
| **Products Table** | Sortable, paginated table with price history on click; Excel export |
| **Price History Chart** | Full Recharts price timeline for a selected product |
| **Price Range** | Min / avg / max bar per store for the active category |
| **Price Segments** | Grouped bar chart of product counts across price buckets |
| **Discount Coverage** | % of products on sale per store with progress bars |
| **Category Coverage** | Heatmap of product counts per store × category |
| **Top Movers** | Biggest price drops and rises in the last 24 h |
| **Trend Cards** | 7-day vs 30-day category averages with direction arrows |
| **Discount Heatmap** | Brand × store grid coloured by avg discount depth |
| **Brand Comparison** | Bar chart of avg current price per brand |

---

## Notes

- Scraper throttles with 2–4 s per page and 5–10 s between scrapers
- Up to 5 pages per scraper run per category
- Price history rows are only inserted when the price actually changes
- Discounts are calculated vs. the 30-day price high, not the store-reported original price
- Turkish price format (`1.299,90 TL` → `1299.90`) is handled in `base_scraper.py`
