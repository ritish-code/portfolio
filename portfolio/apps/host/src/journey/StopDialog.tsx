import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion, useDragControls } from 'framer-motion';
import type { Stop } from './stops';
import { appById, isAppId, type AppId } from '../os/apps';
import { Glyph } from '../os/AppIcon';
import { skills, type Stat } from '../content/career';
import Contact from '../sections/Contact';

interface Props {
  stop: Stop;
  index: number;
  total: number;
  auto: boolean;
  mobile: boolean;
  reduced: boolean;
  nextName?: string;
  onClose: () => void;
  onExit: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onDemo: (id: AppId) => void;
}

function CountUp({ stat, reduced, delay }: { stat: Stat; reduced: boolean; delay: number }) {
  const decimals = Number.isInteger(stat.value) ? 0 : 1;
  const [v, setV] = useState(reduced ? stat.value : 0);
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (now: number): void => {
      const k = Math.min(1, Math.max(0, (now - t0) / 900));
      setV(stat.value * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stat.value, reduced, delay]);
  return <>{v.toFixed(decimals)}{stat.suffix}</>;
}

const groupNames = { core: 'Core', state: 'State', perf: 'Performance', platform: 'Platform' } as const;

function Toolbox({ onDemo }: { onDemo: (id: AppId) => void }) {
  return (
    <div className="toolbox">
      {(Object.keys(groupNames) as (keyof typeof groupNames)[]).map((g) => (
        <div key={g} className="toolbox-group">
          <span className="toolbox-label">{groupNames[g]}</span>
          {skills.filter((s) => s.group === g).map((s) => {
            const proof = s.provenBy.find(isAppId);
            return proof
              ? <button key={s.name} className="skill-chip" onClick={() => onDemo(proof)} title={`See it in ${appById[proof].name}`}>{s.name}<span aria-hidden="true"> ↗</span></button>
              : <span key={s.name} className="skill-chip static">{s.name}</span>;
          })}
        </div>
      ))}
    </div>
  );
}

export default function StopDialog(p: Props) {
  const { stop, index, total, auto, mobile, reduced } = p;
  const c = stop.chapter;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const controls = useDragControls();
  const titleId = `stop-${stop.id}-title`;
  const step = String(index + 1).padStart(2, '0');

  useEffect(() => { titleRef.current?.focus({ preventScroll: true }); }, [stop.id]);

  const body = (
    <>
      <header className="stop-head">
        <span className="stop-kicker mono">
          {auto ? `stop ${step} / ${String(total).padStart(2, '0')}` : stop.kind === 'future' ? 'what’s next' : 'stop'}
          {c && <> · {c.period}</>}
        </span>
        <button className="stop-x" onClick={p.onClose} aria-label={auto ? 'Close and continue' : 'Close'}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>

      <div className="stop-scroll">
        {c ? (
          <>
            <h2 className="stop-title" id={titleId} ref={titleRef} tabIndex={-1}>{c.company}</h2>
            <p className="stop-role">{c.role} <span>· {c.place}</span></p>
            <p className="stop-tagline">{c.tagline}</p>
            <dl className="stop-stats">
              {c.stats.map((s, i) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd><CountUp stat={s} reduced={reduced} delay={200 + i * 120} /></dd>
                </div>
              ))}
            </dl>
            {stop.demos.length > 0 && (
              <div className="stop-demos">
                <span className="toolbox-label">Try it live</span>
                <div className="stop-demo-row">
                  {stop.demos.map((id) => {
                    const a = appById[id];
                    return (
                      <button key={id} className="demo-chip" data-open={id} onClick={() => p.onDemo(id)}>
                        <span className={`win-glyph tint-${a.tint}`}><Glyph id={id} size={15} /></span>
                        <span><b>{a.name}</b><small>{a.subtitle}</small></span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <span className="toolbox-label">What I did</span>
            <ul className="stop-highlights">
              {c.highlights.map((h, i) => (
                <li key={h} style={{ animationDelay: `${300 + i * 70}ms` }}>{h}</li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2 className="stop-title" id={titleId} ref={titleRef} tabIndex={-1}>Next stop: <em>your team.</em></h2>
            <p className="stop-tagline">Five years of shipping frontends that stay fast, small and online. I&rsquo;m open to senior frontend roles.</p>
            <Contact reduced={reduced} />
            <span className="toolbox-label">Toolbox · tap one to see the proof</span>
            <Toolbox onDemo={p.onDemo} />
          </>
        )}
      </div>

      <footer className="stop-foot">
        {auto ? (
          <>
            <button className="btn ghost" onClick={p.onExit}>Exit tour</button>
            <span className="stop-progress" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => <i key={i} className={i < index ? 'done' : i === index ? 'now' : ''} />)}
            </span>
            <button className="btn primary" onClick={p.onClose}>
              {p.nextName ? <>Next: {p.nextName} <span aria-hidden="true">→</span></> : 'Finish'}
            </button>
          </>
        ) : (
          <>
            <button className="btn ghost" onClick={p.onPrev} disabled={!p.onPrev} aria-label="Previous stop">←</button>
            <button className="btn ghost" onClick={p.onClose}>Close</button>
            <button className="btn ghost" onClick={p.onNext} disabled={!p.onNext} aria-label="Next stop">→</button>
          </>
        )}
      </footer>
    </>
  );

  if (mobile) {
    return (
      <>
        <motion.div className="drawer-scrim" onClick={p.onClose}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.2 }} />
        <motion.section
          className={`stop drawer theme-paper kind-${stop.kind}`}
          role="dialog" aria-modal="true" aria-labelledby={titleId} data-stop={stop.id}
          drag="y" dragControls={controls} dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.8 }}
          onDragEnd={(_, i) => { if (i.offset.y > 100 || i.velocity.y > 600) p.onClose(); }}
          initial={reduced ? false : { y: '100%' }} animate={{ y: 0 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { y: '100%', transition: { duration: 0.22 } }}
          transition={{ type: 'spring', stiffness: 360, damping: 36 }}
        >
          <div className="drawer-grip" onPointerDown={(e: PointerEvent) => controls.start(e)} aria-hidden="true"><span /></div>
          {body}
        </motion.section>
      </>
    );
  }

  return (
    <motion.section
      className={`stop popover theme-paper kind-${stop.kind}`}
      role="dialog" aria-labelledby={titleId} data-stop={stop.id}
      initial={reduced ? false : { opacity: 0, x: 40, rotate: 1.5 }}
      animate={{ opacity: 1, x: 0, rotate: 0 }}
      exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: 30, transition: { duration: 0.16 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
    >
      {body}
    </motion.section>
  );
}
