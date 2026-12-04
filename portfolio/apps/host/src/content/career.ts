// Single source of truth for all portfolio text.
// Edit here — components only render what's in this file.

export interface Stat {
  value: number;
  suffix: string;
  label: string;
}

export interface Chapter {
  id: string;
  company: string;
  role: string;
  place: string;
  period: string;
  tagline: string;
  stats: Stat[];
  highlights: string[];
}

export const profile = {
  name: 'RITISH SHARMA',
  roles: ['React', 'Angular', 'TypeScript', 'Frontend Architecture'],
  intro:
    'Frontend engineer, 5 years. I build production apps that keep working offline, stay smooth under load and ship small. Scroll down and try them.',
  email: 'ritish.handle@gmail.com',
  linkedin: 'https://www.linkedin.com/in/ritish-sharma-9510931b6',
  // Drop a PDF into apps/host/public/ and set its path here, e.g. '/Ritish_Sharma_Resume.pdf'.
  // Left empty = no résumé button (the PDFs on disk include a phone number).
  resumeUrl: '',
};

export const chapters: Chapter[] = [
  {
    id: 'chitkara',
    company: 'Chitkara University',
    role: 'B.E. Computer Science',
    place: 'Punjab',
    period: '2018 — 2022',
    tagline: 'Where the loops started.',
    stats: [{ value: 9.4, suffix: '', label: 'GPA' }],
    highlights: ['Data structures & algorithms', 'Time & space complexity'],
  },
  {
    id: 'airtel',
    company: 'Airtel International',
    role: 'Frontend Developer',
    place: 'Gurugram',
    period: 'Jan 2022 — Nov 2024',
    tagline: 'Enterprise Angular at continental scale.',
    stats: [
      { value: 1, suffix: 'M+', label: 'users' },
      { value: 14, suffix: '', label: 'countries' },
      { value: 8, suffix: '', label: 'Angular versions jumped' },
    ],
    highlights: [
      'Migrated a core dashboard Angular 7 → 15',
      'RBAC for a user-management system',
      'Ionic + Angular PWA for mobile users',
      'Google Maps integrations across 14 countries',
    ],
  },
  {
    id: 'apptunix',
    company: 'Apptunix',
    role: 'Frontend Developer',
    place: 'Mohali',
    period: 'Nov 2024 — Sept 2025',
    tagline: 'Five products, one reusable foundation.',
    stats: [
      { value: 5, suffix: '+', label: 'client apps' },
      { value: 5, suffix: '+', label: 'projects using my Data Grid' },
    ],
    highlights: [
      'Type-safe Data Grid: filter, sort, paginate',
      'Centralised HTTP layer with token refresh',
      'Playwright E2E for critical flows',
      'Secured Power BI embeds',
    ],
  },
  {
    id: 'panacea',
    company: 'Panacea Biotec',
    role: 'Software Engineer, Frontend',
    place: 'New Delhi',
    period: 'Sept 2025 — now',
    tagline: 'Field-sales app that refuses to go down with the network.',
    stats: [
      { value: 50, suffix: '%', label: 'faster uploads (offline-first)' },
      { value: 20, suffix: '%', label: 'more from Web Workers' },
      { value: 60, suffix: '%', label: 'smaller build (10MB → 4MB)' },
    ],
    highlights: [
      'Offline-first with Service Workers + IndexedDB',
      'Image compression moved to Web Workers',
      'Micro-frontend direct login via Module Federation',
      'Live permissions over GraphQL subscriptions',
      'SigNoz traces, logs & web vitals',
    ],
  },
];

export interface Skill {
  name: string;
  group: 'core' | 'state' | 'perf' | 'platform';
  provenBy: string[]; // lab ids
}

export const skills: Skill[] = [
  { name: 'React', group: 'core', provenBy: ['grid', 'offline', 'race', 'diet'] },
  { name: 'Angular', group: 'core', provenBy: ['rbac', 'timemachine'] },
  { name: 'TypeScript', group: 'core', provenBy: ['grid', 'rbac'] },
  { name: 'RxJS', group: 'state', provenBy: ['rbac'] },
  { name: 'Signals', group: 'state', provenBy: ['rbac'] },
  { name: 'Zustand / Redux', group: 'state', provenBy: ['rbac'] },
  { name: 'Service Workers', group: 'perf', provenBy: ['offline'] },
  { name: 'IndexedDB', group: 'perf', provenBy: ['offline'] },
  { name: 'Web Workers', group: 'perf', provenBy: ['race'] },
  { name: 'Code Splitting', group: 'perf', provenBy: ['diet'] },
  { name: 'Micro-frontends', group: 'platform', provenBy: ['rbac'] },
  { name: 'GraphQL', group: 'platform', provenBy: ['rbac'] },
  { name: 'WebGL / Three', group: 'platform', provenBy: ['hero', 'globe'] },
  { name: 'Playwright', group: 'platform', provenBy: ['grid'] },
];

export const labNames: Record<string, string> = {
  hero: 'Particle hero',
  globe: 'Airtel globe',
  timemachine: 'Angular time machine',
  grid: 'Data Grid playground',
  offline: 'Offline lab',
  race: 'Worker race',
  diet: 'Bundle diet',
  rbac: 'RBAC live graph',
};
