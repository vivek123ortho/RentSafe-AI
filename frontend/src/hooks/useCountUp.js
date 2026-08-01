import { useEffect, useState, useRef } from "react";
import { useInView } from "framer-motion";

/**
 * Animates a number from 0 to `target` once the element scrolls into view.
 * Used for the landing page's animated statistics section.
 */
export const useCountUp = (target, duration = 1200) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      // Ease-out for a natural deceleration toward the target
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }, [isInView, target, duration]);

  return { ref, value };
};
