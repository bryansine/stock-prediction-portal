
from django.urls import path
from .views import HoldingViewSet
# from django.urls import include, path
from django.urls import include, path
from accounts import views as UserViews
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import (
    StockPredictionAPIView, 
    StockScreenerAPIView, 
    KenyanMMFListAPIView,
    WatchlistListCreateAPIView,
    WatchlistDeleteAPIView,
    FXRateAPIView,
)

router = DefaultRouter()
router.register(r'holdings', HoldingViewSet, basename='holding')

urlpatterns = [
    path('register/', UserViews.RegisterView.as_view()),
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('predict/', StockPredictionAPIView.as_view(), name='stock_predict'),
    path('screener/', StockScreenerAPIView.as_view(), name='stock_screener'),
    path('mmfs/', KenyanMMFListAPIView.as_view(), name='kenyan_mmfs'),
    path('watchlist/', WatchlistListCreateAPIView.as_view(), name='watchlist_list_create'),
    path('watchlist/<str:symbol>/', WatchlistDeleteAPIView.as_view(), name='watchlist_delete'),
    path('fx-rate/', FXRateAPIView.as_view(), name='fx-rate'),
    path('', include(router.urls)),

]


