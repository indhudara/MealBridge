from django.urls import path

from .views import (
    ClaimListCreateView,
    ClaimDetailView,
    PickupVerificationView,
    DistributionView,
    ClaimReleaseView,
    ClaimRatingView,
    NGORatingView,
)

urlpatterns = [ 
    path('claims/', ClaimListCreateView.as_view(), name='claim-list'),
    path('claims/<int:pk>/', ClaimDetailView.as_view(), name='claim-detail'),
    path('claims/<int:pk>/pickup/', PickupVerificationView.as_view(), name='claim-pickup'),
    path('claims/<int:pk>/distribute/', DistributionView.as_view(), name='claim-distribute'),
    path('claims/<int:pk>/release/', ClaimReleaseView.as_view(), name='claim-release'),
    path('claims/<int:pk>/rate/', ClaimRatingView.as_view(), name='claim-rate'),
    path('ngos/<int:ngo_id>/rating/', NGORatingView.as_view(), name='ngo-rating'),
]