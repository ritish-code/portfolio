import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Lab from '../components/Lab';
import StepGuide from '../components/StepGuide';
import { useInViewOnce, wait } from '../hooks/useInView';

type Step = 'split' | 'shake' | 'deps' | 'assets';

interface Mod {
  name: string;
  base: number; // MB in initial load before any optimisation
  after: Partial<Record<Step, number>>; // size once that step is applied
  hue: number;
}

// Illustrative breakdown; the 10MB → ~4MB headline is the real outcome.
const modules: Mod[] = [
  { name: 'app code', base: 2.1, after: { split: 1.6 }, hue: 170 },
  { name: 'charts', base: 1.6, after: { split: 0 }, hue: 260 },
  { name: 'images & fonts', base: 1.8, after: { assets: 0.5 }, hue: 35 },
  { name: 'ui kit + icons', base: 1.4, after: { shake: 0.6 }, hue: 200 },
  { name: 'moment + locales', base: 1.2, after: { deps: 0.1 }, hue: 340 },
  { name: 'vendor misc', base: 1.0, after: {}, hue: 120 },
  { name: 'lodash', base: 0.5, after: { shake: 0.08 }, hue: 290 },
  { name: 'polyfills', base: 0.4, after: { shake: 0.2 }, hue: 60 },
];

const steps: { id: Step; label: string; note: string }[] = [
  { id: 'split', label: 'Code splitting', note: 'routes + charts load on demand' },
  { id: 'shake', label: 'Tree shaking', note: 'import only what is used' },
  { id: 'deps', label: 'Dependency cleanup', note: 'heavy libs swapped/removed' },
  { id: 'assets', label: 'Asset optimisation', note: 'compressed images, subset fonts' },
];

interface Rect { x: number; y: number; w: number; h: number }

/** Slice-and-dice treemap: split list by weight, alternate axis. */
function layout(items: { key: string; v: number }[], r: Rect, out: Map<string, Rect>, vertical = r.w >= r.h): void {
  if (!items.length) return;
  if (items.length === 1) { out.set(items[0].key, r); return; }
  const total = items.reduce((s, i) => s + i.v, 0);
  let acc = 0;
  let cut = 0;
  while (cut < items.length - 1 && acc + items[cut].v <= total / 2) { acc += items[cut].v; cut++; }
  if (cut === 0) { acc = items[0].v; cut = 1; }
  const f = acc / total;
  const a = items.slice(0, cut);
  const b = items.slice(cut);
  if (vertical) {
    layout(a, { x: r.x, y: r.y, w: r.w * f, h: r.h }, out);
    layout(b, { x: r.x + r.w * f, y: r.y, w: r.w * (1 - f), h: r.h }, out);
  } else {
    layout(a, { x: r.x, y: r.y, w: r.w, h: r.h * f }, out);
    layout(b, { x: r.x, y: r.y + r.h * f, w: r.w, h: r.h * (1 - f) }, out);
  }
}

export default function BundleDiet({ reduced }: { reduced: boolean }) {
  const [on, setOn] = useState<Set<Step>>(new Set());
  const [demo, setDemo] = useState(false);
  const [ref, inView] = useInViewOnce<HTMLDivElement>(0.5);
  const demoCtrl = useRef<AbortController | null>(null);

  // Auto demo: start from 10MB and apply each optimisation in turn.
  const runDemo = useCallback(async () => {
    demoCtrl.current?.abort();
    const ctrl = new AbortController();
    demoCtrl.current = ctrl;
    setDemo(true);
    setOn(new Set());
    try {
      for (const s of steps) {
        await wait(1300, ctrl.signal);
        setOn((prev) => new Set(prev).add(s.id));
      }
      await wait(800, ctrl.signal);
    } catch { /* visitor took over */ }
    if (demoCtrl.current === ctrl) { demoCtrl.current = null; setDemo(false); }
  }, []);

  useEffect(() => {
    if (inView && !reduced) void runDemo();
    return () => demoCtrl.current?.abort();
  }, [inView, reduced, runDemo]);

  const sized = useMemo(
    () => modules.map((m) => {
      let v = m.base;
      (Object.keys(m.after) as Step[]).forEach((s) => { if (on.has(s)) v = m.after[s] ?? v; });
      return { key: m.name, v, m };
    }),
    [on],
  );
  const total = sized.reduce((s, x) => s + x.v, 0);
  const startTotal = modules.reduce((s, m) => s + m.base, 0);

  // Area proportional to size, relative to the original 10MB box.
  const rects = useMemo(() => {
    const visible = sized.filter((s) => s.v > 0.001).sort((a, b) => b.v - a.v);
    const area = Math.sqrt(total / startTotal);
    const out = new Map<string, Rect>();
    layout(visible.map(({ key, v }) => ({ key, v })), { x: 0, y: 0, w: 100 * area, h: 100 * area }, out);
    return out;
  }, [sized, total, startTotal]);

  const toggle = (s: Step): void => {
    demoCtrl.current?.abort();
    demoCtrl.current = null;
    setDemo(false);
    setOn((prev) => {
      const n = new Set(prev);
      if (n.has(s)) n.delete(s); else n.add(s);
      return n;
    });
  };

  const allOn = on.size === steps.length;
  const nextIdx = steps.findIndex((s) => !on.has(s.id));

  return (
    <Lab
      id="diet"
      title="Bundle diet"
      tag="Build performance"
      desc="The real outcome: initial build cut from 10MB to about 4MB. Each box is a chunk of the bundle, sized by weight. The module breakdown is illustrative."
    >
      <div ref={ref}>
      <StepGuide
        steps={['Tick an optimisation on the left', 'Watch the boxes and total shrink']}
        current={allOn ? 2 : on.size > 0 ? 1 : 0}
        status={demo ? '▶ Auto demo applying optimisations · tap one to take over' : allOn ? '✓ 10MB → ~4MB. Untick one to see its cost' : 'Your turn'}
        onReplay={demo ? undefined : () => void runDemo()}
        replayLabel="▶ Replay from 10MB"
      />
      <div className="diet">
        <div className="diet-steps" role="group" aria-label="Optimisations">
          {steps.map((s, k) => (
            <button key={s.id} className={`diet-step ${on.has(s.id) ? 'on' : ''} ${!demo && k === nextIdx ? 'pulse' : ''}`} aria-pressed={on.has(s.id)} onClick={() => toggle(s.id)}>
              <span className="diet-check" aria-hidden="true">{on.has(s.id) ? '✓' : ''}</span>
              <span><strong>{s.label}</strong><br /><span className="dim">{s.note}</span></span>
            </button>
          ))}
          <div className="diet-total" role="status" aria-live="polite">
            <motion.span key={total.toFixed(2)} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="stat-value">
              {total.toFixed(1)}MB
            </motion.span>
            <span className="dim mono">initial load · was {startTotal.toFixed(0)}MB</span>
          </div>
        </div>
        <div className="treemap" aria-hidden="true">
          <div className="treemap-ghost" />
          {sized.map(({ key, m }) => {
            const r = rects.get(key);
            return (
              <motion.div
                key={key}
                className="tile"
                initial={false}
                animate={r
                  ? { left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`, opacity: 1 }
                  : { opacity: 0, width: '0%', height: '0%' }}
                transition={{ type: 'spring', stiffness: 140, damping: 22 }}
                style={{ background: `hsl(${m.hue} 70% 55% / 0.22)`, borderColor: `hsl(${m.hue} 80% 65% / 0.6)` }}
              >
                <span>{key}</span>
              </motion.div>
            );
          })}
        </div>
      </div>
      </div>
    </Lab>
  );
}
