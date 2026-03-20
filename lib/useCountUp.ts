"use client";

import { useEffect, useState } from "react";

/**
 * عد تصاعدي من 0 إلى end خلال durationMs (مثلاً 600ms).
 */
export function useCountUp(
  end: number,
  durationMs: number = 600,
  enabled: boolean = true
): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled || end <= 0) {
      setCount(end);
      return;
    }
    setCount(0);
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // easeOutQuad للانتهاء بشكل أنعم
      const eased = 1 - (1 - progress) * (1 - progress);
      setCount(Math.round(eased * end));
      if (progress < 1) requestAnimationFrame(tick);
    };

    const id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [end, durationMs, enabled]);

  return count;
}
