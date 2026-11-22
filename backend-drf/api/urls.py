#from django.urls import path
from django.urls import path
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
]
