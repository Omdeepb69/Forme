import type { Day, Line } from './types';
import { addDays, dayKeyAt, diffDays, WEEKDAYS, fromKey, weekDays } from './dates';

export const kept = (l: Line) => l.state === 'inked' || l.state === 'partial';
export const counted = (d: Day) => d.lines.filter((l) => l.state !== 'released');

const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const num = (n: number) => NUMBERS[n] ?? String(n);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const cueText = (s: string) => (!s.trim() ? '' : /^(before|after|when|while|during|at|on|in|once|as|right|first|just)\b/i.test(s.trim()) ? s.trim() : `after ${s.trim()}`);

const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();

export function reasons(days: Day[]) {
  const m = new Map<string, { text: string; count: number; lines: { day: string; line: string }[] }>();
  for (const d of days) for (const l of d.lines) {
    if (!l.reason.trim()) continue;
    const k = clean(l.reason);
    const e = m.get(k) ?? { text: l.reason.trim(), count: 0, lines: [] };
    e.count++;
    e.lines.push({ day: d.key, line: l.text });
    m.set(k, e);
  }
  return [...m.values()].sort((a, b) => b.count - a.count);
}

export function bestHour(days: Day[]) {
  const h = new Array(24).fill(0);
  let n = 0;
  for (const d of days) for (const l of d.lines) if (l.state === 'inked' && l.doneAt) { h[new Date(l.doneAt).getHours()]++; n++; }
  if (n < 4) return null;
  let best = 0, at = 0;
  for (let i = 4; i < 22; i++) {
    const v = h[i] + h[i + 1] + h[i + 2];
    if (v > best) { best = v; at = i; }
  }
  return best / n >= 0.4 ? { from: at, to: at + 3, share: best / n } : null;
}

export function planEffect(days: Day[]) {
  const a = { n: 0, k: 0 }, b = { n: 0, k: 0 };
  for (const d of days) if (d.printedAt) for (const l of counted(d)) {
    const g = l.time || l.cue || l.plan ? a : b;
    g.n++;
    if (kept(l)) g.k++;
  }
  if (a.n < 4 || b.n < 4) return null;
  return { planned: a.k / a.n, bare: b.k / b.n };
}

export interface WeekReport {
  title: string; printed: number; kept: number; total: number; learned: { day: string; text: string }[];
  wells: { day: string; text: string }[]; excuse: ReturnType<typeof reasons>[number] | null; hour: ReturnType<typeof bestHour>;
  effect: ReturnType<typeof planEffect>; stubborn: Line | null; started: number;
}
export function weekReport(wk: string, days: Record<string, Day>): WeekReport {
  const list = weekDays(wk).map((k) => days[k]).filter((d): d is Day => !!d);
  const printed = list.filter((d) => d.printedAt);
  const lines = printed.flatMap(counted), k = lines.filter(kept).length;
  const past = Object.values(days).filter((d) => d.key <= addDays(wk, 6));
  const say = (id: string) => printed.flatMap((d) => d.answers.filter((a) => a.id === id && a.text.trim()).map((a) => ({ day: d.key, text: a.text.trim() })));
  const title = !lines.length ? `${cap(num(printed.length))} ${printed.length === 1 ? 'page' : 'pages'}` : k === lines.length ? 'Every line kept' : `${cap(num(k))} of ${num(lines.length)} kept`;
  return {
    title, printed: printed.length, kept: k, total: lines.length, learned: say('learned'), wells: say('well'),
    excuse: reasons(list)[0] ?? null, hour: bestHour(past), effect: planEffect(past),
    stubborn: list.flatMap((d) => d.lines).filter((l) => l.moved >= 2).sort((a, b) => b.moved - a.moved)[0] ?? null,
    started: list.flatMap((d) => d.lines).reduce((n, l) => n + l.worked, 0),
  };
}

export const hourText = (h: number) => (h === 0 || h === 24 ? 'midnight' : h === 12 ? 'noon' : h < 12 ? `${h} am` : `${h - 12} pm`);

/** Blank leaves between the first page and yesterday, for one month. */
export function blanks(month: string, days: Record<string, Day>, today: string) {
  const keys = Object.keys(days).filter((k) => days[k].setAt || days[k].printedAt || days[k].notes.length).sort();
  if (!keys.length) return 0;
  let n = 0;
  for (let k = keys[0] > month + '-01' ? keys[0] : month + '-01'; k < today && k.startsWith(month); k = addDays(k, 1)) if (!days[k]?.printedAt) n++;
  return n;
}
export function daysAway(days: Record<string, Day>, today: string) {
  const last = Object.keys(days).filter((k) => k < today && (days[k].setAt || days[k].printedAt)).sort().pop();
  return last ? diffDays(last, today) - 1 : 0;
}
/** A page from exactly a year, six months, or a month ago that has something written on it. */
export function echo(days: Record<string, Day>, today: string) {
  const t = fromKey(today);
  for (const [months, label] of [[12, 'A year ago today'], [6, 'Six months ago today'], [3, 'Three months ago today'], [1, 'A month ago today']] as const) {
    const d = new Date(t.getFullYear(), t.getMonth() - months, t.getDate(), 12);
    if (d.getDate() !== t.getDate()) continue;
    const day = days[dayKeyAt(d.getTime())];
    if (day?.printedAt && day.headline) return { label, day };
  }
  return null;
}
export const weekdayOf = (k: string) => WEEKDAYS[fromKey(k).getDay()];
