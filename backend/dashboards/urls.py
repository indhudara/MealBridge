from django.urls import path
from .views import DonorDashboardView, NGODashboardView

urlpatterns = [
    path(
        'dashboard/donor/',
        DonorDashboardView.as_view(),
        name='donor-dashboard'
    ),

    path(
        'dashboard/ngo/',
        NGODashboardView.as_view(),
        name='ngo-dashboard'
    ),
]