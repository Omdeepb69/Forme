<script lang="ts">
  import { clock, save, store, weekFor } from '../lib/store.svelte';
  import { addDays, shortDate, weekDays, WEEKDAYS, fromKey } from '../lib/dates';
  import { hourText, num, cap, weekReport, weekdayOf } from '../lib/insight';
  import { theme, ui } from '../lib/ui.svelte';
  import { onBack } from '../lib/native';
  import SetType from '../ui/SetType.svelte';
  import MiniForme from '../ui/MiniForme.svelte';

  let { wk }: { wk: string } = $props();
  $effect(() => onBack(() => (ui.week = null)));
  const r = $derived(weekReport(wk, store.db.days));
  // svelte-ignore state_referenced_locally
  const week = weekFor(wk);
  const over = $derived(addDays(wk, 6) <= clock.today);
  let width = $state(0);
  const pct = (n: number) => Math.round(n * 10);
</script>

<div class="screen stock" style={theme(wk)}>
  <header class="row"><button class="text" onclick={() => (ui.week = null)}>Close</button><span class="small">{shortDate(wk)} to {shortDate(addDays(wk, 6))}</span></header>
  <div class="body" bind:clientWidth={width}>
    <h1><SetType text={r.title} target={98} /></h1>
    <div class="strip">
      {#each weekDays(wk) as k}
        {@const d = store.db.days[k]}
        <div>{#if d?.printedAt}<button aria-label="{weekdayOf(k)}: {d.headline}" onclick={() => (ui.page = k)}><MiniForme day={d} size={(width - 44) / 7} /></button>{:else}<span class="blank"></span>{/if}<small>{WEEKDAYS[fromKey(k).getDay()].slice(0, 1)}</small></div>
      {/each}
    </div>

    {#if r.learned.length}
      <section><h2 class="small">What you learned, in your words</h2>{#each r.learned as q}<blockquote><p class="prose">{q.text}</p><cite class="small">{weekdayOf(q.day)}</cite></blockquote>{/each}</section>
    {/if}
    {#if r.excuse}
      <section>
        <h2 class="small">{r.excuse.count > 1 ? 'The reason that kept coming back' : 'What got in the way'}</h2>
        <p class="display huge">“{r.excuse.text}”</p>
        <p class="aside">{r.excuse.count > 1 ? `${cap(num(r.excuse.count))} times. ` : ''}It stood in front of {r.excuse.lines.map((l) => l.line.toLowerCase()).filter((x, i, a) => a.indexOf(x) === i).join(', and ')}.{r.excuse.count > 1 ? ' Next time you set a line, plan for this one by name.' : ''}</p>
      </section>
    {/if}
    {#if r.stubborn}<section><h2 class="small">The line that won’t lie down</h2><p class="display huge">{r.stubborn.text}</p><p class="aside">Moved {num(r.stubborn.moved)} times. Shrink it until it’s almost silly, or let it go on purpose.</p></section>{/if}
    {#if r.hour}<section><h2 class="small">Your hours</h2><p class="prose lead">You ink most of your lines between {hourText(r.hour.from)} and {hourText(r.hour.to)}. Put the hard one there.</p></section>{/if}
    {#if r.effect && r.effect.planned > r.effect.bare + 0.04}<section><h2 class="small">What planning did</h2><p class="prose lead">Lines with a time or a plan got done {num(pct(r.effect.planned))} times in ten. Bare ones, {num(pct(r.effect.bare))}.</p></section>{/if}
    {#if r.wells.length}<section><h2 class="small">Worth keeping</h2>{#each r.wells.slice(0, 3) as q}<blockquote><p class="prose">{q.text}</p><cite class="small">{weekdayOf(q.day)}</cite></blockquote>{/each}</section>{/if}

    <section class="ask">
      <h2 class="display">{over ? 'What was this week really about?' : 'What is this week turning out to be about?'}</h2>
      <textarea class="prose" rows="3" bind:value={week.answer} oninput={save} aria-label="What the week was about" placeholder="A sentence or two"></textarea>
      <h2 class="display">One thing you’ll do differently</h2>
      <textarea class="prose" rows="2" bind:value={week.change} oninput={save} maxlength="140" aria-label="One change for next week" placeholder="Phone stays in the kitchen until nine"></textarea>
      <p class="aside">You’ll find this waiting on Monday morning.</p>
    </section>
  </div>
</div>

<style>
  header { padding: calc(var(--top) + 6px) var(--edge) 14px; }
  .body { padding: 0 var(--edge) calc(40px + var(--bottom)); }
  .strip { display: grid; grid-template-columns: repeat(7, 1fr); padding: 26px 0 6px; }
  .strip button { display: block; } .strip small { display: block; text-align: center; font-weight: 600; padding-top: 4px; }
  .blank { display: block; aspect-ratio: 1; background: linear-gradient(var(--faint), var(--faint)) center / 34% 2px no-repeat; }
  section { padding: 30px 0 0; margin-top: 30px; border-top: 2.5px solid var(--ink); }
  h2.small { font-weight: 600; margin-bottom: 12px; }
  .huge { font-size: 2.75rem; margin-bottom: 12px; }
  .lead { font-size: 1.5rem; line-height: 1.36; }
  blockquote { margin: 0 0 20px; } blockquote .prose { font-size: 1.5rem; line-height: 1.34; } cite { font-style: normal; color: var(--quiet); }
  .ask .display { font-size: 2rem; margin-bottom: 10px; }
  .ask textarea { border-bottom: 2px solid var(--ink); margin-bottom: 30px; padding-bottom: 8px; field-sizing: content; min-height: 84px; }
</style>
