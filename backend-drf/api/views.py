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
            current_price = round(float(df['Close'].iloc[-1]), 2)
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
            
            # Generate future business-day dates
            last_date = df['Date'].iloc[-1]
            future_dates = pd.bdate_range(start=last_date + timedelta(days=1), periods=future_days)
            
            # Format historical data for response
            df = df.fillna(0)
            historical_dates = df['Date'].dt.strftime('%Y-%m-%d').tolist()
            predicted_dates = future_dates.strftime('%Y-%m-%d').tolist()
            
            # Combine historical dates with future prediction dates for seamless charting
            all_dates = historical_dates + predicted_dates
            
            # Pad historical prices with nulls for future slots, and vice versa
            padded_close = df['Close'].tolist() + [None] * future_days
            padded_ma100 = df['MA100'].tolist() + [None] * future_days
            padded_ma200 = df['MA200'].tolist() + [None] * future_days
            
            # For predictions line, align with historical end point for visual continuity
            last_actual_price = df['Close'].iloc[-1]
            padded_preds = [None] * (len(df) - 1) + [last_actual_price] + list(future_preds)

            data = {
                "ticker": ticker,
                "current_price": current_price,
                "max_price": max_price,
                "min_price": min_price,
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
        # List of popular stocks to feature in our screener table
        watchlist = ['AAPL', 'MSFT', 'TSLA', 'GOOGL', 'NVDA', 'AMZN', 'META']
        screener_data = []

        for ticker in watchlist:
            try:
                stock = yf.Ticker(ticker)
                df = stock.history(period="1y")
                
                if df.empty:
                    continue
                
                # Basic info
                info = stock.info
                company_name = info.get('longName', ticker)
                market_cap = info.get('marketCap', 0)
                current_price = float(df['Close'].iloc[-1])
                
                # ML Linear Regression Forecast for next 30 days
                df.reset_index(inplace=True)
                df['DayIndex'] = np.arange(len(df))
                X = df[['DayIndex']]
                y = df['Close']
                
                model = LinearRegression()
                model.fit(X, y)
                
                last_day_index = df['DayIndex'].iloc[-1]
                future_indices = np.array([[last_day_index + 30]])
                predicted_price = float(model.predict(future_indices)[0])
                
                # Calculate Upside / Downside percentage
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
                print(f"Error processing {ticker}: {e}")
                continue

        return Response(screener_data, status=status.HTTP_200_OK)