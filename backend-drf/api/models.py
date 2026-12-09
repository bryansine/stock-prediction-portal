from django.db import models
from django.conf import settings
from django.contrib.auth.models import User

class Watchlist(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='watchlist')
    symbol = models.CharField(max_length=50)
    name = models.CharField(max_length=255)
    asset_type = models.CharField(max_length=20, default='STOCK')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'symbol')

    def __str__(self):
        return f"{self.user.username} - {self.symbol}"


class Holding(models.Model):
    ASSET_TYPE_CHOICES = [
        ('STOCK', 'Stock'),
        ('MMF', 'Money Market Fund'),
    ]
    CURRENCY_CHOICES = [
        ('KES', 'KES'),
        ('USD', 'USD'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='holdings',
    )
    symbol = models.CharField(max_length=32)
    name = models.CharField(max_length=160, blank=True)
    asset_type = models.CharField(max_length=10, choices=ASSET_TYPE_CHOICES, default='STOCK')
    currency = models.CharField(max_length=3, choices=CURRENCY_CHOICES, default='KES')
    quantity = models.DecimalField(max_digits=16, decimal_places=4)
    entry_price = models.DecimalField(max_digits=16, decimal_places=4)
    notes = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at', '-created_at']

    def __str__(self):
        return f"{self.user.username} - {self.symbol} ({self.quantity})"