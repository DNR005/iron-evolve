from django.urls import path
from .views import ProgressMeasurementListView

urlpatterns = [
    path('', ProgressMeasurementListView.as_view(), name='progress_list'),
]
