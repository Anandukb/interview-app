import type { KeyboardEvent } from 'react';

const MOVES: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** Arrow keys for a `role="tablist"`: moves the selection and the focus. */
export const onTabKeys = (e: KeyboardEvent<HTMLElement>, active: number, choose: (i: number) => void) => {
  const by = MOVES[e.key];
  if (!by) return;
  e.preventDefault();
  const tabs = e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]');
  const next = (active + by + tabs.length) % tabs.length;
  choose(next);
  tabs[next].focus();
};
