import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Lab from '../components/Lab';
import { useInViewOnce } from '../hooks/useInView';

interface Era { v: string; year: string; title: string; code: string; unlocked: string[] }

const eras: Era[] = [
  {
    v: '7', year: '2018', title: 'NgModules everywhere',
    code: `@NgModule({
  declarations: [DashboardComponent],
  imports: [CommonModule, HttpModule],
})
export class DashboardModule {}

this.http.get(url).map(res => res.json())`,
    unlocked: ['View Engine renderer', 'RxJS 6 pipeable migration pending'],
  },
  {
    v: '9', year: '2020', title: 'Ivy arrives',
    code: `// Ivy renderer: smaller, faster builds
this.http.get<User[]>(url).pipe(
  map(users => users.filter(u => u.active)),
  catchError(this.handle),
)`,
    unlocked: ['Ivy compiler & renderer', 'Typed HttpClient', 'Better tree shaking'],
  },
  {
    v: '12', year: '2021', title: 'Strict by default',
    code: `"strict": true,
"strictTemplates": true

user$!: Observable<User | null>;`,
    unlocked: ['Strict templates catch bugs at build time', 'Webpack 5', 'Nullish coalescing in templates'],
  },
  {
    v: '14', year: '2022', title: 'Typed forms & standalone (preview)',
    code: `form = new FormGroup({
  email: new FormControl<string>('', { nonNullable: true }),
});

@Component({ standalone: true, imports: [NgIf] })`,
    unlocked: ['Typed reactive forms', 'inject() function', 'Standalone components (preview)'],
  },
  {
    v: '15', year: '2022', title: 'Standalone, stable',
    code: `bootstrapApplication(AppComponent, {
  providers: [provideRouter(routes), provideHttpClient()],
});

export const authGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn();`,
    unlocked: ['Standalone APIs stable', 'Functional guards', 'Directive composition'],
  },
];

const STEP_MS = 3600;

export default function TimeMachine({ reduced }: { reduced: boolean }) {
  const [ref, inView] = useInViewOnce<HTMLDivElement>(0.5);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const era = eras[i];
  const running = playing && inView;

  // Auto-advance through the versions; loops back to v7 after v15.
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % eras.length), STEP_MS);
    return () => window.clearTimeout(t);
  }, [running, i]);

  const pick = (k: number): void => { setPlaying(false); setI(k); };
  const pct = (i / (eras.length - 1)) * 100;

  return (
    <Lab
      id="timemachine"
      title="Angular 7 → 15 time machine"
      tag="Migration"
      desc="I migrated a core enterprise dashboard across eight major versions. Each stop shows what changed in the code."
    >
      <div ref={ref} className="tm">
        <div className="tm-controls">
          <button className="btn tm-play" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
            {playing ? '❚❚ Pause' : '▶ Play'}
          </button>
          <span className="dim mono tm-hint">
            {playing ? 'Auto-playing · tap a version or drag the slider to explore' : 'Paused · drag the slider → or tap a version'}
          </span>
        </div>

        <div className="tm-rail">
          <div className="tm-track" aria-hidden="true">
            <motion.div className="tm-fill" animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
          </div>
          <input
            type="range" min={0} max={eras.length - 1} step={1} value={i}
            onChange={(e) => pick(Number(e.target.value))}
            aria-label="Angular version"
            aria-valuetext={`Angular ${era.v}`}
          />
          <div className="tm-ticks mono">
            {eras.map((e, k) => (
              <button key={e.v} className={k === i ? 'now' : k < i ? 'on' : ''} onClick={() => pick(k)} aria-label={`Angular ${e.v}`}>
                v{e.v}
              </button>
            ))}
          </div>
          {running && (
            <div className="tm-timer" aria-hidden="true">
              <span key={i} style={{ animationDuration: `${STEP_MS}ms` }} />
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={era.v}
            className="tm-card"
            initial={{ opacity: 0, x: 24, filter: 'blur(6px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -24, filter: 'blur(6px)' }}
            transition={{ duration: 0.35 }}
          >
            <div className="tm-title">
              <span className="tm-v">v{era.v}</span>
              <span>{era.title} <span className="dim mono">· {era.year}</span></span>
            </div>
            <pre className="code"><code>{era.code}</code></pre>
            <ul className="chips">{era.unlocked.map((u) => <li key={u}>{u}</li>)}</ul>
          </motion.div>
        </AnimatePresence>
      </div>
    </Lab>
  );
}
