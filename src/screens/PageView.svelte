<script lang="ts">
  import { addNote, getPhoto, hasContent, printedDays, store } from '../lib/store.svelte';
  import { clockText, longDate, shortDate, dayKeyAt } from '../lib/dates';
  import { theme, ui } from '../lib/ui.svelte';
  import { onBack } from '../lib/native';
  import { sheet } from '../lib/sound';
  import { sharePrint } from '../lib/share';
  import { counted, kept, weekdayOf } from '../lib/insight';
  import { goalById } from '../lib/store.svelte';
  import Print from '../ui/Print.svelte';
  import Panel from '../ui/Panel.svelte';

  let { key }: { key: string } = $props();
  const day = $derived(store.db.days[key]);
  const list = $derived(printedDays().map((d) => d.key));
  const at = $derived(list.indexOf(key));
  let noting = $state(false), text = $state(''), shift = $state(0), side = $state(0), page: HTMLElement;
  let from: { x: number; y: number; on: boolean } | null = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $effect(() => onBack(() => (ui.page = null)));
  function turn(by: number) {
    const to = list[at + by];
    if (!to) { shift = 0; return; }
    sheet();
    side = by;
    shift = 0;
    ui.page = to;
    page.scrollTo(0, 0);
  }
  function move(e: PointerEvent) {
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!from.on) { if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.3) return; from.on = true; page.setPointerCapture(e.pointerId); }
    shift = (dx < 0 && at === list.length - 1) || (dx > 0 && at === 0) ? dx * 0.2 : dx * 0.7;
  }
  function end() { const go = from?.on && Math.abs(shift) > 60; from = null; if (go) turn(shift < 0 ? 1 : -1); else shift = 0; }
  const outcome = { inked: 'Kept', partial: 'The smaller version', left: 'Left standing', standing: 'Left standing', released: '' };
</script>

{#if hasContent(day)}
  <div class="screen stock" style={theme(key)} bind:this={page} role="presentation" onpointerdown={(e) => (from = { x: e.clientX, y: e.clientY, on: false })} onpointermove={move} onpointerup={end} onpointercancel={end}>
    <header class="row"><button class="text" onclick={() => (ui.page = null)}>Close</button>{#if day.printedAt}<button class="text" onclick={() => sharePrint(day)}>Send it</button>{/if}</header>
    {#if day.printedAt}
      {#key key}
        <article style:transform="translateX({shift}px)" class={{ next: side > 0 && !still, prev: side < 0 && !still, free: !shift }}>
          <Print {day} detail={false} />
          <div class="text-block">
            {#if counted(day).length}
              <ul class="lines">
                {#each counted(day) as l (l.id)}
                  <li class={{ up: !kept(l) }}><span class="display">{l.text}</span><span class="small">{outcome[l.state]}{l.doneAt && kept(l) ? ` at ${clockText(l.doneAt)}` : ''}{l.reason ? `: ${l.reason}` : ''}{goalById(l.goalId) ? `. For: ${goalById(l.goalId)!.title}` : ''}</span></li>
                {/each}
              </ul>
            {/if}
            {#each day.answers.filter((a) => a.text.trim()) as a, i (a.id)}
              <section><h2 class="small">{a.q}</h2><p class={['prose', i === 0 && 'open']}>{a.text}</p></section>
            {/each}
            {#each day.notes as n (n.id)}
              <figure>{#if n.photo}{#await getPhoto(n.photo) then src}{#if src}<img {src} alt={n.text || 'A photograph from the day'} data-bleed />{/if}{/await}{/if}<figcaption class="aside"><span class="small">{clockText(n.at)}</span>{n.text}</figcaption></figure>
            {/each}
            {#each day.margins as n (n.id)}
              <section class="margin"><h2 class="small">Added {shortDate(dayKeyAt(n.at))}</h2><p class="aside">{n.text}</p></section>
            {/each}
            <button class="text" onclick={() => (noting = true)}>Write in the margin</button>
          </div>
        </article>
      {/key}
      <nav class="row" aria-label="Turn the page">
        <button class="text" disabled={at <= 0} onclick={() => turn(-1)}>{at > 0 ? shortDate(list[at - 1]) : ''}</button>
        <button class="text" disabled={at >= list.length - 1} onclick={() => turn(1)}>{at < list.length - 1 ? shortDate(list[at + 1]) : ''}</button>
      </nav>
    {:else}
      <div class="unprinted">
        <h1 class="display">{weekdayOf(key)} was never printed.</h1>
        {#each [...day.lines.map((l) => l.text), ...day.answers.map((a) => a.text), ...day.notes.map((n) => n.text)].filter((t) => t.trim()) as t}<p class="aside">{t}</p>{/each}
        <button class="press" onclick={() => { ui.page = null; ui.flow = { kind: 'evening', key }; }}>Print {longDate(key)}</button>
      </div>
    {/if}
  </div>
  {#if noting}
    <Panel label="Write in the margin" close={() => (noting = false)}>
      <textarea class="prose" rows="4" bind:value={text} aria-label="Margin note" placeholder="What do you know now that you didn’t then?"></textarea>
      <button class="press" disabled={!text.trim()} onclick={() => { addNote(day, 'margins', text, null); text = ''; noting = false; }}>Add it, dated today</button>
    </Panel>
  {/if}
{/if}

<style>
  .screen { padding: calc(var(--top) + 6px) 0 calc(20px + var(--bottom)); touch-action: pan-y; }
  header, nav { padding: 0 var(--edge); }
  .free { transition: transform 300ms var(--out); }
  .next { animation: next 420ms var(--out); } .prev { animation: prev 420ms var(--out); }
  @keyframes next { from { translate: 60% 0; rotate: 2deg; opacity: .2; } }
  @keyframes prev { from { translate: -60% 0; rotate: -2deg; opacity: .2; } }
  .text-block { padding: 12px var(--edge) 34px; display: grid; gap: 34px; }
  .lines { display: grid; gap: 16px; }
  .lines li { display: grid; gap: 3px; }
  .lines .display { font-size: 1.625rem; }
  .up .display { color: color-mix(in oklab, var(--ink) 46%, var(--paper)); }
  section h2 { font-weight: 600; margin-bottom: 8px; color: var(--quiet); }
  .open { font-size: 1.625rem; line-height: 1.36; }
  figure { margin: 0; } figure img { display: block; width: calc(100% + 44px); margin: 0 -22px 10px; max-width: none; }
  figcaption .small { font-style: normal; font-family: "Forme UI"; margin-right: 12px; }
  .margin { padding-left: 34px; }
  .unprinted { padding: 70px var(--edge); display: grid; gap: 20px; }
  .unprinted h1 { font-size: 2.75rem; }
</style>
