import { useEffect } from 'react';

const SITE = 'IntHack';

export const usePageTitle = (title?: string) => {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : `${SITE}: frontend interview practice`;
  }, [title]);
};
