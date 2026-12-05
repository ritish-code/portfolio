import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { flow, FUTURE, type Stop } from './stops';
import { buildTrail, pointAt, sketchCircle, easeInOut, type Trail } from './trail';
import StopDialog from './StopDialog';
import { appById, isAppId, type AppId } from '../os/apps';
import { useWindows } from '../os/useWindows';
import Window from '../os/Window';
import AppSheet from '../os/AppSheet';
import { profile } from '../content/career';

interface Props {
  reduced: boolean;
  lite: boolean;
  mobile: boolean;
}

const INTRO_MS = 1200;
const LAND_MS = 320;

const nameOf = (s: Stop): string => s.chapter?.company.split(' ')[0] ?? 'You';
const side = (i: number): 'left' | 'right' | 'center' => (i === FUTURE ? 'center' : i % 2 === 0 ? 'left' : 'right');

export default function Journey({ reduced, lite, mobile }: Props) {
  const wm = useWindows();
  const [auto, setAuto] = useState(true);
  const [arrived, setArrived] = useState(-1);
  const [heading, setHeading] = useState(-1);
  const [open, setOpen] = useState<number | null>(null);
  const [width, setWidth] = useState(0);

  const scroller = useRef<HTMLDivElement>(null);
  const trailBox = useRef<HTMLDivElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const ink2 = useRef<SVGPathElement>(null);
  const pen = useRef<HTMLSpanElement>(null);
  const bounds = useRef<HTMLDivElement>(null);
  const drawn = useRef(0);
  const tweenStop = useRef<() => void>(() => undefined);
  const timers = useRef<number[]>([]);

  const trail: Trail | null = useMemo(() => (width ? buildTrail(width, flow.length, { mobile }) : null), [width, mobile]);
  const trailRef = useRef(trail);
  trailRef.current = trail;

  // Track the trail column width; the geometry is rebuilt for it.
  useLayoutEffect(() => {
    const el = trailBox.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Where the scroller should sit so the pen stays a bit above the middle of the screen. */
  const scrollFor = useCallback((y: number): number => {
    const sc = scroller.current;
    const box = trailBox.current;
    if (!sc || !box) return 0;
    return box.offsetTop + y - sc.clientHeight * (mobile ? 0.3 : 0.42);
  }, [mobile]);

  const paint = useCallback((v: number, follow: boolean) => {
    const t = trailRef.current;
    if (!t) return;
    drawn.current = v;
    const off = String(t.total - v);
    if (ink.current) ink.current.style.strokeDashoffset = off;
    if (ink2.current) ink2.current.style.strokeDashoffset = off;
    const p = pointAt(t, v);
    if (pen.current) pen.current.style.transform = `translate(${p.x}px, ${p.y}px)`;
    const sc = scroller.current;
    if (follow && sc) sc.scrollTop += (scrollFor(p.y) - sc.scrollTop) * 0.14;
  }, [scrollFor]);

  /** Draw the line from where it is to `to` (a length along the trail). */
  const drawTo = useCallback((to: number, follow: boolean, done?: () => void) => {
    tweenStop.current();
    const from = drawn.current;
    const ms = reduced ? 0 : Math.min(2400, Math.max(1000, Math.abs(to - from) * 2.6));
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number): void => {
      const k = ms ? Math.min(1, (now - t0) / ms) : 1;
      paint(from + (to - from) * easeInOut(k), follow);
      if (k < 1) raf = requestAnimationFrame(step);
      else {
        tweenStop.current = () => undefined;
        done?.();
      }
    };
    raf = requestAnimationFrame(step);
    tweenStop.current = () => cancelAnimationFrame(raf);
  }, [paint, reduced]);

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, reduced ? 0 : ms));
  }, [reduced]);
  const clearAll = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    tweenStop.current();
  }, []);

  const travelTo = useCallback((i: number) => {
    const t = trailRef.current;
    if (!t) return;
    setHeading(i);
    drawTo(t.stopAt[i], true, () => {
      setArrived(i);
      scroller.current?.scrollTo({ top: scrollFor(t.nodes[i].y), behavior: reduced ? 'auto' : 'smooth' });
      later(LAND_MS, () => setOpen(i));
    });
  }, [drawTo, later, reduced, scrollFor]);

  /** Stop the tour: finish drawing the whole line and let the visitor pick stops. */
  const toFree = useCallback(() => {
    clearAll();
    setAuto(false);
    setArrived(FUTURE);
    setHeading(FUTURE);
    const t = trailRef.current;
    if (t) drawTo(t.total, false);
  }, [clearAll, drawTo]);

  const replay = useCallback(() => {
    clearAll();
    wm.closeAll();
    setOpen(null);
    setAuto(true);
    setArrived(-1);
    setHeading(-1);
    paint(0, false);
    scroller.current?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    later(INTRO_MS, () => travelTo(0));
  }, [clearAll, later, paint, reduced, travelTo, wm]);

  // Start once the trail has a size. A deep link (#offline) skips the tour and opens that demo.
  const [deepLink] = useState(() => window.location.hash.slice(1));
  const started = useRef(false);
  useEffect(() => {
    if (!trail || started.current) return;
    started.current = true;
    const h = deepLink;
    if (isAppId(h)) { toFree(); wm.open(h); }
    else later(INTRO_MS, () => travelTo(0));
  }, [trail, toFree, travelTo, later, wm, deepLink]);
  useEffect(() => clearAll, [clearAll]);

  // On resize the geometry changes: put the ink back where the story is.
  const story = useRef({ auto, arrived });
  story.current = { auto, arrived };
  useLayoutEffect(() => {
    if (!trail) return;
    const { auto: a, arrived: r } = story.current;
    paint(!a ? trail.total : r >= 0 ? trail.stopAt[r] : 0, false);
  }, [trail, paint]);

  const closeStop = useCallback(() => {
    if (open === null) return;
    wm.closeAll();
    setOpen(null);
    if (!auto) return;
    if (open < FUTURE) later(260, () => travelTo(open + 1));
    else toFree();
  }, [open, auto, later, travelTo, toFree, wm]);

  const exitTour = useCallback(() => { wm.closeAll(); setOpen(null); toFree(); }, [toFree, wm]);

  const pick = (i: number): void => {
    if (auto) toFree();
    wm.closeAll();
    setOpen(i);
  };

  // Esc closes the front demo first, then the stop card.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      if (wm.focused) wm.close(wm.focused);
      else closeStop();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wm, closeStop]);

  // Keep the URL hash on the open demo so it can be shared.
  useEffect(() => {
    if (wm.focused) window.history.replaceState(null, '', `#${wm.focused}`);
    else if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, [wm.focused]);

  const openApp = (id: AppId): void => wm.open(id);
  const sheetApp = mobile && wm.focused ? appById[wm.focused] : null;
  const rings = useMemo(() => flow.map((_, i) => sketchCircle(mobile ? 32 : 36, i + 1)), [mobile]);
  const moving = heading > arrived;
  const status = moving && heading >= 0 ? `Drawing on to ${flow[heading].chapter?.company ?? 'what’s next'}` : '';

  return (
    <div ref={scroller} className={`journey ${auto ? 'is-auto' : 'is-free'} ${open !== null ? 'has-open' : ''}`}>
      <header className="j-top">
        <span className="j-brand"><span className="brand-mark" aria-hidden="true" /> ritish sharma</span>
        <nav className="j-actions" aria-label="Page actions">
          <button className="j-link" onClick={replay}><span aria-hidden="true">↺</span> Replay</button>
          {auto && <button className="j-link" onClick={exitTour}>Skip tour</button>}
          <a className="j-link accent" href={`mailto:${profile.email}`}>Email me</a>
        </nav>
      </header>

      <section className="hero" aria-label="Intro">
        <p className="kicker mono">frontend engineer · react · angular · typescript</p>
        <h1>Five years.<br />Four stops.<br /><em>One line.</em></h1>
        <p className="stage-lede">
          {auto
            ? 'Watch the line draw itself down through my career, newest first. Close a card to keep it going, or exit any time.'
            : 'Tap any stop on the line. Every job has live demos inside.'}
        </p>
      </section>

      <div className="trail" ref={trailBox} style={{ height: trail?.height }}>
        <p className="sr-only" role="status" aria-live="polite">{status}</p>
        {trail && (
          <>
            <svg className="trail-svg" width={trail.width} height={trail.height} aria-hidden="true">
              <path className="trail-ghost" d={trail.d2} />
              <path ref={ink2} className="trail-ink2" d={trail.d2} pathLength={trail.total}
                style={{ strokeDasharray: trail.total, strokeDashoffset: trail.total - drawn.current }} />
              <path ref={ink} className="trail-ink" d={trail.d}
                style={{ strokeDasharray: trail.total, strokeDashoffset: trail.total - drawn.current }} />
            </svg>
            <span className="scribble start" style={{ left: trail.width / 2 + 16, top: 0 }} aria-hidden="true">today ↓</span>
            <span ref={pen} className={`pen ${moving ? 'moving' : ''}`} aria-hidden="true" />

            <ol className="stations">
              {flow.map((s, i) => {
                const n = trail.nodes[i];
                const state = arrived >= i ? 'lit' : heading === i ? 'next' : 'ahead';
                return (
                  <li key={s.id} className={`station kind-${s.kind} side-${side(i)} ${state} ${open === i ? 'open' : ''}`}
                    style={{ left: n.x, top: n.y }} data-station={s.id}>
                    <button className="node" onClick={() => pick(i)} aria-expanded={open === i}
                      aria-label={s.chapter ? `${s.chapter.company}, ${s.chapter.period}` : 'What’s next'}>
                      <svg className="node-ring" viewBox="-44 -44 88 88" aria-hidden="true"><path d={rings[i]} pathLength={100} /></svg>
                      <span className="node-mono" aria-hidden="true">{s.mono}</span>
                    </button>
                    <span className="station-text" aria-hidden="true">
                      <span className="station-year">{s.chapter?.period ?? 'open to roles'}</span>
                      <b>{s.chapter?.company ?? 'Your team?'}</b>
                      <span className="station-role">{s.chapter?.role ?? 'senior frontend · let’s talk'}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>

      <AnimatePresence>
        {open !== null && (
          <StopDialog
            key={flow[open].id}
            stop={flow[open]}
            index={open}
            total={flow.length}
            auto={auto}
            mobile={mobile}
            reduced={reduced}
            nextName={open < FUTURE ? nameOf(flow[open + 1]) : undefined}
            onClose={closeStop}
            onExit={exitTour}
            onPrev={!auto && open > 0 ? () => { wm.closeAll(); setOpen(open - 1); } : undefined}
            onNext={!auto && open < FUTURE ? () => { wm.closeAll(); setOpen(open + 1); } : undefined}
            onDemo={openApp}
          />
        )}
      </AnimatePresence>

      {!mobile && (
        <div className="demo-layer" ref={bounds}>
          <AnimatePresence>
            {wm.wins.map((w) => (
              <Window key={w.id} app={appById[w.id]} win={w} focused={wm.focused === w.id} bounds={bounds}
                reduced={reduced} lite={lite}
                onFocus={() => wm.focus(w.id)} onClose={() => wm.close(w.id)} />
            ))}
          </AnimatePresence>
        </div>
      )}
      <AnimatePresence>
        {sheetApp && <AppSheet key={sheetApp.id} app={sheetApp} reduced={reduced} lite={lite} onClose={() => wm.close(sheetApp.id)} />}
      </AnimatePresence>
    </div>
  );
}
