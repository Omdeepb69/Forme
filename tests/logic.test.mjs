import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, atTime, dayKeyAt, weekKey, weekDays, diffDays } from '../src/lib/dates.ts';
import { formePoints } from '../src/lib/forme.ts';
import { moodInk, STOCKS, toOklab, hexToRgb } from '../src/lib/palette.ts';

const lum = (h) => { const [r, g, b] = hexToRgb(h).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('a day runs from 4 am to 4 am in local time', () => {
  assert.equal(dayKeyAt(new Date(2026, 11, 22, 2, 17).getTime()), '2026-12-21');
  assert.equal(dayKeyAt(new Date(2026, 11, 22, 4, 0).getTime()), '2026-12-22');
  assert.equal(dayKeyAt(new Date(2027, 0, 1, 1, 0).getTime()), '2026-12-31');
});
test('an evening set after midnight belongs to the same day', () => {
  assert.equal(new Date(atTime('2026-12-22', '00:30')).getDate(), 23);
  assert.equal(new Date(atTime('2026-12-22', '21:30')).getDate(), 22);
});
test('weeks begin on Monday and cross months and years', () => {
  assert.equal(weekKey('2026-12-27'), '2026-12-21');
  assert.equal(weekKey('2027-01-02'), '2026-12-28');
  assert.equal(weekDays('2026-12-28')[6], '2027-01-03');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(diffDays('2026-12-30', '2027-01-02'), 3);
});
test('body text is readable on all twelve papers', () => {
  for (const s of STOCKS) assert.ok(contrast(s.paper, s.ink) >= 5.5, `${s.name} ${contrast(s.paper, s.ink).toFixed(2)}`);
});
test('every mood ink stays visible on every paper', () => {
  for (const s of STOCKS) for (let x = 0.05; x < 1; x += 0.15) for (let y = 0.05; y < 1; y += 0.15) {
    const a = toOklab(moodInk({ x, y }, s.paper)), b = toOklab(s.paper), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    assert.ok(d > 0.1, `${s.name} ${x.toFixed(2)},${y.toFixed(2)} ${d.toFixed(3)}`);
  }
});
test('shapes stay inside their box and change with mood', () => {
  for (const x of [0, 0.5, 0.99]) for (const y of [0, 0.5, 0.99]) for (const [px, py] of formePoints({ x, y }, 5)) assert.ok(Number.isFinite(px) && Math.abs(px) <= 1.0001 && Math.abs(py) <= 1.0001);
  assert.notDeepEqual(formePoints({ x: 0, y: 0 }, 5), formePoints({ x: 0.9, y: 0 }, 5));
});
