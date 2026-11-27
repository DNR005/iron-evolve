import { useState, useEffect } from 'react';

/**
 * Calculates live session elapsed time from authoritative backend timestamps.
 * Zero database writes per second. Accurate across refreshes and pause/resume states.
 */
export const useSessionTimer = (startedAt, pausedAt = null, status = 'ACTIVE') => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!startedAt || status === 'NOT_STARTED') {
      setElapsedSeconds(0);
      return;
    }

    const calculateElapsed = () => {
      const startTime = new Date(startedAt).getTime();
      const nowTime = status === 'PAUSED' && pausedAt
        ? new Date(pausedAt).getTime()
        : Date.now();

      const diff = Math.max(0, Math.floor((nowTime - startTime) / 1000));
      setElapsedSeconds(diff);
    };

    calculateElapsed();

    if (status !== 'ACTIVE') {
      return; // Do not tick if paused, completed, or abandoned
    }

    const interval = setInterval(calculateElapsed, 1000);
    return () => clearInterval(interval);
  }, [startedAt, pausedAt, status]);

  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return {
    elapsedSeconds,
    minutes,
    seconds,
    formatted,
  };
};
