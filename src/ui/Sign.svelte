<script lang="ts">
  import { store } from '../lib/store.svelte';
  import { buzz } from '../lib/native';
  import { roll } from '../lib/sound';
  let { done }: { done: () => void } = $props();
  const strokes = store.db.settings.signature;
  const HOLD = 1300;
  let t = $state(0), held = false, raf = 0, last = 0, notch = 0, finished = false;
  const paths = strokes.map((s) => 'M' + Array.from({ length: s.length / 2 }, (_, i) => `${(s[i * 2] * 200).toFixed(1)} ${(s[i * 2 + 1] * 200).toFixed(1)}`).join('L'));
  const sizes = strokes.map((s) => { let n = 1; for (let i = 2; i < s.length; i += 2) n += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]) * 200; return n; });
  const total = sizes.reduce((a, b) => a + b, 0) || 1;
  const drawn = (i: number) => { const before = sizes.slice(0, i).reduce((a, b) => a + b, 0); return Math.min(1, Math.max(0, (t * total - before) / sizes[i])); };
  function step(now: number) {
    const dt = Math.min(40, now - last);
    last = now;
    t = Math.min(1, Math.max(0, t + (held ? dt / HOLD : -dt / 320)));
    if (held && Math.floor(t * 9) > notch) { notch = Math.floor(t * 9); buzz.light(); }
    roll(held ? 0.16 : 0);
    if (t >= 1 && !finished) { finished = true; roll(0); done(); return; }
    if (held || t > 0) raf = requestAnimationFrame(step);
    else raf = 0;
  }
  function press() { held = true; notch = 0; last = performance.now(); raf ||= requestAnimationFrame(step); }
  const release = () => { held = false; };
  $effect(() => () => { cancelAnimationFrame(raf); roll(0); });
</script>

<button class="sign" aria-label="Hold to sign the page" onpointerdown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); press(); }} onpointerup={release} onpointercancel={release} oncontextmenu={(e) => e.preventDefault()}
  onkeydown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !held) { e.preventDefault(); press(); } }} onkeyup={release}>
  <i style:transform="scaleX({t})"></i>
  <svg viewBox="-6 -6 212 112" aria-hidden="true">{#each paths as d, i}<path {d} pathLength="1" stroke-dasharray="1.01" stroke-dashoffset={1.01 * (1 - drawn(i))} />{/each}</svg>
  <span style:opacity={1 - Math.min(1, t * 5)}>Hold to sign</span>
</button>

<style>
  .sign { position: relative; display: grid; place-items: center; width: 100%; height: 116px; background: var(--ink); color: var(--paper); overflow: hidden; touch-action: none; font: 800 1.375rem/1 "Forme Display"; font-stretch: 82%; }
  i { position: absolute; inset: auto 0 0; height: 5px; background: currentColor; transform-origin: left; }
  svg { position: absolute; inset: 8px; width: calc(100% - 16px); height: calc(100% - 16px); }
  path { fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
</style>
