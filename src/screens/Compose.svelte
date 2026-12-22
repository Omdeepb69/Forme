<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { flip } from 'svelte/animate';
  import { fade, slide } from 'svelte/transition';
  import { atTime, longDate } from '../lib/dates';
  import { blankLine, clock, dayFor, nowMs, save, store } from '../lib/store.svelte';
  import type { Line } from '../lib/types';
  import { theme, ui } from '../lib/ui.svelte';
  import { reasons, cap, cueText, num } from '../lib/insight';
  import { buzz, onBack, replan } from '../lib/native';
  import { notch, thunk } from '../lib/sound';
  import SetType from '../ui/SetType.svelte';
  import Blank from '../ui/Blank.svelte';
  import Sign from '../ui/Sign.svelte';

  const key = clock.today, db = store.db;
  let text = $state(''), openId = $state<string | null>(null), input: HTMLTextAreaElement;
  let accepted = $state<Record<string, string>>({});
  const lines = $derived(db.draft);
  const goals = $derived(db.goals.filter((g) => !g.finishedAt));
  const usual = reasons(Object.values(db.days))[0]?.text ?? '';
  const latest = Object.keys(db.days).filter((k) => k < key && db.days[k].setAt).sort().pop();
  const stuck = $derived(lines.find((l) => l.moved >= 3 && !l.time && accepted[l.id] === undefined) ?? null);

  const already = db.days[key]?.setAt ? db.days[key].lines.filter((l) => l.state !== 'released') : [];
  const room = 3 - already.length;

  onMount(() => {
    const before = db.days[latest ?? ''];
    if (db.draftFor !== key) {
      const typed = db.draft.filter((l) => !l.seeded);
      const y = Object.keys(db.days).filter((k) => k < key && db.days[k].tomorrow).sort().pop();
      const fresh = y && y >= (latest ?? '') ? db.days[y].tomorrow : '';
      const next: Line[] = fresh ? [{ ...blankLine(fresh), seeded: true }] : [];
      for (const l of typed) if (!next.some((n) => n.text === l.text)) next.push(l);
      for (const l of before?.lines ?? []) {
        const waits = l.carry || (!before.printedAt && l.state === 'standing');
        if (waits && next.length < 3 && !next.some((n) => n.text === l.text))
          next.push({ ...blankLine(l.text), cue: l.cue, obstacle: l.obstacle, plan: l.plan, least: l.least, goalId: l.goalId, moved: l.moved + 1, seeded: true });
      }
      db.draft = (already.length ? typed : next).slice(0, room);
      db.draftFor = key;
      save();
    }
    if (!db.draft.length) setTimeout(() => input?.focus(), 420);
    return onBack(leave);
  });
  function leave() { save(); ui.flow = null; }
  async function add() {
    const t = text.trim().replace(/\s+/g, ' ');
    if (!t || lines.length >= room) return;
    const l = blankLine(t);
    db.draft.push(l);
    text = '';
    openId = l.id;
    buzz.light();
    notch();
    save();
    await tick();
    document.getElementById('line-' + l.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function drop(id: string) {
    db.draft = db.draft.filter((l) => l.id !== id);
    if (openId === id) openId = null;
    save();
  }
  function rewrite(l: Line) {
    text = l.text;
    drop(l.id);
    setTimeout(() => input?.focus(), 60);
  }
  function lock() {
    if (text.trim()) void add();
    const d = dayFor(key);
    d.lines.push(...db.draft.map((l) => ({ ...l, state: 'standing' as const })));
    d.setAt ??= nowMs();
    db.draft = [];
    save();
    replan();
    thunk();
    buzz.heavy();
    ui.rising = true;
    ui.tab = 'today';
    ui.flow = null;
    setTimeout(() => (ui.rising = false), 1500);
  }
  const late = $derived(clock.now > atTime(key, db.settings.evening));
</script>

<div class="screen stock" style={theme(key)}>
  <div class="page">
    <header class="row small"><span>{longDate(key)}</span><button class="text" onclick={leave}>Close</button></header>

    {#if !lines.length && !text}
      <p class="aside ask" in:fade>{already.length ? `${cap(num(room))} more would fit. Already set: ${already.map((l) => l.text).join(', ')}.` : late ? 'One small thing, before the day closes.' : 'What would make today worth printing? Three lines at most.'}</p>
    {/if}

    <ol>
      {#each lines as l (l.id)}
        <li id="line-{l.id}" animate:flip={{ duration: 260 }}>
          <button class="set" aria-expanded={openId === l.id} aria-label="{l.text}. Edit the details" onclick={() => (openId = openId === l.id ? null : l.id)}><SetType text={l.text} target={lines.length > 2 ? 50 : 60} /></button>
          {#if stuck?.id === l.id}
            <div class="stuck" transition:slide={{ duration: 260 }}>
              <p class="aside">This will be the {['', '', '', 'fourth', 'fifth', 'sixth', 'seventh'][l.moved] ?? `${l.moved + 1}th`} time you set this line. Something about it isn’t working. Is it too big, unscheduled, or not really yours?</p>
              <div class="acts">
                <button class="text" onclick={() => rewrite(l)}>Make it smaller</button>
                <button class="text" onclick={() => { accepted[l.id] = 'time'; openId = l.id; }}>Give it a time</button>
                <button class="text" onclick={() => drop(l.id)}>Let it go</button>
              </div>
            </div>
          {:else if openId === l.id}
            <div class="sentence" transition:slide={{ duration: 260 }}>
              <p>
                I’ll do it at <Blank type="time" label="Time" hint="a time" bind:value={l.time} />,
                right after <Blank label="Right after what" hint="something I already do" bind:value={l.cue} />.
                If <Blank label="Obstacle" hint={usual || 'what might stop me'} bind:value={l.obstacle} />,
                I’ll <Blank label="Then I will" hint="do this instead" bind:value={l.plan} />.
                On a bad day, I’ll at least <Blank label="At least" hint="do this much" bind:value={l.least} />.
              </p>
              {#if goals.length}
                <div class="goals" role="group" aria-label="Which ambition is this for?">
                  {#each goals as g}<button aria-pressed={l.goalId === g.id} onclick={() => { l.goalId = l.goalId === g.id ? null : g.id; save(); }}>{g.title}</button>{/each}
                </div>
              {/if}
              <div class="acts"><button class="text" onclick={() => rewrite(l)}>Reword</button><button class="text" onclick={() => drop(l.id)}>Take it off</button><button class="text" onclick={() => { openId = null; save(); }}>Done</button></div>
            </div>
          {:else}
            <p class="small meta">{[l.time && `At ${l.time.replace(/^0/, '')}`, l.time ? cueText(l.cue) : cap(cueText(l.cue))].filter(Boolean).join(', ') || 'When, and what if it gets hard?'}</p>
          {/if}
        </li>
      {/each}
    </ol>

    {#if text}<div class="live" in:fade={{ duration: 120 }}><SetType {text} target={lines.length > 1 ? 50 : 60} /></div>{/if}

    {#if lines.length < room}
      <div class="stick">
        <textarea rows="1" bind:this={input} bind:value={text} maxlength="70" enterkeyhint="done" autocapitalize="sentences" aria-label="A line for today" placeholder={lines.length ? 'Another line, or none' : 'Call the bank'}
          onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void add(); } }}></textarea>
        <button class="text" disabled={!text.trim()} onclick={add}>Set it</button>
      </div>
    {/if}

    {#if lines.length && !text}
      <div class="lock" in:fade>
        {#if stuck}<p class="aside">Decide about “{stuck.text}” first.</p>
        {:else}
          <p class="aside">{cap(num(lines.length))} {lines.length === 1 ? 'line' : 'lines'}. Once signed, {lines.length === 1 ? 'it stands' : 'they stand'} until you ink {lines.length === 1 ? 'it' : 'them'} or answer for {lines.length === 1 ? 'it' : 'them'} tonight.</p>
          <Sign done={lock} />
        {/if}
      </div>
    {/if}
  </div>
</div>

<style>
  .page { min-height: 100%; padding: calc(var(--top) + 18px) var(--edge) calc(28px + var(--bottom)); display: flex; flex-direction: column; }
  header { min-height: 32px; font-weight: 600; }
  header .text { margin: -8px 0; }
  .ask { font-size: 1.625rem; line-height: 1.26; padding: 44px 0 10px; max-width: 24ch; }
  ol { display: grid; gap: 26px; padding-top: 30px; }
  .set { display: block; width: 100%; }
  .meta { margin-top: 2px; min-height: 26px; color: var(--quiet); font-weight: 600; }
  .sentence { font: 400 1.3125rem/1.75 "Forme Text"; padding-top: 6px; }
  .stuck { padding-top: 8px; }
  .goals { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 0 4px; font: 600 .9375rem/1.2 "Forme UI"; }
  .goals button { min-height: 44px; padding: 8px 14px; box-shadow: inset 0 0 0 1.5px var(--faint); }
  .goals button[aria-pressed=true] { background: var(--ink); color: var(--paper); box-shadow: none; }
  .acts { display: flex; gap: 22px; font: 600 1rem/1.4 "Forme UI"; flex-wrap: wrap; }
  .live { padding-top: 26px; opacity: .62; }
  .stick { position: sticky; bottom: calc(10px + var(--bottom)); display: flex; align-items: center; gap: 14px; margin-top: 26px; padding: 6px 0; border-bottom: 2.5px solid var(--ink); background: var(--paper); z-index: 2; }
  .stick textarea { font: 400 1.5rem/1.3 "Forme Text"; padding: 8px 0; height: 52px; white-space: nowrap; overflow: hidden; }
  .stick .text { flex: none; }
  .stick .text:disabled { opacity: .4; }
  .lock { margin-top: auto; padding-top: 40px; display: grid; gap: 16px; }
</style>
