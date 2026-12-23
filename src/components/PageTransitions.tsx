import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { pageCommitted } from '../lib/viewTransition';

/** Starts new pages at the top and lets a waiting page transition continue. */
export const PageTransitions = () => {
  const { pathname } = useLocation();
  const type = useNavigationType();

  useLayoutEffect(() => {
    if (type !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
    // One short beat, so data that is already cached is on the page too.
    const timer = setTimeout(pageCommitted, 30);
    return () => clearTimeout(timer);
  }, [pathname, type]);

  return null;
};
