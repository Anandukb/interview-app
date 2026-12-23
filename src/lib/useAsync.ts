import { useEffect, useState } from 'react';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Runs `load` whenever `key` changes and ignores results from an earlier key.
 * `load` itself is not a dependency, so callers can pass an inline function.
 */
export const useAsync = <T>(key: string, load: () => Promise<T>): AsyncState<T> => {
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null } | null>(null);

  useEffect(() => {
    let stale = false;
    load()
      .then((data) => { if (!stale) setState({ key, data, error: null }); })
      .catch((err: unknown) => {
        if (!stale) setState({ key, data: null, error: err instanceof Error ? err.message : String(err) });
      });
    return () => { stale = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = state?.key === key ? state : null;
  return { data: current?.data ?? null, loading: !current, error: current?.error ?? null };
};
