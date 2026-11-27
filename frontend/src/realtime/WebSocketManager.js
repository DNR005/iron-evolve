import { realtimeAPI } from '../api/client';
import {
  EVENT_SYSTEM_CONNECTION_ESTABLISHED,
  EVENT_SYSTEM_CONNECTION_LOST,
  EVENT_SYSTEM_SYNC_REQUIRED,
} from './eventTypes';

export class WebSocketManager {
  constructor() {
    this.socket = null;
    this.listeners = new Map(); // eventType -> Set<callback>
    this.statusListeners = new Set();
    this.connectionState = 'OFFLINE'; // 'LIVE' | 'RECONNECTING' | 'OFFLINE' | 'SYNCING'
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectTimeout = null;
    this.pingInterval = null;
    this.seenEventIds = new Set(); // Deduplication ring buffer
    this.broadcastChannel = null;

    // Multi-tab coordination
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.broadcastChannel = new BroadcastChannel('iron_forge_realtime_tab_bus');
        this.broadcastChannel.onmessage = (msg) => {
          if (msg.data && msg.data.event) {
            this.handleIncomingEvent(msg.data, false); // propagate locally without re-broadcasting
          }
        };
      } catch (err) {
        console.warn('BroadcastChannel initialization skipped:', err);
      }
    }
  }

  setConnectionState(newState) {
    if (this.connectionState !== newState) {
      this.connectionState = newState;
      this.statusListeners.forEach((listener) => {
        try {
          listener(newState);
        } catch (e) {
          console.error('Status listener error:', e);
        }
      });
    }
  }

  onStatusChange(callback) {
    this.statusListeners.add(callback);
    callback(this.connectionState);
    return () => this.statusListeners.delete(callback);
  }

  subscribe(eventType, callback) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType).add(callback);
    return () => {
      const set = this.listeners.get(eventType);
      if (set) {
        set.delete(callback);
      }
    };
  }

  async connect() {
    const token = localStorage.getItem('forge_access_token');
    if (!token) {
      this.setConnectionState('OFFLINE');
      return;
    }

    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.setConnectionState(this.reconnectAttempts > 0 ? 'RECONNECTING' : 'SYNCING');

    try {
      // 1. Fetch short-lived one-time ticket from backend
      let wsUrl = '';
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.hostname || '127.0.0.1';
      const port = '8000'; // Django Daphne backend

      try {
        const ticketRes = await realtimeAPI.getTicket();
        const ticket = ticketRes.data.ticket;
        wsUrl = `${protocol}//${host}:${port}/ws/realtime/?ticket=${ticket}`;
      } catch (err) {
        // Fallback to Bearer token query parameter if ticket generation temporarily unavailable
        wsUrl = `${protocol}//${host}:${port}/ws/realtime/?token=${token}`;
      }

      this.socket = new WebSocket(wsUrl);

      this.socket.onopen = () => {
        this.reconnectAttempts = 0;
        this.setConnectionState('LIVE');
        this.startHeartbeat();
        this.flushOfflineQueue();
      };

      this.socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          this.handleIncomingEvent(payload, true);
        } catch (e) {
          console.error('Error parsing incoming WS message:', e);
        }
      };

      this.socket.onclose = (event) => {
        this.stopHeartbeat();
        this.socket = null;
        if (event.code === 4003) {
          // Authentication failure
          this.setConnectionState('OFFLINE');
          return;
        }
        this.setConnectionState('RECONNECTING');
        this.scheduleReconnect();
      };

      this.socket.onerror = () => {
        if (this.socket) {
          this.socket.close();
        }
      };
    } catch (e) {
      this.setConnectionState('RECONNECTING');
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimeout) return;
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.setConnectionState('OFFLINE');
      return;
    }

    // Exponential backoff with jitter: min 1s, max 16s
    const delay = Math.min(16000, 1000 * Math.pow(1.5, this.reconnectAttempts)) + Math.random() * 500;
    this.reconnectAttempts += 1;

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectTimeout = null;
      this.connect();
    }, delay);
  }

  startHeartbeat() {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
      }
    }, 25000);
  }

  stopHeartbeat() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  handleIncomingEvent(envelope, broadcastToOtherTabs = true) {
    if (!envelope || !envelope.event) return;

    // Deduplication via event_id
    if (envelope.event_id) {
      if (this.seenEventIds.has(envelope.event_id)) {
        return; // Already processed
      }
      this.seenEventIds.add(envelope.event_id);
      if (this.seenEventIds.size > 200) {
        // Keep ring buffer reasonable
        const first = this.seenEventIds.values().next().value;
        this.seenEventIds.delete(first);
      }
    }

    // Broadcast cross-tab if enabled
    if (broadcastToOtherTabs && this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(envelope);
      } catch (e) {
        // Ignore channel errors
      }
    }

    // Deliver to registered event listeners
    const callbacks = this.listeners.get(envelope.event);
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb(envelope.data, envelope);
        } catch (e) {
          console.error(`Listener error for ${envelope.event}:`, e);
        }
      });
    }

    // Universal wildcard listener
    const allCallbacks = this.listeners.get('*');
    if (allCallbacks) {
      allCallbacks.forEach((cb) => {
        try {
          cb(envelope.event, envelope.data, envelope);
        } catch (e) {
          console.error('Wildcard listener error:', e);
        }
      });
    }
  }

  disconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    this.stopHeartbeat();
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.setConnectionState('OFFLINE');
  }

  // Durable Offline Action Queue
  enqueueOfflineAction(action) {
    const queue = this.getOfflineQueue();
    queue.push({
      ...action,
      idempotency_key: action.idempotency_key || `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    });
    localStorage.setItem('iron_forge_offline_queue', JSON.stringify(queue));
  }

  getOfflineQueue() {
    try {
      const raw = localStorage.getItem('iron_forge_offline_queue');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  async flushOfflineQueue() {
    const queue = this.getOfflineQueue();
    if (!queue.length) return;

    localStorage.removeItem('iron_forge_offline_queue');
    for (const item of queue) {
      try {
        if (item.type === 'LOG_SET' && item.sessionId) {
          const { trainingAPI } = await import('../api/client');
          await trainingAPI.logSet(item.sessionId, item.payload);
        }
      } catch (err) {
        console.warn('Failed to replay offline action:', err);
      }
    }
  }
}

// Global singleton instance
export const wsManager = new WebSocketManager();
