from datetime import timedelta
from decimal import Decimal

from django.db.models import Count, Sum
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied

from listings.models import Listing
from claims.models import Claim


def decimal_string(value):
    return f"{Decimal(value or 0):.2f}"


def percentage(numerator, denominator):
    if denominator == 0:
        return "0.00"

    return f"{(numerator / denominator) * 100:.2f}"


def get_last_seven_days():
    today = timezone.localdate()

    return [
        today - timedelta(days=i)
        for i in reversed(range(7))
    ]


class DonorDashboardView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.user_type != 'donor':
            raise PermissionDenied(
                "Only donors can access this dashboard."
            )

        today = timezone.localdate()
        month_start = today.replace(day=1)

        listings = Listing.objects.filter(
            donor=request.user
        )

        claims = Claim.objects.filter(
            listing__donor=request.user
        )

        total_listings = listings.count()

        active_listings = listings.filter(
            status='listed',
            safe_until__gt=timezone.now()
        ).count()

        claimed_listings = listings.filter(
            status='claimed'
        ).count()

        picked_up_listings = listings.filter(
            status='picked_up'
        ).count()

        distributed_listings = listings.filter(
            status='distributed'
        ).count()

        expired_listings = listings.filter(
            status='listed',
            safe_until__lte=timezone.now()
        ).count()

        distributed_claims = claims.filter(
            status='distributed'
        )

        rescued_weight = distributed_claims.aggregate(
            total=Sum('estimated_weight_kg')
        )['total']

        # Average time between listing creation and claiming.
        claim_times = claims.filter(
            claimed_at__isnull=False
        ).exclude(
            status='released'
        ).values(
            'listing__created_at',
            'claimed_at'
        )

        durations = [
            (item['claimed_at'] - item['listing__created_at']).total_seconds() / 60
            for item in claim_times
            if item['claimed_at'] and item['listing__created_at']
        ]

        average_claim_minutes = (
            f"{sum(durations) / len(durations):.2f}"
            if durations else "0.00"
        )

        waste_rate = percentage(
            expired_listings,
            total_listings
        )

        # Seven-day listing and rescue chart.
        weekly_chart = []

        for day in get_last_seven_days():

            start = timezone.make_aware(
                timezone.datetime.combine(
                    day,
                    timezone.datetime.min.time()
                )
            )

            end = start + timedelta(days=1)

            daily_listings = listings.filter(
                created_at__gte=start,
                created_at__lt=end
            ).count()

            daily_rescues = distributed_claims.filter(
                distributed_at__gte=start,
                distributed_at__lt=end
            ).count()

            weekly_chart.append({
                "date": day.isoformat(),
                "listings": daily_listings,
                "rescues": daily_rescues
            })

        # Listing status breakdown.
        status_breakdown = []

        for value, label in Listing.STATUS_CHOICES:
            count = (
                active_listings
                if value == 'listed'
                else listings.filter(status=value).count()
            )

            status_breakdown.append({
                "status": value,
                "label": label,
                "count": count
            })

        status_breakdown.append({
            "status": "expired",
            "label": "Expired Unclaimed",
            "count": expired_listings
        })

        # Category breakdown.
        category_breakdown = []

        for category, label in Listing.CATEGORY_CHOICES:

            category_breakdown.append({
                "category": category,
                "count": listings.filter(
                    category=category
                ).count()
            })

        # Top NGOs by number of completed rescues.
        top_ngos = list(
            distributed_claims
            .values('ngo__username')
            .annotate(
                total_rescues=Count('id'),
                people_fed=Sum('people_fed')
            )
            .order_by('-total_rescues')[:5]
        )

        return Response({

            "summary": {
                "total_listings": total_listings,
                "active_listings": active_listings,
                "claimed_listings": claimed_listings,
                "picked_up_listings": picked_up_listings,
                "distributed_listings": distributed_listings,
                "expired_unclaimed_listings": expired_listings,
                "total_rescued_weight_kg": decimal_string(
                    rescued_weight
                ),
                "average_minutes_to_claim": average_claim_minutes,
                "waste_rate_percent": waste_rate
            },

            "weekly_chart": weekly_chart,

            "status_breakdown": status_breakdown,

            "category_breakdown": category_breakdown,

            "top_ngos": top_ngos
        })


class NGODashboardView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.user_type != 'ngo':
            raise PermissionDenied(
                "Only NGOs can access this dashboard."
            )

        claims = Claim.objects.filter(
            ngo=request.user
        )

        total_claims = claims.count()

        active_claims = claims.filter(
            status='claimed'
        ).count()

        picked_up_claims = claims.filter(
            status='picked_up'
        ).count()

        distributed_claims = claims.filter(
            status='distributed'
        )

        distributed_count = distributed_claims.count()

        released_claims = claims.filter(
            status='released'
        ).count()

        total_people_fed = distributed_claims.aggregate(
            total=Sum('people_fed')
        )['total'] or 0

        today = timezone.localdate()
        month_start = today.replace(day=1)

        monthly_collections = claims.filter(
            picked_up_at__date__gte=month_start,
            picked_up_at__date__lte=today
        ).exclude(
            status='released'
        )

        monthly_weight = monthly_collections.aggregate(
            total=Sum('estimated_weight_kg')
        )['total']

        eligible_claims = total_claims - released_claims

        completion_rate = percentage(
            distributed_count,
            eligible_claims
        )

        # Seven-day rescue chart.
        weekly_chart = []

        for day in get_last_seven_days():

            start = timezone.make_aware(
                timezone.datetime.combine(
                    day,
                    timezone.datetime.min.time()
                )
            )

            end = start + timedelta(days=1)

            daily_claims = distributed_claims.filter(
                distributed_at__gte=start,
                distributed_at__lt=end
            )

            weekly_chart.append({
                "date": day.isoformat(),
                "rescues": daily_claims.count(),
                "people_fed": daily_claims.aggregate(
                    total=Sum('people_fed')
                )['total'] or 0
            })

        # Claim status breakdown.
        status_breakdown = []

        for value, label in Claim.STATUS_CHOICES:
            status_breakdown.append({
                "status": value,
                "label": label,
                "count": claims.filter(status=value).count()
            })
        # Rescues by area.
        rescues_by_area = list(
            distributed_claims
            .values('listing__area')
            .annotate(
                total_rescues=Count('id'),
                people_fed=Sum('people_fed'),
                weight_kg=Sum('estimated_weight_kg')
            )
            .order_by('-total_rescues')
        )

        for item in rescues_by_area:
            item['area'] = item.pop('listing__area')
            item['weight_kg'] = decimal_string(
                item['weight_kg']
            )

        return Response({

            "summary": {
                "total_claims": total_claims,
                "active_claims": active_claims,
                "picked_up_claims": picked_up_claims,
                "distributed_claims": distributed_count,
                "released_claims": released_claims,
                "total_people_fed": total_people_fed,
                "kg_collected_this_month": decimal_string(
                    monthly_weight
                ),
                "completion_rate_percent": completion_rate
            },

            "weekly_chart": weekly_chart,

            "status_breakdown": status_breakdown,

            "rescues_by_area": rescues_by_area
        })