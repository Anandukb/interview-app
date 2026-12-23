import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/** How many of `length` characters have been typed. Remount (change the key) to start over. */
export const useTyping = (length: number, { perSecond = 70, play = true } = {}) => {
  const reduced = useReducedMotion();
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (reduced || !play) return;
    let frame = 0;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const next = Math.min(length, Math.floor(((now - start) / 1000) * perSecond));
      setTyped(next);
      if (next < length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [length, perSecond, play, reduced]);

  return reduced ? length : typed;
};
