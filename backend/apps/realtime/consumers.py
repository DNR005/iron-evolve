import json
import logging
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from .events import (
    EVENT_SYSTEM_CONNECTION_ESTABLISHED,
    format_event_envelope,
)

logger = logging.getLogger(__name__)

class RealtimeConsumer(AsyncJsonWebsocketConsumer):
    """
    Central authenticated WebSocket consumer for IRON FORGE.
    - Establishes authenticated connection with strict user-level group isolation.
    - Delivers real-time server events to connected React clients.
    - Handles client ping/pong keepalives and sync queries.
    """

    async def connect(self):
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            logger.warning("Rejecting unauthenticated WebSocket connection attempt.")
            await self.close(code=4003)
            return

        # Enforce strict user isolation: only subscribe to the authenticated user's channel group
        self.group_name = f"user_{self.user.id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        # Send authoritative connection greeting
        greeting = format_event_envelope(
            event_type=EVENT_SYSTEM_CONNECTION_ESTABLISHED,
            data={
                "user_id": self.user.id,
                "username": self.user.username,
                "server_status": "online",
                "transport": "channels_websocket",
            }
        )
        await self.send_json(greeting)
        logger.info(f"WebSocket client connected: {self.user.username} (Group: {self.group_name})")

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)
            logger.info(f"WebSocket disconnected: {getattr(self, 'user', 'Anonymous')} (Code: {close_code})")

    async def receive_json(self, content):
        """
        Handle incoming client messages:
        1. ping -> pong
        2. sync_request -> send sync state
        """
        msg_type = content.get('type')
        if msg_type == 'ping':
            await self.send_json({
                'type': 'pong',
                'timestamp': content.get('timestamp')
            })
        elif msg_type == 'sync_request':
            # Signal the client that authoritative REST sync should be confirmed
            envelope = format_event_envelope(
                event_type="system.sync_required",
                data={"reason": "client_requested", "user_id": self.user.id}
            )
            await self.send_json(envelope)

    async def realtime_event(self, event):
        """
        Handler invoked by ChannelLayer group_send.
        Transmits the event envelope directly to the React WebSocket client.
        """
        envelope = event.get('envelope')
        if envelope:
            await self.send_json(envelope)
