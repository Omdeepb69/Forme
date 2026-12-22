import { stockFor } from './palette';
import { clock } from './store.svelte';

export type Tab = 'today' | 'pages' | 'ambitions';
export type Flow = { kind: 'compose' } | { kind: 'begin'; line: string } | { kind: 'evening'; key: string } | null;

export const ui = $state({
  tab: 'today' as Tab,
  flow: null as Flow,
  page: null as string | null,
  week: null as string | null,
  goal: null as string | null,
  colophon: false,
  rising: false,
  toast: null as { text: string; undo?: () => void } | null,
});
export const theme = (key: string) => { const s = stockFor(key); return `--paper:${s.paper};--ink:${s.ink}`; };
export const todayTheme = () => theme(clock.today);

let timer: ReturnType<typeof setTimeout>;
export function toast(text: string, undo?: () => void) {
  clearTimeout(timer);
  ui.toast = { text, undo };
  timer = setTimeout(() => (ui.toast = null), undo ? 6000 : 3400);
}
