import { useEffect, useRef, useState } from "react";
import { wantsLessMotion } from "./reducedMotion.js";

const DURATION_MS = 550;

// A number that counts from its last value to the new one. Leave target
// undefined while it loads: the first value shows at once.
export function useCountUp(target) {
  const [shown, setShown] = useState(target);
  const last = useRef(target);

  useEffect(() => {
    const show = (value) => {
      last.current = value;
      setShown(value);
    };
    const from = last.current;
    if (from === undefined || target === undefined || wantsLessMotion()) {
      show(target);
      return;
    }

    const start = performance.now();
    let frame = requestAnimationFrame(function step(time) {
      const part = Math.min(Math.max((time - start) / DURATION_MS, 0), 1);
      // Fast at first, then slower.
      show(Math.round(from + (target - from) * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return shown ?? target;
}
