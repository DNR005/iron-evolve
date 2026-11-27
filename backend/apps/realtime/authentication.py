from urllib.parse import parse_qs
from django.contrib.auth.models import AnonymousUser, User
from django.utils import timezone
from channels.db import database_sync_to_async
from rest_framework_simplejwt.tokens import AccessToken
from .models import WebSocketTicket

@database_sync_to_async
def get_user_from_ticket(ticket_str: str):
    """Validates and consumes a short-lived, one-time WebSocket ticket."""
    if not ticket_str:
        return AnonymousUser()
    try:
        ticket = WebSocketTicket.objects.select_related('user').get(
            ticket=ticket_str,
            is_used=False,
            expires_at__gt=timezone.now()
        )
        ticket.is_used = True
        ticket.save(update_fields=['is_used'])
        return ticket.user if ticket.user.is_active else AnonymousUser()
    except Exception:
        return AnonymousUser()

@database_sync_to_async
def get_user_from_jwt(token_str: str):
    """Validates standard SimpleJWT access token."""
    if not token_str:
        return AnonymousUser()
    try:
        access_token = AccessToken(token_str)
        user_id = access_token.payload.get('user_id')
        user = User.objects.get(id=user_id)
        return user if user.is_active else AnonymousUser()
    except Exception:
        return AnonymousUser()
