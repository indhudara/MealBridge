from rest_framework import serializers
from .models import Listing


class ListingSerializer(serializers.ModelSerializer):
    is_expired = serializers.ReadOnlyField()
    minutes_left = serializers.ReadOnlyField()
    is_available = serializers.ReadOnlyField()
    imageUrl = serializers.URLField(
    source='image_url',
    required=False,
    allow_blank=True
    )
    image_file = serializers.ImageField(
    required=False,
    allow_null=True,
    write_only=True
    )
    def to_representation(self, instance):
        data = super().to_representation(instance)

        if instance.image_file:
            request = self.context.get("request")
            image_url = instance.image_file.url

            if request:
                image_url = request.build_absolute_uri(image_url)

            data["imageUrl"] = image_url

        return data
    class Meta:
        model = Listing
        fields = [
            'id', 'title', 'source_name', 'category', 'city', 'area',
            'portions', 'estimated_weight_kg', 'food_type',
            'prepared_at', 'safe_until', 'imageUrl','image_file',
            'is_restricted', 'status', 'donor', 'created_at',
            'is_expired', 'minutes_left', 'is_available'
        ]

        read_only_fields = [
            'id', 'donor', 'status', 'created_at',
            'is_expired', 'minutes_left', 'is_available'
        ]


class MyListingSerializer(ListingSerializer):
    claimer = serializers.SerializerMethodField()
    pickup_code = serializers.SerializerMethodField()
    claim_status = serializers.SerializerMethodField()

    class Meta(ListingSerializer.Meta):
        fields = ListingSerializer.Meta.fields + [
            'claimer',
            'pickup_code',
            'claim_status'
        ]

    def get_claim(self, obj):
        claims = getattr(obj, 'donor_visible_claims', [])
        return claims[0] if claims else None

    def get_claimer(self, obj):
        claim = self.get_claim(obj)

        if not claim:
            return None

        existing_rating = getattr(claim, 'rating', None)

        return {
            'claim_id': claim.id,
            'ngo_id': claim.ngo.id,
            'ngo_username': claim.ngo.username,
            'volunteer_name': claim.volunteer_name,
            'volunteer_phone': claim.volunteer_phone,
            'rating': existing_rating.rating if existing_rating else None
        }

    def get_pickup_code(self, obj):
        claim = self.get_claim(obj)
        return claim.pickup_code if claim else None

    def get_claim_status(self, obj):
        claim = self.get_claim(obj)
        return claim.status if claim else None