import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import Lab from '../components/Lab';
import StepGuide from '../components/StepGuide';
import { useInViewOnce, wait } from '../hooks/useInView';
import { offlineQueue, type QueuedUpload } from './offlineQueue';

const visits = ['Dr. Mehta — call report', 'Retailer audit photo', 'Stockist order', 'Doctor signature', 'Market survey', 'Asset visit photo'];
const steps = ['Cut the network', 'Capture 2–3 visits', 'Restore the network'];

type Item = QueuedUpload & { id: number };

export default function OfflineLab({ reduced }: { reduced: boolean }) {
  const [online, setOnline] = useState(true);
  const [queue, setQueue] = useState<Item[]>([]);
  const [server, setServer] = useState<Item[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [synced, setSynced] = useState(false);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ref, inView] = useInViewOnce<HTMLDivElement>(0.5);

  const counter = useRef(0);
  const onlineRef = useRef(true);
  const queueRef = useRef<Item[]>([]);
  const demoCtrl = useRef<AbortController | null>(null);
  useEffect(() => { queueRef.current = queue; }, [queue]);

  // Restore anything left in IndexedDB from a previous visit.
  useEffect(() => {
    offlineQueue.all()
      .then((items) => setQueue(items as Item[]))
      .catch(() => setError('IndexedDB is unavailable in this browser (private mode?). The demo still runs in memory.'));
  }, []);

  const capture = useCallback(async () => {
    const label = visits[counter.current++ % visits.length];
    const draft: QueuedUpload = { label, kb: 120 + Math.round(Math.random() * 900), createdAt: Date.now() };
    if (onlineRef.current) {
      setServer((s) => [{ ...draft, id: Date.now() + Math.random() }, ...s].slice(0, 6));
      return;
    }
    try {
      const id = (await offlineQueue.add(draft)) as number;
      setQueue((q) => [...q, { ...draft, id }]);
    } catch {
      setQueue((q) => [...q, { ...draft, id: Date.now() }]);
    }
  }, []);

  const drain = useCallback(async (items: Item[]) => {
    if (!items.length) return;
    setSyncing(true);
    for (const item of items) {
      await new Promise((r) => setTimeout(r, 450));
      await offlineQueue.remove(item.id).catch(() => undefined);
      setQueue((q) => q.filter((x) => x.id !== item.id));
      setServer((s) => [item, ...s].slice(0, 6));
    }
    setSyncing(false);
    setSynced(true);
  }, []);

  const setNetwork = useCallback((next: boolean) => {
    onlineRef.current = next;
    setOnline(next);
    if (next) void drain(queueRef.current);
    else setSynced(false);
  }, [drain]);

  const stopDemo = (): void => { demoCtrl.current?.abort(); demoCtrl.current = null; setDemo(false); };

  const runDemo = useCallback(async () => {
    demoCtrl.current?.abort();
    const ctrl = new AbortController();
    demoCtrl.current = ctrl;
    setDemo(true);
    try {
      if (!onlineRef.current) { setNetwork(true); await wait(1800, ctrl.signal); }
      await wait(900, ctrl.signal);
      setNetwork(false);
      for (let k = 0; k < 3; k++) { await wait(850, ctrl.signal); await capture(); }
      await wait(1100, ctrl.signal);
      setNetwork(true);
      await wait(2200, ctrl.signal);
    } catch { /* aborted by the visitor taking over */ }
    if (demoCtrl.current === ctrl) { demoCtrl.current = null; setDemo(false); }
  }, [capture, setNetwork]);

  // Play the flow once, automatically, the first time the lab is on screen.
  useEffect(() => {
    if (inView && !reduced) void runDemo();
    return () => demoCtrl.current?.abort();
  }, [inView, reduced, runDemo]);

  const current = online ? (synced ? 3 : 0) : queue.length >= 2 ? 2 : 1;

  return (
    <Lab
      id="offline"
      title="Offline lab"
      tag="IndexedDB · offline-first"
      desc="Field reps lose signal all the time. Data captured offline is saved on the device and syncs itself when the network returns. The queue is real IndexedDB (reload while offline and it survives); the network switch is simulated."
    >
      <div ref={ref}>
        <StepGuide
          steps={steps}
          current={current}
          status={demo ? '▶ Auto demo playing · tap any button to take over' : current === 3 ? '✓ Synced. Try it again yourself' : 'Your turn'}
          onReplay={demo ? undefined : () => void runDemo()}
        />

        <div className="row lab-controls">
          <button className={`btn net-toggle ${online ? 'on' : 'off'} ${!demo && current === 0 ? 'pulse' : ''} ${!demo && current === 2 ? 'pulse' : ''}`}
            onClick={() => { stopDemo(); setNetwork(!onlineRef.current); }} aria-pressed={!online}>
            <span className="net-dot" aria-hidden="true" /> {online ? 'Online · tap to cut network' : 'Offline · tap to restore'}
          </button>
          <button className={`btn primary ${!demo && current === 1 ? 'pulse' : ''}`} onClick={() => { stopDemo(); void capture(); }}>
            + Capture visit
          </button>
        </div>
        {error && <p className="dim mono" role="status">{error}</p>}

        <LayoutGroup>
          <div className="offline-grid">
            <div className="offline-col">
              <div className="offline-col-head mono">📱 device queue <span className="dim">({queue.length})</span></div>
              <AnimatePresence>
                {queue.map((it) => (
                  <motion.div key={it.id} layoutId={`up-${it.id}`} className="upload pending"
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                    <span>{it.label}</span><span className="mono dim">{it.kb}kb</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!queue.length && <p className="dim empty">{online ? 'Online: uploads go straight to the server.' : 'Offline: capture a visit, it waits here.'}</p>}
            </div>

            <div className={`offline-pipe ${online ? 'live' : 'cut'} ${syncing ? 'syncing' : ''}`} aria-hidden="true">
              <span /><span /><span />
              <em className="mono">{syncing ? 'syncing' : online ? 'online' : 'no signal'}</em>
            </div>

            <div className="offline-col">
              <div className="offline-col-head mono">☁️ server <span className="dim">(latest)</span></div>
              <AnimatePresence>
                {server.map((it) => (
                  <motion.div key={it.id} layoutId={`up-${it.id}`} className="upload done"
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
                    <span>{it.label}</span><span className="mono ok">✓</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!server.length && <p className="dim empty">Waiting for data…</p>}
            </div>
          </div>
        </LayoutGroup>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {online ? 'Online' : 'Offline'}. {queue.length} queued, {syncing ? 'syncing' : 'idle'}.
      </p>
    </Lab>
  );
}
