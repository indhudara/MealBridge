from datetime import timedelta

from django.db.models import Q, Prefetch
from django.utils import timezone
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated, BasePermission
from rest_framework.pagination import PageNumberPagination
from rest_framework.exceptions import NotAuthenticated, PermissionDenied

from .models import Listing
from .serializers import ListingSerializer, MyListingSerializer
from claims.models import Claim


class IsDonor(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.user_type == 'donor'
        )


def get_visible_listings(request):

    queryset = Listing.objects.filter(
        status='listed',
        safe_until__gt=timezone.now()
    )

    user = request.user
    restricted = request.query_params.get('is_restricted')

    is_licensed_ngo = (
        user.is_authenticated
        and user.user_type == 'ngo'
        and user.is_licensed
    )

    if restricted == 'true':

        if not user.is_authenticated:
            raise NotAuthenticated(
                "Login required to view restricted listings."
            )

        if not is_licensed_ngo:
            raise PermissionDenied(
                "Only licensed NGOs can view restricted listings."
            )

        queryset = queryset.filter(is_restricted=True)

    elif restricted == 'false' or not is_licensed_ngo:
        queryset = queryset.filter(is_restricted=False)

    return queryset


class ListingPagination(PageNumberPagination):
    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 50


class ListingListCreateView(generics.ListCreateAPIView):

    serializer_class = ListingSerializer
    pagination_class = ListingPagination

    def get_permissions(self):

        if self.request.method == 'GET':
            return [AllowAny()]

        return [IsAuthenticated(), IsDonor()]

    def get_queryset(self):

        queryset = get_visible_listings(self.request)
        params = self.request.query_params

        category = params.get('category')
        area = params.get('area')
        food_type = params.get('food_type')
        source_name = params.get('source_name')
        min_portions = params.get('min_portions')
        search = params.get('search')

        if category:
            queryset = queryset.filter(category=category)

        if area:
            queryset = queryset.filter(area=area)

        if food_type:
            queryset = queryset.filter(food_type=food_type)

        if source_name:
            queryset = queryset.filter(source_name=source_name)

        if min_portions:
            try:
                queryset = queryset.filter(
                    portions__gte=int(min_portions)
                )
            except ValueError:
                pass

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(source_name__icontains=search)
            )

        allowed_orderings = [
            'safe_until', '-safe_until',
            'created_at', '-created_at',
            'portions', '-portions'
        ]

        ordering = params.get('ordering', 'safe_until')

        if ordering not in allowed_orderings:
            ordering = 'safe_until'

        return queryset.order_by(ordering)

    def perform_create(self, serializer):
        serializer.save(donor=self.request.user)


class ListingDetailView(generics.RetrieveAPIView):
    serializer_class = ListingSerializer

    def get_queryset(self):
        user = self.request.user

        if user.is_authenticated and user.user_type == 'donor':
            own_listings = Listing.objects.filter(donor=user)
            public_listings = get_visible_listings(self.request)

            return (own_listings | public_listings).distinct()

        return get_visible_listings(self.request)


class MyListingsView(generics.ListAPIView):

    serializer_class = MyListingSerializer
    permission_classes = [IsAuthenticated, IsDonor]
    pagination_class = ListingPagination

    def get_queryset(self):

        queryset = Listing.objects.filter(
            donor=self.request.user
        )

        params = self.request.query_params

        status_filter = params.get('status')
        search = params.get('search')

        if status_filter == 'expired':
            queryset = queryset.filter(
                status='listed',
                safe_until__lte=timezone.now()
            )

        elif status_filter == 'listed':
            queryset = queryset.filter(
                status='listed',
                safe_until__gt=timezone.now()
            )

        elif status_filter in dict(Listing.STATUS_CHOICES):
            queryset = queryset.filter(
                status=status_filter
            )

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(source_name__icontains=search)
                | Q(category__icontains=search)
                | Q(area__icontains=search)
                | Q(city__icontains=search)
            )

        return queryset.prefetch_related(
            Prefetch(
                'claims',
                queryset=Claim.objects.exclude(
                    status='released'
                ).select_related('ngo', 'rating').order_by('-claimed_at'),
                to_attr='donor_visible_claims'
            )
        ).order_by('-created_at')


class ListingUpdateView(generics.RetrieveUpdateAPIView):

    serializer_class = ListingSerializer
    permission_classes = [IsAuthenticated, IsDonor]

    def get_queryset(self):
        return Listing.objects.filter(
            donor=self.request.user,
            status='listed',
            safe_until__gt=timezone.now()
        )

class ListingCancelView(APIView):

    permission_classes = [IsAuthenticated, IsDonor]

    def delete(self, request, pk):

        listing = get_object_or_404(
            Listing,
            pk=pk,
            donor=request.user
        )

        if listing.status != 'listed':
            return Response(
                {"detail": "Only unclaimed listings can be cancelled."},
                status=status.HTTP_400_BAD_REQUEST
            )

        listing.status = 'cancelled'
        listing.save(update_fields=['status'])

        return Response(status=status.HTTP_204_NO_CONTENT)


class ExpiringListingsView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        queryset = get_visible_listings(request)

        expiry_limit = timezone.now() + timedelta(hours=2)

        queryset = queryset.filter(
            safe_until__lte=expiry_limit
        ).order_by('safe_until')

        serializer = ListingSerializer(queryset, many=True)

        return Response(serializer.data)


class AreasView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        areas = (
            get_visible_listings(request)
            .values_list('area', flat=True)
            .distinct()
            .order_by('area')
        )

        return Response(list(areas))