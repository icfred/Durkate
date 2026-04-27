import { useEffect, useState } from 'react';

/**
 * Returns an alpha value oscillating between `low` and `high` with the given period (ms).
 * Re-renders at ~20 Hz, which is plenty smooth for a 1 Hz pulse.
 */
export const usePulseAlpha = (period = 1000, low = 0.85, high = 1.0): number => {
  const [t, setT] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      setT(performance.now() - start);
    }, 50);
    return () => {
      window.clearInterval(id);
    };
  }, []);
  const phase = (t % period) / period;
  return low + ((high - low) * (1 + Math.sin(phase * 2 * Math.PI - Math.PI / 2))) / 2;
};
