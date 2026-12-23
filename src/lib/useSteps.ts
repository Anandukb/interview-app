import { useEffect, useState, type RefObject } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

/**
 * Walks through a sequence once it is on screen, then waits for the reader.
 * `durations` holds how long each step stays up, in ms. With reduced motion it
 * never plays by itself.
 */
export const useSteps = (ref: RefObject<HTMLElement | null>, durations: number[]) => {
  const reduced = useReducedMotion();
  const visible = useInView(ref, { amount: 0.4 });
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const last = durations.length - 1;
  const ended = at === last;
  const playing = visible && !paused && !reduced && !ended;
  const wait = durations[at];

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setAt((i) => Math.min(i + 1, last)), wait);
    return () => clearTimeout(timer);
  }, [playing, at, wait, last]);

  return {
    at,
    playing,
    ended,
    canPlay: !reduced,
    goTo: (i: number) => {
      setPaused(true);
      setAt(Math.max(0, Math.min(i, last)));
    },
    toggle: () => {
      if (ended) setAt(0);
      setPaused(ended ? false : playing);
    },
  };
};

export type Steps = ReturnType<typeof useSteps>;
