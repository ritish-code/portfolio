import { chapters, type Chapter } from '../content/career';
import type { AppId } from '../os/apps';

export interface Stop {
  id: string;
  kind: 'job' | 'school' | 'future';
  /** Big year shown behind the stage and on the node. */
  year: string;
  /** Two-letter monogram drawn inside the node. */
  mono: string;
  chapter?: Chapter;
  /** Live demos that came out of this job. */
  demos: AppId[];
}

const demosFor: Record<string, AppId[]> = {
  panacea: ['offline', 'race', 'diet', 'rbac'],
  apptunix: ['grid'],
  airtel: ['globe', 'timemachine'],
};

const monoFor: Record<string, string> = { panacea: 'PB', apptunix: 'AX', airtel: 'AI', chitkara: 'CU' };

/** Newest first: the tour starts at Panacea and rewinds to university. */
const past: Stop[] = [...chapters].reverse().map((c) => ({
  id: c.id,
  kind: c.id === 'chitkara' ? 'school' : 'job',
  year: c.period.match(/\d{4}/)?.[0] ?? '',
  mono: monoFor[c.id] ?? c.company.slice(0, 2).toUpperCase(),
  chapter: c,
  demos: demosFor[c.id] ?? [],
}));

const future: Stop = { id: 'next', kind: 'future', year: 'next', mono: '?', demos: [] };

/** Top to bottom: every past stop, newest first, then "next" (the visitor's team). */
export const flow: Stop[] = [...past, future];
export const FUTURE = flow.length - 1;
