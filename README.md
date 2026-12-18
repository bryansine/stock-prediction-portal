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
