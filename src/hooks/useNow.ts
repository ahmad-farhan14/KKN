import { useEffect, useState } from 'react';

/**
 * Returns the current time in ms, refreshed every `intervalMs`.
 * Skips updates while the tab is hidden (saves battery and CPU) and refreshes
 * immediately when the tab becomes visible again.
 */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) setNow(Date.now());
    };
    const id = window.setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [intervalMs]);

  return now;
}
