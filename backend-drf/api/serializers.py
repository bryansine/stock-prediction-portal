from .models import Holding
from .models import Watchlist
from rest_framework import serializers


class WatchlistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Watchlist
        fields = ['id', 'symbol', 'name', 'asset_type', 'created_at']
        read_only_fields = ['id', 'created_at']



class HoldingSerializer(serializers.ModelSerializer):
    cost_basis = serializers.SerializerMethodField()

    class Meta:
        model = Holding
        fields = [
            'id',
            'symbol',
            'name',
            'asset_type',
            'currency',
            'quantity',
            'entry_price',
            'cost_basis',
            'notes',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'cost_basis', 'created_at', 'updated_at']

    def get_cost_basis(self, obj):
        return round(float(obj.quantity) * float(obj.entry_price), 2)

    def validate_symbol(self, value):
        cleaned = value.strip().upper()
        if not cleaned:
            raise serializers.ValidationError('Symbol is required.')
        return cleaned

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError('Quantity must be greater than zero.')
        return value

    def validate_entry_price(self, value):
        if value <= 0:
            raise serializers.ValidationError('Entry price must be greater than zero.')
        return value