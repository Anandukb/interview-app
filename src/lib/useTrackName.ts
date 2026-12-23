import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchPlatforms } from '../store/slices/platformsSlice';

/** Platforms from Supabase, fetched once and shared by every public page. */
export const usePlatforms = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.platforms);
  const idle = state.data.length === 0 && !state.loading && !state.error;

  useEffect(() => {
    if (idle) dispatch(fetchPlatforms());
  }, [idle, dispatch]);

  return state;
};

/** Display name for a platform key. Falls back to the key while loading. */
export const useTrackName = (key: string) => {
  const { data } = usePlatforms();
  return data.find((p) => p.key?.toLowerCase().trim() === key.toLowerCase())?.Name ?? key;
};
