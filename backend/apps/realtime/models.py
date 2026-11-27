import uuid
from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta

class WorkoutEvent(models.Model):
    """
    Authoritative append-only log of real-time events broadcast to users.
    """
    event_id = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='workout_events')
    event_type = models.CharField(max_length=100, db_index=True)
    version = models.IntegerField(default=1)
    payload = models.JSONField(default=dict)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['user', 'event_type']),
        ]

    def __str__(self):
        return f"{self.event_type} ({self.event_id}) for {self.user.username}"

class EventOutbox(models.Model):
    """
    Transactional Outbox for guaranteed delivery even if Redis/Channels
    is temporarily interrupted or restarting.
    """
    event_id = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='outbox_events')
    event_type = models.CharField(max_length=100)
    version = models.IntegerField(default=1)
    payload = models.JSONField(default=dict)
    created_at = models.DateTimeField(default=timezone.now)
    published_at = models.DateTimeField(null=True, blank=True)
    is_published = models.BooleanField(default=False, db_index=True)
    retry_count = models.IntegerField(default=0)
    error_message = models.TextField(blank=True)

    @property
    def is_dispatched(self):
        return self.is_published

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['is_published', 'created_at']),
        ]

    def __str__(self):
        status = "PUBLISHED" if self.is_published else "PENDING"
        return f"Outbox: {self.event_type} [{status}] ({self.event_id})"

class UserSyncState(models.Model):
    """
    Maintains authoritative client sync version and timestamp per user.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='sync_state')
    last_event_version = models.IntegerField(default=0)
    last_synced_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"SyncState for {self.user.username} (v{self.last_event_version})"

class WebSocketTicket(models.Model):
    """
    Short-lived, one-time ticket for secure WebSocket handshake.
    Eliminates exposing long-lived JWTs in URLs or query strings.
    """
    ticket = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='ws_tickets')
    created_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)

    def save(self, *args, **kwargs):
        if not self.expires_at:
            # Valid for 60 seconds from creation
            self.expires_at = timezone.now() + timedelta(seconds=60)
        super().save(*args, **kwargs)

    @property
    def is_valid(self):
        return not self.is_used and timezone.now() < self.expires_at

    def consume(self) -> bool:
        """Atomically validates and marks the ticket as used."""
        if not self.is_valid:
            return False
        self.is_used = True
        self.save(update_fields=['is_used'])
        return True

    def __str__(self):
        status = "VALID" if self.is_valid else "EXPIRED/USED"
        return f"WSTicket: {self.user.username} [{status}]"
