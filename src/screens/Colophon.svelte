<script lang="ts">
  import { clock, exportAll, flush, importAll, save, store } from '../lib/store.svelte';
  import { todayTheme, toast, ui } from '../lib/ui.svelte';
  import { askToNotify, isNative, onBack, replan, shareJournal } from '../lib/native';
  import Blank from '../ui/Blank.svelte';
  import Panel from '../ui/Panel.svelte';
  import SignPad from '../ui/SignPad.svelte';

  const s = store.db.settings;
  let signing = $state(false), strokes = $state<number[][]>([]), waiting = $state<{ text: string; days: number } | null>(null);
  $effect(() => onBack(close));
  function close() { s.wake ||= '07:00'; s.evening ||= '21:30'; s.name = s.name.trim() || 'You'; save(); void flush(); replan(); ui.colophon = false; }
  async function notify() {
    if (s.notify) s.notify = false;
    else if (!(await askToNotify())) toast(isNative ? 'Android is blocking them. Allow notifications for Forme in the phone’s settings.' : 'Reminders work in the installed app.');
    save();
    replan();
  }
  async function backup() {
    try { await shareJournal(await exportAll(), `forme-${clock.today}.json`); } catch { toast('The copy could not be made. Check that the phone has free space.'); }
  }
  async function choose(e: Event) {
    const input = e.currentTarget as HTMLInputElement, f = input.files?.[0];
    if (!f) return;
    try {
      const text = await f.text(), n = Object.values(JSON.parse(text).db.days as Record<string, { printedAt: number | null }>).filter((d) => d.printedAt).length;
      waiting = { text, days: n };
    } catch { toast('That file is not a Forme journal.'); }
    input.value = '';
  }
  async function restore() {
    try { await importAll(waiting!.text); toast('Your journal is back.'); ui.colophon = false; replan(); } catch { toast('That journal could not be read. Nothing was changed.'); }
    waiting = null;
  }
  const why = [
    ['Three lines, no more', 'A long list lets you choose the easy thing. A short one doesn’t.'],
    ['When, after what, and what if', 'Deciding the moment in advance means you don’t have to decide again when you’re tired.'],
    ['Shadows, not alarms', 'A line you’re avoiding gets a little harder to look past every hour. Nothing buzzes, nothing turns red.'],
    ['Five minutes', 'Most of what you put off is hard to start and ordinary to do.'],
    ['The smaller version', 'Some of it still counts, so one bad day doesn’t turn into a lost week.'],
    ['Blank leaves', 'There’s no streak to break. Pages only add up, and every month can spare a few.'],
    ['Your own excuses', 'You write down why. After a week you can see which one is really in charge.'],
    ['One line before bed', 'Tomorrow is easier to put down once it’s on paper.'],
    ['New paper every month', 'People start again more easily when something else is starting too.'],
  ];
</script>

<div class="screen stock dark" style={todayTheme()}>
  <header class="row"><button class="text" onclick={close}>Close</button></header>
  <div class="page">
    <h1 class="display">This book belongs to <Blank label="Your name" hint="you" bind:value={s.name} /></h1>
    <p class="sentence">It opens at <Blank type="time" label="Morning" hint="07:00" bind:value={s.wake} /> and wants printing at <Blank type="time" label="Evening" hint="21:30" bind:value={s.evening} />. The person I answer to is <Blank label="Someone who will ask you about it" hint="nobody yet" bind:value={s.witness} />.</p>
    <div class="switches">
      <button role="switch" aria-checked={s.notify} onclick={notify}>Reminders<span>{s.notify ? 'On' : 'Off'}</span></button>
      <button role="switch" aria-checked={s.sound} onclick={() => { s.sound = !s.sound; save(); }}>Sound of the press<span>{s.sound ? 'On' : 'Off'}</span></button>
      <button role="switch" aria-checked={s.haptics} onclick={() => { s.haptics = !s.haptics; save(); }}>Vibration<span>{s.haptics ? 'On' : 'Off'}</span></button>
      <button onclick={() => { strokes = []; signing = true; }}>Your signature<span>Sign again</span></button>
    </div>
    <h2 class="display">Keep a copy</h2>
    <p class="aside">Everything lives on this phone and nowhere else. If you uninstall Forme, the book goes with it, so save a copy now and then.</p>
    <div class="acts"><button class="text" onclick={backup}>Save a copy</button><label class="text file">Bring one back<input type="file" accept="application/json,.json" onchange={choose} /></label></div>
    <h2 class="display">Why it works this way</h2>
    <dl>{#each why as [t, d]}<div><dt>{t}</dt><dd class="aside">{d}</dd></div>{/each}</dl>
    <p class="small quiet">Forme {__VERSION__}. A forme is the page of type a printer locks up before printing. Set in Roboto Serif and Newsreader.</p>
  </div>
</div>
{#if signing}<Panel label="Sign again" close={() => (signing = false)}><SignPad bind:strokes /><button class="press" disabled={!strokes.length} onclick={() => { s.signature = strokes; signing = false; save(); }}>Use this one</button></Panel>{/if}
{#if waiting}<Panel label="Bring a journal back" close={() => (waiting = null)}><h2 class="display swap">Replace this book with the saved one?</h2><p class="aside">The copy has {waiting.days} printed {waiting.days === 1 ? 'page' : 'pages'}. What’s on this phone now will be replaced.</p><div class="gap"></div><button class="press" onclick={restore}>Replace this book</button><button class="text" onclick={() => (waiting = null)}>Leave things as they are</button></Panel>{/if}

<style>
  header { padding: calc(var(--top) + 6px) var(--edge) 0; }
  .page { padding: 20px var(--edge) calc(40px + var(--bottom)); }
  h1 { font-size: 2.75rem; } h2 { font-size: 2rem; padding: 48px 0 12px; }
  .sentence { font: 400 1.375rem/1.75 "Forme Text"; padding: 20px 0 26px; }
  .switches button { display: flex; justify-content: space-between; align-items: center; width: 100%; min-height: 56px; border-top: 1.5px solid var(--hair); font-weight: 600; } .switches button:last-child { border-bottom: 1.5px solid var(--hair); }
  .switches span { color: var(--quiet); } .switches [aria-checked=true] span { color: var(--paper); text-decoration: underline; text-decoration-thickness: 2.5px; text-underline-offset: 5px; }
  .acts { display: flex; gap: 26px; padding-top: 8px; } .file { position: relative; } .file input { position: absolute; inset: 0; opacity: 0; width: 100%; }
  dl { margin: 0 0 34px; display: grid; gap: 22px; } dt { font-weight: 600; font-size: 1.125rem; } dd { margin: 3px 0 0; color: var(--quiet); }
  .swap { font-size: 2rem; padding: 0 0 10px; } .gap { height: 18px; }
</style>
