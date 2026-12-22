<script lang="ts">
  import { onMount } from 'svelte';
  import { clock, nowMs, save, store } from '../lib/store.svelte';
  import { stockFor, mix } from '../lib/palette';
  import { theme, toast, ui } from '../lib/ui.svelte';
  import { buzz, cancelRing, onBack, replan, ringAt } from '../lib/native';
  import { thunk } from '../lib/sound';
  import { Relief } from '../lib/relief';
  import { typeset } from '../lib/typeset';

  let { id }: { id: string } = $props();
  const FIVE = 300;
  const key = clock.today;
  const line = store.db.days[key].lines.find((l) => l.id === id)!;
  let now = $state(nowMs()), canvas: HTMLCanvasElement, width = $state(0), tall = $state(0);
  let rang = $state(false);
  const spent = $derived(Math.max(0, (now - (line.beganAt ?? now)) / 1000));
  const stock = stockFor(key);
  const over = $derived(spent >= FIVE);
  const shown = $derived(over ? spent : FIVE - spent);
  const text = $derived(`${Math.floor(shown / 60)}:${String(Math.floor(shown % 60)).padStart(2, '0')}`);
  let relief: Relief | null = null;

  onMount(() => {
    if (!line.beganAt || nowMs() - line.beganAt > 6 * 3600e3) line.beganAt = nowMs();
    save();
    if (nowMs() - line.beganAt < FIVE * 1000) ringAt(line.beganAt + FIVE * 1000, line.text);
    else rang = true;
    try { relief = new Relief(canvas); if (!relief.works) relief = null; } catch { relief = null; }
    const timer = setInterval(() => { now = nowMs(); }, 250);
    const off = onBack(pause);
    return () => { clearInterval(timer); off(); relief?.destroy(); };
  });
  $effect(() => {
    if (!width || !relief) return;
    const s = typeset(line.text, width - 44, 92, 170, 5);
    relief.paper = mix(stock.paper, stock.ink, 0.12);
    relief.ink = stock.ink;
    relief.day = 0.62;
    relief.dusk = 0.85;
    relief.layout(width, Math.max(tall, s.height + 420), [{ id, setting: s, x: 22, y: 104, w: width - 44, h: s.height, ink: 0, dots: false }]);
  });
  $effect(() => {
    const p = Math.min(1, spent / FIVE);
    if (relief?.blocks[0]) { relief.blocks[0].ink = p; relief.request(); }
    if (over && !rang) { rang = true; buzz.done(); thunk(); }
  });
  function log() { line.worked += Math.round(spent); line.beganAt = null; cancelRing(); }
  function pause() { log(); save(); ui.flow = null; if (line.worked > 20) toast('You started. That was the hard part.'); }
  function finish(state: 'inked' | 'partial') {
    log();
    line.state = state;
    line.doneAt = nowMs();
    save();
    replan();
    buzz.heavy();
    thunk();
    ui.flow = null;
  }
</script>

<div class="screen stock" style="{theme(key)};--paper:{mix(stock.paper, stock.ink, 0.12)}">
  <div class="page" bind:clientWidth={width} bind:clientHeight={tall}>
    <canvas bind:this={canvas} aria-hidden="true"></canvas>
    <p class="clock" role="timer" aria-label={over ? 'Time spent' : 'Time left'}>{text}</p>
    <h1 class="hidden">{line.text}</h1>
    <div class="foot">
      {#if over}
        <p class="aside arrive">That’s five minutes. Starting was the hard part, and you’ve done it. Stay as long as you like.</p>
        <button class="press" onclick={() => finish('inked')}>It’s finished</button>
        <div class="acts"><button class="text" onclick={() => finish('partial')}>Stop here, and count it</button><button class="text" onclick={pause}>Come back later</button></div>
      {:else}
        <p class="aside">{line.least ? `Only this much: ${line.least}.` : 'Only five minutes. You can stop when the word is full.'} Put the phone face down if it helps.</p>
        <div class="acts"><button class="text" onclick={() => finish('inked')}>It’s finished already</button><button class="text" onclick={pause}>Stop</button></div>
      {/if}
    </div>
  </div>
</div>

<style>
  .page { position: relative; min-height: 100%; display: flex; flex-direction: column; padding-top: calc(var(--top) + 26px); }
  .clock { padding: 0 var(--edge) 6px; font: 600 1.5rem/1 "Forme UI"; font-variant-numeric: tabular-nums; }
  canvas { position: absolute; top: 0; left: 0; }
  .clock, .foot { position: relative; }
  .hidden { position: absolute; opacity: 0; pointer-events: none; }
  .foot { margin-top: auto; padding: 24px var(--edge) calc(24px + var(--bottom)); display: grid; gap: 16px; }
  .foot .aside { max-width: 32ch; font-size: 1.25rem; }
  .acts { display: flex; justify-content: space-between; gap: 16px; }
</style>
