import { Suspense, useState, type PointerEvent, type RefObject } from 'react';
import { motion, useDragControls } from 'framer-motion';
import type { AppDef } from './apps';
import type { Win } from './useWindows';
import { Glyph } from './AppIcon';

interface Props {
  app: AppDef;
  win: Win;
  focused: boolean;
  bounds: RefObject<HTMLDivElement | null>;
  reduced: boolean;
  lite: boolean;
  onFocus: () => void;
  onClose: () => void;
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** Where a new window lands: cascade from the centre so the journey line stays visible below. */
function placement(app: AppDef, slot: number): { left: number; top: number; w: number; h: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(app.size.w, vw - 48);
  const h = Math.min(app.size.h, vh - 150);
  const k = slot % 6;
  const left = clamp(Math.round((vw - w) / 2) - 60 + k * 40, 24, Math.max(24, vw - w - 24));
  const top = clamp(28 + k * 32, 16, Math.max(16, vh - h - 140));
  return { left, top, w, h };
}

export default function Window({ app, win, focused, bounds, reduced, lite, onFocus, onClose }: Props) {
  const controls = useDragControls();
  const [info, setInfo] = useState(false);
  const [pos] = useState(() => placement(app, win.slot));
  const Body = app.component;
  const titleId = `win-${app.id}-title`;

  const startDrag = (e: PointerEvent): void => {
    onFocus();
    controls.start(e);
  };
  const noDrag = (e: PointerEvent): void => e.stopPropagation();

  return (
    <motion.section
      className={`window ${focused ? 'focused' : ''}`}
      data-app={app.id}
      role="dialog"
      aria-labelledby={titleId}
      style={{ left: pos.left, top: pos.top, width: pos.w, height: pos.h, zIndex: win.z, display: win.min ? 'none' : undefined }}
      drag
      dragControls={controls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={bounds}
      onPointerDownCapture={onFocus}
      initial={reduced ? false : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.94, transition: { duration: 0.16 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
    >
      <header className="win-bar" onPointerDown={startDrag}>
        <span className={`win-glyph tint-${app.tint}`}><Glyph id={app.id} size={15} /></span>
        <h2 className="win-title" id={titleId}>{app.name}</h2>
        <span className="win-sub">{app.subtitle}</span>
        <div className="win-ctrls" onPointerDown={noDrag}>
          <button className="win-btn" aria-pressed={info} aria-label={`About ${app.name}`} onClick={() => setInfo((v) => !v)}>i</button>
          <button className="win-btn close" aria-label={`Close ${app.name}`} onClick={onClose}>×</button>
        </div>
      </header>
      {info && <p className="win-info">{app.info}</p>}
      <div className={`win-body theme-${app.theme}`}>
        <Suspense fallback={<p className="app-loading">loading {app.name.toLowerCase()}…</p>}>
          <Body reduced={reduced} lite={lite} />
        </Suspense>
      </div>
    </motion.section>
  );
}
