import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { clock, flush, nowMs, store, tick } from './store.svelte';
import { addDays, atTime, clockText, MONTHS } from './dates';
import { stockFor } from './palette';

export const isNative = Capacitor.isNativePlatform();

interface FormeWidget { update(o: { paper: string; ink: string; title: string; lines: string; empty: string }): Promise<void>; backdrop(o: { top: string; bottom: string }): Promise<void> }
const Widget = registerPlugin<FormeWidget>('FormeWidget');

const feel = (f: () => Promise<unknown>) => { if (store.db.settings.haptics) void f().catch(() => {}); };
export const buzz = {
  light: () => feel(() => Haptics.impact({ style: ImpactStyle.Light })),
  medium: () => feel(() => Haptics.impact({ style: ImpactStyle.Medium })),
  heavy: () => feel(() => Haptics.impact({ style: ImpactStyle.Heavy })),
  done: () => feel(() => Haptics.notification({ type: NotificationType.Success })),
};

let bars = { night: false, top: '', bottom: '' };
/** Dark screens need light status icons. Changing the icon style repaints the strips behind the bars, so their colour is set last. */
export async function setBars(next = bars) {
  bars = next;
  if (!isNative) return;
  const tone = (dark: boolean) => (dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light);
  try {
    await SystemBars.setStyle({ style: tone(next.night), bar: SystemBarType.StatusBar });
    await SystemBars.setStyle({ style: tone(next.top !== next.bottom || next.night), bar: SystemBarType.NavigationBar });
    if (next.top) await Widget.backdrop({ top: next.top, bottom: next.bottom });
  } catch { /* the bars keep their last colours */ }
}

/* Hardware back closes the topmost layer. */
const layers: (() => void)[] = [];
export function onBack(close: () => void) {
  layers.push(close);
  return () => {
    const i = layers.lastIndexOf(close);
    if (i >= 0) layers.splice(i, 1);
  };
}
export const goBack = () => {
  const top = layers[layers.length - 1];
  if (top) top();
  else if (isNative) void App.minimizeApp();
};

export function wire(resume: () => void) {
  setInterval(tick, 20000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void flush();
    else { tick(); void setBars(); resume(); }
  });
  window.addEventListener('pagehide', () => void flush());
  if (!isNative) {
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') goBack(); });
    return;
  }
  void App.addListener('backButton', goBack);
  void App.addListener('pause', () => void flush());
}

export async function askToNotify() {
  if (!isNative) return false;
  const p = await LocalNotifications.requestPermissions().catch(() => ({ display: 'denied' }));
  store.db.settings.notify = p.display === 'granted';
  return store.db.settings.notify;
}

/** Asking for an exact alarm without permission would throw the reader into Android's settings, so check first. */
async function exactAllowed() {
  return LocalNotifications.checkExactNotificationSetting().then((p) => p.exact_alarm === 'granted', () => false);
}

const DAWN = ['A blank page. What belongs on it?', 'Three lines at most. Which ones?', 'What would make today worth printing?'];
const DUSK = ['Tonight\'s page is waiting for its shape.', 'What happened today? One sentence will do.', 'Print the day before you put it down.'];

export function plannedNotifications(): LocalNotificationSchema[] {
  const { settings: s, days } = store.db;
  const now = nowMs(), today = clock.today, out: LocalNotificationSchema[] = [];
  const put = (id: number, title: string, body: string, at: number) => {
    if (at > now + 30000) out.push({ id, title, body, schedule: { at: new Date(at), allowWhileIdle: true }, channelId: 'forme' });
  };
  const day = days[today];
  for (let i = 0; i < 7; i++) {
    const key = addDays(today, i), d = days[key];
    if (!d?.setAt && !d?.printedAt) {
      const left = i <= 1 ? days[addDays(key, -1)]?.tomorrow : '';
      put(200 + i, left ? `Last night you wrote: ${left}` : 'Good morning', left ? 'It is waiting to be set.' : DAWN[(i + new Date(now).getDate()) % DAWN.length], atTime(key, s.wake));
    }
    if (!d?.printedAt) put(300 + i, 'The page is ready to print', DUSK[(i + new Date(now).getDate()) % DUSK.length], atTime(key, s.evening));
  }
  if (day?.setAt && !day.printedAt) {
    const signed = `You set this at ${clockText(day.setAt)}`;
    day.lines.forEach((l, i) => {
      if (l.state !== 'standing' || !l.time) return;
      put(100 + i, l.text, l.plan ? `If ${l.obstacle || 'it gets hard'}: ${l.plan}. ${signed}` : l.least ? `At least: ${l.least}. ${signed}` : signed, atTime(today, l.time));
    });
    const up = day.lines.filter((l) => l.state === 'standing');
    if (up.length) put(110, up.length === 1 ? up[0].text : `${up.length} lines still standing`, 'The shadows are long. Five minutes still counts.', atTime(today, s.evening) - 2.5 * 3600e3);
  }
  return out;
}

let planning: ReturnType<typeof setTimeout> | undefined;
export function replan() {
  clearTimeout(planning);
  planning = setTimeout(async () => {
    void updateWidget();
    if (!isNative) return;
    try {
      const old = (await LocalNotifications.getPending()).notifications.filter((n) => n.id !== 400);
      if (old.length) await LocalNotifications.cancel({ notifications: old.map((n) => ({ id: n.id })) });
      if (!store.db.settings.notify || (await LocalNotifications.checkPermissions()).display !== 'granted') return;
      await LocalNotifications.createChannel({ id: 'forme', name: 'Your day', description: 'Mornings, evenings and the times you chose', importance: 4, visibility: 0 });
      const list = plannedNotifications();
      const isExactNotification = await exactAllowed();
      if (list.length) await LocalNotifications.schedule({ notifications: list.map((n) => ({ ...n, isExactNotification })) });
    } catch { /* reminders are optional; the journal works without them */ }
  }, 500);
}
let ringing: Promise<unknown> = Promise.resolve();
export function ringAt(ms: number, body: string) {
  if (!isNative || !store.db.settings.notify) return;
  ringing = exactAllowed()
    .then((isExactNotification) => LocalNotifications.schedule({ notifications: [{ id: 400, title: 'That is five minutes', body, isExactNotification, channelId: 'forme', schedule: { at: new Date(ms), allowWhileIdle: true } }] }))
    .catch(() => {});
}
export function cancelRing() {
  if (isNative) void ringing.then(() => LocalNotifications.cancel({ notifications: [{ id: 400 }] })).catch(() => {});
}

async function updateWidget() {
  if (!isNative) return;
  const key = clock.today, d = store.db.days[key], st = stockFor(key), [, m, n] = key.split('-').map(Number);
  await Widget.update({
    paper: st.paper, ink: st.ink, title: `${n} ${MONTHS[m - 1]}`,
    lines: JSON.stringify((d?.setAt ? d.lines : []).filter((l) => l.state !== 'released').map((l) => ({ text: l.text, done: l.state === 'inked' || l.state === 'partial' }))),
    empty: d?.printedAt ? d.headline || 'Printed' : 'What belongs on today\'s page?',
  }).catch(() => {});
}

const blobToBase64 = (b: Blob) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok((r.result as string).split(',')[1]);
  r.onerror = () => no(r.error);
  r.readAsDataURL(b);
});
function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export async function shareImage(canvas: HTMLCanvasElement, name: string, text: string) {
  const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), 'image/png'));
  if (!isNative) return download(blob, name);
  const { uri } = await Filesystem.writeFile({ path: name, data: await blobToBase64(blob), directory: Directory.Cache });
  await Share.share({ text, files: [uri] }).catch(() => {});
}
export async function shareJournal(text: string, name: string) {
  if (!isNative) return download(new Blob([text], { type: 'application/json' }), name);
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ files: [uri] }).catch(() => {});
}
