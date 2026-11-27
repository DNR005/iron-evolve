# IRON FORGE — Real-Time System Implementation & Architecture Guide

## 1. Executive Architecture Summary

IRON FORGE has been upgraded into a production-grade, event-driven real-time fitness intelligence platform. The architecture couples Django 6 / Django Channels 4 / Daphne on the backend with React 19 on the frontend, synchronizing workout telemetry, set logging, personal records, dashboard analytics, and AI context without requiring manual browser refreshes.

```
+---------------------------------------------------------------------------------------+
|                                    REACT 19 FRONTEND                                  |
|                                                                                       |
|  +--------------------+   +-----------------------+   +----------------------------+  |
|  |  WebSocketManager  |<->|   RealtimeProvider    |<->|    WorkoutPlayer / Train   |  |
|  |  (Auth, Backoff,   |   | (Context, PR Toasts,  |   | (Timer, Telemetry, Sets)   |  |
|  |   Ring-buf dedup)  |   |  Dynamic Dispatch)    |   |                            |  |
|  +---------+----------+   +-----------+-----------+   +-------------+--------------+  |
|            |                          |                             |                 |
|            |                          | BroadcastChannel            | LocalStorage    |
|            |                          v (multi-tab sync)            v Offline Queue   |
|            |                 [Other Open Browser Tabs]        [Pending Outbox Queue]  |
+------------|--------------------------------------------------------|-----------------+
             |                                                        |
             | wss:// /ws/realtime/?ticket=<one-time-ticket>          | HTTPS REST
             v                                                        v
+---------------------------------------------------------------------------------------+
|                                  DJANGO ASGI BACKEND                                  |
|                                                                                       |
|   +-----------------------+     +-----------------------+     +--------------------+  |
|   |   Daphne ASGI Server  |---->|   JWTAuthMiddleware   |---->|  RealtimeConsumer  |  |
|   |  (HTTP & WebSockets)  |     | (Ticket & JWT Verify) |     |  (/ws/realtime/)   |  |
|   +-----------------------+     +-----------------------+     +---------+----------+  |
|                                                                         |             |
|                                     Channel Group: `user_{id}`          |             |
|                                                                         v             |
|   +-----------------------+     +-----------------------+     +--------------------+  |
|   |  EventPublisher       |<--->| Transactional Outbox  |<--->|    CHANNEL_LAYERS  |  |
|   | (PostgreSQL commit hook)    | (PostgreSQL durable)  |     | (Redis / Fallback) |  |
|   +-----------+-----------+     +-----------------------+     +--------------------+  |
|               |                                                                       |
|               v                                                                       |
|   +-----------------------+     +-----------------------+     +--------------------+  |
|   | PersonalRecordService |     |   TelemetryService    |     |  AIContextBuilder  |  |
|   | (Epley 1RM, PR engine)|     | (Live volume & sets)  |     | (Ollama + ChromaDB)|  |
|   +-----------------------+     +-----------------------+     +--------------------+  |
+---------------------------------------------------------------------------------------+
```

---

## 2. Core Real-Time Components

### 2.1 Backend App: `apps.realtime`

- **ASGI Routing & Middleware** (`backend/config/asgi.py`, `backend/apps/realtime/middleware.py`):
  - Daphne is registered as the first application in `INSTALLED_APPS`.
  - ASGI application uses `ProtocolTypeRouter` routing HTTP to Django WSGI/ASGI and `websocket` to `JWTAuthMiddlewareStack(URLRouter(websocket_urlpatterns))`.
  - Secure ticket handshake: The client requests a 60-second one-time ticket via `POST /api/realtime/ticket/` before connecting to `/ws/realtime/?ticket=<ticket>`. The ticket is consumed atomically upon connection, preventing token leakage in WebSocket query parameters or server access logs. Standard JWT Bearer tokens remain supported as fallback.
  
- **Central Consumer** (`backend/apps/realtime/consumers.py`):
  - Central consumer mounted at `re_path(r'^ws/realtime/$', RealtimeConsumer.as_asgi())`.
  - Handles authentication, assigns the socket to the isolated channel group `f"user_{user.id}"`, rejects cross-user group access, answers heartbeat `system.ping` with `system.pong`, and handles explicit client sync requests (`client.sync_request`).

- **Transactional Outbox & Event Publisher** (`backend/apps/realtime/publishers.py`, `backend/apps/realtime/models.py`):
  - Every application event is persisted inside PostgreSQL (`EventOutbox` and `WorkoutEvent`) within the transaction.
  - Using `transaction.on_commit()`, the publisher distributes the event across the Django Channels channel layer only after the database transaction successfully commits. If Redis or the channel layer is transiently unavailable, the event remains in `EventOutbox` with retry metadata for asynchronous dispatch.

- **Automated PR Engine & Telemetry Service** (`backend/apps/realtime/services.py`):
  - `PersonalRecordService`: Calculates estimated 1RM using the Epley formula:
    $$\text{1RM} = \text{weight} \times \left(1 + \frac{\text{reps}}{30}\right)$$
    Detects both `ESTIMATED_1RM` and `MAX_WEIGHT` milestones, records new PR records in PostgreSQL, and immediately publishes `analytics.personal_record_achieved`.
  - `TelemetryService`: Authoritatively recalculates workout elapsed duration, completed set counts, and total volume (kg) upon set mutations and session pauses/resumes.
  - `OutboxDispatcherService`: Re-publishes pending outbox events with exponential retry counters.

### 2.2 Event Envelope Specification

All real-time messages adhere to this canonical versioned JSON structure:

```json
{
  "event_id": "c1f7b80a-9d7a-4ec6-8968-3e4b77f52479",
  "event": "workout.set_logged",
  "version": 1,
  "occurred_at": "2026-11-28T00:20:15.123456Z",
  "data": {
    "session_id": "8b51ea1a-4a2e-4ef5-b6d3-2fbe524029df",
    "set": {
      "id": "e9b5f543-912f-410a-b5e0-47bf148b1114",
      "set_number": 1,
      "weight_kg": 100.0,
      "reps_completed": 8,
      "estimated_1rm": 126.7
    },
    "telemetry": {
      "total_volume_kg": 800.0,
      "sets_completed": 1,
      "duration_seconds": 142
    }
  }
}
```

### 2.3 Event Taxonomy

| Event Category | Canonical Event Name | Trigger |
| :--- | :--- | :--- |
| **Workout** | `workout.session_started` | User initiates workout session |
| | `workout.set_logged` | User completes and logs a set |
| | `workout.set_updated` | User adjusts reps or weight of an existing set |
| | `workout.set_deleted` | User removes a logged set |
| | `workout.exercise_completed` | All target sets for an exercise completed |
| | `workout.session_paused` | User pauses active workout session |
| | `workout.session_resumed` | User resumes active workout session |
| | `workout.session_completed` | User completes and logs workout session |
| **Analytics** | `analytics.volume_updated` | Cumulative training volume increases |
| | `analytics.set_count_updated` | Completed set count updates |
| | `analytics.weekly_progress_updated` | Weekly workout consistency updates |
| | `analytics.personal_record_achieved` | User shatters a previous 1RM or weight PR |
| **Schedule** | `schedule.workout_missed` | Daily check flags an unperformed workout |
| | `schedule.workout_merged` | Missed exercises merged into today's session |
| | `schedule.rotation_shifted` | Workout schedule shifted by one day |
| | `schedule.plan_regenerated` | User switches split or loads week variation |
| **Activity** | `activity.session_created` | Workout session initial record created |
| | `activity.session_updated` | Session telemetry updated in real time |
| | `activity.history_updated` | Activity history refreshed with completed workout |
| **System** | `system.connected` | Initial greeting on WebSocket connect |
| | `system.ping` / `system.pong` | Heartbeat keepalive every 30 seconds |
| | `system.sync_state` | Authoritative state sync returned upon reconnection |

---

## 3. Frontend Real-Time Architecture

### 3.1 WebSocketManager (`frontend/src/realtime/WebSocketManager.js`)
- **Lifecycle & Authentication**: Requests one-time ticket from `/api/realtime/ticket/`, establishes native WebSocket connection to `/ws/realtime/`, handles reconnects with exponential backoff (1s, 2s, 4s... max 30s) and random jitter.
- **Heartbeat**: 30-second ping/pong keepalive automatically detects silent socket drops.
- **Deduplication**: 1,000-event ring buffer tracks `event_id` to prevent duplicate processing.
- **Multi-Tab Sync**: Uses `BroadcastChannel('iron_forge_realtime')` to broadcast received events across all open browser tabs for the same user.
- **Offline Recovery Queue**: Stores pending actions (e.g. offline set logs) in `localStorage` (`forge_offline_queue`). When the socket reconnects or network recovers, actions are flushed with backend idempotency checks (`idempotency_key`).

### 3.2 RealtimeProvider & Hooks
- `RealtimeProvider` (`frontend/src/realtime/RealtimeProvider.jsx`): Wraps the React application in `<RealtimeProvider>`, manages global connection state, and displays achievement toasts for PRs and session completions.
- `useRealtime` (`frontend/src/hooks/useRealtime.js`): Component-level event subscription hook with automatic unsubscription on unmount.
- `useConnectionStatus` (`frontend/src/hooks/useConnectionStatus.js`): Exposes connection state (`LIVE`, `RECONNECTING`, `SYNCING`, `OFFLINE`).
- `useSessionTimer` (`frontend/src/hooks/useSessionTimer.js`): Calculates session timer authoritatively from backend `started_at` and `paused_at` timestamps without periodic database writes.
- `useWorkoutRealtime` (`frontend/src/hooks/useWorkoutRealtime.js`): Real-time set synchronization across devices and tabs during an active workout.
- `useDashboardRealtime` (`frontend/src/hooks/useDashboardRealtime.js`): Real-time updates for streaks, completed workouts, and PR notifications on the Command Center.

### 3.3 UI Components
- `ConnectionIndicator` (`frontend/src/components/ConnectionIndicator.jsx`): Compact status indicator in the top navbar (`LIVE` with emerald pulse, `RECONNECTING` with amber pulse, `OFFLINE` with slate badge).
- `SyncStatus` (`frontend/src/components/SyncStatus.jsx`): Subtle sync indicator showing last synchronized timestamp.
- `WorkoutPlayer` (`frontend/src/components/WorkoutPlayer.jsx`): Multi-tab synchronized workout player with live timer, pause/resume, live volume calculation, idempotency keys, and manual set editing.

---

## 4. AI Gym Trainer Real-Time Context Builder

In `backend/apps/chatbot/context_builder.py`, the AI Gym Trainer dynamically assembles an authoritative prompt context combining:
1. **Athlete Biometrics**: Name, height, weight, target calories, target protein, fitness goal.
2. **Live Training State**: Active session status, current workout day, active muscle focus, sets completed today, total volume logged today.
3. **Weekly Progress**: Active split architecture, week number (1-4), weekly completed workouts count, active streak.
4. **Recent Personal Records**: Highest weight and estimated 1RM milestones achieved.
5. **ChromaDB Semantic Memory**: Top semantically relevant athlete notes, training history, and conversational memories.

This ensures the Ollama `qwen3:1.7b` model answers questions like *"How is my workout going right now?"* or *"What did I hit on bench today?"* with live facts rather than generic advice.

---

## 5. Verification & Test Suite

The real-time system is covered by comprehensive automated tests in `backend/apps/realtime/tests.py`:

```
Ran 18 tests in 36.565s
OK
```

Test coverage includes:
- `WebSocketAuthTests`: Rejection of unauthenticated handshakes, verification of one-time ticket generation, single-use ticket consumption, expiration enforcement, and JWT fallback.
- `RealtimeConsumerTests`: Successful handshake, greeting event delivery, channel group registration (`user_{id}`), heartbeat ping/pong, and sync state requests.
- `PersonalRecordServiceTests`: Accurate Epley 1RM computation, PR achievement detection, and event emission.
- `TelemetryServiceTests`: Volume and set recalculation.
- `EventPublisherTests`: Outbox persistence, transaction commit hooks, and channel layer broadcasting.
- `TrainingIntegrationTests`: Idempotent set logging, set updates, set deletion, session pause/resume, and schedule shifting.
- `Frontend Build`: Vite production build passed cleanly (`npm run build`).

---

## 6. How to Run the Real-Time System

### Prerequisites
- Python 3.12+ (or 3.14) with dependencies in `backend/requirements.txt`
- PostgreSQL 18 running locally or on network
- Node.js 18+ for Vite frontend
- Optional: Redis 6+ on `localhost:6379` (fallback to in-memory channel layer is built-in for local dev)
- Local Ollama daemon running with `qwen3:1.7b`

### Starting Daphne ASGI Server
```bash
cd backend
python -m daphne -b 127.0.0.1 -p 8000 config.asgi:application
```

### Starting Vite Frontend
```bash
cd frontend
npm run dev
```

### Running the Test Suite
```bash
python backend/manage.py test apps.realtime.tests tests.test_backend
```
