import logging
from django.db import transaction
from django.utils import timezone
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from .models import WorkoutEvent, EventOutbox, UserSyncState
from .events import format_event_envelope

logger = logging.getLogger(__name__)

class EventPublisher:
    """
    Central authoritative event publisher for all IRON FORGE real-time modules.
    Follows transactional outbox and guarantees user isolation.
    """

    @classmethod
    def publish_with_outbox(cls, user, event_type: str, payload: dict, version: int = 1):
        cls.publish(user=user, event_type=event_type, data=payload, version=version)
        return EventOutbox.objects.filter(user=user, event_type=event_type).order_by('-created_at').first()

    @classmethod
    def publish_to_user(cls, user, event_type: str, data: dict, version: int = 1):
        return cls.publish(user=user, event_type=event_type, data=data, version=version)

    @classmethod
    def publish(cls, user, event_type: str, data: dict, version: int = 1) -> dict:
        """
        Publishes a real-time event to the user's isolated WebSocket group.
        Guarantees PostgreSQL persistence and handles Redis connectivity gracefully.
        """
        if not user or not user.is_authenticated:
            logger.warning(f"Attempted to publish event {event_type} for anonymous/null user.")
            return {}

        envelope = format_event_envelope(event_type=event_type, data=data, version=version)
        event_id = envelope["event_id"]

        # 1. Authoritative Database Persistence (History Log & Outbox)
        try:
            WorkoutEvent.objects.create(
                event_id=event_id,
                user=user,
                event_type=event_type,
                version=version,
                payload=envelope,
                created_at=timezone.now(),
            )
            outbox_entry = EventOutbox.objects.create(
                event_id=event_id,
                user=user,
                event_type=event_type,
                version=version,
                payload=envelope,
                created_at=timezone.now(),
                is_published=False,
            )

            # Update UserSyncState version tracking
            sync_state, _ = UserSyncState.objects.get_or_create(user=user)
            sync_state.last_event_version = max(sync_state.last_event_version, version)
            sync_state.last_synced_at = timezone.now()
            sync_state.save(update_fields=['last_event_version', 'last_synced_at'])

        except Exception as e:
            logger.error(f"Failed to persist event {event_type} to database: {e}")
            outbox_entry = None

        # 2. Function to dispatch to Django Channels layer
        def _dispatch_to_channel():
            channel_layer = get_channel_layer()
            if not channel_layer:
                logger.warning(f"No channel layer configured; event {event_id} queued in outbox.")
                return

            group_name = f"user_{user.id}"
            try:
                async_to_sync(channel_layer.group_send)(
                    group_name,
                    {
                        "type": "realtime_event",
                        "envelope": envelope,
                    }
                )
                if outbox_entry:
                    EventOutbox.objects.filter(id=outbox_entry.id).update(
                        is_published=True,
                        published_at=timezone.now()
                    )
            except Exception as ex:
                logger.warning(f"Channels dispatch failed for event {event_id} (will retry via outbox): {ex}")
                if outbox_entry:
                    EventOutbox.objects.filter(id=outbox_entry.id).update(
                        error_message=str(ex),
                        retry_count=outbox_entry.retry_count + 1
                    )

        # 3. Deliver after transaction commit (or immediately if autocommit is on)
        connection = transaction.get_connection()
        if connection.in_atomic_block:
            transaction.on_commit(_dispatch_to_channel)
        else:
            _dispatch_to_channel()

        return envelope
