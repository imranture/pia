# PIA — Price Intelligence App

Real-time price tracker for Turkish fashion e-commerce: **Trendyol**, **Hepsiburada**, and **LC Waikiki**. Detects discounts, tracks price history, and surfaces trends on a polished dark dashboard.

## Stack

| Layer | Tool |
|-------|------|
| Scraper | Python + Playwright |
| Scheduler | GitHub Actions (daily cron) |
| Database | Supabase (PostgreSQL) |
| Analysis | Python scripts |
| Frontend | Next.js 14 + Tailwind CSS |
| Hosting | Vercel |

**Cost: $0/month** — everything runs on free tiers.

---

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Open the SQL editor and run `db/schema.sql` (creates tables + seeds stores)
3. In **Settings → API**, copy your **Project URL** and **anon public key**
4. Enable Row Level Security and set anon role to SELECT-only on all tables

### 2. Environment variables

```bash
cp .env.example .env
# Fill in SUPABASE_URL and SUPABASE_KEY
```

### 3. Python scraper

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
playwright install chromium

# Test a single scrape
python scraper/run.py

# Run analysis
python -m analysis.run_all
```

### 4. Dashboard

```bash
cd dashboard
npm install
# Create dashboard/.env.local with NEXT_PUBLIC_* vars
npm run dev        # http://localhost:3000
```

### 5. GitHub Actions

Add these secrets in **Settings → Secrets → Actions**:
- `SUPABASE_URL`
- `SUPABASE_KEY`

The scraper runs automatically at **02:00 UTC (05:00 Istanbul)** every day.
Trigger manually with `workflow_dispatch` from the Actions tab.

### 6. Vercel deployment

1. Import the `dashboard/` directory as a Vercel project
2. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Deploy — Vercel auto-deploys on every push to main

---

## Project structure

```
pia/
├── scraper/          # Playwright scrapers (Trendyol, Hepsiburada, LC Waikiki)
├── analysis/         # Price delta, discount detection, trend aggregation
├── db/               # Supabase client + schema
├── dashboard/        # Next.js 14 app
├── reports/          # JSON analysis outputs (git-ignored)
├── .github/workflows # Daily cron job
└── requirements.txt
```

## Dashboard features

- **Top Movers** — biggest price drops & rises in the last 24 h
- **Price History Chart** — click any product for its full Recharts timeline
- **Discount Heatmap** — brand × store grid coloured by avg discount depth
- **Brand Comparison** — bar chart of avg current price per brand
- **Trend Cards** — 7-day vs 30-day category averages with direction arrow

---

## Notes

- Scraper throttles to ≥2 s per page and 5–10 s between sites
- Max 5 pages per site per run (≈ 750 products total)
- Price history rows are only inserted when price actually changes
- Turkish price format (`1.299,90 TL` → `1299.90`) handled in `base_scraper.py`
