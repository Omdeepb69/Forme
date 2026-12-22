import type { Day, Line } from './types';
import { formePoints, hash, rng, tracePoints } from './forme';
import { mix, moodInk, stockFor } from './palette';
import { drawSetting, typeset } from './typeset';
import { longDate } from './dates';

export const RATIO = 1.42;
const EVEN = { x: 0.4, y: 0.45 };

function speckle(c: CanvasRenderingContext2D, w: number, h: number, colour: string, seed: number, count: number) {
  const r = rng(seed);
  c.fillStyle = colour;
  c.globalAlpha = 0.55;
  c.beginPath();
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h, s = (0.25 + r() * r() * 1.5) * (w / 400);
    c.rect(x, y, s, s * (0.6 + r()));
  }
  c.fill();
  c.globalAlpha = 1;
}

function halftone(c: CanvasRenderingContext2D, img: CanvasImageSource, iw: number, ih: number, x: number, y: number, s: number, ink: string) {
  const step = Math.max(2.2, s / 52), n = Math.ceil((s * 2) / step);
  const small = document.createElement('canvas');
  small.width = small.height = n;
  const k = small.getContext('2d', { willReadFrequently: true })!;
  const side = Math.min(iw, ih);
  k.filter = 'grayscale(1) contrast(1.25)';
  k.drawImage(img, (iw - side) / 2, (ih - side) / 2, side, side, 0, 0, n, n);
  const px = k.getImageData(0, 0, n, n).data;
  const a = Math.PI / 8, ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(n * 0.75);
  c.fillStyle = ink;
  c.beginPath();
  for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) {
    const dx = (i * ca - j * sa) * step, dy = (i * sa + j * ca) * step;
    const u = Math.floor(((dx + s) / (2 * s)) * n), v = Math.floor(((dy + s) / (2 * s)) * n);
    if (u < 0 || v < 0 || u >= n || v >= n) continue;
    const dark = 1 - px[(v * n + u) * 4] / 255;
    const rad = Math.sqrt(dark) * step * 0.74;
    if (rad < step * 0.12) continue;
    c.moveTo(x + dx + rad, y + dy);
    c.arc(x + dx, y + dy, rad, 0, 6.2832);
  }
  c.fill();
}

/** The day's shape. One band per line: solid when kept, dotted when partly kept, outlined when it stayed standing. */
export function drawForme(c: CanvasRenderingContext2D, day: Pick<Day, 'key' | 'mood' | 'lines'>, cx: number, cy: number, s: number, photo?: HTMLImageElement | null) {
  const stock = stockFor(day.key), mood = day.mood ?? EVEN, colour = moodInk(mood, stock.paper);
  const pts = formePoints(mood, hash(day.key));
  const path = new Path2D();
  tracePoints(path, pts, cx, cy, s);
  const ys = pts.map((p) => p[1]);
  const top = cy + Math.min(...ys) * s, bottom = cy + Math.max(...ys) * s;
  const lines = day.lines.filter((l) => l.state !== 'released');
  const bands: (Line | null)[] = lines.length ? lines : [null];
  const bh = (bottom - top) / bands.length;
  bands.forEach((l, i) => {
    c.save();
    c.beginPath();
    const gap = i ? Math.max(0.8, s * 0.018) : 0;
    c.rect(cx - s * 1.1, top + bh * i + gap - (i ? 0 : 2), s * 2.2, bh - gap + (i === bands.length - 1 ? 2 : 0));
    c.clip();
    if (!l || l.state === 'inked') {
      c.fillStyle = colour;
      c.fill(path);
    } else if (l.state === 'partial') {
      c.clip(path);
      const step = Math.max(2.4, s / 17);
      c.fillStyle = colour;
      c.beginPath();
      for (let y = top - step, k = 0; y < bottom + step; y += step * 0.866, k++) for (let x = cx - s * 1.1 + (k % 2) * step * 0.5; x < cx + s * 1.1; x += step) {
        c.moveTo(x + step * 0.36, y);
        c.arc(x, y, step * 0.36, 0, 6.2832);
      }
      c.fill();
    } else {
      c.clip(path);
      c.strokeStyle = colour;
      c.lineWidth = Math.max(1.6, s * 0.042);
      c.stroke(path);
      c.beginPath();
      c.moveTo(cx - s * 1.1, top + bh * i + gap);
      c.lineTo(cx + s * 1.1, top + bh * i + gap);
      c.moveTo(cx - s * 1.1, top + bh * (i + 1));
      c.lineTo(cx + s * 1.1, top + bh * (i + 1));
      c.stroke();
    }
    c.restore();
  });
  if (photo) {
    c.save();
    c.clip(path);
    halftone(c, photo, photo.naturalWidth, photo.naturalHeight, cx, cy, s, stock.ink);
    c.restore();
  }
  return { path, top, bottom, colour };
}

export function drawSignature(c: CanvasRenderingContext2D, strokes: number[][], x: number, y: number, w: number, colour: string, lineWidth: number) {
  c.strokeStyle = colour;
  c.lineWidth = lineWidth;
  c.lineCap = c.lineJoin = 'round';
  for (const s of strokes) {
    c.beginPath();
    c.moveTo(x + s[0] * w, y + s[1] * w);
    for (let i = 2; i < s.length; i += 2) c.lineTo(x + s[i] * w, y + s[i + 1] * w);
    c.stroke();
  }
}

export interface PrintOptions { photo?: HTMLImageElement | null; signature?: number[][]; detail?: boolean }

/** Prints a finished day onto a sheet of w by w × RATIO. */
export function drawPrint(c: CanvasRenderingContext2D, w: number, day: Day, o: PrintOptions = {}) {
  const h = w * RATIO, stock = stockFor(day.key), seed = hash(day.key), r = rng(seed ^ 0x51ed);
  const mood = day.mood ?? EVEN, m = w * 0.065;
  c.fillStyle = stock.paper;
  c.fillRect(0, 0, w, h);
  const s = w * (0.5 + r() * 0.07);
  const cx = w * (0.5 + (r() - 0.5) * 0.26), cy = h * (0.27 + mood.y * 0.14);
  drawForme(c, day, cx, cy, s, o.photo);
  speckle(c, w, h, stock.paper, seed, 420);

  c.fillStyle = stock.ink;
  c.textBaseline = 'alphabetic';
  const small = w * 0.031;
  c.fontStretch = 'normal';
  c.font = `600 ${small}px "Forme UI"`;
  c.textAlign = 'left';
  c.fillText(longDate(day.key), m, m + small * 0.7);
  c.textAlign = 'right';
  c.fillText(String(day.no), w - m, m + small * 0.7);
  c.textAlign = 'left';

  let foot = h - m;
  if (o.detail !== false) {
    const kept = day.lines.filter((l) => l.state !== 'released');
    const size = w * 0.037, lead = size * 1.42;
    const signed = (o.signature?.length ?? 0) > 0;
    const room = w - m * 2 - (signed ? w * 0.25 : 0);
    if (signed) drawSignature(c, o.signature!, w - m - w * 0.22, h - m - w * 0.11, w * 0.22, stock.ink, w * 0.0042);
    let y = h - m - lead * Math.max(0, kept.length - 1);
    foot = y - size * 1.9;
    for (const l of kept) {
      c.font = `500 ${size}px "Forme Text"`;
      let text = l.text;
      while (c.measureText(text).width > room && text.length > 4) text = text.slice(0, -2).trimEnd() + '…';
      if (l.state === 'left' || l.state === 'standing') {
        c.fillStyle = mix(stock.paper, stock.ink, 0.42);
        c.fillText(text, m + w * 0.002, y + w * 0.0025);
        c.fillStyle = mix(stock.paper, '#ffffff', 0.5);
      } else c.fillStyle = stock.ink;
      c.fillText(text, m, y);
      y += lead;
    }
    if (!kept.length) foot = h - m - (signed ? w * 0.12 : 0);
  }
  c.fillStyle = stock.ink;
  const title = typeset(day.headline || longDate(day.key), w - m * 2, w * 0.17, w * 0.34, 4);
  const limit = h * 0.5;
  const k = Math.min(1, limit / title.height);
  c.save();
  c.translate(m, foot - title.height * k);
  c.scale(k, k);
  drawSetting(c, title, 0, 0);
  c.restore();
  speckle(c, w, h, stock.paper, seed + 9, 160);
}

export const loadImage = (url: string) => new Promise<HTMLImageElement | null>((ok) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => ok(null);
  i.src = url;
});
