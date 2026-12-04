import { useMemo, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface Column<T> {
  key: keyof T & string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'right';
  render?: (row: T) => ReactNode;
}

export interface GridState<T> {
  query: string;
  facetValue: string | null;
  sort: { key: keyof T & string; dir: 'asc' | 'desc' } | null;
  page: number;
}

export type GridAction = 'search' | 'sort' | 'facet' | 'page';

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: keyof T & string;
  pageSize?: number;
  searchKeys: (keyof T & string)[];
  facet?: { key: keyof T & string; values: string[] };
  caption: string;
  state: GridState<T>;
  onChange: (next: GridState<T>, action: GridAction) => void;
  /** which control to pulse as the "try this next" hint */
  hint?: GridAction | null;
}

export function initialGridState<T>(): GridState<T> {
  return { query: '', facetValue: null, sort: null, page: 0 };
}

/** Generic, type-safe, controlled grid: column keys are checked against the row type T. */
export default function DataGrid<T extends object>({ rows, columns, rowKey, pageSize = 8, searchKeys, facet, caption, state, onChange, hint }: Props<T>) {
  const { query, facetValue, sort, page } = state;

  const view = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows.filter((r) =>
      (!q || searchKeys.some((k) => String(r[k]).toLowerCase().includes(q))) &&
      (!facet || !facetValue || r[facet.key] === facetValue));
    if (sort) {
      const { key, dir } = sort;
      out = [...out].sort((a, b) => {
        const x = a[key];
        const y = b[key];
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
        return dir === 'asc' ? c : -c;
      });
    }
    return out;
  }, [rows, query, facet, facetValue, sort, searchKeys]);

  const pages = Math.max(1, Math.ceil(view.length / pageSize));
  const current = Math.min(page, pages - 1);
  const slice = view.slice(current * pageSize, current * pageSize + pageSize);

  const clickSort = (key: keyof T & string): void => {
    const next: GridState<T>['sort'] = sort?.key !== key ? { key, dir: 'asc' } : sort.dir === 'asc' ? { key, dir: 'desc' } : null;
    onChange({ ...state, sort: next }, 'sort');
  };

  return (
    <div className="grid-wrap">
      <div className="row grid-tools">
        <input className={`grid-search ${hint === 'search' ? 'pulse' : ''}`} type="search" placeholder="Search… try “Pune”" value={query}
          onChange={(e) => onChange({ ...state, query: e.target.value, page: 0 }, 'search')} aria-label="Search rows" />
        {facet && (
          <div className={`row facet ${hint === 'facet' ? 'pulse-group' : ''}`} role="group" aria-label={`Filter by ${facet.key}`}>
            {[null, ...facet.values].map((v) => (
              <button key={v ?? 'all'} className={`pill ${facetValue === v ? 'on' : ''}`} aria-pressed={facetValue === v}
                onClick={() => onChange({ ...state, facetValue: v, page: 0 }, 'facet')}>
                {v ?? 'All'}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid-scroll">
        <table className="grid">
          <caption className="sr-only">{caption}</caption>
          <thead className={hint === 'sort' ? 'pulse-head' : ''}>
            <tr>
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th key={c.key} className={c.align === 'right' ? 'r' : ''}
                    aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    {c.sortable ? (
                      <button className="th-btn" onClick={() => clickSort(c.key)}>
                        {c.header} <span aria-hidden="true" className={active ? 'on' : ''}>{active ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}</span>
                      </button>
                    ) : c.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false} mode="popLayout">
              {slice.map((r, i) => (
                <motion.tr key={String(r[rowKey])} layout
                  initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.02 } }}
                  exit={{ opacity: 0, x: 16 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
                  {columns.map((c) => (
                    <td key={c.key} className={c.align === 'right' ? 'r' : ''}>{c.render ? c.render(r) : String(r[c.key])}</td>
                  ))}
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
        {!slice.length && <p className="dim empty">No rows match.</p>}
      </div>
      <div className="row grid-pager mono">
        <button className="btn" disabled={current === 0} onClick={() => onChange({ ...state, page: current - 1 }, 'page')} aria-label="Previous page">←</button>
        <span role="status" aria-live="polite">{current + 1} / {pages} · {view.length} rows</span>
        <button className="btn" disabled={current >= pages - 1} onClick={() => onChange({ ...state, page: current + 1 }, 'page')} aria-label="Next page">→</button>
      </div>
    </div>
  );
}
