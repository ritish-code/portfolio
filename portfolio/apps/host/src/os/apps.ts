import { lazy, type ComponentType } from 'react';

export interface AppProps {
  reduced: boolean;
  lite: boolean;
}

export type AppId =
  | 'offline' | 'race' | 'diet' | 'rbac' | 'grid' | 'globe' | 'timemachine';

export type IconName = AppId;

/** Window body theme: light "paper" or dark "ink" (for canvas/terminal-style apps). */
export type AppTheme = 'paper' | 'ink';

export interface AppDef {
  id: AppId;
  name: string;
  /** 3–6 words shown in the title bar. */
  subtitle: string;
  /** Longer explanation, hidden behind the ⓘ button. */
  info: string;
  /** Icon tile colour. */
  tint: 'lime' | 'coral' | 'paper' | 'sky' | 'ink';
  theme: AppTheme;
  /** Preferred desktop window size (px); clamped to the viewport. */
  size: { w: number; h: number };
  /** Company this demo comes from, shown as a small label. */
  from?: 'panacea' | 'apptunix' | 'airtel';
  component: ComponentType<AppProps>;
}

export const apps: AppDef[] = [
  {
    id: 'offline', name: 'Offline', subtitle: 'sync that survives no signal', from: 'panacea',
    info: 'Field reps lose signal all the time. Data captured offline is saved on the device and syncs itself when the network returns. The queue is real IndexedDB (reload while offline and it survives); the network switch is simulated.',
    tint: 'coral', theme: 'paper', size: { w: 640, h: 420 },
    component: lazy(() => import('../labs/OfflineLab')),
  },
  {
    id: 'race', name: 'Workers', subtitle: 'main thread vs web worker', from: 'panacea',
    info: 'The same blur + quantise pass (a stand-in for compress-before-upload) runs on the main thread or in a Web Worker. Keep your eye on the spinning orb and the frame graph.',
    tint: 'sky', theme: 'paper', size: { w: 700, h: 640 },
    component: lazy(() => import('../labs/WorkerRace')),
  },
  {
    id: 'diet', name: 'Bundle', subtitle: '10MB → 4MB', from: 'panacea',
    info: 'The real outcome: initial build cut from 10MB to about 4MB. Each box is a chunk of the bundle, sized by weight. The module breakdown is illustrative.',
    tint: 'lime', theme: 'paper', size: { w: 700, h: 620 },
    component: lazy(() => import('../labs/BundleDiet')),
  },
  {
    id: 'rbac', name: 'Access', subtitle: 'Angular inside React', from: 'panacea',
    info: 'Pick a role and its permissions light up. Change one and the menu re-renders live, the same flow I built over GraphQL subscriptions. This app is a separate Angular build (signals, standalone, Angular Elements) loaded into the React shell only when you open it.',
    tint: 'coral', theme: 'ink', size: { w: 720, h: 640 },
    component: lazy(() => import('../labs/AngularRbacSlot')),
  },
  {
    id: 'grid', name: 'Grid', subtitle: 'type-safe data grid', from: 'apptunix',
    info: 'A grid I built once and reused across 5+ client projects. Column keys are type-checked against the row type, so a typo fails at build time.',
    tint: 'paper', theme: 'paper', size: { w: 860, h: 620 },
    component: lazy(() => import('../labs/DataGridLab')),
  },
  {
    id: 'globe', name: 'Maps', subtitle: '14 countries · 1M+ users', from: 'airtel',
    info: 'At Airtel International I built Angular dashboards used across 14 African countries by more than a million users, including Google Maps integrations for each market.',
    tint: 'sky', theme: 'ink', size: { w: 760, h: 560 },
    component: lazy(() => import('../apps/Maps')),
  },
  {
    id: 'timemachine', name: 'Time Machine', subtitle: 'Angular 7 → 15', from: 'airtel',
    info: 'I migrated a core enterprise dashboard across eight major Angular versions. Each stop shows what changed in the code.',
    tint: 'ink', theme: 'paper', size: { w: 640, h: 600 },
    component: lazy(() => import('../labs/TimeMachine')),
  },
];

export const appById = Object.fromEntries(apps.map((a) => [a.id, a])) as Record<AppId, AppDef>;

export function isAppId(v: string): v is AppId {
  return v in appById;
}
