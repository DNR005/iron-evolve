/**
 * Canonical Event Constants for IRON FORGE Real-Time System
 */

// Workout Events
export const EVENT_WORKOUT_SESSION_STARTED = 'workout.session_started';
export const EVENT_WORKOUT_SET_LOGGED = 'workout.set_logged';
export const EVENT_WORKOUT_SET_UPDATED = 'workout.set_updated';
export const EVENT_WORKOUT_SET_DELETED = 'workout.set_deleted';
export const EVENT_WORKOUT_EXERCISE_COMPLETED = 'workout.exercise_completed';
export const EVENT_WORKOUT_SESSION_PAUSED = 'workout.session_paused';
export const EVENT_WORKOUT_SESSION_RESUMED = 'workout.session_resumed';
export const EVENT_WORKOUT_SESSION_COMPLETED = 'workout.session_completed';

// Analytics Events
export const EVENT_ANALYTICS_VOLUME_UPDATED = 'analytics.volume_updated';
export const EVENT_ANALYTICS_SET_COUNT_UPDATED = 'analytics.set_count_updated';
export const EVENT_ANALYTICS_WEEKLY_PROGRESS_UPDATED = 'analytics.weekly_progress_updated';
export const EVENT_ANALYTICS_PR_ACHIEVED = 'analytics.personal_record_achieved';

// Scheduling Events
export const EVENT_SCHEDULE_WORKOUT_MISSED = 'schedule.workout_missed';
export const EVENT_SCHEDULE_WORKOUT_MERGED = 'schedule.workout_merged';
export const EVENT_SCHEDULE_ROTATION_SHIFTED = 'schedule.rotation_shifted';
export const EVENT_SCHEDULE_PLAN_REGENERATED = 'schedule.plan_regenerated';

// Activity Events
export const EVENT_ACTIVITY_SESSION_CREATED = 'activity.session_created';
export const EVENT_ACTIVITY_SESSION_UPDATED = 'activity.session_updated';
export const EVENT_ACTIVITY_HISTORY_UPDATED = 'activity.history_updated';

// System Events
export const EVENT_SYSTEM_CONNECTION_ESTABLISHED = 'system.connection_established';
export const EVENT_SYSTEM_CONNECTION_LOST = 'system.connection_lost';
export const EVENT_SYSTEM_SYNC_REQUIRED = 'system.sync_required';
export const EVENT_SYSTEM_NOTIFICATION = 'system.notification';
