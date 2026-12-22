export const ROLLOVER = 4;
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const pad = (n: number) => String(n).padStart(2, '0');

export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};
export const addDays = (k: string, n: number) => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
};
export const dayKeyAt = (ms: number) => {
  const d = new Date(ms);
  if (d.getHours() < ROLLOVER) d.setDate(d.getDate() - 1);
  return toKey(d);
};
export const diffDays = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 864e5);
export const weekKey = (k: string) => addDays(k, -((fromKey(k).getDay() + 6) % 7));
export const weekDays = (wk: string) => Array.from({ length: 7 }, (_, i) => addDays(wk, i));
export const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
/** Timestamp of a clock time inside a Forme day, which runs from 4 am to 4 am. */
export const atTime = (key: string, hhmm: string) => {
  const d = fromKey(key);
  const [h, m] = hhmm.split(':').map(Number);
  if (h < ROLLOVER) d.setDate(d.getDate() + 1);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};
export const clockText = (ms: number) => {
  const d = new Date(ms);
  return `${d.getHours()}:${pad(d.getMinutes())}`;
};
export const longDate = (k: string) => {
  const d = fromKey(k);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
export const shortDate = (k: string) => {
  const d = fromKey(k);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
};
