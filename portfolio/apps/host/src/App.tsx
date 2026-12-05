import { lazy, Suspense, useState } from 'react';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useIsMobile } from './os/hooks';
import Journey from './journey/Journey';

const Cosmos = lazy(() => import('./scenes/Cosmos'));

function useLiteMode(): boolean {
  const [lite] = useState(() =>
    window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4);
  return lite;
}

function supportsWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function App() {
  const reduced = useReducedMotion();
  const lite = useLiteMode();
  const mobile = useIsMobile();
  const [webgl] = useState(supportsWebGL);

  return (
    <>
      {webgl && (
        <Suspense fallback={null}>
          <Cosmos reduced={reduced} lite={lite} formed={false} />
        </Suspense>
      )}
      <Journey reduced={reduced} lite={lite} mobile={mobile} />
    </>
  );
}
