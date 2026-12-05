/**
 * Geometry for the hand-drawn trail: a line that snakes downwards through every stop.
 * Each segment is a cubic curve, sampled into a polyline with a little low-frequency wobble
 * so it reads like pencil, not vector. The wobble fades to zero at every stop so the line
 * always passes exactly through the nodes.
 */

export interface Pt { x: number; y: number; l: number }

export interface Trail {
  width: number;
  height: number;
  nodes: { x: number; y: number }[];
  /** Main pencil stroke; its length is the unit the drawing progress is measured in. */
  d: string;
  /** Second, looser stroke drawn on top for the sketchy double-line look. */
  d2: string;
  total: number;
  /** Length along the main stroke at which each stop is reached. */
  stopAt: number[];
  pts: Pt[];
}

interface Opts { mobile: boolean }

const STEPS = 70;

function cubic(p0: number, c1: number, c2: number, p1: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * p1;
}

function noise(s: number, seed: number): number {
  return 0.6 * Math.sin(s * 0.045 + seed) + 0.4 * Math.sin(s * 0.113 + seed * 1.7);
}

function stroke(
  anchors: { x: number; y: number }[],
  amp: number,
  seed: number,
): { d: string; pts: Pt[]; stopAt: number[] } {
  const pts: Pt[] = [];
  const stopAt: number[] = [];
  let travelled = 0; // raw arc length, drives the noise so both strokes wobble differently
  let len = 0; // length of the jittered polyline (what the browser measures)
  let prev: { x: number; y: number } | null = null;

  for (let s = 1; s < anchors.length; s++) {
    const a = anchors[s - 1];
    const b = anchors[s];
    const dy = b.y - a.y;
    const c1 = { x: a.x, y: a.y + dy * 0.62 };
    const c2 = { x: b.x, y: b.y - dy * 0.62 };
    let rawPrev = { x: a.x, y: a.y };
    for (let i = s === 1 ? 0 : 1; i <= STEPS; i++) {
      const t = i / STEPS;
      const x = cubic(a.x, c1.x, c2.x, b.x, t);
      const y = cubic(a.y, c1.y, c2.y, b.y, t);
      travelled += Math.hypot(x - rawPrev.x, y - rawPrev.y);
      // normal from the direction of travel
      const tx = x - rawPrev.x;
      const ty = y - rawPrev.y;
      const tl = Math.hypot(tx, ty) || 1;
      rawPrev = { x, y };
      const off = amp * Math.sin(Math.PI * t) * noise(travelled, seed);
      const p = { x: x + (-ty / tl) * off, y: y + (tx / tl) * off };
      if (prev) len += Math.hypot(p.x - prev.x, p.y - prev.y);
      pts.push({ ...p, l: len });
      prev = p;
    }
    stopAt.push(len);
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  return { d, pts, stopAt };
}

export function buildTrail(width: number, count: number, { mobile }: Opts): Trail {
  const gap = mobile ? 250 : 300;
  const first = mobile ? 120 : 150;
  const nodes = Array.from({ length: count }, (_, i) => {
    const last = i === count - 1;
    const x = last ? 0.5 : i % 2 === 0 ? 0.2 : 0.8;
    return { x: Math.round(width * x), y: first + i * gap + (last ? 50 : 0) };
  });
  const anchors = [{ x: Math.round(width * 0.5), y: 0 }, ...nodes];
  const main = stroke(anchors, mobile ? 3 : 3.8, 1.3);
  const loose = stroke(anchors, mobile ? 4.6 : 6, 4.1);
  return {
    width,
    height: nodes[nodes.length - 1].y + (mobile ? 150 : 170),
    nodes,
    d: main.d,
    d2: loose.d,
    total: main.pts[main.pts.length - 1].l,
    stopAt: main.stopAt,
    pts: main.pts,
  };
}

/** Point on the main stroke at a given length (binary search + lerp). */
export function pointAt(trail: Trail, l: number): { x: number; y: number } {
  const p = trail.pts;
  if (l <= 0) return p[0];
  if (l >= trail.total) return p[p.length - 1];
  let lo = 0;
  let hi = p.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (p[mid].l < l) lo = mid; else hi = mid;
  }
  const a = p[lo];
  const b = p[hi];
  const k = (l - a.l) / (b.l - a.l || 1);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

/** A wobbly, slightly overshooting circle: the hand-drawn ring around a node. */
export function sketchCircle(r: number, seed: number): string {
  const n = 40;
  const pts: string[] = [];
  const start = seed * 2;
  for (let i = 0; i <= n + 4; i++) {
    const a = start + (i / n) * Math.PI * 2;
    const rr = r + Math.sin(a * 3 + seed) * 1.6 + (i / n) * 2.4;
    pts.push(`${i ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return pts.join('');
}

export const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
