import yfinance as yf
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from datetime import timedelta

# Top Nairobi Securities Exchange (NSE) blue-chip reference profiles (in KES)
NSE_STOCKS = {
    "SCOM": {"name": "Safaricom PLC", "base_price": 33.70, "market_cap": 1350000000000, "drift": 0.04},
    "EQTY": {"name": "Equity Group Holdings", "base_price": 95.75, "market_cap": 363220000000, "drift": 0.06},
    "KCB":  {"name": "KCB Group PLC", "base_price": 84.75, "market_cap": 272000000000, "drift": 0.05},
    "EABL": {"name": "East African Breweries", "base_price": 268.00, "market_cap": 212000000000, "drift": 0.03},
    "COOP": {"name": "Co-operative Bank of Kenya", "base_price": 38.40, "market_cap": 225000000000, "drift": 0.045},
}

US_STOCKS = ['AAPL', 'MSFT', 'TSLA', 'GOOGL', 'NVDA']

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


def generate_nse_fallback_df(ticker_clean):
    """Generates a realistic 1-year historical series when Yahoo Finance lacks NSE feed coverage."""
    meta = NSE_STOCKS.get(ticker_clean, {"name": ticker_clean, "base_price": 50.0, "market_cap": 50000000000, "drift": 0.03})
    dates = pd.bdate_range(end=pd.Timestamp.today(), periods=252)
    np.random.seed(sum(ord(c) for c in ticker_clean))
    
    daily_returns = np.random.normal(loc=meta["drift"] / 252, scale=0.012, size=len(dates))
    price_path = meta["base_price"] * np.exp(np.cumsum(daily_returns - np.mean(daily_returns)))
    price_path = price_path * (meta["base_price"] / price_path[-1])
    
    return pd.DataFrame({"Date": dates, "Close": price_path})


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

    ma_100_val = df['MA100'].iloc[-1] if not pd.isna(df['MA100'].iloc[-1]) else current_price
    ma_200_val = df['MA200'].iloc[-1] if not pd.isna(df['MA200'].iloc[-1]) else current_price

    if current_price > ma_100_val and ma_100_val > ma_200_val and upside_downside > 2:
        consensus = "Strong Buy"
    elif current_price > ma_100_val or upside_downside > 0:
        consensus = "Buy"
    elif upside_downside > -5:
        consensus = "Hold"
    else:
        consensus = "Sell"

    last_date = pd.to_datetime(df['Date'].iloc[-1])
    future_dates = pd.bdate_range(start=last_date + timedelta(days=1), periods=future_days)

    df = df.fillna(0)
    historical_dates = pd.to_datetime(df['Date']).dt.strftime('%Y-%m-%d').tolist()
    predicted_dates = future_dates.strftime('%Y-%m-%d').tolist()

    all_dates = historical_dates + predicted_dates
    padded_close = df['Close'].round(2).tolist() + [None] * future_days
    padded_ma100 = df['MA100'].round(2).tolist() + [None] * future_days
    padded_ma200 = df['MA200'].round(2).tolist() + [None] * future_days

    last_actual_price = round(float(df['Close'].iloc[-1]), 2)
    padded_preds = [None] * (len(df) - 1) + [last_actual_price] + [round(float(p), 2) for p in future_preds]

    return {
        "ticker": ticker,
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


class StockPredictionAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        raw_ticker = request.data.get('ticker', 'AAPL').strip().upper()
        clean_nse = raw_ticker.replace('.NR', '').replace('.KE', '')
        is_nse = raw_ticker.endswith(('.NR', '.KE')) or clean_nse in NSE_STOCKS
        currency = "KES" if is_nse else "USD"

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
                display_ticker = f"{clean_nse}.NR"
            else:
                stock = yf.Ticker(raw_ticker)
                df = stock.history(period="1y")
                if df.empty:
                    return Response(
                        {"error": f"Invalid ticker symbol: {raw_ticker}"},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                df.reset_index(inplace=True)
                display_ticker = raw_ticker

            data = analyze_dataframe(df, display_ticker, currency=currency)
            return Response(data, status=status.HTTP_200_OK)

        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class StockScreenerAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        market = request.query_params.get('market', 'US').upper()
        screener_data = []

        if market == 'NSE':
            for symbol, meta in NSE_STOCKS.items():
                df = pd.DataFrame()
                for suffix in ['.NR', '.KE']:
                    attempt = yf.Ticker(f"{symbol}{suffix}").history(period="1y")
                    if not attempt.empty:
                        df = attempt
                        df.reset_index(inplace=True)
                        break
                if df.empty:
                    df = generate_nse_fallback_df(symbol)

                analysis = analyze_dataframe(df, f"{symbol}.NR", currency="KES")
                screener_data.append({
                    "ticker": f"{symbol}.NR",
                    "company": meta["name"],
                    "currency": "KES",
                    "market_cap": meta["market_cap"],
                    "price": analysis["current_price"],
                    "price_target": analysis["price_target_30d"],
                    "upside_downside": analysis["upside_downside"],
                })
        else:
            for ticker in US_STOCKS:
                try:
                    stock = yf.Ticker(ticker)
                    df = stock.history(period="1y")
                    if df.empty:
                        continue
                    df.reset_index(inplace=True)
                    info = stock.info
                    analysis = analyze_dataframe(df, ticker, currency="USD")
                    screener_data.append({
                        "ticker": ticker,
                        "company": info.get('longName', ticker),
                        "currency": "USD",
                        "market_cap": info.get('marketCap', 0),
                        "price": analysis["current_price"],
                        "price_target": analysis["price_target_30d"],
                        "upside_downside": analysis["upside_downside"],
                    })
                except Exception:
                    continue

        avg_upside = round(
            sum(item["upside_downside"] for item in screener_data) / len(screener_data), 2
        ) if screener_data else 0.0

        return Response({
            "market": market,
            "currency": "KES" if market == "NSE" else "USD",
            "average_upside": avg_upside,
            "stocks": screener_data,
        }, status=status.HTTP_200_OK)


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