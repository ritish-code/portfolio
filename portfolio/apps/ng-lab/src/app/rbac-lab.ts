import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, inject, signal, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, delay, tap } from 'rxjs';

type Role = 'Field Rep' | 'Area Manager' | 'Regional Head' | 'Admin';
type Perm = 'dashboard.view' | 'call.report' | 'tour.plan' | 'leave.approve' | 'team.manage' | 'config.edit';

interface Patch { role: Role; perm: Perm; granted: boolean; at: number }

const ROLES: Role[] = ['Field Rep', 'Area Manager', 'Regional Head', 'Admin'];
const PERMS: { id: Perm; menu: string; icon: string }[] = [
  { id: 'dashboard.view', menu: 'Dashboard', icon: '◧' },
  { id: 'call.report', menu: 'Call reporting', icon: '✎' },
  { id: 'tour.plan', menu: 'Tour plan', icon: '⌖' },
  { id: 'leave.approve', menu: 'Approvals', icon: '✓' },
  { id: 'team.manage', menu: 'My team', icon: '⚇' },
  { id: 'config.edit', menu: 'Settings', icon: '⚙' },
];

@Component({
  selector: 'rbac-lab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="lab">
      <div class="guide">
        <ol>
          @for (s of steps; track s; let k = $index) {
            <li [class.done]="k < step()" [class.now]="k === step()">
              <span class="num">{{ k < step() ? '✓' : k + 1 }}</span>{{ s }}
            </li>
          }
        </ol>
        <div class="meta">
          <span class="status">{{ demo() ? '▶ Auto demo · tap anything to take over' : step() >= 3 ? '✓ Live permissions, no reload' : 'Your turn' }}</span>
          @if (!demo()) { <button class="replay" (click)="startDemo()">▶ Watch demo</button> }
        </div>
      </div>

      <div class="roles" role="radiogroup" aria-label="Role" [class.pulse]="!demo() && step() === 0">
        @for (r of roles; track r) {
          <button role="radio" [attr.aria-checked]="r === role()" [class.on]="r === role()" (click)="userPickRole(r)">{{ r }}</button>
        }
      </div>

      <div class="body">
        <svg class="graph" [class.hint]="!demo() && step() === 1" viewBox="0 0 300 240" role="img" [attr.aria-label]="role() + ' has ' + effective().size + ' permissions'">
          <g class="hub">
            <circle cx="40" cy="120" r="26" />
            <text x="40" y="124" text-anchor="middle">{{ initials() }}</text>
          </g>
          @for (p of perms; track p.id; let i = $index) {
            <path [attr.d]="edge(i)" class="edge" [class.lit]="effective().has(p.id)" />
            <g class="perm" [class.lit]="effective().has(p.id)" (click)="userToggle(p.id)" tabindex="0"
               (keydown.enter)="userToggle(p.id)" (keydown.space)="userToggle(p.id); $event.preventDefault()"
               role="switch" [attr.aria-checked]="effective().has(p.id)" [attr.aria-label]="p.id">
              <circle [attr.cx]="168" [attr.cy]="y(i)" r="9" />
              <text [attr.x]="184" [attr.y]="y(i) + 4" text-anchor="start">{{ p.id }}</text>
            </g>
          }
        </svg>

        <nav class="menu" aria-label="Rendered menu">
          <div class="menu-head">Rendered menu</div>
          @for (p of visibleMenu(); track p.id) {
            <div class="item">{{ p.icon }} {{ p.menu }}</div>
          } @empty {
            <div class="none">No access</div>
          }
        </nav>
      </div>

      <div class="log" aria-live="polite">
        @if (pending()) { <div class="pending">⟳ publishing to subscription…</div> }
        @for (l of log(); track l.at) {
          <div><span class="sub">subscription ▸</span> {{ l.role }} {{ l.granted ? '+' : '−' }} {{ l.perm }}</div>
        }
        @if (!log().length && !pending()) { <div class="hint">Tap a circle on the right to grant or revoke that permission.</div> }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; font-family: 'Space Grotesk', system-ui, sans-serif; color: #ecebf5; }
    button { font: inherit; color: inherit; }
    .guide { margin-bottom: 14px; }
    .guide ol { list-style: none; margin: 0 0 8px; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 13px; color: #9a98b0; }
    .guide li { display: flex; align-items: center; gap: 8px; transition: color .3s; }
    .guide li.now { color: #ecebf5; }
    .guide li.done { color: #5ef28a; }
    .num { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font: 600 11px 'JetBrains Mono', monospace;
      border: 1px solid rgba(255,255,255,.15); flex: none; }
    li.now .num { border-color: #ff6b8b; color: #ff6b8b; box-shadow: 0 0 0 0 rgba(255,107,139,.6); animation: ping 1.4s infinite; }
    li.done .num { border-color: #5ef28a; }
    @keyframes ping { 70% { box-shadow: 0 0 0 8px rgba(255,107,139,0); } 100% { box-shadow: 0 0 0 0 rgba(255,107,139,0); } }
    .meta { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; font: 12px 'JetBrains Mono', monospace; }
    .status { color: #ffb547; }
    .replay { border: 1px solid rgba(255,255,255,.12); background: transparent; border-radius: 10px; padding: 6px 12px; min-height: 36px; cursor: pointer; font: 12px 'JetBrains Mono', monospace; }
    .replay:hover { border-color: #ff6b8b; }
    .roles.pulse button:not(.on) { animation: nudge 1.6s ease-in-out infinite; }
    @keyframes nudge { 50% { border-color: rgba(255,107,139,.7); } }
    .graph.hint .perm circle { animation: glow 1.4s ease-in-out infinite; }
    @keyframes glow { 50% { stroke: #ff6b8b; stroke-width: 2.5; } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
    .roles { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .roles button {
      border: 1px solid rgba(255,255,255,.1); background: transparent; border-radius: 999px;
      padding: 6px 14px; min-height: 36px; cursor: pointer; font-size: 13px; color: #9a98b0;
      transition: all .25s;
    }
    .roles button.on { border-color: #ff6b8b; color: #ff6b8b; background: rgba(221,0,49,.1); }
    .body { display: grid; grid-template-columns: 1.6fr 1fr; gap: 12px; align-items: start; }
    @media (max-width: 520px) { .body { grid-template-columns: 1fr; } }
    .graph { width: 100%; height: auto; }
    .hub circle { fill: rgba(255,107,139,.15); stroke: #ff6b8b; }
    .hub text { fill: #ff6b8b; font: 600 13px 'JetBrains Mono', monospace; }
    .edge { fill: none; stroke: rgba(255,255,255,.08); stroke-width: 1.2; stroke-dasharray: 260; stroke-dashoffset: 0; transition: stroke .35s; }
    .edge.lit { stroke: #5ef2d6; stroke-width: 1.8; animation: draw .6s ease-out; }
    @keyframes draw { from { stroke-dashoffset: 260; } to { stroke-dashoffset: 0; } }
    .perm { cursor: pointer; outline: none; }
    .perm circle { fill: #10101a; stroke: rgba(255,255,255,.2); transition: all .3s; }
    .perm.lit circle { fill: #5ef2d6; stroke: #5ef2d6; filter: drop-shadow(0 0 6px #5ef2d6); }
    .perm:focus-visible circle { stroke: #fff; stroke-width: 2; }
    .perm text { fill: #9a98b0; font: 10px 'JetBrains Mono', monospace; transition: fill .3s; }
    .perm.lit text { fill: #ecebf5; }
    .menu { border: 1px solid rgba(255,255,255,.09); border-radius: 12px; padding: 10px; background: #0a0a12; min-height: 180px; }
    .menu-head { font: 11px 'JetBrains Mono', monospace; color: #9a98b0; margin-bottom: 8px; letter-spacing: .1em; text-transform: uppercase; }
    .item { padding: 7px 10px; border-radius: 8px; font-size: 13px; animation: pop .35s cubic-bezier(.2,1.4,.4,1); }
    .item:hover { background: rgba(255,255,255,.04); }
    .none { font-size: 13px; color: #ff5d7a; }
    @keyframes pop { from { opacity: 0; transform: translateX(-10px) scale(.96); } }
    .log { margin-top: 12px; font: 12px 'JetBrains Mono', monospace; color: #9a98b0; display: grid; gap: 4px; min-height: 64px; }
    .sub { color: #9b7bff; }
    .pending { color: #ffb547; }
    .hint { opacity: .8; }
  `,
})
export class RbacLab {
  protected readonly roles = ROLES;
  protected readonly perms = PERMS;

  protected readonly role = signal<Role>('Area Manager');
  private readonly map = signal<Record<Role, ReadonlySet<Perm>>>({
    'Field Rep': new Set<Perm>(['dashboard.view', 'call.report', 'tour.plan']),
    'Area Manager': new Set<Perm>(['dashboard.view', 'call.report', 'tour.plan', 'leave.approve', 'team.manage']),
    'Regional Head': new Set<Perm>(['dashboard.view', 'leave.approve', 'team.manage']),
    Admin: new Set<Perm>(PERMS.map((p) => p.id)),
  });

  protected readonly effective = computed(() => this.map()[this.role()]);
  protected readonly visibleMenu = computed(() => PERMS.filter((p) => this.effective().has(p.id)));
  protected readonly initials = computed(() => this.role().split(' ').map((w) => w[0]).join(''));
  protected readonly pending = signal(false);
  protected readonly log = signal<Patch[]>([]);

  // Guide: what the visitor has done themselves, or where the auto demo is.
  protected readonly steps = ['Pick a role', 'Tap a permission circle', 'Watch the menu update live'];
  private readonly rolePicked = signal(false);
  private readonly toggled = signal(false);
  protected readonly demo = signal(false);
  private readonly demoStep = signal(0);
  protected readonly step = computed(() =>
    this.demo() ? this.demoStep() : this.toggled() ? 3 : this.rolePicked() ? 1 : 0);
  private demoTimers: number[] = [];

  // Stand-in for the GraphQL subscription: edits are published, then arrive async.
  private readonly updates$ = new Subject<Patch>();

  constructor() {
    const destroyRef = inject(DestroyRef);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    // Run the guided demo the first time the panel is on screen (skipped for reduced motion).
    afterNextRender(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { io.disconnect(); this.startDemo(); }
      }, { threshold: 0.5 });
      io.observe(host);
      destroyRef.onDestroy(() => io.disconnect());
    });
    destroyRef.onDestroy(() => this.stopDemo());

    this.updates$
      .pipe(
        tap(() => this.pending.set(true)),
        delay(380),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((p) => {
        this.map.update((m) => {
          const next = new Set(m[p.role]);
          if (p.granted) next.add(p.perm); else next.delete(p.perm);
          return { ...m, [p.role]: next };
        });
        this.log.update((l) => [p, ...l].slice(0, 3));
        this.pending.set(false);
      });
  }

  protected userPickRole(r: Role): void {
    this.stopDemo();
    this.role.set(r);
    this.rolePicked.set(true);
  }

  protected userToggle(perm: Perm): void {
    this.stopDemo();
    this.rolePicked.set(true);
    this.toggled.set(true);
    this.toggle(perm);
  }

  /** Scripted walkthrough: switch roles, then grant and revoke a permission. */
  protected startDemo(): void {
    this.stopDemo();
    this.demo.set(true);
    const script: [number, () => void][] = [
      [600, () => { this.demoStep.set(0); this.role.set('Field Rep'); }],
      [1700, () => this.role.set('Regional Head')],
      [1700, () => this.role.set('Admin')],
      [1700, () => { this.role.set('Field Rep'); this.demoStep.set(1); }],
      [1500, () => { this.toggle('leave.approve'); this.demoStep.set(2); }],
      [2200, () => this.toggle('leave.approve')],
      [1800, () => { this.role.set('Area Manager'); this.demo.set(false); }],
    ];
    let at = 0;
    for (const [gap, fn] of script) {
      at += gap;
      this.demoTimers.push(window.setTimeout(fn, at));
    }
  }

  private stopDemo(): void {
    this.demoTimers.forEach((t) => window.clearTimeout(t));
    this.demoTimers = [];
    this.demo.set(false);
  }

  private toggle(perm: Perm): void {
    const role = this.role();
    this.updates$.next({ role, perm, granted: !this.map()[role].has(perm), at: performance.now() });
  }

  protected y(i: number): number {
    return 20 + i * (200 / (PERMS.length - 1));
  }

  protected edge(i: number): string {
    const y = this.y(i);
    return `M66 120 C 110 120, 110 ${y}, 159 ${y}`;
  }
}
