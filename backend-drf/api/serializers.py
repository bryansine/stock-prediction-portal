from rest_framework import serializers
#from rest_framework import serializers

from .models import Watchlist

class WatchlistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Watchlist
        fields = ['id', 'symbol', 'name', 'asset_type', 'created_at']
        read_only_fields = ['id', 'created_at']