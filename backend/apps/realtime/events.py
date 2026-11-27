"""
IRON FORGE Real-Time Event Catalog and Schemas
Authoritative event naming conventions, versions, and validation.
"""
import uuid
from datetime import datetime, timezone

# 1. Workout Events
EVENT_WORKOUT_SESSION_STARTED = "workout.session_started"
EVENT_WORKOUT_SET_LOGGED = "workout.set_logged"
EVENT_WORKOUT_SET_UPDATED = "workout.set_updated"
EVENT_WORKOUT_SET_DELETED = "workout.set_deleted"
EVENT_WORKOUT_EXERCISE_COMPLETED = "workout.exercise_completed"
EVENT_WORKOUT_SESSION_PAUSED = "workout.session_paused"
EVENT_WORKOUT_SESSION_RESUMED = "workout.session_resumed"
EVENT_WORKOUT_SESSION_COMPLETED = "workout.session_completed"

# 2. Analytics Events
EVENT_ANALYTICS_VOLUME_UPDATED = "analytics.volume_updated"
EVENT_ANALYTICS_SET_COUNT_UPDATED = "analytics.set_count_updated"
EVENT_ANALYTICS_WEEKLY_PROGRESS_UPDATED = "analytics.weekly_progress_updated"
EVENT_ANALYTICS_PR_ACHIEVED = "analytics.personal_record_achieved"

# 3. Scheduling Events
EVENT_SCHEDULE_WORKOUT_MISSED = "schedule.workout_missed"
EVENT_SCHEDULE_WORKOUT_MERGED = "schedule.workout_merged"
EVENT_SCHEDULE_ROTATION_SHIFTED = "schedule.rotation_shifted"
EVENT_SCHEDULE_PLAN_REGENERATED = "schedule.plan_regenerated"

# 4. Activity Events
EVENT_ACTIVITY_SESSION_CREATED = "activity.session_created"
EVENT_ACTIVITY_SESSION_UPDATED = "activity.session_updated"
EVENT_ACTIVITY_HISTORY_UPDATED = "activity.history_updated"

# 5. System Events
EVENT_SYSTEM_CONNECTION_ESTABLISHED = "system.connection_established"
EVENT_SYSTEM_CONNECTION_LOST = "system.connection_lost"
EVENT_SYSTEM_SYNC_REQUIRED = "system.sync_required"
EVENT_SYSTEM_NOTIFICATION = "system.notification"

ALL_CANONICAL_EVENTS = {
    EVENT_WORKOUT_SESSION_STARTED,
    EVENT_WORKOUT_SET_LOGGED,
    EVENT_WORKOUT_SET_UPDATED,
    EVENT_WORKOUT_SET_DELETED,
    EVENT_WORKOUT_EXERCISE_COMPLETED,
    EVENT_WORKOUT_SESSION_PAUSED,
    EVENT_WORKOUT_SESSION_RESUMED,
    EVENT_WORKOUT_SESSION_COMPLETED,
    EVENT_ANALYTICS_VOLUME_UPDATED,
    EVENT_ANALYTICS_SET_COUNT_UPDATED,
    EVENT_ANALYTICS_WEEKLY_PROGRESS_UPDATED,
    EVENT_ANALYTICS_PR_ACHIEVED,
    EVENT_SCHEDULE_WORKOUT_MISSED,
    EVENT_SCHEDULE_WORKOUT_MERGED,
    EVENT_SCHEDULE_ROTATION_SHIFTED,
    EVENT_SCHEDULE_PLAN_REGENERATED,
    EVENT_ACTIVITY_SESSION_CREATED,
    EVENT_ACTIVITY_SESSION_UPDATED,
    EVENT_ACTIVITY_HISTORY_UPDATED,
    EVENT_SYSTEM_CONNECTION_ESTABLISHED,
    EVENT_SYSTEM_CONNECTION_LOST,
    EVENT_SYSTEM_SYNC_REQUIRED,
    EVENT_SYSTEM_NOTIFICATION,
}

def format_event_envelope(event_type: str, data: dict, version: int = 1, event_id: str = None) -> dict:
    """
    Standard envelope required across all real-time events:
    {
      "event_id": "uuid",
      "event": "workout.set_logged",
      "version": 1,
      "occurred_at": "ISO-8601 timestamp",
      "data": {}
    }
    """
    return {
        "event_id": event_id or str(uuid.uuid4()),
        "event": event_type,
        "version": version,
        "occurred_at": datetime.now(timezone.utc).isoformat(),
        "data": data or {},
    }
