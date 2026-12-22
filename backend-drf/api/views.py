import yfinance as yf
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from datetime import timedelta

from rest_framework import generics, permissions
from .models import Watchlist
from .serializers import WatchlistSerializer

from rest_framework import viewsets
from .models import Holding
from .serializers import HoldingSerializer
from django.core.cache import cache
from rest_framework.throttling import ScopedRateThrottle


# Full Registry of Nairobi Securities Exchange (NSE) Listed Companies (in KES)
NSE_STOCKS = {
    # Telecommunications & Technology
    "SCOM": {"name": "Safaricom PLC", "sector": "Telecoms", "base_price": 33.70, "market_cap": 1350000000000, "drift": 0.045},
    # Banking
    "EQTY": {"name": "Equity Group Holdings PLC", "sector": "Banking", "base_price": 95.75, "market_cap": 363220000000, "drift": 0.08},
    "KCB":  {"name": "KCB Group PLC", "sector": "Banking", "base_price": 84.75, "market_cap": 272000000000, "drift": 0.065},
    "COOP": {"name": "Co-operative Bank of Kenya", "sector": "Banking", "base_price": 38.40, "market_cap": 225000000000, "drift": 0.04},
    "ABSA": {"name": "Absa Bank Kenya PLC", "sector": "Banking", "base_price": 31.80, "market_cap": 172720000000, "drift": 0.03},
    "NCBA": {"name": "NCBA Group PLC", "sector": "Banking", "base_price": 91.25, "market_cap": 150340000000, "drift": 0.05},
    "SCBK": {"name": "Standard Chartered Bank Kenya", "sector": "Banking", "base_price": 330.00, "market_cap": 124690000000, "drift": 0.01},
    "SBIC": {"name": "Stanbic Holdings PLC", "sector": "Banking", "base_price": 260.00, "market_cap": 102780000000, "drift": 0.035},
    "IMH":  {"name": "I&M Group PLC", "sector": "Banking", "base_price": 52.25, "market_cap": 86540000000, "drift": 0.05},
    "DTK":  {"name": "Diamond Trust Bank Kenya", "sector": "Banking", "base_price": 155.50, "market_cap": 43480000000, "drift": -0.02},
    "BKG":  {"name": "BK Group PLC", "sector": "Banking", "base_price": 46.95, "market_cap": 42100000000, "drift": 0.015},
    "HFCK": {"name": "HF Group PLC", "sector": "Banking", "base_price": 11.40, "market_cap": 19790000000, "drift": -0.04},
    "FMLY": {"name": "Family Bank Limited", "sector": "Banking", "base_price": 28.00, "market_cap": 43810000000, "drift": 0.06},
    # Manufacturing & Allied
    "EABL": {"name": "East African Breweries PLC", "sector": "Manufacturing", "base_price": 268.00, "market_cap": 212000000000, "drift": 0.03},
    "BAT":  {"name": "British American Tobacco Kenya", "sector": "Manufacturing", "base_price": 567.00, "market_cap": 56700000000, "drift": -0.05},
    "CARB": {"name": "Carbacid Investments PLC", "sector": "Manufacturing", "base_price": 30.20, "market_cap": 7700000000, "drift": 0.045},
    "BOC":  {"name": "BOC Kenya PLC", "sector": "Manufacturing", "base_price": 124.50, "market_cap": 2430000000, "drift": 0.01},
    "UNGA": {"name": "Unga Group PLC", "sector": "Manufacturing", "base_price": 29.70, "market_cap": 2250000000, "drift": -0.03},
    "AMAC": {"name": "Africa Mega Agricorp PLC", "sector": "Manufacturing", "base_price": 298.00, "market_cap": 1500000000, "drift": 0.005},
    "SKL":  {"name": "Shri Krishana Overseas PLC", "sector": "Manufacturing", "base_price": 13.70, "market_cap": 495910000, "drift": -0.01},
    "FTGH": {"name": "Flame Tree Group Holdings", "sector": "Manufacturing", "base_price": 2.14, "market_cap": 471840000, "drift": 0.02},
    "EVRD": {"name": "Eveready East Africa PLC", "sector": "Manufacturing", "base_price": 0.88, "market_cap": 258300000, "drift": -0.08},
    # Energy & Petroleum
    "KEGN": {"name": "KenGen PLC", "sector": "Energy", "base_price": 9.48, "market_cap": 62520000000, "drift": 0.06},
    "KPLC": {"name": "Kenya Power & Lighting Co.", "sector": "Energy", "base_price": 17.15, "market_cap": 33470000000, "drift": 0.09},
    "KPC":  {"name": "Kenya Pipeline Company PLC", "sector": "Energy", "base_price": 9.96, "market_cap": 184460000000, "drift": 0.04},
    "UMME": {"name": "Umeme Ltd", "sector": "Energy", "base_price": 5.90, "market_cap": 14060000000, "drift": -0.02},
    "TOTL": {"name": "TotalEnergies Marketing Kenya", "sector": "Energy", "base_price": 43.65, "market_cap": 7520000000, "drift": 0.02},
    # Insurance
    "BRIT": {"name": "Britam Holdings PLC", "sector": "Insurance", "base_price": 18.00, "market_cap": 31540000000, "drift": 0.04},
    "JUB":  {"name": "Jubilee Holdings Ltd", "sector": "Insurance", "base_price": 395.00, "market_cap": 28840000000, "drift": 0.015},
    "KNRE": {"name": "Kenya Re-Insurance Corp", "sector": "Insurance", "base_price": 4.00, "market_cap": 20440000000, "drift": 0.03},
    "CIC":  {"name": "CIC Insurance Group PLC", "sector": "Insurance", "base_price": 4.30, "market_cap": 13000000000, "drift": 0.02},
    "LBTY": {"name": "Liberty Kenya Holdings PLC", "sector": "Insurance", "base_price": 9.32, "market_cap": 5300000000, "drift": -0.01},
    "SLAM": {"name": "Sanlam Allianz Holdings Kenya", "sector": "Insurance", "base_price": 10.00, "market_cap": 1480000000, "drift": -0.03},
    # Construction & Allied
    "BAMB": {"name": "Bamburi Cement PLC", "sector": "Construction", "base_price": 65.00, "market_cap": 23590000000, "drift": 0.01},
    "CRWN": {"name": "Crown Paints Kenya PLC", "sector": "Construction", "base_price": 61.00, "market_cap": 8330000000, "drift": 0.025},
    "PORT": {"name": "East African Portland Cement", "sector": "Construction", "base_price": 99.00, "market_cap": 7380000000, "drift": 0.05},
    "CABL": {"name": "East African Cables PLC", "sector": "Construction", "base_price": 2.15, "market_cap": 544000000, "drift": -0.06},
    # Commercial & Services
    "KQ":   {"name": "Kenya Airways PLC", "sector": "Commercial", "base_price": 5.02, "market_cap": 30800000000, "drift": 0.03},
    "SMER": {"name": "Sameer Africa PLC", "sector": "Commercial", "base_price": 15.00, "market_cap": 5000000000, "drift": 0.04},
    "NMG":  {"name": "Nation Media Group PLC", "sector": "Commercial", "base_price": 12.90, "market_cap": 3040000000, "drift": -0.07},
    "TPSE": {"name": "TPS Eastern Africa (Serena)", "sector": "Commercial", "base_price": 17.10, "market_cap": 3010000000, "drift": 0.005},
    "NBV":  {"name": "Nairobi Business Ventures", "sector": "Commercial", "base_price": 1.30, "market_cap": 2040000000, "drift": -0.04},
    "SCAN": {"name": "WPP Scangroup PLC", "sector": "Commercial", "base_price": 1.89, "market_cap": 1050000000, "drift": -0.05},
    "LKL":  {"name": "Longhorn Publishers PLC", "sector": "Commercial", "base_price": 2.49, "market_cap": 866360000, "drift": -0.03},
    "UCHM": {"name": "Uchumi Supermarkets PLC", "sector": "Commercial", "base_price": 1.79, "market_cap": 795610000, "drift": -0.02},
    "SGL":  {"name": "Standard Group PLC", "sector": "Commercial", "base_price": 6.10, "market_cap": 498000000, "drift": -0.09},
    "XPRS": {"name": "Express Kenya PLC", "sector": "Commercial", "base_price": 7.50, "market_cap": 376910000, "drift": -0.01},
    "QMRT": {"name": "Quick Mart PLC", "sector": "Commercial", "base_price": 7.56, "market_cap": 15520000000, "drift": 0.035},
    # Agricultural
    "KUKZ": {"name": "Kakuzi PLC", "sector": "Agriculture", "base_price": 406.50, "market_cap": 8300000000, "drift": 0.015},
    "SASN": {"name": "Sasini PLC", "sector": "Agriculture", "base_price": 22.45, "market_cap": 6200000000, "drift": 0.02},
    "WTK":  {"name": "Williamson Tea Kenya PLC", "sector": "Agriculture", "base_price": 154.00, "market_cap": 2450000000, "drift": -0.015},
    "KAPC": {"name": "Kapchorua Tea Kenya PLC", "sector": "Agriculture", "base_price": 330.00, "market_cap": 1960000000, "drift": 0.02},
    "LIMT": {"name": "Limuru Tea PLC", "sector": "Agriculture", "base_price": 551.00, "market_cap": 1200000000, "drift": 0.00},
    "EGAD": {"name": "Eaagads Ltd", "sector": "Agriculture", "base_price": 27.00, "market_cap": 980790000, "drift": 0.03},
    # Investment, Exchange & Automobiles
    "CTUM": {"name": "Centum Investment Co. PLC", "sector": "Investment", "base_price": 16.60, "market_cap": 9880000000, "drift": 0.025},
    "CGEN": {"name": "Car & General (K) PLC", "sector": "Automobiles", "base_price": 265.00, "market_cap": 5410000000, "drift": 0.04},
    "NSE":  {"name": "Nairobi Securities Exchange PLC", "sector": "Investment", "base_price": 33.85, "market_cap": 5360000000, "drift": 0.055},
    "HAFR": {"name": "Home Afrika Ltd", "sector": "Investment", "base_price": 1.00, "market_cap": 680830000, "drift": -0.06},
    "KURV": {"name": "Kurwitu Ventures Ltd", "sector": "Investment", "base_price": 1230.00, "market_cap": 450000000, "drift": 0.02},
    "OCH":  {"name": "Olympia Capital Holdings", "sector": "Investment", "base_price": 7.80, "market_cap": 312000000, "drift": 0.00},
}

# Comprehensive Roster of Major US Equities (NYSE / NASDAQ)
US_STOCK_META = {
    "AAPL":  {"name": "Apple Inc.", "sector": "Technology", "market_cap": 3850000000000},
    "MSFT":  {"name": "Microsoft Corporation", "sector": "Technology", "market_cap": 3420000000000},
    "NVDA":  {"name": "NVIDIA Corporation", "sector": "Semiconductors", "market_cap": 3550000000000},
    "GOOGL": {"name": "Alphabet Inc.", "sector": "Technology", "market_cap": 2380000000000},
    "AMZN":  {"name": "Amazon.com Inc.", "sector": "Consumer Cyclical", "market_cap": 2250000000000},
    "META":  {"name": "Meta Platforms Inc.", "sector": "Technology", "market_cap": 1580000000000},
    "TSLA":  {"name": "Tesla, Inc.", "sector": "Automotive / AI", "market_cap": 1120000000000},
    "AVGO":  {"name": "Broadcom Inc.", "sector": "Semiconductors", "market_cap": 920000000000},
    "BRK-B": {"name": "Berkshire Hathaway Inc.", "sector": "Financials", "market_cap": 990000000000},
    "JPM":   {"name": "JPMorgan Chase & Co.", "sector": "Financials", "market_cap": 680000000000},
    "V":     {"name": "Visa Inc.", "sector": "Financials", "market_cap": 610000000000},
    "MA":    {"name": "Mastercard Incorporated", "sector": "Financials", "market_cap": 490000000000},
    "WMT":   {"name": "Walmart Inc.", "sector": "Consumer Defensive", "market_cap": 720000000000},
    "LLY":   {"name": "Eli Lilly and Company", "sector": "Healthcare", "market_cap": 760000000000},
    "UNH":   {"name": "UnitedHealth Group Inc.", "sector": "Healthcare", "market_cap": 540000000000},
    "XOM":   {"name": "Exxon Mobil Corporation", "sector": "Energy", "market_cap": 510000000000},
    "ORCL":  {"name": "Oracle Corporation", "sector": "Technology", "market_cap": 480000000000},
    "NFLX":  {"name": "Netflix, Inc.", "sector": "Communication", "market_cap": 390000000000},
    "AMD":   {"name": "Advanced Micro Devices", "sector": "Semiconductors", "market_cap": 280000000000},
    "CRM":   {"name": "Salesforce, Inc.", "sector": "Technology", "market_cap": 310000000000},
    "COST":  {"name": "Costco Wholesale Corp.", "sector": "Consumer Defensive", "market_cap": 415000000000},
    "PG":    {"name": "Procter & Gamble Co.", "sector": "Consumer Defensive", "market_cap": 395000000000},
    "JNJ":   {"name": "Johnson & Johnson", "sector": "Healthcare", "market_cap": 375000000000},
    "HD":    {"name": "Home Depot, Inc.", "sector": "Consumer Cyclical", "market_cap": 405000000000},
    "BAC":   {"name": "Bank of America Corp.", "sector": "Financials", "market_cap": 345000000000},
    "KO":    {"name": "The Coca-Cola Company", "sector": "Consumer Defensive", "market_cap": 275000000000},
    "PEP":   {"name": "PepsiCo, Inc.", "sector": "Consumer Defensive", "market_cap": 230000000000},
    "DIS":   {"name": "The Walt Disney Company", "sector": "Communication", "market_cap": 205000000000},
    "INTC":  {"name": "Intel Corporation", "sector": "Semiconductors", "market_cap": 115000000000},
    "CSCO":  {"name": "Cisco Systems, Inc.", "sector": "Technology", "market_cap": 235000000000},
    "ADBE":  {"name": "Adobe Inc.", "sector": "Technology", "market_cap": 225000000000},
    "UBER":  {"name": "Uber Technologies, Inc.", "sector": "Technology", "market_cap": 165000000000},
    "PYPL":  {"name": "PayPal Holdings, Inc.", "sector": "Financials", "market_cap": 88000000000},
    "PLTR":  {"name": "Palantir Technologies", "sector": "AI / Software", "market_cap": 155000000000},
    "SHOP":  {"name": "Shopify Inc.", "sector": "Technology", "market_cap": 140000000000},
}

# Complete Registry of Kenyan Money Market Funds (KES & USD)
KENYAN_KES_MMFS = [
    {"rank": 1, "fund": "GenAfrica MMF", "manager": "GenAfrica Asset Managers", "gross_yield": 11.50, "net_yield": 9.70, "min_investment": 500000, "withdrawal": "3 working days"},
    {"rank": 2, "fund": "Cytonn MMF", "manager": "Cytonn Asset Managers", "gross_yield": 11.00, "net_yield": 9.28, "min_investment": 1000, "withdrawal": "1-2 working days"},
    {"rank": 3, "fund": "Faulu MMF", "manager": "Faulu Investment Management", "gross_yield": 10.90, "net_yield": 9.20, "min_investment": 1000, "withdrawal": "1-2 working days"},
    {"rank": 4, "fund": "Rejesha MMF", "manager": "Rejesha", "gross_yield": 10.90, "net_yield": 9.20, "min_investment": 1000, "withdrawal": "1-2 working days"},
    {"rank": 5, "fund": "Lofty-Corban MMF", "manager": "Lofty-Corban Investments", "gross_yield": 10.70, "net_yield": 9.03, "min_investment": 1000, "withdrawal": "1-2 working days"},
    {"rank": 6, "fund": "Apollo MMF", "manager": "Apollo Asset Management", "gross_yield": 10.60, "net_yield": 8.95, "min_investment": 1000, "withdrawal": "2 working days"},
    {"rank": 7, "fund": "Ndovu MMF", "manager": "Ndovu Wealth", "gross_yield": 10.50, "net_yield": 8.86, "min_investment": 5000, "withdrawal": "1-2 working days"},
    {"rank": 8, "fund": "Arvocap MMF", "manager": "Arvocap Asset Managers", "gross_yield": 10.50, "net_yield": 8.86, "min_investment": 1000, "withdrawal": "1-2 working days"},
    {"rank": 9, "fund": "Etica MMF", "manager": "Etica Capital", "gross_yield": 10.40, "net_yield": 8.78, "min_investment": 100, "withdrawal": "No lock-in / Instant"},
    {"rank": 10, "fund": "Nabo Africa MMF", "manager": "Nabo Capital", "gross_yield": 10.40, "net_yield": 8.78, "min_investment": 100000, "withdrawal": "1-2 working days"},
    {"rank": 11, "fund": "Madison MMF", "manager": "Madison Investment Managers", "gross_yield": 10.40, "net_yield": 8.78, "min_investment": 5000, "withdrawal": "1 working day"},
    {"rank": 12, "fund": "Orient Kasha MMF", "manager": "Orient Asset Managers", "gross_yield": 10.30, "net_yield": 8.70, "min_investment": 1000, "withdrawal": "1-2 working days"},
    {"rank": 13, "fund": "Old Mutual MMF", "manager": "Old Mutual Investment Group", "gross_yield": 10.30, "net_yield": 8.70, "min_investment": 1000, "withdrawal": "Same day in app"},
    {"rank": 14, "fund": "Kuza MMF", "manager": "Kuza Asset Management", "gross_yield": 10.20, "net_yield": 8.61, "min_investment": 100, "withdrawal": "Same day / T+1"},
    {"rank": 15, "fund": "Enwealth MMF", "manager": "Enwealth Capital", "gross_yield": 10.20, "net_yield": 8.61, "min_investment": 100, "withdrawal": "1-2 working days"},
    {"rank": 16, "fund": "Gulfcap MMF", "manager": "Gulfcap Asset Management", "gross_yield": 10.10, "net_yield": 8.53, "min_investment": 1000, "withdrawal": "1-2 working days"},
    {"rank": 17, "fund": "Jubilee MMF", "manager": "Jubilee Financial Services", "gross_yield": 10.00, "net_yield": 8.44, "min_investment": 100, "withdrawal": "2 working days"},
    {"rank": 18, "fund": "SanlamAllianz MMF", "manager": "SanlamAllianz Investments", "gross_yield": 9.60, "net_yield": 8.11, "min_investment": 2500, "withdrawal": "3 working days"},
    {"rank": 19, "fund": "Globetec MMF", "manager": "Globetec Asset Managers", "gross_yield": 9.60, "net_yield": 8.11, "min_investment": 1000, "withdrawal": "2 working days"},
    {"rank": 20, "fund": "KCB MMF", "manager": "KCB Asset Management", "gross_yield": 9.50, "net_yield": 8.02, "min_investment": 5000, "withdrawal": "2 working days"},
    {"rank": 21, "fund": "Britam MMF", "manager": "Britam Asset Managers", "gross_yield": 9.40, "net_yield": 7.94, "min_investment": 1000, "withdrawal": "1-2 working days"},
    {"rank": 22, "fund": "Dry Associates MMF", "manager": "Dry Associates Investment Bank", "gross_yield": 9.20, "net_yield": 7.77, "min_investment": 1000000, "withdrawal": "3 working days"},
    {"rank": 23, "fund": "Genghis Hela Imara MMF", "manager": "Genghis Capital", "gross_yield": 8.90, "net_yield": 7.52, "min_investment": 500, "withdrawal": "1-2 working days"},
    {"rank": 24, "fund": "CPF MMF", "manager": "CPF Financial Services", "gross_yield": 8.80, "net_yield": 7.44, "min_investment": 1000, "withdrawal": "2 working days"},
    {"rank": 25, "fund": "CIC MMF", "manager": "CIC Asset Management", "gross_yield": 8.40, "net_yield": 7.10, "min_investment": 5000, "withdrawal": "2 working days"},
    {"rank": 26, "fund": "Mali MMF (Safaricom)", "manager": "Genghis Capital / Safaricom", "gross_yield": 8.30, "net_yield": 7.02, "min_investment": 100, "withdrawal": "Instant via M-Pesa"},
    {"rank": 27, "fund": "AA Kenya Shillings Fund", "manager": "African Alliance Kenya", "gross_yield": 8.30, "net_yield": 7.02, "min_investment": 1000, "withdrawal": "2-3 working days"},
    {"rank": 28, "fund": "Mayfair MMF", "manager": "Mayfair Asset Managers", "gross_yield": 8.30, "net_yield": 7.02, "min_investment": 1000, "withdrawal": "2 working days"},
    {"rank": 29, "fund": "Co-op MMF", "manager": "Co-op Trust Investment Services", "gross_yield": 8.00, "net_yield": 6.76, "min_investment": 100, "withdrawal": "3 working days"},
    {"rank": 30, "fund": "Absa Shilling MMF", "manager": "Absa Asset Management", "gross_yield": 7.90, "net_yield": 6.68, "min_investment": 1000, "withdrawal": "3 working days"},
    {"rank": 31, "fund": "ICEA Lion MMF", "manager": "ICEA Lion Asset Management", "gross_yield": 7.70, "net_yield": 6.51, "min_investment": 500, "withdrawal": "2 working days"},
    {"rank": 32, "fund": "Ziidi MMF (Safaricom)", "manager": "Standard Investment Bank / Safaricom", "gross_yield": 6.10, "net_yield": 5.16, "min_investment": 100, "withdrawal": "Instant via M-Pesa"},
    {"rank": 33, "fund": "Stanbic MMF", "manager": "SBG Securities (Stanbic)", "gross_yield": 5.70, "net_yield": 4.83, "min_investment": 1000, "withdrawal": "2 working days"},
    {"rank": 34, "fund": "Equity MMF", "manager": "Equity Investment Bank", "gross_yield": 5.50, "net_yield": 4.66, "min_investment": 1000, "withdrawal": "2 working days"},
]

KENYAN_USD_MMFS = [
    {"rank": 1, "fund": "Etica USD MMF", "manager": "Etica Capital", "gross_yield": 6.45, "net_yield": 5.46, "min_investment": 100, "withdrawal": "1-2 working days"},
    {"rank": 2, "fund": "Cytonn USD MMF", "manager": "Cytonn Asset Managers", "gross_yield": 6.30, "net_yield": 5.33, "min_investment": 100, "withdrawal": "1-2 working days"},
    {"rank": 3, "fund": "Lofty-Corban USD MMF", "manager": "Lofty-Corban Investments", "gross_yield": 6.19, "net_yield": 5.24, "min_investment": 100, "withdrawal": "1-2 working days"},
    {"rank": 4, "fund": "Nabo USD MMF", "manager": "Nabo Capital", "gross_yield": 6.04, "net_yield": 5.11, "min_investment": 100, "withdrawal": "1-2 working days"},
    {"rank": 5, "fund": "Dry Associates USD MMF", "manager": "Dry Associates Investment Bank", "gross_yield": 5.43, "net_yield": 4.60, "min_investment": 1000, "withdrawal": "3 working days"},
    {"rank": 6, "fund": "Old Mutual Dollar MMF", "manager": "Old Mutual Investment Group", "gross_yield": 5.10, "net_yield": 4.32, "min_investment": 100, "withdrawal": "1-2 working days"},
    {"rank": 7, "fund": "Kuza USD MMF", "manager": "Kuza Asset Management", "gross_yield": 5.05, "net_yield": 4.28, "min_investment": 100, "withdrawal": "1-2 working days"},
    {"rank": 8, "fund": "Jubilee USD MMF", "manager": "Jubilee Financial Services", "gross_yield": 4.90, "net_yield": 4.15, "min_investment": 100, "withdrawal": "2 working days"},
    {"rank": 9, "fund": "Sanlam USD MMF", "manager": "SanlamAllianz Investments", "gross_yield": 4.80, "net_yield": 4.07, "min_investment": 100, "withdrawal": "3 working days"},
]


from django.core.cache import cache


def generate_nse_fallback_df(ticker_clean):
    """Generates a realistic 1-year historical series with distinct trend & cycle behavior per NSE ticker."""
    meta = NSE_STOCKS.get(ticker_clean, {"name": ticker_clean, "base_price": 50.0, "market_cap": 50000000000, "drift": 0.01})
    dates = pd.bdate_range(end=pd.Timestamp.today(), periods=252)
    seed = sum(ord(c) * (idx + 1) for idx, c in enumerate(ticker_clean))
    rng = np.random.default_rng(seed)

    t = np.linspace(0, 1, len(dates))
    trend_component = meta["drift"] * 2.5 * (t - 1.0)
    wave_component = 0.08 * np.sin(2 * np.pi * t + (seed % 6))
    noise_component = np.cumsum(rng.normal(0, 0.008, size=len(dates)))
    noise_component -= noise_component[-1]

    price_path = meta["base_price"] * np.exp(trend_component + wave_component + noise_component)
    price_path = price_path * (meta["base_price"] / price_path[-1])

    return pd.DataFrame({"Date": dates, "Close": price_path})


def compute_consensus_signal(current_price, ma_100, ma_200, upside_pct):
    """Balanced multi-factor scoring combining trend momentum (MA100/MA200) and 30D ML forecast."""
    score = 0

    if upside_pct >= 5.0:
        score += 2
    elif upside_pct >= 1.5:
        score += 1
    elif upside_pct <= -5.0:
        score -= 2
    elif upside_pct <= -1.5:
        score -= 1

    if current_price > ma_100 * 1.02:
        score += 1
    elif current_price < ma_100 * 0.98:
        score -= 1

    if ma_100 > ma_200 * 1.01:
        score += 1
    elif ma_100 < ma_200 * 0.99:
        score -= 1

    if score >= 3:
        return "Strong Buy"
    elif score >= 1:
        return "Buy"
    elif score >= -1:
        return "Hold"
    elif score >= -2:
        return "Sell"
    else:
        return "Strong Sell"


def quick_forecast_metrics(close_series):
    """Fast 30-day LinearRegression target & upside calculator for screener tables, including moving averages for consensus."""
    clean_close = close_series.dropna().values
    current_price = float(clean_close[-1])

    # Calculate rolling MAs for consensus signal
    series_s = pd.Series(clean_close)
    ma_100 = float(series_s.rolling(window=100).mean().iloc[-1]) if len(series_s) >= 100 else current_price
    ma_200 = float(series_s.rolling(window=200).mean().iloc[-1]) if len(series_s) >= 200 else current_price
    if pd.isna(ma_100):
        ma_100 = current_price
    if pd.isna(ma_200):
        ma_200 = current_price

    X = np.arange(len(clean_close)).reshape(-1, 1)
    model = LinearRegression()
    model.fit(X, clean_close)
    target_price = float(model.predict(np.array([[len(clean_close) + 29]]))[0])
    upside = ((target_price - current_price) / current_price) * 100

    consensus = compute_consensus_signal(current_price, ma_100, ma_200, upside)
    return round(current_price, 2), round(target_price, 2), round(upside, 2), consensus


def analyze_dataframe(df, ticker, currency="USD"):
    current_price = float(df['Close'].iloc[-1])
    max_price = round(float(df['Close'].max()), 2)
    min_price = round(float(df['Close'].min()), 2)

    df['MA100'] = df['Close'].rolling(window=100).mean()
    df['MA200'] = df['Close'].rolling(window=200).mean()

    df['DayIndex'] = np.arange(len(df))
    X = df[['DayIndex']]
    y = df['Close']

    model = LinearRegression()
    model.fit(X, y)

    future_days = 30
    last_day_index = df['DayIndex'].iloc[-1]
    future_indices = np.arange(last_day_index + 1, last_day_index + 1 + future_days).reshape(-1, 1)
    future_preds = model.predict(future_indices)

    price_target_30d = float(future_preds[-1])
    upside_downside = ((price_target_30d - current_price) / current_price) * 100

    ma_100_val = float(df['MA100'].iloc[-1]) if not pd.isna(df['MA100'].iloc[-1]) else current_price
    ma_200_val = float(df['MA200'].iloc[-1]) if not pd.isna(df['MA200'].iloc[-1]) else current_price

    consensus = compute_consensus_signal(current_price, ma_100_val, ma_200_val, upside_downside)

    last_date = pd.to_datetime(df['Date'].iloc[-1])
    future_dates = pd.bdate_range(start=last_date + timedelta(days=1), periods=future_days)

    historical_dates = pd.to_datetime(df['Date']).dt.strftime('%Y-%m-%d').tolist()
    predicted_dates = future_dates.strftime('%Y-%m-%d').tolist()

    def to_clean_series(series):
        return [
            round(float(val), 2) if pd.notna(val) else None
            for val in series
        ]

    all_dates = historical_dates + predicted_dates
    padded_close = to_clean_series(df['Close']) + [None] * future_days
    padded_ma100 = to_clean_series(df['MA100']) + [None] * future_days
    padded_ma200 = to_clean_series(df['MA200']) + [None] * future_days

    last_actual_price = round(float(df['Close'].iloc[-1]), 2)
    padded_preds = [None] * (len(df) - 1) + [last_actual_price] + [round(float(p), 2) for p in future_preds]

    return {
        "ticker": ticker,
        "company_name": resolve_company_name(ticker),
        "currency": currency,
        "current_price": round(current_price, 2),
        "max_price": max_price,
        "min_price": min_price,
        "price_target_30d": round(price_target_30d, 2),
        "upside_downside": round(upside_downside, 2),
        "consensus": consensus,
        "dates": all_dates,
        "close_prices": padded_close,
        "ma_100": padded_ma100,
        "ma_200": padded_ma200,
        "predictions": padded_preds,
    }


STALE_CACHE_TTL = 86400  # 24 hours

class StockPredictionAPIView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'forecast'

    def post(self, request):
        raw_ticker = request.data.get('ticker', 'AAPL').strip().upper()
        clean_nse = raw_ticker.replace('.NR', '').replace('.KE', '')
        is_nse = raw_ticker.endswith(('.NR', '.KE')) or clean_nse in NSE_STOCKS
        currency = "KES" if is_nse else "USD"
        display_ticker = f"{clean_nse}.NR" if is_nse else raw_ticker
        cache_key = f"stock_predict:{display_ticker}:{currency}"
        stale_key = f"{cache_key}:stale"

        cached_payload = cache.get(cache_key)
        if cached_payload is not None:
            return Response(cached_payload, status=status.HTTP_200_OK)

        stale_payload = cache.get(stale_key)

        try:
            df = pd.DataFrame()
            if is_nse:
                for suffix in ['.NR', '.KE']:
                    attempt = yf.Ticker(f"{clean_nse}{suffix}").history(period="1y")
                    if not attempt.empty:
                        df = attempt
                        df.reset_index(inplace=True)
                        break
                if df.empty:
                    df = generate_nse_fallback_df(clean_nse)
            else:
                stock = yf.Ticker(raw_ticker)
                df = stock.history(period="1y")
                if df.empty:
                    if stale_payload is not None:
                        return Response(
                            {**stale_payload, "stale": True},
                            status=status.HTTP_200_OK,
                        )
                    return Response(
                        {"error": f"Invalid ticker symbol: {raw_ticker}"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                df.reset_index(inplace=True)

            data = analyze_dataframe(df, display_ticker, currency=currency)
            payload = {**data, "stale": False}
            cache.set(cache_key, payload, timeout=900)
            cache.set(stale_key, payload, timeout=STALE_CACHE_TTL)
            return Response(payload, status=status.HTTP_200_OK)

        except Exception as e:
            if stale_payload is not None:
                return Response(
                    {**stale_payload, "stale": True},
                    status=status.HTTP_200_OK,
                )
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

class StockScreenerAPIView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'screener'

    def get(self, request):
        market = request.query_params.get('market', 'US').upper()
        cache_key = f"stock_screener:{market}"
        stale_key = f"{cache_key}:stale"

        cached_payload = cache.get(cache_key)
        if cached_payload is not None:
            return Response(cached_payload, status=status.HTTP_200_OK)

        stale_payload = cache.get(stale_key)
        screener_data = []

        if market == 'NSE':
            for symbol, meta in NSE_STOCKS.items():
                df = generate_nse_fallback_df(symbol)
                current_price, target_price, upside, consensus = quick_forecast_metrics(df['Close'])
                screener_data.append({
                    "ticker": f"{symbol}.NR",
                    "company": meta["name"],
                    "sector": meta["sector"],
                    "currency": "KES",
                    "market_cap": meta["market_cap"],
                    "price": current_price,
                    "price_target": target_price,
                    "upside_downside": upside,
                    "consensus": consensus,
                })
        else:
            tickers = list(US_STOCK_META.keys())
            try:
                batch_df = yf.download(
                    tickers,
                    period="1y",
                    group_by="ticker",
                    progress=False,
                    threads=True,
                )
                for ticker, meta in US_STOCK_META.items():
                    try:
                        if ticker not in batch_df.columns.get_level_values(0):
                            continue
                        close_series = batch_df[ticker]['Close'].dropna()
                        if len(close_series) < 30:
                            continue
                        current_price, target_price, upside, consensus = quick_forecast_metrics(
                            close_series
                        )
                        screener_data.append({
                            "ticker": ticker,
                            "company": meta["name"],
                            "sector": meta["sector"],
                            "currency": "USD",
                            "market_cap": meta["market_cap"],
                            "price": current_price,
                            "price_target": target_price,
                            "upside_downside": upside,
                            "consensus": consensus,
                        })
                    except Exception:
                        continue
            except Exception as e:
                if stale_payload is not None:
                    return Response(
                        {**stale_payload, "stale": True},
                        status=status.HTTP_200_OK,
                    )
                return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        if not screener_data and stale_payload is not None:
            return Response(
                {**stale_payload, "stale": True},
                status=status.HTTP_200_OK,
            )

        avg_upside = (
            round(
                sum(item["upside_downside"] for item in screener_data) / len(screener_data),
                2,
            )
            if screener_data
            else 0.0
        )

        payload = {
            "market": market,
            "currency": "KES" if market == "NSE" else "USD",
            "total_companies": len(screener_data),
            "average_upside": avg_upside,
            "stale": False,
            "stocks": screener_data,
        }
        cache.set(cache_key, payload, timeout=900)
        cache.set(stale_key, payload, timeout=STALE_CACHE_TTL)
        return Response(payload, status=status.HTTP_200_OK)


class KenyanMMFListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        avg_kes_gross = round(sum(f["gross_yield"] for f in KENYAN_KES_MMFS) / len(KENYAN_KES_MMFS), 2)
        avg_kes_net = round(sum(f["net_yield"] for f in KENYAN_KES_MMFS) / len(KENYAN_KES_MMFS), 2)
        return Response({
            "total_kes_funds": len(KENYAN_KES_MMFS),
            "total_usd_funds": len(KENYAN_USD_MMFS),
            "average_kes_gross": avg_kes_gross,
            "average_kes_net": avg_kes_net,
            "kes_funds": KENYAN_KES_MMFS,
            "usd_funds": KENYAN_USD_MMFS,
        }, status=status.HTTP_200_OK)


class WatchlistListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = WatchlistSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Watchlist.objects.filter(user=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        symbol = self.request.data.get('symbol', '').strip().upper()
        provided_name = self.request.data.get('name', '').strip()
        asset_type = self.request.data.get('asset_type', 'STOCK')
        if asset_type == 'STOCK' and (not provided_name or provided_name.upper() == symbol):
            provided_name = resolve_company_name(symbol)
        serializer.save(user=self.request.user, symbol=symbol, name=provided_name)


class WatchlistDeleteAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, symbol):
        Watchlist.objects.filter(user=request.user, symbol=symbol.upper()).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


def resolve_company_name(raw_ticker):
    clean_nse = raw_ticker.replace('.NR', '').replace('.KE', '').upper()
    if clean_nse in NSE_STOCKS:
        return NSE_STOCKS[clean_nse]["name"]
    if raw_ticker.upper() in US_STOCK_META:
        return US_STOCK_META[raw_ticker.upper()]["name"]
    try:
        info = yf.Ticker(raw_ticker).info
        return info.get("shortName") or info.get("longName") or raw_ticker.upper()
    except Exception:
        return raw_ticker.upper()


class FXRateAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        cache_key = "fx_rate:USD_KES"
        cached_fx = cache.get(cache_key)
        if cached_fx is not None:
            return Response(cached_fx, status=status.HTTP_200_OK)

        try:
            ticker = yf.Ticker('KES=X')
            hist = ticker.history(period='2d')
            if not hist.empty:
                current_rate = float(hist['Close'].iloc[-1])
                prev_rate = float(hist['Close'].iloc[-2]) if len(hist) > 1 else current_rate
                change = float(((current_rate - prev_rate) / prev_rate) * 100)
                payload = {
                    'currency_pair': 'USD/KES',
                    'rate': round(current_rate, 2),
                    'change_percent': round(change, 2),
                }
                cache.set(cache_key, payload, timeout=600)
                return Response(payload)
        except Exception as e:
            print(f"FX Fetch Error: {e}")
        return Response({'currency_pair': 'USD/KES', 'rate': 130.0, 'change_percent': 0.0})


class HoldingViewSet(viewsets.ModelViewSet):
    serializer_class = HoldingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Holding.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)