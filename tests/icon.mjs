// Regenerates the launcher, splash and notification icons from the app's own shape generator.
import { mkdirSync, writeFileSync } from 'node:fs';
import { formePoints } from '../src/lib/forme.ts';
const res = 'android/app/src/main/res/';
const pts = formePoints({ x: 0.12, y: 0.4 }, 21);
const poly = (cx, cy, s) => pts.map(([x, y]) => [cx + x * s, cy + y * s]);
/** The part of the polygon above or below a horizontal cut. */
function cut(p, y, above) {
  const inside = (q) => (above ? q[1] <= y : q[1] >= y), out = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) out.push([a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y]);
  });
  return 'M' + out.map((q) => q.map((v) => v.toFixed(2)).join(',')).join('L') + 'Z';
}
const vector = (size, view, s, top, bottom, gap) => {
  const c = view / 2, p = poly(c, c, s);
  return `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${size}dp" android:height="${size}dp" android:viewportWidth="${view}" android:viewportHeight="${view}">
    <path android:fillColor="${top}" android:pathData="${cut(p, c + s * 0.12 - gap, true)}" />
    <path android:fillColor="${bottom}" android:pathData="${cut(p, c + s * 0.12 + gap, false)}" />
</vector>
`;
};
mkdirSync(res + 'drawable-v24', { recursive: true });
writeFileSync(res + 'drawable-v24/ic_launcher_foreground.xml', vector(108, 108, 31, '#D3241F', '#D3241F', 1.3));
writeFileSync(res + 'drawable/ic_launcher_monochrome.xml', vector(108, 108, 31, '#FFFFFF', '#FFFFFF', 1.6));
writeFileSync(res + 'drawable/ic_splash.xml', vector(288, 288, 74, '#D3241F', '#D3241F', 3));
writeFileSync(res + 'drawable/ic_stat_forme.xml', vector(24, 24, 11, '#FFFFFF', '#FFFFFF', 0.9));
const p = poly(50, 50, 34);
const svg = (r) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${r}" fill="#f2a7b5"/><path fill="#d3241f" d="${cut(p, 52.7, true)}"/><path fill="#d3241f" d="${cut(p, 55.5, false)}"/></svg>`;
writeFileSync(process.argv[2] + '/icon.svg', svg(22));
writeFileSync(process.argv[2] + '/icon-round.svg', svg(50));
