import secrets

from django.db import transaction, IntegrityError
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.http import Http404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated,AllowAny
from rest_framework.exceptions import PermissionDenied

from listings.models import Listing
from .models import Claim,Rating
from .serializers import ClaimSerializer,RatingSerializer
from django.db.models import Avg,Count
from django.contrib.auth import get_user_model

User=get_user_model()
class IsNGO:
    @staticmethod
    def check(user):
        if user.user_type != 'ngo':
            raise PermissionDenied("Only NGOs can perform this action.")


class ClaimListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        IsNGO.check(request.user)

        claims = Claim.objects.filter(
            ngo=request.user
        ).order_by('-claimed_at')

        serializer = ClaimSerializer(claims, many=True)
        return Response(serializer.data)

    def post(self, request):
        IsNGO.check(request.user)

        serializer = ClaimSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        listing_id = serializer.validated_data['listing'].id

        try:
            with transaction.atomic():
                listing = get_object_or_404(
                    Listing.objects.select_for_update(),
                    id=listing_id
                )

                if listing.is_restricted and not request.user.is_licensed:
                    raise Http404

                if listing.safe_until <= timezone.now():
                    return Response(
                        {"detail": "This listing has expired."},
                        status=status.HTTP_410_GONE
                    )

                if listing.status != 'listed':
                    return Response(
                        {"detail": "This listing is already claimed or unavailable."},
                        status=status.HTTP_409_CONFLICT
                    )

                active_claim = Claim.objects.filter(
                    listing=listing
                ).exclude(status='released').exists()

                if active_claim:
                    return Response(
                        {"detail": "This listing has already been claimed."},
                        status=status.HTTP_409_CONFLICT
                    )

                claim = Claim.objects.create(
                    listing=listing,
                    ngo=request.user,
                    volunteer_name=serializer.validated_data['volunteer_name'],
                    volunteer_phone=serializer.validated_data['volunteer_phone'],
                    pickup_code=str(secrets.randbelow(9000) + 1000),
                    listing_title=listing.title,
                    source_name=listing.source_name,
                    portions_claimed=listing.portions,
                    estimated_weight_kg=listing.estimated_weight_kg
                )

                listing.status = 'claimed'
                listing.save(update_fields=['status'])

            return Response(
                ClaimSerializer(claim).data,
                status=status.HTTP_201_CREATED
            )

        except IntegrityError:
            return Response(
                {"detail": "This listing has already been claimed."},
                status=status.HTTP_409_CONFLICT
            )


class ClaimDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        IsNGO.check(request.user)

        claim = get_object_or_404(
            Claim,
            pk=pk,
            ngo=request.user
        )

        return Response(ClaimSerializer(claim).data)


class PickupVerificationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        IsNGO.check(request.user)

        claim = get_object_or_404(
            Claim.objects.select_related('listing'),
            pk=pk,
            ngo=request.user
        )

        if claim.status != 'claimed':
            return Response(
                {"detail": "This claim cannot be picked up."},
                status=status.HTTP_400_BAD_REQUEST
            )

        pickup_code = request.data.get('pickup_code')

        if not pickup_code or str(pickup_code) != claim.pickup_code:
            return Response(
                {"detail": "Invalid pickup code."},
                status=status.HTTP_400_BAD_REQUEST
            )

        claim.status = 'picked_up'
        claim.picked_up_at = timezone.now()
        claim.save(update_fields=['status', 'picked_up_at'])

        listing = claim.listing
        listing.status = 'picked_up'
        listing.save(update_fields=['status'])

        return Response(ClaimSerializer(claim).data)


class DistributionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        IsNGO.check(request.user)

        claim = get_object_or_404(
            Claim.objects.select_related('listing'),
            pk=pk,
            ngo=request.user
        )

        if claim.status != 'picked_up':
            return Response(
                {"detail": "Food must be picked up before distribution."},
                status=status.HTTP_400_BAD_REQUEST
            )

        people_fed = request.data.get('people_fed')

        try:
            people_fed = int(people_fed)
            if people_fed <= 0:
                raise ValueError
        except (TypeError, ValueError):
            return Response(
                {"people_fed": ["Enter a valid positive number."]},
                status=status.HTTP_400_BAD_REQUEST
            )

        claim.people_fed = people_fed
        claim.status = 'distributed'
        claim.distributed_at = timezone.now()
        claim.save(
            update_fields=['people_fed', 'status', 'distributed_at']
        )

        listing = claim.listing
        listing.status = 'distributed'
        listing.save(update_fields=['status'])

        return Response(ClaimSerializer(claim).data)


class ClaimReleaseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        IsNGO.check(request.user)

        claim = get_object_or_404(
            Claim.objects.select_related('listing'),
            pk=pk,
            ngo=request.user
        )

        if claim.status != 'claimed':
            return Response(
                {"detail": "Only claims awaiting pickup can be released."},
                status=status.HTTP_400_BAD_REQUEST
            )

        claim.status = 'released'
        claim.save(update_fields=['status'])

        listing = claim.listing

        if listing.safe_until > timezone.now():
            listing.status = 'listed'
            listing.save(update_fields=['status'])
        else:
            listing.status = 'cancelled'
            listing.save(update_fields=['status'])

        return Response(ClaimSerializer(claim).data)
    
    
class ClaimRatingView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        if request.user.user_type != 'donor':
            raise PermissionDenied(
                "Only donors can rate NGOs."
            )

        claim = get_object_or_404(
            Claim.objects.select_related('listing', 'ngo'),
            pk=pk
        )

        if claim.listing.donor_id != request.user.id:
            raise PermissionDenied(
                "You can only rate NGOs that collected your food."
            )

        if claim.status != 'distributed':
            return Response(
                {"detail": "You can rate only after food distribution."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if Rating.objects.filter(claim=claim).exists():
            return Response(
                {"detail": "You have already rated this NGO for this claim."},
                status=status.HTTP_409_CONFLICT
            )

        serializer = RatingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        rating = Rating.objects.create(
            claim=claim,
            rating=serializer.validated_data['rating']
        )

        return Response(
            RatingSerializer(rating).data,
            status=status.HTTP_201_CREATED
        )


class NGORatingView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, ngo_id):

        ngo = get_object_or_404(
            User,
            pk=ngo_id,
            user_type='ngo'
        )

        ratings = Rating.objects.filter(
            claim__ngo=ngo
        )

        result = ratings.aggregate(
            average_rating=Avg('rating'),
            total_ratings=Count('id')
        )

        return Response({
            "ngo_id": ngo.id,
            "username": ngo.username,
            "average_rating": (
                round(result['average_rating'], 2)
                if result['average_rating'] is not None
                else 0
            ),
            "total_ratings": result['total_ratings']
        })