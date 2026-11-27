import { useContext, useEffect } from 'react';
import { RealtimeContext } from '../realtime/RealtimeProvider';

export const useRealtime = (eventType, callback) => {
  const context = useContext(RealtimeContext);

  useEffect(() => {
    if (!eventType || !callback) return;
    const unsubscribe = context.subscribe(eventType, callback);
    return () => unsubscribe();
  }, [eventType, callback, context]);

  return context;
};
