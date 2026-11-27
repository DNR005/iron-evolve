from urllib.parse import parse_qs
from django.contrib.auth.models import AnonymousUser
from channels.middleware import BaseMiddleware
from .authentication import get_user_from_ticket, get_user_from_jwt

class JWTAuthMiddleware(BaseMiddleware):
    """
    Authenticates WebSocket connections using either:
    1. A secure short-lived one-time ticket: ?ticket=<uuid>
    2. A Bearer JWT token in Authorization headers or query string: ?token=<jwt>
    """

    async def __call__(self, scope, receive, send):
        query_string = scope.get('query_string', b'').decode('utf-8')
        params = parse_qs(query_string)

        user = AnonymousUser()

        # 1. Check for one-time ticket
        if 'ticket' in params:
            ticket_val = params['ticket'][0]
            user = await get_user_from_ticket(ticket_val)

        # 2. Check for token in query string if ticket not provided or invalid
        if not user.is_authenticated and 'token' in params:
            token_val = params['token'][0]
            user = await get_user_from_jwt(token_val)

        # 3. Check for Bearer token in headers
        if not user.is_authenticated:
            headers = dict(scope.get('headers', []))
            auth_header = headers.get(b'authorization', b'').decode('utf-8')
            if auth_header.startswith('Bearer '):
                token_val = auth_header[7:].strip()
                user = await get_user_from_jwt(token_val)

        scope['user'] = user
        return await super().__call__(scope, receive, send)

def JWTAuthMiddlewareStack(inner):
    return JWTAuthMiddleware(inner)
