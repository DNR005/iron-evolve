import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { wsManager } from './WebSocketManager';
import {
  EVENT_ANALYTICS_PR_ACHIEVED,
  EVENT_WORKOUT_SESSION_COMPLETED,
  EVENT_SCHEDULE_ROTATION_SHIFTED,
  EVENT_SCHEDULE_PLAN_REGENERATED,
} from './eventTypes';

export const RealtimeContext = createContext({
  connectionState: 'OFFLINE',
  isConnected: false,
  lastEvent: null,
  subscribe: () => () => {},
  reconnect: () => {},
});

export const RealtimeProvider = ({ children }) => {
  const [connectionState, setConnectionState] = useState(wsManager.connectionState);
  const [lastEvent, setLastEvent] = useState(null);
  const [toastNotification, setToastNotification] = useState(null);

  useEffect(() => {
    // Listen for connection state changes
    const unsubStatus = wsManager.onStatusChange((status) => {
      setConnectionState(status);
    });

    // Listen for all events for global notifications and lastEvent tracking
    const unsubEvents = wsManager.subscribe('*', (eventName, data, envelope) => {
      setLastEvent(envelope);

      // Toast notification for meaningful achievements
      if (eventName === EVENT_ANALYTICS_PR_ACHIEVED) {
        setToastNotification({
          title: '🔥 NEW PERSONAL RECORD!',
          message: `${data.exercise_name}: ${data.weight_kg}kg × ${data.reps} reps (Est 1RM: ${data.estimated_1rm}kg)`,
          type: 'gold',
        });
        setTimeout(() => setToastNotification(null), 5000);
      } else if (eventName === EVENT_WORKOUT_SESSION_COMPLETED) {
        setToastNotification({
          title: '🏆 WORKOUT COMPLETED!',
          message: `${data.session?.day_name || 'Session'} finished. Total volume: ${data.telemetry?.total_volume_kg || 0} kg.`,
          type: 'dark',
        });
        setTimeout(() => setToastNotification(null), 5000);
      } else if (eventName === EVENT_SCHEDULE_ROTATION_SHIFTED) {
        setToastNotification({
          title: '📅 SCHEDULE SHIFTED',
          message: 'Missed workout successfully queued as today’s priority.',
          type: 'sand',
        });
        setTimeout(() => setToastNotification(null), 4000);
      }
    });

    // Connect if token is present
    const token = localStorage.getItem('forge_access_token');
    if (token) {
      wsManager.connect();
    }

    return () => {
      unsubStatus();
      unsubEvents();
      wsManager.disconnect();
    };
  }, []);

  const subscribe = useCallback((eventType, callback) => {
    return wsManager.subscribe(eventType, callback);
  }, []);

  const reconnect = useCallback(() => {
    wsManager.reconnectAttempts = 0;
    wsManager.connect();
  }, []);

  return (
    <RealtimeContext.Provider
      value={{
        connectionState,
        isConnected: connectionState === 'LIVE',
        lastEvent,
        subscribe,
        reconnect,
      }}
    >
      {children}

      {/* Real-time Achievement & Event Toasts */}
      {toastNotification && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce max-w-sm rounded-2xl p-4 shadow-xl border border-[#e6dfd3] bg-[#ffffff] font-sans">
          <div className="flex items-start gap-3">
            <div className={`w-3 h-3 rounded-full mt-1 shrink-0 ${
              toastNotification.type === 'gold' ? 'bg-[#c29d59] animate-ping' : 'bg-[#171513]'
            }`} />
            <div>
              <div className="text-xs font-black text-[#171513] tracking-wide uppercase">
                {toastNotification.title}
              </div>
              <div className="text-xs font-medium text-[#70685e] mt-0.5 leading-snug">
                {toastNotification.message}
              </div>
            </div>
          </div>
        </div>
      )}
    </RealtimeContext.Provider>
  );
};

export const useRealtime = (eventType, callback) => {
  const context = useContext(RealtimeContext);

  useEffect(() => {
    if (!eventType || !callback) return;
    const unsubscribe = context.subscribe(eventType, callback);
    return () => unsubscribe();
  }, [eventType, callback, context]);

  return context;
};
