<script lang="ts">
  let { strokes = $bindable() }: { strokes: number[][] } = $props();
  let live = $state<number[] | null>(null), w = $state(1);
  const path = (s: number[]) => 'M' + Array.from({ length: s.length / 2 }, (_, i) => `${s[i * 2] * 200} ${s[i * 2 + 1] * 200}`).join('L');
  const point = (e: PointerEvent, el: HTMLElement) => { const r = el.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / w)), Math.min(0.5, Math.max(0, (e.clientY - r.top) / w))].map((v) => Math.round(v * 1000) / 1000); };
  function end() { if (live && live.length >= 6) strokes = [...strokes, live]; live = null; }
</script>

<div class="pad" bind:clientWidth={w} role="img" aria-label="Signature area"
  onpointerdown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); live = point(e, e.currentTarget); }}
  onpointermove={(e) => { if (!live) return; const p = point(e, e.currentTarget), n = live.length; if (Math.hypot(p[0] - live[n - 2], p[1] - live[n - 1]) > 0.006) live.push(...p); }}
  onpointerup={end} onpointercancel={end}>
  <svg viewBox="0 0 200 100" aria-hidden="true">{#each strokes as s}<path d={path(s)} />{/each}{#if live}<path d={path(live)} />{/if}</svg>
</div>
<button class="text" disabled={!strokes.length} style:opacity={strokes.length ? 1 : 0} onclick={() => (strokes = [])}>Try again</button>

<style>
  .pad { width: 100%; aspect-ratio: 2; border-bottom: 2.5px solid currentColor; touch-action: none; }
  svg { width: 100%; height: 100%; overflow: visible; }
  path { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
</style>
