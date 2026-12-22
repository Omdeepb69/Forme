<script lang="ts">
  import { atTime, clockText, fromKey, longDate, weekKey, addDays } from '../lib/dates';
  import { addNote, clock, hasContent, dayFor, dropPhoto, getPhoto, goalById, nowMs, putPhoto, save, shrinkPhoto, store, uid } from '../lib/store.svelte';
  import type { Line, LineState } from '../lib/types';
  import { ui, toast } from '../lib/ui.svelte';
  import { stockFor } from '../lib/palette';
  import { cap, cueText, daysAway, echo, num, weekdayOf } from '../lib/insight';
  import { buzz, replan } from '../lib/native';
  import { sharePrint, sharePromise } from '../lib/share';
  import InkField from '../ui/InkField.svelte';
  import Panel from '../ui/Panel.svelte';
  import Print from '../ui/Print.svelte';

  const key = $derived(clock.today);
  const day = $derived(store.db.days[key]);
  const s = $derived(store.db.settings);
  const stock = $derived(stockFor(key));
  const wake = $derived(atTime(key, s.wake)), dusk = $derived(atTime(key, s.evening));
  const passed = $derived((clock.now - wake) / Math.max(1, dusk - wake));
  const evening = $derived(clock.now >= dusk);
  const lines = $derived(day?.lines.filter((l) => l.state !== 'released') ?? []);
  const standing = $derived(lines.filter((l) => l.state === 'standing'));
  const left = $derived.by(() => {
    const m = Math.max(0, Math.round((dusk - clock.now) / 60000));
    if (!m) return 'Evening';
    return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} left` : `${m} min left`;
  });
  const yesterday = $derived(store.db.days[addDays(key, -1)]);
  const unprinted = $derived(hasContent(yesterday) && !yesterday.printedAt ? yesterday : null);
  const away = $derived(daysAway(store.db.days, key));
  const change = $derived(fromKey(key).getDay() === 1 ? store.db.weeks[weekKey(addDays(key, -7))]?.change : '');
  const memory = $derived(echo(store.db.days, key));
  const letters = $derived(store.db.goals.filter((g) => g.letter && !g.letterOpenedAt && (g.finishedAt || (g.by && g.by <= key))));

  const field = $derived(
    day?.setAt
      ? lines.map((l) => ({ id: l.id, text: l.text, done: l.state === 'inked' || l.state === 'partial', dots: l.state === 'partial', label: `${l.text}. ${l.state === 'standing' ? 'Still standing. Drag across to ink it, or tap for options.' : 'Done.'}` }))
      : [{ id: 'blank', text: yesterday?.tomorrow || weekdayOf(key), done: false, dots: false, label: yesterday?.tomorrow ? `${yesterday.tomorrow}. Tap to set today's lines.` : 'Set today\'s lines' }],
  );

  let tall = $state(innerHeight);
  let openId = $state<string | null>(null), noting = $state(false), draft = $state(''), photo = $state<string | null>(null), busy = $state(false);
  const open = $derived(day?.lines.find((l) => l.id === openId) ?? null);

  function mark(id: string, state: LineState) {
    const l = day?.lines.find((x) => x.id === id);
    if (!l) return;
    const before = { state: l.state, doneAt: l.doneAt };
    l.state = state;
    l.doneAt = nowMs();
    l.reason = '';
    l.carry = false;
    openId = null;
    save();
    replan();
    const rest = day!.lines.filter((x) => x.state === 'standing').length;
    if (!rest) buzz.done();
    toast(rest ? (state === 'partial' ? 'The smaller version counts.' : `Inked at ${clockText(l.doneAt)}. ${cap(num(rest))} still standing.`) : 'Nothing left standing.', () => { Object.assign(l, before); save(); replan(); });
  }
  const details = (l: Line) => {
    if (l.state !== 'standing') return `${l.state === 'partial' ? 'The smaller version' : 'Done'} at ${clockText(l.doneAt!)}`;
    const parts = [l.time && `At ${l.time.replace(/^0/, '')}`, l.time ? cueText(l.cue) : cap(cueText(l.cue))].filter(Boolean).join(', ');
    return parts || (l.least ? `At least ${l.least}` : 'Any time today');
  };
  async function pick(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    busy = true;
    try {
      const id = uid().replace(/[^a-z0-9]/g, '');
      await putPhoto(id, await shrinkPhoto(f));
      photo = id;
    } catch { toast('That picture could not be opened. Try another one.'); }
    busy = false;
  }
  function keepNote() {
    if (!draft.trim() && !photo) return;
    addNote(dayFor(key), 'notes', draft, photo);
    draft = '';
    photo = null;
    noting = false;
    buzz.light();
  }
  function closeNote() {
    if (photo) void dropPhoto(photo);
    photo = null;
    noting = false;
  }
</script>

<svelte:window onresize={() => { if (innerHeight > 520) tall = innerHeight; }} />
{#if day?.printedAt}
  <div class="screen printed dark">
    <div class="top row small quiet"><span>{longDate(key)}</span><button class="settings" onclick={() => (ui.colophon = true)}>Settings</button></div>
    <div class="sheet arrive"><Print {day} /></div>
    <div class="after">
      <p class="aside">{day.tomorrow ? `Tomorrow starts with: ${day.tomorrow}` : 'The day is printed. Nothing else is owed.'}</p>
      <div class="acts">
        <button class="text" onclick={() => (ui.page = key)}>Read the page</button>
        <button class="text" onclick={() => sharePrint(day)}>Send it{s.witness ? ` to ${s.witness}` : ''}</button>
      </div>
    </div>
  </div>
{:else}
  <div class="screen">
    {#key `${key}${!!day?.setAt}`}
      <InkField lines={field} day={passed} dusk={Math.min(1, Math.max(0, (clock.now - dusk) / 36e5 + 0.35)) * (evening ? 1 : 0)} paper={stock.paper} ink={stock.ink} rising={ui.rising} room={tall - (day?.setAt ? 350 + (day.notes.length ? 60 : 0) + (evening || !standing.length ? 110 : 0) : 430)} target={0}
        onink={(id) => (id === 'blank' ? (ui.flow = { kind: 'compose' }) : mark(id, 'inked'))}
        ontap={(id) => (id === 'blank' ? (ui.flow = { kind: 'compose' }) : (openId = id))}>
        {#snippet header()}
          <header class="row small"><span>{longDate(key)}{#if day?.setAt}<br /><span class="left">{left}</span>{/if}</span><button class="settings" onclick={() => (ui.colophon = true)}>Settings</button></header>
          {#if unprinted}
            <button class="slip" onclick={() => (ui.flow = { kind: 'evening', key: unprinted.key })}><span>{weekdayOf(unprinted.key)} was never printed.</span> <u>Print it now</u></button>
          {/if}
          {#each letters as g}
            <button class="slip" onclick={() => (ui.goal = g.id)}><span>A letter from you, about {g.title.toLowerCase()}, can be opened.</span> <u>Open it</u></button>
          {/each}
          {#if !day?.setAt}
            <div class="lead">
              {#if yesterday?.tomorrow}<p class="aside">Last night you left this for today:</p>
              {:else if away >= 3}<p class="aside">{cap(num(away))} blank leaves since the last page. Every book has some. One line is plenty today.</p>
              {:else}<p class="aside">{evening ? 'The day went by without a plan. It can still have a page.' : 'The page is blank. What belongs on it?'}</p>{/if}
            </div>
          {:else}<div class="gap"></div>{/if}
        {/snippet}
        {#snippet under(id)}
          {@const l = lines.find((x) => x.id === id)}
          {#if l}<p class="meta small"><span>{details(l)}</span>{#if l.moved && l.state === 'standing'}<span>{l.moved === 1 ? 'Moved once' : `Moved ${num(l.moved)} times`}</span>{/if}</p>{/if}
        {/snippet}
        {#snippet footer()}
          <div class="foot">
            {#if !day?.setAt}
              {#if change}<p class="aside">For this week you wrote: “{change}”</p>{/if}
              {#if evening || day?.step}
                <button class="press" onclick={() => (ui.flow = { kind: 'evening', key })}>Write tonight’s page</button>
                <button class="press line" onclick={() => (ui.flow = { kind: 'compose' })}>Set one line first</button>
              {:else}
                <button class="press" onclick={() => (ui.flow = { kind: 'compose' })}>Set today’s lines</button>
              {/if}
              {#if memory}<button class="echo" onclick={() => (ui.page = memory.day.key)}><span class="small">{memory.label}</span><span class="display">{memory.day.headline}</span></button>{/if}
            {:else if evening || !standing.length}
              <p class="aside">{standing.length ? `${cap(num(standing.length))} still standing. There may be five minutes in the day yet.` : 'Everything you set is down in ink.'}</p>
              <button class="press" onclick={() => (ui.flow = { kind: 'evening', key })}>{evening ? 'Print the day' : 'Print the day early'}</button>
            {/if}
            {#if day?.notes.length}
              <ul class="notes">
                {#each day.notes as n (n.id)}
                  <li><time class="small">{clockText(n.at)}</time><div>{#if n.photo}{#await getPhoto(n.photo) then src}{#if src}<img {src} alt="" />{/if}{/await}{/if}{#if n.text}<p class="aside">{n.text}</p>{/if}</div></li>
                {/each}
              </ul>
            {/if}
            <div class="acts">
              <button class="text" onclick={() => (noting = true)}>Note in the margin</button>
              {#if day?.setAt && lines.length < 3}<button class="text" onclick={() => (ui.flow = { kind: 'compose' })}>Add a line</button>{/if}
              {#if day?.setAt && standing.length}<button class="text" onclick={() => sharePromise(day)}>Tell {s.witness || 'someone'}</button>{/if}
              {#if day?.setAt && standing.length && !evening}<button class="text" onclick={() => (ui.flow = { kind: 'evening', key })}>Print early</button>{/if}
            </div>
          </div>
        {/snippet}
      </InkField>
    {/key}
  </div>
{/if}

{#if open}
  <Panel label={open.text} close={() => (openId = null)}>
    <h2 class="display big">{open.text}</h2>
    {#if open.state === 'standing'}
      {#if open.moved >= 2}<p class="aside note">This has been set {num(open.moved + 1)} mornings running. Five minutes would tell you why.</p>{/if}
      {#if open.plan}<p class="aside note">You wrote: if {open.obstacle || 'it gets hard'}, then {open.plan}.</p>{/if}
      <button class="press" onclick={() => { const id = open.id; openId = null; ui.flow = { kind: 'begin', line: id }; }}>Begin, for five minutes</button>
      <button class="press line" onclick={() => { mark(open.id, 'inked'); }}>It’s done</button>
      <button class="text" onclick={() => mark(open.id, 'partial')}>I did {open.least ? `the smaller version: ${open.least}` : 'a smaller version of it'}</button>
      {#if goalById(open.goalId)}<p class="small quiet">Part of: {goalById(open.goalId)?.title}</p>{/if}
    {:else}
      <p class="aside note">{details(open)}.{open.worked > 60 ? ` You sat with it for ${Math.round(open.worked / 60)} minutes.` : ''}</p>
      <button class="press line" onclick={() => { open.state = 'standing'; open.doneAt = null; openId = null; save(); replan(); }}>Stand it back up</button>
    {/if}
  </Panel>
{/if}
{#if noting}
  <Panel label="Note in the margin" close={closeNote}>
    <textarea class="prose" rows="4" bind:value={draft} placeholder="Something you’d like tonight’s page to remember" aria-label="Note"></textarea>
    {#if photo}{#await getPhoto(photo) then src}{#if src}<img class="chosen" {src} alt="Chosen" />{/if}{/await}{/if}
    <div class="row">
      <label class="text file">{busy ? 'Opening…' : photo ? 'Change picture' : 'Add a picture'}<input type="file" accept="image/*" onchange={pick} /></label>
      <button class="press keep" disabled={busy || (!draft.trim() && !photo)} onclick={keepNote}>Keep it</button>
    </div>
  </Panel>
{/if}

<style>
  header { min-height: 40px; font-weight: 600; align-items: flex-start; }
  .left { font-variant-numeric: tabular-nums; color: var(--quiet); }
  .settings { min-height: 48px; margin: -14px 0; display: flex; font-weight: 600; align-items: center; font-variant-numeric: tabular-nums; }
  .gap { height: 34px; }
  .lead { padding: 40px 0 22px; max-width: 30ch; }
  .lead .aside { font-size: 1.375rem; line-height: 1.32; }
  .slip { margin-top: 14px; padding: 12px 0; min-height: 48px; border-block: 1.5px solid var(--hair); }
  .slip u { text-underline-offset: 4px; }
  .meta { display: flex; justify-content: space-between; gap: 16px; margin-top: 4px; font-weight: 600; }
  .foot { margin-top: auto; padding: 44px 0 calc(100px + var(--bottom)); display: flex; flex-direction: column; gap: 14px; }
  .notes { display: grid; gap: 14px; padding: 14px 0; }
  .notes li { display: grid; grid-template-columns: 52px 1fr; align-items: baseline; }
  .notes img { width: 100%; max-height: 220px; object-fit: cover; display: block; margin-bottom: 6px; }
  .acts { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .echo { display: grid; gap: 4px; padding: 22px 0 6px; }
  .echo .display { font-size: 1.75rem; }
  .big { font-size: 2.25rem; margin: 4px 0 14px; }
  .note { margin-bottom: 18px; color: var(--quiet); }
  .press + .press { margin-top: 10px; }
  .press.line + .text { margin-top: 8px; }
  .chosen { width: 100%; max-height: 240px; object-fit: cover; margin: 10px 0; }
  .file { position: relative; }
  .file input { position: absolute; inset: 0; opacity: 0; width: 100%; }
  .keep { width: auto; padding-inline: 32px; }
  .printed { padding: calc(var(--top) + 18px) 0 calc(100px + var(--bottom)); }
  .printed .top { padding: 0 var(--edge) 14px; }
  .sheet { padding: 0 var(--edge); }
  .after { padding: 20px var(--edge) 0; display: grid; gap: 6px; }
</style>
