import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lab from '../components/Lab';
import StepGuide from '../components/StepGuide';
import { useInViewOnce, wait } from '../hooks/useInView';
import DataGrid, { initialGridState, type Column, type GridAction, type GridState } from './DataGrid';

type Status = 'Delivered' | 'Pending' | 'Returned';

interface Order {
  id: string;
  territory: string;
  rep: string;
  product: string;
  units: number;
  value: number;
  status: Status;
}

const territories = ['Delhi North', 'Mumbai West', 'Pune', 'Jaipur', 'Lucknow', 'Chandigarh', 'Kolkata'];
const reps = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Saanvi', 'Vihaan', 'Ishita'];
const products = ['Vaccine A', 'Nutrition B', 'Syrup C', 'Tablet D', 'Drops E'];
const statuses: Status[] = ['Delivered', 'Pending', 'Returned'];

function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function makeOrders(n: number): Order[] {
  const rnd = seeded(42);
  const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)];
  return Array.from({ length: n }, (_, i) => {
    const units = 5 + Math.floor(rnd() * 400);
    return {
      id: `ORD-${(1040 + i).toString()}`,
      territory: pick(territories),
      rep: pick(reps),
      product: pick(products),
      units,
      value: units * (80 + Math.floor(rnd() * 220)),
      status: rnd() > 0.82 ? 'Returned' : rnd() > 0.35 ? 'Delivered' : 'Pending',
    };
  });
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

const columns: Column<Order>[] = [
  { key: 'id', header: 'Order', sortable: true },
  { key: 'territory', header: 'Territory', sortable: true },
  { key: 'rep', header: 'Rep', sortable: true },
  { key: 'product', header: 'Product', sortable: true },
  { key: 'units', header: 'Units', sortable: true, align: 'right' },
  { key: 'value', header: 'Value', sortable: true, align: 'right', render: (r) => inr.format(r.value) },
  { key: 'status', header: 'Status', sortable: true, render: (r) => <span className={`status ${r.status.toLowerCase()}`}>{r.status}</span> },
];

const guideSteps: { action: GridAction; label: string }[] = [
  { action: 'search', label: 'Search, e.g. “Pune”' },
  { action: 'sort', label: 'Click a column header to sort' },
  { action: 'facet', label: 'Filter by status' },
];

export default function DataGridLab({ reduced }: { reduced: boolean }) {
  const rows = useMemo(() => makeOrders(64), []);
  const [state, setState] = useState<GridState<Order>>(initialGridState<Order>);
  const [tried, setTried] = useState<Set<GridAction>>(new Set());
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [ref, inView] = useInViewOnce<HTMLDivElement>(0.45);
  const demoCtrl = useRef<AbortController | null>(null);

  // Auto demo: type a search, sort by value, filter, then hand the grid back clean.
  const runDemo = useCallback(async () => {
    demoCtrl.current?.abort();
    const ctrl = new AbortController();
    demoCtrl.current = ctrl;
    let s = initialGridState<Order>();
    const apply = (next: GridState<Order>): void => { s = next; setState(next); };
    apply(s);
    try {
      setDemoStep(0);
      await wait(700, ctrl.signal);
      for (const ch of 'Pune') { await wait(170, ctrl.signal); apply({ ...s, query: s.query + ch }); }
      await wait(1300, ctrl.signal);
      setDemoStep(1);
      apply({ ...s, sort: { key: 'value', dir: 'asc' } });
      await wait(900, ctrl.signal);
      apply({ ...s, sort: { key: 'value', dir: 'desc' } });
      await wait(1300, ctrl.signal);
      setDemoStep(2);
      apply({ ...s, query: '', facetValue: 'Pending' });
      await wait(1800, ctrl.signal);
      apply(initialGridState<Order>());
    } catch { /* visitor took over */ }
    if (demoCtrl.current === ctrl) { demoCtrl.current = null; setDemoStep(null); }
  }, []);

  useEffect(() => {
    if (inView && !reduced) void runDemo();
    return () => demoCtrl.current?.abort();
  }, [inView, reduced, runDemo]);

  const onChange = (next: GridState<Order>, action: GridAction): void => {
    if (demoCtrl.current) { demoCtrl.current.abort(); demoCtrl.current = null; setDemoStep(null); }
    setState(next);
    setTried((t) => new Set(t).add(action));
  };

  const demo = demoStep !== null;
  const nextUntried = guideSteps.findIndex((g) => !tried.has(g.action));
  const current = demo ? demoStep : nextUntried === -1 ? guideSteps.length : nextUntried;

  return (
    <Lab
      id="grid"
      title="Data Grid playground"
      tag="Reusable · type-safe"
      desc="A grid I built once and reused across 5+ client projects. Column keys are type-checked against the row type, so a typo fails at build time."
    >
      <div ref={ref}>
        <StepGuide
          steps={guideSteps.map((g) => g.label)}
          current={current}
          status={demo ? '▶ Auto demo · type or click anything to take over' : current === guideSteps.length ? '✓ That is the whole API' : 'Your turn'}
          onReplay={demo ? undefined : () => void runDemo()}
        />
        <DataGrid<Order>
          rows={rows}
          columns={columns}
          rowKey="id"
          searchKeys={['id', 'territory', 'rep', 'product']}
          facet={{ key: 'status', values: statuses }}
          caption="Sample orders"
          state={state}
          onChange={onChange}
          hint={demo ? null : guideSteps[current]?.action ?? null}
        />
      </div>
      <pre className="code small" aria-label="Type-safe column definition example"><code>{`const columns: Column<Order>[] = [
  { key: 'units', header: 'Units', sortable: true },
  { key: 'unitz', header: 'Units' }, // ✗ TS error: not a key of Order
];`}</code></pre>
    </Lab>
  );
}
