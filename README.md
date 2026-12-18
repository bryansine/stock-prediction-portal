# Stock Prediction Portal

A retail market intelligence and portfolio analytics platform for Nairobi Securities Exchange (NSE Kenya) and global equities, built with **Django REST Framework** (`backend-drf`) and **React + Vite** (`frontend-react`).

The portal pairs 30-day stock price projections and a market screener with NSE round-trip fee and tax break-even math, Kenyan CMA-licensed Money Market Fund (MMF) yield comparisons, a dividend book-closure calendar, a core-satellite portfolio allocator, and persistent holdings and watchlists.

## Key Features

- **30-Day Stock Forecasts & Market Screener**
  - Interactive 30-day price projections, consensus signals (`Strong Buy` to `Strong Sell`), and quick ticker switching across NSE Kenya and global equities.
  - *Built with:* Django REST Framework forecasting endpoints (`[e.g., yfinance, pandas, scikit-learn / Keras]`), **React + Vite**, and **Chart.js** for interactive trend visualization.

- **NSE Trade & Dividend Break-Even Calculator**
  - Computes the true exit break-even price, round-trip transaction fees, 30-day net take-home P/L, and net annual dividend income for both NSE (KES) and US (USD) equities.
  - *Built with:* Client-side **React** state formulas implementing statutory Kenyan fee tiers (`0.34%` CMA/NSE/CDSC levies, `1.76%` brokerage `< KES 100k`, `1.50%` `≥ KES 100k`), `5%` resident dividend WHT, and NSE CGT exemption rules (plus `0.25%` FX/spread & `30%` WHT for US stocks).

- **Kenyan Money Market Funds (CMA Licensed) & Equity Comparator**
  - Search, filter (including beginner-friendly deposit thresholds), and simulate 1-year net post-tax earnings across KES and USD MMFs, and benchmark equity upside against risk-free MMF yields.
  - *Built with:* **DRF `/mmfs/` endpoint** serving curated CMA-licensed fund yields (net of `15%` withholding tax), **Axios** (`axiosInstance`), and **Bootstrap 5** responsive tables and controls.

- **Dividend Calendar, Portfolio Allocator & Persistent Tracking**
  - Track NSE interim/final dividend book-closure and payout dates, model Core-Satellite (MMF vs. Equity) allocations, pin favorite assets to a watchlist, and log live mark-to-market positions.
  - *Built with:* **DRF REST CRUD APIs** (`/watchlist/` and `/holdings/`), **Django ORM**, dual-currency (KES/USD) aggregation in **React**, and **Axios** for authenticated persistence.

## Caching, Freshness & Rate Limiting

The dashboard pairs **DRF throttling** on the backend with **TanStack Query (`@tanstack/react-query`)** client-side caching on the React frontend so market snapshots remain responsive without exhausting forecast/screener quotas.

### Key Capabilities Added

- **QueryClient configuration (`frontend-react/src/queryClient.js`):** Configured custom `staleTime`, `gcTime`, disabled window-focus refetching, and skipped automatic retries on `429`, `401`, `403`, and `404` responses; wrapped the app in `QueryClientProvider` via `main.jsx`.
- **Data freshness & manual sync (`FreshnessBadge.jsx`):** Renders relative snapshot ages (`Updated X ago` / `Not synced yet`) alongside an explicit `Refresh` trigger.
- **Market-first loading & SWR caching (`StockScreener.jsx`, `KenyanMMFs.jsx`):** Prioritizes `NSE (KES)` data on initial dashboard load, caches `NSE` and `US` snapshots independently, and exposes clear error/retry banners.
- **`429` cooldown & auto-recovery:** Parses `Retry-After` headers (with a fallback to DRF throttle detail text), disables duplicate toggles/refreshes with a live countdown, and triggers a guarded single auto-refetch when the cooldown expires.

### Verification & Prerequisites

| Component | Check / Expectation | Purpose |
| :--- | :--- | :--- |
| Backend throttling | Restore production `forecast` / screener limits in `backend-drf/stock_prediction_main/settings.py` | Replace temporary test limits (such as `2/min`) before launch |
| Frontend lint & bundle | `npm run lint && npm run build` | Confirm 0 ESLint errors and a clean Vite production build |
| Rate-limit behavior | DevTools Network `429` + `Retry-After` inspection | Confirm cooldown banner, countdown, and post-timer recovery |

### Relevant Project Structure

```text
stock-prediction-portal/
├── backend-drf/
│   └── stock_prediction_main/settings.py          # DRF throttle rates & cache settings
└── frontend-react/src/
    ├── axiosInstance.js                           # API client & 429 error metadata
    ├── queryClient.js                             # TanStack Query defaults & retry exclusions
    ├── main.jsx                                   # QueryClientProvider root wiring
    └── components/Dashboard/
        ├── FreshnessBadge.jsx                     # Relative age badge & manual refresh control
        ├── StockScreener.jsx                      # NSE-first screener, cooldown & auto-retry
        └── KenyanMMFs.jsx                         # CMA MMF query caching & rate-limit notice
```

### Reference Notes

- **Snapshot semantics:** Screener and MMF views display cached/near-real-time snapshots with manual revalidation rather than tick-by-tick streaming quotes.
- **Pre-ship hygiene:** Remove any leftover unused `eslint-disable` directives (for example in `src/components/Login.jsx`) and re-run `python manage.py check` after restoring production throttle values.

## Prerequisites

| Tool | Requirement |
| :--- | :--- |
| **Python** | 3.10+ with `pip` and `venv` |
| **Node.js** | LTS with `npm` or `pnpm` |
| **Database / Env** | Configured Django database and `.env` variables in `backend-drf` |

## Quick Start

> [!IMPORTANT]
> Start the Django REST API (`backend-drf`) before or alongside the Vite dev server (`frontend-react`) so API calls via `axiosInstance` resolve cleanly.

Clone the repository:

```bash
git clone https://github.com/bryansine/stock-prediction-portal.git
cd stock-prediction-portal
```

Create your `.env` files (see [Configuration](#configuration)) before continuing.

### 1. Backend Setup (`backend-drf`)

```bash
cd backend-drf
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### 2. Frontend Setup (`frontend-react`)

Open a second terminal in the repository root:

```bash
cd frontend-react
npm install   # or: pnpm install
npm run dev   # or: pnpm run dev
```

## Configuration

Create a `.env` file inside `backend-drf/` (and in `frontend-react/` if you set `VITE_BACKEND_BASE_API`).

| Variable | Description |
| :--- | :--- |
| `SECRET_KEY` | Django secret key for signing sessions and tokens |
| `DEBUG` | `True` for local development, `False` in production |
| `DATABASE_URL` / DB settings | Database connection configuration (SQLite or PostgreSQL) |
| `ALLOWED_HOSTS` / CORS origins | Allowed backend hosts and frontend origin (`http://localhost:5173`) |
| `VITE_BACKEND_BASE_API` | Frontend variable pointing to the backend API |

## Project Structure

```text
stock-prediction-portal/
├── backend-drf/      # Django + DRF API, ML forecasting, MMFs, holdings and watchlist
├── frontend-react/   # React + Vite landing page, dashboard, charts and calculators
└── .gitignore
```

## Financial and Tax Assumptions

- **NSE transaction costs:** 0.34% statutory levies (CMA/NSE/CDSC) plus tiered brokerage (1.76% for trades below KES 100,000 and 1.50% for trades of KES 100,000 and above).
- **Taxes:** 5% resident dividend withholding tax (WHT) on NSE payouts, capital gains tax (CGT) exemption on listed NSE share disposals, and 15% WHT on MMF interest.

## Disclaimer

Price forecasts, brokerage and levy calculations, tax estimates, and MMF yield comparisons are for informational and educational purposes only and do not constitute licensed financial or investment advice.