from django.urls import path, include
from accounts  import views as UserViews

urlpatterns = [
    path('', include('accounts.urls')),
    path('register/', UserViews.RegisterView.as_view())
       
]
 