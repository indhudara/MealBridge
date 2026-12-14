from rest_framework import serializers
from .models import Claim, Rating


class ClaimSerializer(serializers.ModelSerializer):
    class Meta:
        model = Claim
        fields = [
            'id',
            'listing',
            'ngo',
            'volunteer_name',
            'volunteer_phone',
            'pickup_code',
            'status',
            'people_fed',
            'listing_title',
            'source_name',
            'portions_claimed',
            'estimated_weight_kg',
            'claimed_at',
            'picked_up_at',
            'distributed_at'
        ]

        read_only_fields = [
            'id',
            'ngo',
            'pickup_code',
            'status',
            'listing_title',
            'source_name',
            'portions_claimed',
            'estimated_weight_kg',
            'claimed_at',
            'picked_up_at',
            'distributed_at'
        ]

        validators = []


class RatingSerializer(serializers.ModelSerializer):

    class Meta:
        model = Rating
        fields = ['rating', 'created_at']
        read_only_fields = ['created_at']

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError(
                "Rating must be between 1 and 5."
            )
        return value