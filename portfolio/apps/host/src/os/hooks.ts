import { useSyncExternalStore } from 'react';

const MOBILE = '(max-width: 767px)';

function subscribe(cb: () => void): () => void {
  const mql = window.matchMedia(MOBILE);
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
}

/** Phone layout (vertical line, drawers, full-screen demos) below 768px. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(MOBILE).matches, () => false);
}

