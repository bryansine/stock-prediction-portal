from django.urls import path
from .views import StockPredictionAPIView, StockScreenerAPIView
from accounts import views as UserViews
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns = [
    path('register/', UserViews.RegisterView.as_view(), name='register'),
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('protected-view/', UserViews.ProtectedView.as_view()),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('predict/', StockPredictionAPIView.as_view(), name='stock-predict'),

    path('screener/', StockScreenerAPIView.as_view(), name='stock-screener'),
]
