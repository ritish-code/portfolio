import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { chapters } from './content/career';
import { useReducedMotion } from './hooks/useReducedMotion';
import { scrollState, useSmoothScroll } from './hooks/useSmoothScroll';
import Hero from './components/Hero';
import Chapter from './components/Chapter';
import OfflineLab from './labs/OfflineLab';
import WorkerRace from './labs/WorkerRace';
import BundleDiet from './labs/BundleDiet';
import AngularRbacSlot from './labs/AngularRbacSlot';
import TimeMachine from './labs/TimeMachine';
import DataGridLab from './labs/DataGridLab';
import Skills from './sections/Skills';
import Contact from './sections/Contact';

const Cosmos = lazy(() => import('./scenes/Cosmos'));
const Globe = lazy(() => import('./scenes/Globe'));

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

function ProgressRail() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = (): void => {
      if (bar.current) bar.current.style.transform = `scaleX(${scrollState.progress})`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <div ref={bar} className="progress-rail" aria-hidden="true" />;
}

export default function App() {
  const reduced = useReducedMotion();
  const lite = useLiteMode();
  const [webgl] = useState(supportsWebGL);
  useSmoothScroll(!reduced);

  const byId = Object.fromEntries(chapters.map((c) => [c.id, c]));

  return (
    <>
      <a href="#panacea" className="skip-link">Skip intro</a>
      <ProgressRail />
      {webgl && (
        <Suspense fallback={null}>
          <Cosmos reduced={reduced} lite={lite} />
        </Suspense>
      )}
      <main>
        <Hero reduced={reduced} />

        {/* Newest first */}
        <Chapter data={byId.panacea} reduced={reduced}>
          <div className="labs two">
            <OfflineLab reduced={reduced} />
            <WorkerRace />
            <BundleDiet reduced={reduced} />
            <AngularRbacSlot />
          </div>
        </Chapter>

        <Chapter data={byId.apptunix} reduced={reduced}>
          <div className="labs"><DataGridLab reduced={reduced} /></div>
        </Chapter>

        <Chapter
          data={byId.airtel}
          reduced={reduced}
          visual={webgl ? <Suspense fallback={<div className="globe" />}><Globe reduced={reduced} /></Suspense> : null}
        >
          <div className="labs"><TimeMachine reduced={reduced} /></div>
        </Chapter>

        <Chapter data={byId.chitkara} reduced={reduced} />

        <Skills reduced={reduced} />
        <Contact reduced={reduced} />
      </main>
    </>
  );
}
