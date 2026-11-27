import { useEffect, useCallback } from 'react';
import { useRealtime } from './useRealtime';
import {
  EVENT_WORKOUT_SET_LOGGED,
  EVENT_WORKOUT_SET_UPDATED,
  EVENT_WORKOUT_SET_DELETED,
  EVENT_WORKOUT_SESSION_PAUSED,
  EVENT_WORKOUT_SESSION_RESUMED,
  EVENT_WORKOUT_SESSION_COMPLETED,
  EVENT_ANALYTICS_VOLUME_UPDATED,
} from '../realtime/eventTypes';

export const useWorkoutRealtime = ({
  sessionId,
  onSetLogged,
  onSetUpdated,
  onSetDeleted,
  onSessionPaused,
  onSessionResumed,
  onSessionCompleted,
  onTelemetryUpdated,
}) => {
  const { subscribe } = useRealtime();

  useEffect(() => {
    const unsubs = [];

    if (onSetLogged) {
      unsubs.push(
        subscribe(EVENT_WORKOUT_SET_LOGGED, (data) => {
          if (!sessionId || String(data.session_id) === String(sessionId)) {
            onSetLogged(data.set, data);
          }
        })
      );
    }

    if (onSetUpdated) {
      unsubs.push(
        subscribe(EVENT_WORKOUT_SET_UPDATED, (data) => {
          if (!sessionId || String(data.session_id) === String(sessionId)) {
            onSetUpdated(data.set, data);
          }
        })
      );
    }

    if (onSetDeleted) {
      unsubs.push(
        subscribe(EVENT_WORKOUT_SET_DELETED, (data) => {
          if (!sessionId || String(data.session_id) === String(sessionId)) {
            onSetDeleted(data.deleted_set_id, data);
          }
        })
      );
    }

    if (onSessionPaused) {
      unsubs.push(
        subscribe(EVENT_WORKOUT_SESSION_PAUSED, (data) => {
          if (!sessionId || String(data.session_id) === String(sessionId)) {
            onSessionPaused(data);
          }
        })
      );
    }

    if (onSessionResumed) {
      unsubs.push(
        subscribe(EVENT_WORKOUT_SESSION_RESUMED, (data) => {
          if (!sessionId || String(data.session_id) === String(sessionId)) {
            onSessionResumed(data);
          }
        })
      );
    }

    if (onSessionCompleted) {
      unsubs.push(
        subscribe(EVENT_WORKOUT_SESSION_COMPLETED, (data) => {
          if (!sessionId || String(data.session_id) === String(sessionId)) {
            onSessionCompleted(data.session, data);
          }
        })
      );
    }

    if (onTelemetryUpdated) {
      unsubs.push(
        subscribe(EVENT_ANALYTICS_VOLUME_UPDATED, (data) => {
          if (!sessionId || String(data.session_id) === String(sessionId)) {
            onTelemetryUpdated(data);
          }
        })
      );
    }

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [
    sessionId,
    subscribe,
    onSetLogged,
    onSetUpdated,
    onSetDeleted,
    onSessionPaused,
    onSessionResumed,
    onSessionCompleted,
    onTelemetryUpdated,
  ]);
};
