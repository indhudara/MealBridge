from django.urls import path

from .views import (
    ListingListCreateView,
    ListingDetailView,
    ListingUpdateView,
    ListingCancelView,
    MyListingsView,
    ExpiringListingsView,
    AreasView,
)

urlpatterns = [
    path('listings/', ListingListCreateView.as_view(), name='listing-list'),

    path('listings/expiring/', ExpiringListingsView.as_view(), name='expiring-listings'),

    path('listings/mine/', MyListingsView.as_view(), name='my-listings'),

    path('listings/<int:pk>/edit/', ListingUpdateView.as_view(), name='listing-update'),

    path('listings/<int:pk>/cancel/', ListingCancelView.as_view(), name='listing-cancel'),

    path('listings/<int:pk>/', ListingDetailView.as_view(), name='listing-detail'),

    path('areas/', AreasView.as_view(), name='areas'),
]