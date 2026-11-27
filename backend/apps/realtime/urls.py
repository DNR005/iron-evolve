from django.urls import path
from .views import WebSocketTicketView, RealtimeSyncStateView, OutboxFlushView

urlpatterns = [
    path('ticket/', WebSocketTicketView.as_view(), name='realtime-ticket'),
    path('sync/', RealtimeSyncStateView.as_view(), name='realtime-sync'),
    path('outbox/flush/', OutboxFlushView.as_view(), name='realtime-outbox-flush'),
]
