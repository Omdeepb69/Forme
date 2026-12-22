import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { Day, DB, Goal, Line, Note, Week } from './types';
import { dayKeyAt } from './dates';

const native = Capacitor.isNativePlatform();
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const blankDb = (): DB => ({
  version: 1,
  settings: { name: '', signature: [], wake: '07:00', evening: '21:30', sound: true, haptics: true, notify: false, witness: '', onboardedAt: null },
  days: {}, goals: [], weeks: {}, draft: [], draftFor: '',
});
export const blankLine = (text = ''): Line => ({
  id: uid(), text, time: '', cue: '', obstacle: '', plan: '', least: '', goalId: null,
  state: 'standing', doneAt: null, beganAt: null, worked: 0, reason: '', carry: false, moved: 0, seeded: false,
});
export const blankDay = (key: string): Day => ({
  key, setAt: null, lines: [], notes: [], answers: [], headline: '', mood: null, tomorrow: '', printedAt: null, no: 0, margins: [], step: '',
});

let offset = 0;
export const clock = $state({ now: Date.now(), today: dayKeyAt(Date.now()) });
export function tick() {
  clock.now = Date.now() + offset;
  const k = dayKeyAt(clock.now);
  if (k !== clock.today) clock.today = k;
}
export function shiftClock(to: number) {
  offset = to - Date.now();
  tick();
}
export const nowMs = () => Date.now() + offset;

export const store = $state({ db: blankDb(), ready: false, recovered: false, saveFailed: false });

let lastWritten = '';
let hasFile = false;
const FILE = 'forme/journal.json', PREV = 'forme/journal.previous.json', TEMP = 'forme/journal.writing.json';
const DIR = Directory.Data;
const fsRead = async (path: string) => (await Filesystem.readFile({ path, directory: DIR, encoding: Encoding.UTF8 })).data as string;

export function normalise(raw: unknown): DB {
  const base = blankDb();
  const r = raw as Partial<DB> | null;
  if (!r || typeof r !== 'object' || !r.days || !r.settings) throw new Error('This file is not a Forme journal.');
  const days: Record<string, Day> = {};
  for (const [k, d] of Object.entries(r.days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    days[k] = { ...blankDay(k), ...d, lines: (d.lines ?? []).map((l) => ({ ...blankLine(), ...l })) };
  }
  return { ...base, ...r, version: 1, settings: { ...base.settings, ...r.settings }, days, goals: r.goals ?? [], weeks: r.weeks ?? {}, draft: (r.draft ?? []).map((l) => ({ ...blankLine(), ...l })) };
}

export async function load() {
  if (native) {
    let found = false;
    for (const path of [FILE, TEMP, PREV]) {
      try {
        const text = await fsRead(path);
        if (path === FILE) hasFile = true;
        found ||= path === FILE;
        store.db = normalise(JSON.parse(text));
        if (path === FILE) lastWritten = text;
        store.recovered = path === PREV;
        found = false;
        break;
      } catch { /* the next copy is tried */ }
    }
    if (found) await Filesystem.copy({ from: FILE, to: `forme/journal.damaged-${Date.now()}.json`, directory: DIR, toDirectory: DIR }).catch(() => {});
  } else {
    const text = localStorage.getItem('forme');
    if (text) store.db = normalise(JSON.parse(text));
  }
  store.ready = true;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<void> = Promise.resolve();

async function write() {
  const data = JSON.stringify(store.db);
  if (data === lastWritten) return;
  try {
    if (native) {
      await Filesystem.writeFile({ path: TEMP, data, directory: DIR, encoding: Encoding.UTF8, recursive: true });
      if (hasFile) {
        await Filesystem.deleteFile({ path: PREV, directory: DIR }).catch(() => {});
        await Filesystem.rename({ from: FILE, to: PREV, directory: DIR, toDirectory: DIR }).catch(() => Filesystem.deleteFile({ path: FILE, directory: DIR })).catch(() => {});
      }
      await Filesystem.rename({ from: TEMP, to: FILE, directory: DIR, toDirectory: DIR });
      hasFile = true;
    } else localStorage.setItem('forme', data);
    lastWritten = data;
    store.saveFailed = false;
  } catch {
    store.saveFailed = true;
  }
}
export const save = () => {
  clearTimeout(timer);
  timer = setTimeout(flush, 350);
};
export function flush() {
  clearTimeout(timer);
  queue = queue.then(write);
  return queue;
}

/* Photographs are files on the phone and IndexedDB records in a browser. */
const memory = new Map<string, string>();
const idb = () => new Promise<IDBDatabase>((ok, no) => {
  const q = indexedDB.open('forme-photos', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('p');
  q.onsuccess = () => ok(q.result);
  q.onerror = () => no(q.error);
});
export async function putPhoto(id: string, dataUrl: string) {
  if (native) await Filesystem.writeFile({ path: `forme/photos/${id}.jpg`, data: dataUrl.split(',')[1], directory: DIR, recursive: true });
  else {
    const d = await idb();
    await new Promise<void>((ok, no) => { const t = d.transaction('p', 'readwrite'); t.objectStore('p').put(dataUrl, id); t.oncomplete = () => ok(); t.onerror = () => no(t.error); });
  }
  memory.set(id, dataUrl);
}
export async function getPhoto(id: string): Promise<string | null> {
  const hit = memory.get(id);
  if (hit) return hit;
  try {
    let url: string | undefined;
    if (native) url = 'data:image/jpeg;base64,' + (await Filesystem.readFile({ path: `forme/photos/${id}.jpg`, directory: DIR })).data;
    else {
      const d = await idb();
      url = await new Promise((ok) => { const q = d.transaction('p').objectStore('p').get(id); q.onsuccess = () => ok(q.result); q.onerror = () => ok(undefined); });
    }
    if (!url) return null;
    if (memory.size > 24) memory.delete(memory.keys().next().value!);
    memory.set(id, url);
    return url;
  } catch { return null; }
}
export async function dropPhoto(id: string) {
  memory.delete(id);
  if (native) await Filesystem.deleteFile({ path: `forme/photos/${id}.jpg`, directory: DIR }).catch(() => {});
}
export async function shrinkPhoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL('image/jpeg', 0.84);
}

export function dayFor(key: string): Day {
  store.db.days[key] ??= blankDay(key);
  return store.db.days[key];
}
export const printedDays = () => Object.values(store.db.days).filter((d) => d.printedAt).sort((a, b) => (a.key < b.key ? -1 : 1));
export const nextNo = () => printedDays().reduce((n, d) => Math.max(n, d.no), 0) + 1;
/** True when a day holds anything the person made, whether or not it was signed or printed. */
export const hasContent = (d: Day | undefined): d is Day =>
  !!d && !!(d.setAt || d.printedAt || d.notes.length || d.headline.trim() || d.tomorrow.trim() || d.mood || d.answers.some((a) => a.text.trim()));
export const goalById = (id: string | null) => store.db.goals.find((g) => g.id === id) ?? null;
export const isKept = (l: Line) => l.state === 'inked' || l.state === 'partial';

export function goalPages(g: Goal) {
  const out: { day: Day; line: Line }[] = [];
  for (const day of Object.values(store.db.days)) for (const line of day.lines) if (line.goalId === g.id && isKept(line)) out.push({ day, line });
  return out.sort((a, b) => (a.day.key < b.day.key ? 1 : -1));
}
export function addNote(day: Day, list: 'notes' | 'margins', text: string, photo: string | null): Note {
  const note = { id: uid(), at: nowMs(), text: text.trim(), photo };
  day[list].push(note);
  save();
  return note;
}
export const weekFor = (key: string): Week => {
  store.db.weeks[key] ??= { key, answer: '', change: '' };
  return store.db.weeks[key];
};

export async function exportAll(): Promise<string> {
  await flush();
  const photos: Record<string, string> = {};
  for (const d of Object.values(store.db.days)) for (const n of [...d.notes, ...d.margins]) if (n.photo) {
    const p = await getPhoto(n.photo);
    if (p) photos[n.photo] = p;
  }
  return JSON.stringify({ app: 'forme', exportedAt: nowMs(), db: store.db, photos });
}
export async function importAll(text: string) {
  const parsed = JSON.parse(text);
  const db = normalise(parsed.db);
  for (const [id, url] of Object.entries((parsed.photos ?? {}) as Record<string, string>))
    if (/^[a-z0-9]+$/.test(id) && typeof url === 'string' && url.startsWith('data:image/')) await putPhoto(id, url);
  store.db = db;
  await flush();
}
