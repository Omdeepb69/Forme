<script lang="ts">
  import { onMount } from 'svelte';
  import InkField from '../src/ui/InkField.svelte';
  import type { Stock } from '../src/lib/palette';
  let { stock }: { stock: Stock } = $props();

  const TEXT = ['Call the bank', 'Fix chapter four', 'Run'];
  const DONE = ['Nothing kept yet', 'One kept, two standing', 'Two kept, one standing', 'Everything you set is down in ink'];
  let track: HTMLElement, tall = $state(700), wide = $state(390), passed = $state(0), near = $state(false);
  let inked = $state([false, false, false]);
  /** Wide screens have room for lettering far larger than the app ever needs. */
  const size = $derived(wide < 860 || tall < 700 ? 0 : Math.max(48, Math.min(190, (tall - 260) / 4.1)));
  const kept = $derived(inked.filter(Boolean).length);
  const lines = $derived(TEXT.map((text, i) => ({ id: String(i), text, done: inked[i], dots: false, label: inked[i] ? `${text}. Done.` : `${text}. Drag across to ink it.` })));
  const time = $derived.by(() => {
    const m = Math.round((7 * 60 + passed * 15 * 60) / 10) * 10;
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  });

  onMount(() => {
    let queued = 0;
    const read = () => {
      queued = 0;
      const r = track.getBoundingClientRect(), far = r.height - innerHeight;
      passed = Math.round(Math.min(1, Math.max(0, -r.top / far)) * 120) / 120;
    };
    const ask = () => { queued ||= requestAnimationFrame(read); };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; io.disconnect(); } }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(track);
    read();
    return () => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(queued); io.disconnect(); };
  });
</script>

<section class="track" bind:this={track} id="day" aria-label="Try inking a line">
  <div class="pin" bind:clientHeight={tall} bind:clientWidth={wide}>
    {#if near}
      <InkField {lines} day={passed} dusk={Math.max(0, passed - 0.72) * 2.4} paper={stock.paper} ink={stock.ink} rising target={size} room={tall - (wide < 860 ? 300 : 210)}
        onink={(id) => (inked[Number(id)] = true)} ontap={(id) => (inked[Number(id)] = true)}>
        {#snippet header()}
          <div class="say">
            <h2 class="display">Set three lines. Their shadows grow until you’ve done them.</h2>
            <p class="time display" aria-hidden="true">{time}</p>
          </div>
        {/snippet}
        {#snippet footer()}
          <div class="row foot">
            <p class="aside" role="status">{kept ? DONE[kept] : 'Go on, drag across a line to ink it.'}</p>
            {#if kept}<button class="text" onclick={() => (inked = [false, false, false])}>Stand them up again</button>{/if}
          </div>
        {/snippet}
      </InkField>
    {/if}
  </div>
</section>

<style>
  .track { height: 230svh; }
  .pin { position: sticky; top: var(--bar); height: calc(100svh - var(--bar)); overflow: clip; --top: 0px; --edge: max(22px, calc((100vw - 1080px) / 2)); }
  .say { display: grid; grid-template-columns: 1fr auto; gap: 20px; align-items: start; margin-bottom: 26px; }
  h2 { font-size: clamp(1.375rem, 3.4vw, 2.5rem); max-width: 17em; }
  .time { min-width: 2.7em; text-align: right; font-size: clamp(1.375rem, 3.4vw, 2.5rem); font-variant-numeric: tabular-nums; }
  @media (max-width: 859px) and (min-height: 740px) { .pin :global(.lines) { gap: 56px; } }
  .foot { min-height: 64px; margin-top: auto; padding-bottom: calc(var(--bottom) + 10px); }
  .foot .text { flex: none; }
  @media (max-width: 400px) { .foot { font-size: .9375rem; gap: 10px; } .foot .aside { font-size: 1rem; } }
</style>
