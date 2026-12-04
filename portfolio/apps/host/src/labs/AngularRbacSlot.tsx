import { useEffect, useRef, useState } from 'react';
import Lab from '../components/Lab';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'ng-rbac-lab': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}

const BUNDLE = `${import.meta.env.BASE_URL}ng-lab/main.js`;
let loading: Promise<void> | null = null;

function loadAngular(): Promise<void> {
  if (customElements.get('ng-rbac-lab')) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.type = 'module';
    s.src = BUNDLE;
    s.onload = () => customElements.whenDefined('ng-rbac-lab').then(() => resolve());
    s.onerror = () => { loading = null; reject(new Error('ng-lab bundle missing')); };
    document.head.appendChild(s);
  });
  return loading;
}

type State = 'idle' | 'loading' | 'ready' | 'missing';

export default function AngularRbacSlot() {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>('idle');

  // Lazy: only fetch Angular when the panel is about to be seen.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      setState('loading');
      loadAngular().then(() => setState('ready')).catch(() => setState('missing'));
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Lab
      id="rbac"
      title="RBAC live graph"
      tag="Angular inside React"
      desc="Pick a role and its permissions light up. Change one and the menu re-renders live, the same flow I built over GraphQL subscriptions. This panel is a separate Angular app (signals, standalone, Angular Elements) loaded into this React page only when you scroll here."
    >
      <div ref={host} className="ng-host">
        <span className="ng-badge mono" aria-hidden="true">⬢ Angular · running inside React</span>
        {state === 'ready' && <ng-rbac-lab />}
        {state === 'loading' && <p className="dim mono">Loading Angular micro-frontend…</p>}
        {state === 'missing' && <p className="dim mono">Angular bundle not built yet. Run <code>bun run build</code> at the repo root.</p>}
      </div>
    </Lab>
  );
}
