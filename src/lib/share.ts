import type { Day } from './types';
import { drawPrint, drawSignature, loadImage, RATIO } from './print';
import { getPhoto, store } from './store.svelte';
import { shareImage } from './native';
import { drawSetting, typeset } from './typeset';
import { stockFor } from './palette';
import { longDate } from './dates';
import { counted, kept } from './insight';

const W = 1080;
export async function sharePrint(day: Day) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Math.round(W * RATIO);
  const id = day.notes.find((n) => n.photo)?.photo, url = id ? await getPhoto(id) : null;
  drawPrint(c.getContext('2d')!, W, day, { photo: url ? await loadImage(url) : null, signature: store.db.settings.signature });
  const all = counted(day), n = all.filter(kept).length, who = store.db.settings.witness;
  await shareImage(c, `forme-${day.key}.png`, `${who ? who + ', here' : 'Here'} is how it went: ${all.length ? `${n} of ${all.length} kept.` : 'one page, printed.'}`);
}
export async function sharePromise(day: Day) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Math.round(W * RATIO);
  const k = c.getContext('2d')!, st = stockFor(day.key), m = 76, who = store.db.settings.witness;
  k.fillStyle = st.paper;
  k.fillRect(0, 0, c.width, c.height);
  k.fillStyle = st.ink;
  k.font = '600 34px "Forme UI"';
  k.fillText(longDate(day.key), m, m + 24);
  const all = counted(day), sets = all.map((l) => typeset(l.text, W - m * 2, 160, 300, 4));
  const total = sets.reduce((n, s) => n + s.height + 60, 0), f = Math.min(1, (c.height - 460) / total);
  k.save();
  k.translate(m, 170);
  k.scale(f, f);
  let y = 0;
  for (const s of sets) { drawSetting(k, s, 0, y); y += s.height + 60; }
  k.restore();
  k.font = 'italic 400 44px "Forme Text"';
  k.fillText('I said I would do this today.', m, c.height - m - 60);
  k.fillText('Ask me tonight.', m, c.height - m);
  drawSignature(k, store.db.settings.signature, W - m - 240, c.height - m - 120, 240, st.ink, 4.6);
  await shareImage(c, `forme-promise-${day.key}.png`, `${who ? who + ', this' : 'This'} is what I said I would do today. Ask me tonight.`);
}
