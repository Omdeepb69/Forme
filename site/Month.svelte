<script lang="ts">
  import type { Mood } from '../src/lib/types';
  import { formeSvg, hash, rng } from '../src/lib/forme';
  import { moodInk, stockFor } from '../src/lib/palette';
  import { fromKey, MONTHS, toKey } from '../src/lib/dates';
  let { today, mood }: { today: string; mood: Mood } = $props();
  const first = $derived(fromKey(today.slice(0, 8) + '01'));
  const paper = $derived(stockFor(today).paper);
  const days = $derived.by(() => {
    const total = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), r = rng(hash(today.slice(0, 7)));
    return Array.from({ length: total }, (_, i) => {
      const key = toKey(new Date(first.getFullYear(), first.getMonth(), i + 1, 12)), mine = key === today;
      const m = { x: r(), y: 0.1 + r() * 0.75 }, blank = r() < 0.1;
      return { key, n: i + 1, mine, blank: blank && !mine, mood: mine ? mood : m };
    });
  });
</script>

<div class="grid" role="img" aria-label="{MONTHS[first.getMonth()]} as a calendar of shapes, with yours on day {Number(today.slice(8))}">
  {#each days as d, i (d.key)}
    <span class:mine={d.mine} style:grid-column-start={i ? undefined : ((first.getDay() + 6) % 7) + 1}>
      {#if d.blank}{d.n}{:else}<svg viewBox="-2 -2 104 104"><path d={formeSvg(d.mood, hash(d.key))} fill={moodInk(d.mood, paper)} /></svg>{/if}
    </span>
  {/each}
</div>

<style>
  .grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
  span { aspect-ratio: 1; display: grid; place-items: center; font-weight: 600; color: var(--quiet); }
  .mine { box-shadow: 0 0 0 2px var(--ink); }
  svg { width: 82%; height: 82%; }
</style>
