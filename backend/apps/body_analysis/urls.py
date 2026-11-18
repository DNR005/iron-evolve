from django.urls import path
from .views import (
    InBodyUploadView,
    InBodyManualView,
    InBodyConfirmView,
    InBodyHistoryView,
    InBodyDetailView
)

urlpatterns = [
    path('upload/', InBodyUploadView.as_view(), name='inbody_upload'),
    path('manual/', InBodyManualView.as_view(), name='inbody_manual'),
    path('history/', InBodyHistoryView.as_view(), name='inbody_history'),
    path('<int:pk>/', InBodyDetailView.as_view(), name='inbody_detail'),
    path('<int:pk>/confirm/', InBodyConfirmView.as_view(), name='inbody_confirm'),
]
