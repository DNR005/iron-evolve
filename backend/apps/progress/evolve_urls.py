from django.urls import path
from .views import EvolveOverviewView, EvolveHistoryView, EvolveCompareView

urlpatterns = [
    path('', EvolveOverviewView.as_view(), name='evolve_overview'),
    path('history/', EvolveHistoryView.as_view(), name='evolve_history'),
    path('compare/', EvolveCompareView.as_view(), name='evolve_compare'),
]
