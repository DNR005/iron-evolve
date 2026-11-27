from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from .models import WebSocketTicket, UserSyncState
from .services import OutboxDispatcherService
from apps.training.models import WorkoutSession, WorkoutPlan, WorkoutDay
from apps.training.serializers import WorkoutSessionSerializer

class WebSocketTicketView(APIView):
    """
    POST /api/realtime/ticket/
    Generates a secure, short-lived, one-time ticket for WebSocket connection.
    Protects long-lived JWT tokens from exposure in WebSocket URLs or access logs.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        ticket = WebSocketTicket.objects.create(
            user=request.user,
            created_at=timezone.now(),
        )
        return Response({
            "ticket": str(ticket.ticket),
            "expires_at": ticket.expires_at.isoformat(),
            "user_id": request.user.id,
            "username": request.user.username,
        }, status=status.HTTP_201_CREATED)

class RealtimeSyncStateView(APIView):
    """
    GET /api/realtime/sync/
    Provides complete authoritative state snapshot after reconnection or offline recovery.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        sync_state, _ = UserSyncState.objects.get_or_create(user=user)

        # 1. Active or latest session
        active_session = WorkoutSession.objects.filter(
            user=user,
            is_completed=False
        ).select_related('workout_day').prefetch_related('sets__workout_exercise__exercise').first()

        active_data = WorkoutSessionSerializer(active_session).data if active_session else None

        # 2. Current active plan
        plan = WorkoutPlan.objects.filter(user=user, is_active=True).first()
        plan_data = None
        if plan:
            plan_data = {
                "id": plan.id,
                "name": plan.name,
                "split_type": plan.split_type,
                "week_number": getattr(plan, 'week_number', 1),
            }

        # 3. Weekly session counts & volume
        recent_sessions = WorkoutSession.objects.filter(
            user=user,
            is_completed=True,
            started_at__gte=timezone.now() - timezone.timedelta(days=7)
        ).prefetch_related('sets')

        weekly_volume = round(sum(
            s.weight_kg * s.reps_completed
            for sess in recent_sessions
            for s in sess.sets.all()
        ), 1)

        return Response({
            "sync_version": sync_state.last_event_version,
            "server_time": timezone.now().isoformat(),
            "active_session": active_data,
            "current_plan": plan_data,
            "weekly_completed_count": recent_sessions.count(),
            "weekly_volume_kg": weekly_volume,
        }, status=status.HTTP_200_OK)

class OutboxFlushView(APIView):
    """
    POST /api/realtime/outbox/flush/
    Triggers re-dispatch of pending outbox events.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        flushed = OutboxDispatcherService.flush_pending(limit=100)
        return Response({
            "flushed_count": flushed,
            "timestamp": timezone.now().isoformat()
        })
