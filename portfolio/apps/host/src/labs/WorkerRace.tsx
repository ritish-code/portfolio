import { useEffect, useRef, useState } from 'react';
import Lab from '../components/Lab';
import StepGuide from '../components/StepGuide';
import { generateImage, heavyProcess } from '../workers/imageWork';

const W = 480;
const H = 320;
const PASSES = 4;
const RADIUS = 6;

type Mode = 'main' | 'worker';
interface Result { ms: number; worstFrame: number }

export default function WorkerRace() {
  const orb = useRef<HTMLDivElement>(null);
  const graph = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const source = useRef<Uint8ClampedArray | null>(null);
  const frames = useRef<number[]>([]);
  const worst = useRef(0);
  const [running, setRunning] = useState<Mode | null>(null);
  const busy = useRef(false);
  const [results, setResults] = useState<Partial<Record<Mode, Result>>>({});

  // JS-driven animation on purpose: CSS transforms run on the compositor and
  // would hide main-thread jank. This orb only moves if the main thread is free.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let angle = 0;
    const loop = (now: number): void => {
      const dt = now - last;
      last = now;
      angle += dt * 0.006;
      if (orb.current) orb.current.style.transform = `rotate(${angle}rad) translateX(46px)`;
      const f = frames.current;
      f.push(dt);
      if (f.length > 160) f.shift();
      worst.current = Math.max(worst.current, dt);
      drawGraph(graph.current, f);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Pre-warm one worker so the race measures the work, not worker start-up.
  const worker = useRef<Worker | null>(null);
  useEffect(() => {
    source.current = generateImage(W, H);
    paint(preview.current, source.current);
    worker.current = new Worker(new URL('../workers/image.worker.ts', import.meta.url), { type: 'module' });
    return () => worker.current?.terminate();
  }, []);

  const nextFrame = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

  const run = async (mode: Mode): Promise<void> => {
    const src = source.current;
    if (!src || busy.current) return;
    busy.current = true;
    setRunning(mode);
    await nextFrame(); // let the "running" state paint first
    worst.current = 0;
    const t0 = performance.now();
    let out: Uint8ClampedArray;
    if (mode === 'main') {
      out = heavyProcess(src, W, H, PASSES, RADIUS);
    } else {
      const w = worker.current;
      if (!w) { setRunning(null); busy.current = false; return; }
      out = await new Promise<Uint8ClampedArray>((resolve, reject) => {
        const copy = new Uint8ClampedArray(src);
        w.onmessage = (e: MessageEvent<{ buffer: ArrayBuffer }>) => resolve(new Uint8ClampedArray(e.data.buffer));
        w.onerror = (e) => reject(e);
        w.postMessage({ buffer: copy.buffer, w: W, h: H, passes: PASSES, radius: RADIUS }, [copy.buffer]);
      });
    }
    const ms = performance.now() - t0;
    await nextFrame();
    paint(preview.current, out);
    setResults((r) => ({ ...r, [mode]: { ms, worstFrame: worst.current } }));
    setRunning(null);
    busy.current = false;
    window.setTimeout(() => source.current && paint(preview.current, source.current), 2500);
  };

  // Guided run: main thread first (watch the freeze), then the worker.
  const demo = async (): Promise<void> => {
    setResults({});
    await run('main');
    await new Promise((r) => setTimeout(r, 1200));
    await run('worker');
  };

  const current = !results.main ? 0 : !results.worker ? 1 : 2;

  return (
    <Lab
      id="race"
      title="Worker race"
      tag="Web Workers"
      desc="The same blur + quantise pass (a stand-in for compress-before-upload) runs on the main thread or in a Web Worker. Keep your eye on the spinning orb and the frame graph."
    >
      <StepGuide
        steps={['Run on the main thread: the orb freezes', 'Run in the Web Worker: the orb keeps gliding']}
        current={current}
        status={running ? (running === 'main' ? '⏸ Main thread blocked, nothing can animate' : '⚙ Worker busy, page stays smooth') : current === 2 ? '✓ Compare the worst-frame times below' : 'Your turn'}
        onReplay={running ? undefined : () => void demo()}
      />
      <div className="race">
        <div className="race-stage">
          <div className="orb-track" aria-hidden="true">
            <div ref={orb} className="orb" />
            <span className="orb-label mono">{running === 'main' ? 'frozen' : 'watch me'}</span>
          </div>
          <canvas ref={graph} className="frame-graph" width={320} height={70} aria-label="Frame time graph" role="img" />
        </div>
        <canvas ref={preview} className="race-preview" width={W} height={H} aria-label="Image being processed" role="img" />
      </div>
      <div className="row lab-controls">
        <button className={`btn ${current === 0 && !running ? 'pulse' : ''}`} disabled={!!running} onClick={() => void run('main')}>
          {running === 'main' ? 'Blocking…' : '① Run on main thread'}
        </button>
        <button className={`btn primary ${current === 1 && !running ? 'pulse' : ''}`} disabled={!!running} onClick={() => void run('worker')}>
          {running === 'worker' ? 'Working off-thread…' : '② Run in Web Worker'}
        </button>
      </div>
      <div className="race-results mono" role="status" aria-live="polite">
        {(['main', 'worker'] as Mode[]).map((m) => {
          const r = results[m];
          return (
            <div key={m} className={`race-result ${m}`}>
              <span>{m === 'main' ? 'main thread' : 'web worker'}</span>
              <span>{r ? `${Math.round(r.ms)}ms total` : '—'}</span>
              <span className={r && r.worstFrame > 100 ? 'bad' : 'good'}>
                {r ? `worst frame ${Math.round(r.worstFrame)}ms` : ''}
              </span>
            </div>
          );
        })}
      </div>
    </Lab>
  );
}

function paint(canvas: HTMLCanvasElement | null, px: Uint8ClampedArray): void {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(px), W, H), 0, 0);
}

function drawGraph(canvas: HTMLCanvasElement | null, f: number[]): void {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  const y16 = h - (16.7 / 120) * h;
  ctx.beginPath(); ctx.moveTo(0, y16); ctx.lineTo(w, y16); ctx.stroke();
  const bw = w / 160;
  f.forEach((dt, i) => {
    const v = Math.min(dt, 120);
    ctx.fillStyle = dt > 50 ? '#ff5d7a' : dt > 20 ? '#ffb547' : '#5ef2d6';
    ctx.fillRect(i * bw, h - (v / 120) * h, Math.max(bw - 0.5, 1), (v / 120) * h);
  });
}
