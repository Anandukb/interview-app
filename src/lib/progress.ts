// Which questions the visitor has finished. Stored in this browser only;
// the public site has no accounts.
import { useSyncExternalStore } from 'react';

const KEY = 'inthack_done';

const read = (): ReadonlySet<string> => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.map(String) : []);
  } catch {
    return new Set();
  }
};

let done = read();
const listeners = new Set<() => void>();

const publish = (next: ReadonlySet<string>) => {
  done = next;
  listeners.forEach((l) => l());
};

export const setDone = (id: string, value: boolean) => {
  if (done.has(id) === value) return;
  // Re-read first, so progress made in another tab isn't overwritten.
  const next = new Set(read());
  if (value) next.add(id);
  else next.delete(id);
  try { localStorage.setItem(KEY, JSON.stringify([...next])); } catch { /* storage full or blocked */ }
  publish(next);
};

const subscribe = (listener: () => void) => {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) publish(read()); };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
};

/** Ids of finished questions. Re-renders when any of them change. */
export const useDone = () => useSyncExternalStore(subscribe, () => done);
