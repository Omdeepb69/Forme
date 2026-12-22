import type { Day, Mood } from '../src/lib/types';
import { drawPrint, RATIO } from '../src/lib/print';
import { mix, stockFor } from '../src/lib/palette';
import { drawSetting, typeset } from '../src/lib/typeset';

export const pageFor = (key: string, mood: Mood, headline: string): Day => ({
  key, mood, headline, no: 1, setAt: null, lines: [], notes: [], answers: [], tomorrow: '', printedAt: null, margins: [], step: '',
});

function sheet(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = Math.round(h);
  return { canvas, c: canvas.getContext('2d')! };
}
const toBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('The page could not be drawn'))), 'image/png'));

export function printPage(day: Day) {
  const { canvas, c } = sheet(1080, 1080 * RATIO);
  drawPrint(c, 1080, day);
  return toBlob(canvas);
}

/** The page on a story-sized background, with the question and the address so a friend can find their way here. */
export function printStory(day: Day, address: string) {
  const { canvas, c } = sheet(1080, 1920), stock = stockFor(day.key), w = 800, x = (1080 - w) / 2, y = 190;
  c.fillStyle = mix(stock.ink, '#000000', 0.38);
  c.fillRect(0, 0, 1080, 1920);
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.rect(0, 0, w, w * RATIO);
  c.clip();
  drawPrint(c, w, day);
  c.restore();
  c.fillStyle = stock.paper;
  const ask = typeset('What shape was your day?', w, 96, 130, 2), top = y + w * RATIO + 72;
  drawSetting(c, ask, x, top);
  c.font = '600 34px "Forme UI"';
  c.fillText(address, x, top + ask.height + 44);
  return toBlob(canvas);
}
