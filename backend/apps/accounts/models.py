from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

class UserActivityLog(models.Model):
    ACTION_CHOICES = [
        ('LOGIN', 'User Login'),
        ('LOGOUT', 'User Logout'),
        ('REGISTER', 'User Registration'),
        ('WORKOUT_START', 'Workout Session Started'),
        ('WORKOUT_COMPLETE', 'Workout Session Completed'),
        ('PERFORMANCE_LOG', 'Performance Reps/Sets Logged'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='activity_logs')
    action = models.CharField(max_length=32, choices=ACTION_CHOICES, db_index=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=512, null=True, blank=True)
    details = models.JSONField(default=dict, blank=True)
    timestamp = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['user', '-timestamp']),
            models.Index(fields=['action', '-timestamp']),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.action} at {self.timestamp}"

def log_user_activity(user, action, request=None, details=None):
    ip = None
    ua = None
    if request:
        ip_str = request.META.get('HTTP_X_FORWARDED_FOR') or request.META.get('REMOTE_ADDR') or ''
        ip = ip_str.split(',')[0].strip() or None
        ua = (request.META.get('HTTP_USER_AGENT') or '')[:512] or None
    return UserActivityLog.objects.create(
        user=user,
        action=action,
        ip_address=ip,
        user_agent=ua,
        details=details or {}
    )
