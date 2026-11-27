import { useEffect } from 'react';
import { useRealtime } from './useRealtime';
import {
  EVENT_ANALYTICS_VOLUME_UPDATED,
  EVENT_ANALYTICS_SET_COUNT_UPDATED,
  EVENT_ANALYTICS_WEEKLY_PROGRESS_UPDATED,
  EVENT_ANALYTICS_PR_ACHIEVED,
  EVENT_WORKOUT_SESSION_COMPLETED,
  EVENT_SCHEDULE_ROTATION_SHIFTED,
  EVENT_SCHEDULE_PLAN_REGENERATED,
} from '../realtime/eventTypes';

export const useDashboardRealtime = ({
  onMetricsUpdated,
  onPRAchieved,
  onSessionCompleted,
  onScheduleChanged,
}) => {
  const { subscribe } = useRealtime();

  useEffect(() => {
    const unsubs = [];

    if (onMetricsUpdated) {
      unsubs.push(
        subscribe(EVENT_ANALYTICS_VOLUME_UPDATED, (data) => onMetricsUpdated(data))
      );
      unsubs.push(
        subscribe(EVENT_ANALYTICS_SET_COUNT_UPDATED, (data) => onMetricsUpdated(data))
      );
      unsubs.push(
        subscribe(EVENT_ANALYTICS_WEEKLY_PROGRESS_UPDATED, (data) => onMetricsUpdated(data))
      );
    }

    if (onPRAchieved) {
      unsubs.push(
        subscribe(EVENT_ANALYTICS_PR_ACHIEVED, (data) => onPRAchieved(data))
      );
    }

    if (onSessionCompleted) {
      unsubs.push(
        subscribe(EVENT_WORKOUT_SESSION_COMPLETED, (data) => onSessionCompleted(data))
      );
    }

    if (onScheduleChanged) {
      unsubs.push(
        subscribe(EVENT_SCHEDULE_ROTATION_SHIFTED, (data) => onScheduleChanged(data))
      );
      unsubs.push(
        subscribe(EVENT_SCHEDULE_PLAN_REGENERATED, (data) => onScheduleChanged(data))
      );
    }

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [subscribe, onMetricsUpdated, onPRAchieved, onSessionCompleted, onScheduleChanged]);
};
