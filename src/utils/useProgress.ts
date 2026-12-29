import { useEffect, useState } from 'react';

/** Runs from 0 to 1 while active. Jumps straight to 1 when reduced motion is on. */
export function useProgress(active: boolean, ms: number): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!active) return setProgress(0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setProgress(1);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / ms));
      setProgress(p);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, ms]);

  return progress;
}
