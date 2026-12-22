<script lang="ts">
  import { clock, goalPages, store } from '../lib/store.svelte';
  import { ui } from '../lib/ui.svelte';
  import { mix, stockFor } from '../lib/palette';
  import { shortDate } from '../lib/dates';
  import SetType from '../ui/SetType.svelte';
  const s = $derived(stockFor(clock.today));
  const live = $derived(store.db.goals.filter((g) => !g.finishedAt)), done = $derived(store.db.goals.filter((g) => g.finishedAt));
</script>

<div class="screen">
  <div class="page">
    {#if !store.db.goals.length}
      <h1 class="display">What are all these days for?</h1>
      <p class="aside">Name something that will take months. Its title starts out nearly invisible, and every line you keep for it presses in a little more ink.</p>
    {:else}
      <p class="aside top">Each kept line prints these a little darker.</p>
    {/if}
    <ul>
      {#each live as g (g.id)}
        {@const n = goalPages(g).length}
        <li><button aria-label="{g.title}, {n} of {g.target} pages" onclick={() => (ui.goal = g.id)}>
          <span class="title" style:color={mix(s.paper, s.ink, 0.17 + 0.83 * Math.min(1, n / g.target))}><SetType text={g.title} target={92} /></span>
          <span class="row small"><span>{n} of {g.target} pages</span><span>{g.by ? `by ${shortDate(g.by)}` : ''}</span></span>
        </button></li>
      {/each}
    </ul>
    {#if live.length < 4}<button class={['press', live.length && 'line']} onclick={() => (ui.goal = 'new')}>{live.length ? 'Name another' : 'Name an ambition'}</button>{:else}<p class="aside">Four is as many as one person can carry. Finish one, or let one go, to make room.</p>{/if}
    {#if done.length}<h2 class="small did">Finished</h2><ul class="done">{#each done as g (g.id)}<li><button class="display" onclick={() => (ui.goal = g.id)}>{g.title}</button></li>{/each}</ul>{/if}
  </div>
</div>

<style>
  .page { min-height: 100%; padding: calc(var(--top) + 24px) var(--edge) calc(110px + var(--bottom)); display: flex; flex-direction: column; gap: 22px; }
  h1 { font-size: 3.25rem; padding-top: 30px; }
  .aside { font-size: 1.25rem; max-width: 30ch; }
  ul { display: grid; gap: 38px; } li button { display: block; width: 100%; }
  .title { display: block; }
  .row { font-weight: 600; padding-top: 6px; }
  .press { margin-top: auto; }
  .did { font-weight: 600; padding-top: 24px; } .done { gap: 14px; } .done button { font-size: 1.75rem; }
</style>
