import type { Mood } from './types.ts';

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const N = 220;

/** Outline of a day's shape in a unit box around the origin. Charge adds points, weight makes it sag. */
export function formePoints(mood: Mood, seed: number): [number, number][] {
  const r = rng(seed);
  const phase = Array.from({ length: 16 }, () => r() * Math.PI * 2);
  const lean = (r() - 0.5) * 0.5;
  const centre = 2.2 + mood.x * 8.6;
  const spread = 0.62;
  const amp = 0.24 + mood.x * 0.1;
  const sharp = 1 + mood.x * 2.4;
  const pts: [number, number][] = [];
  let max = 0;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    let v = 0, total = 0;
    for (let k = 2; k < 13; k++) {
      const w = Math.exp(-((k - centre) ** 2) / (2 * spread * spread));
      if (w < 0.004) continue;
      const c = 0.5 + 0.5 * Math.cos(k * t + phase[k] * (1 - mood.x * 0.7));
      v += w * (Math.pow(c, sharp) * 2 - 1);
      total += w;
    }
    const slow = 0.1 * (1 - mood.x * 0.6) * Math.cos(t * 3 + phase[14]) + 0.07 * Math.cos(t + phase[15]);
    const rad = 1 + amp * (v / total) + slow;
    let x = Math.cos(t + lean) * rad;
    let y = Math.sin(t + lean) * rad;
    const h = mood.y;
    y *= 1.12 - h * 0.4;
    x *= 0.9 + h * 0.2 + h * 0.16 * y;
    pts.push([x, y]);
    max = Math.max(max, Math.abs(x), Math.abs(y));
  }
  return pts.map(([x, y]) => [x / max, y / max]);
}

export function tracePoints(p: Path2D | CanvasRenderingContext2D, pts: [number, number][], cx: number, cy: number, s: number) {
  const n = pts.length;
  const at = (i: number) => pts[(i + n) % n];
  const m0 = [(at(0)[0] + at(1)[0]) / 2, (at(0)[1] + at(1)[1]) / 2];
  p.moveTo(cx + m0[0] * s, cy + m0[1] * s);
  for (let i = 1; i <= n; i++) {
    const a = at(i), b = at(i + 1);
    p.quadraticCurveTo(cx + a[0] * s, cy + a[1] * s, cx + ((a[0] + b[0]) / 2) * s, cy + ((a[1] + b[1]) / 2) * s);
  }
  p.closePath();
}
export const formePath = (mood: Mood, seed: number, cx: number, cy: number, s: number) => {
  const p = new Path2D();
  tracePoints(p, formePoints(mood, seed), cx, cy, s);
  return p;
};
export const formeSvg = (mood: Mood, seed: number) =>
  'M' + formePoints(mood, seed).map(([x, y]) => `${(x * 50 + 50).toFixed(2)} ${(y * 50 + 50).toFixed(2)}`).join('L') + 'Z';
