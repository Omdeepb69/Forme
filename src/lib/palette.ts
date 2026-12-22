import type { Mood } from './types.ts';

export interface Stock { name: string; paper: string; ink: string }

export const STOCKS: Stock[] = [
  { name: 'Ice', paper: '#a9c9dd', ink: '#4a1020' },
  { name: 'Coral', paper: '#ee9684', ink: '#1a2450' },
  { name: 'New leaf', paper: '#b8d088', ink: '#3a1747' },
  { name: 'Sulphur', paper: '#ecd35a', ink: '#2a1a55' },
  { name: 'Apricot', paper: '#f5b48c', ink: '#0f3350' },
  { name: 'First rain', paper: '#93b7b4', ink: '#451021' },
  { name: 'Wet field', paper: '#9fc7ae', ink: '#55122e' },
  { name: 'Terrace', paper: '#e79a6d', ink: '#142a52' },
  { name: 'Lilac', paper: '#b9aede', ink: '#3d1a0a' },
  { name: 'Marigold', paper: '#e8b54a', ink: '#4b1232' },
  { name: 'Mauve', paper: '#d4a9c0', ink: '#17362e' },
  { name: 'Carnation', paper: '#f2a7b5', ink: '#123329' },
];

export const stockFor = (key: string) => STOCKS[Number(key.slice(5, 7)) - 1];

type V3 = [number, number, number];
export const hexToRgb = (h: string): V3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as V3;
const toHex = (c: V3) => '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055);

export function toOklab(hex: string): V3 {
  const [r, g, b] = hexToRgb(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function fromOklab([L, a, b]: V3): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return toHex([gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)]);
}
export const mix = (a: string, b: string, t: number) => {
  const A = toOklab(a), B = toOklab(b);
  return fromOklab([0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * t) as V3);
};

const CORNERS = ['#5fd0c5', '#ffc21a', '#2b3f9e', '#c8102e'].map(toOklab);
const MIDDLE = toOklab('#e8622c');

/** Mood ink: calm to charged runs left to right, light to heavy runs top to bottom. */
export function moodInk(m: Mood, paper: string): string {
  const w = [(1 - m.x) * (1 - m.y), m.x * (1 - m.y), (1 - m.x) * m.y, m.x * m.y];
  const c: V3 = [0, 0, 0];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) c[i] += CORNERS[k][i] * w[k];
  const mid = Math.max(0, 1 - Math.hypot(m.x - 0.5, m.y - 0.5) * 2.2);
  for (let i = 0; i < 3; i++) c[i] += (MIDDLE[i] - c[i]) * mid * 0.85;
  const p = toOklab(paper);
  const d = Math.hypot(c[0] - p[0], (c[1] - p[1]) * 1.4, (c[2] - p[2]) * 1.4);
  const chroma = Math.hypot(c[1], c[2]), boost = Math.max(1, 0.165 / Math.max(0.03, chroma));
  c[1] *= boost;
  c[2] *= boost;
  if (d < 0.2) c[0] += (c[0] >= p[0] ? 1 : -1) * (0.2 - d) * 0.7;
  return fromOklab(c);
}

const WORDS = [
  ['weightless', 'at ease', 'open', 'bright', 'electric'],
  ['quiet', 'content', 'awake', 'keen', 'restless'],
  ['still', 'steady', 'even', 'busy', 'wired'],
  ['slow', 'tired', 'pensive', 'tense', 'frayed'],
  ['sunk', 'low', 'heavy', 'strained', 'storming'],
];
export const moodWord = (m: Mood) => WORDS[Math.min(4, Math.floor(m.y * 5))][Math.min(4, Math.floor(m.x * 5))];

/** The headline a day gets when nobody writes one. */
export function moodTitle(m: Mood) {
  const w = moodWord(m);
  return w === 'at ease' ? 'A day at ease' : `${/^[aeiou]/.test(w) ? 'An' : 'A'} ${w} day`;
}
