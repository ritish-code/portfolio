import { Suspense, useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion, useDragControls } from 'framer-motion';
import type { AppDef } from './apps';
import { Glyph } from './AppIcon';

interface Props {
  app: AppDef;
  reduced: boolean;
  lite: boolean;
  onClose: () => void;
}

/** Mobile: one app at a time, full screen. Close with ‹, a swipe down on the bar, or Esc. */
export default function AppSheet({ app, reduced, lite, onClose }: Props) {
  const controls = useDragControls();
  const back = useRef<HTMLButtonElement>(null);
  const [info, setInfo] = useState(false);
  const Body = app.component;
  const titleId = `sheet-${app.id}-title`;

  // Move focus into the sheet, give it back to whatever opened it, and lock the page behind.
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    back.current?.focus({ preventScroll: true });
    const html = document.documentElement;
    html.classList.add('sheet-open');
    return () => {
      html.classList.remove('sheet-open');
      prev?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <motion.section
      className={`sheet theme-${app.theme}`}
      data-app={app.id}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      drag="y"
      dragControls={controls}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.7 }}
      onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onClose(); }}
      initial={reduced ? false : { opacity: 0, y: 48, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 64, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 34 }}
    >
      <header className="sheet-bar" onPointerDown={(e: PointerEvent) => controls.start(e)}>
        <span className="sheet-grip" aria-hidden="true" />
        <button ref={back} className="sheet-back" aria-label={`Close ${app.name}`} onClick={onClose}
          onPointerDown={(e) => e.stopPropagation()}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <span className={`win-glyph tint-${app.tint}`}><Glyph id={app.id} size={15} /></span>
        <div className="sheet-titles">
          <h2 className="win-title" id={titleId}>{app.name}</h2>
          <span className="win-sub">{app.subtitle}</span>
        </div>
        <button className="win-btn" aria-pressed={info} aria-label={`About ${app.name}`}
          onClick={() => setInfo((v) => !v)} onPointerDown={(e) => e.stopPropagation()}>i</button>
      </header>
      {info && <p className="win-info">{app.info}</p>}
      <div className="sheet-body win-body">
        <Suspense fallback={<p className="app-loading">loading {app.name.toLowerCase()}…</p>}>
          <Body reduced={reduced} lite={lite} />
        </Suspense>
      </div>
    </motion.section>
  );
}
