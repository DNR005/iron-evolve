from django.urls import path
from .dashboard_views import DashboardView, SaveMyDayView

urlpatterns = [
    path('', DashboardView.as_view(), name='dashboard_main'),
    path('save-my-day/', SaveMyDayView.as_view(), name='save_my_day'),
]
