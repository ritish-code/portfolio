import type { ReactNode } from 'react';
import type { AppDef, IconName } from './apps';

// Original line glyphs, 24×24, drawn with currentColor.
const glyphs: Record<IconName, ReactNode> = {
  offline: (
    <>
      <path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.8 16a4.6 4.6 0 0 1 6.4 0" />
      <circle cx="12" cy="19.2" r="1.1" fill="currentColor" stroke="none" />
      <path d="M4 3l16 18" />
    </>
  ),
  race: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="4" r="2" fill="currentColor" />
      <path d="M12 8v4l3 2" />
    </>
  ),
  diet: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M11 3v18M11 12h10M16 12v9" />
    </>
  ),
  rbac: (
    <>
      <circle cx="6" cy="12" r="2.6" />
      <circle cx="18" cy="5" r="1.8" />
      <circle cx="18" cy="12" r="1.8" />
      <circle cx="18" cy="19" r="1.8" />
      <path d="M8.4 10.8 16.3 5.8M8.6 12h7.6M8.4 13.2l7.9 5" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M3 14h18M9 4v16" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9S9.4 5.5 12 3z" />
    </>
  ),
  timemachine: (
    <>
      <path d="M4.5 9A8 8 0 1 1 4 13" />
      <path d="M4 4v5h5" />
      <path d="M12 8v4.5l3 1.8" />
    </>
  ),
};

export function Glyph({ id, size = 24 }: { id: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {glyphs[id]}
    </svg>
  );
}

/** Square tile with the app glyph; label is rendered by the caller. */
export default function AppTile({ app, size = 24 }: { app: AppDef; size?: number }) {
  return (
    <span className={`tile-icon tint-${app.tint}`} aria-hidden="true">
      <Glyph id={app.id} size={size} />
    </span>
  );
}
