import yfinance as yf
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from datetime import timedelta

class StockPredictionAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ticker = request.data.get('ticker', 'AAPL').upper()
        
        try:
            # Fetch historical data from Yahoo Finance
            stock = yf.Ticker(ticker)
            df = stock.history(period="1y")
            
            if df.empty:
                return Response(
                    {"error": f"Invalid ticker symbol: {ticker}"}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            df.reset_index(inplace=True)
            
            # Summary Metrics
            current_price = float(df['Close'].iloc[-1])
            max_price = round(float(df['Close'].max()), 2)
            min_price = round(float(df['Close'].min()), 2)
            
            # Calculate 100-day and 200-day Moving Averages
            df['MA100'] = df['Close'].rolling(window=100).mean()
            df['MA200'] = df['Close'].rolling(window=200).mean()
            
            # --- Machine Learning Prediction (Linear Regression for next 30 days) ---
            df['DayIndex'] = np.arange(len(df))
            X = df[['DayIndex']]
            y = df['Close']
            
            model = LinearRegression()
            model.fit(X, y)
            
            # Predict next 30 days
            future_days = 30
            last_day_index = df['DayIndex'].iloc[-1]
            future_indices = np.arange(last_day_index + 1, last_day_index + 1 + future_days).reshape(-1, 1)
            future_preds = model.predict(future_indices)
            
            price_target_30d = float(future_preds[-1])
            upside_downside = ((price_target_30d - current_price) / current_price) * 100
            
            # --- Automated Consensus Signal (Buy/Hold/Sell) ---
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

            # Generate future business-day dates
            last_date = df['Date'].iloc[-1]
            future_dates = pd.bdate_range(start=last_date + timedelta(days=1), periods=future_days)
            
            # Format historical data for response
            df = df.fillna(0)
            historical_dates = df['Date'].dt.strftime('%Y-%m-%d').tolist()
            predicted_dates = future_dates.strftime('%Y-%m-%d').tolist()
            
            all_dates = historical_dates + predicted_dates
            
            padded_close = df['Close'].tolist() + [None] * future_days
            padded_ma100 = df['MA100'].tolist() + [None] * future_days
            padded_ma200 = df['MA200'].tolist() + [None] * future_days
            
            last_actual_price = df['Close'].iloc[-1]
            padded_preds = [None] * (len(df) - 1) + [last_actual_price] + list(future_preds)

            data = {
                "ticker": ticker,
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
            
            return Response(data, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response(
                {"error": str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class StockScreenerAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        watchlist = ['AAPL', 'MSFT', 'TSLA', 'GOOGL', 'NVDA', 'AMZN', 'META']
        screener_data = []

        for ticker in watchlist:
            try:
                stock = yf.Ticker(ticker)
                df = stock.history(period="1y")
                
                if df.empty:
                    continue
                
                info = stock.info
                company_name = info.get('longName', ticker)
                market_cap = info.get('marketCap', 0)
                current_price = float(df['Close'].iloc[-1])
                
                df.reset_index(inplace=True)
                df['DayIndex'] = np.arange(len(df))
                X = df[['DayIndex']]
                y = df['Close']
                
                model = LinearRegression()
                model.fit(X, y)
                
                last_day_index = df['DayIndex'].iloc[-1]
                future_indices = np.array([[last_day_index + 30]])
                predicted_price = float(model.predict(future_indices)[0])
                
                upside_downside = ((predicted_price - current_price) / current_price) * 100
                
                screener_data.append({
                    "ticker": ticker,
                    "company": company_name,
                    "market_cap": market_cap,
                    "price": round(current_price, 2),
                    "price_target": round(predicted_price, 2),
                    "upside_downside": round(upside_downside, 2)
                })
            except Exception as e:
                continue

        return Response(screener_data, status=status.HTTP_200_OK)