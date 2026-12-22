<script lang="ts">
  import type { Mood } from '../src/lib/types';
  import { formeSvg } from '../src/lib/forme';
  import { moodWord } from '../src/lib/palette';
  let { mood = $bindable(), touched = $bindable(), seed, colour }: { mood: Mood; touched: boolean; seed: number; colour: string } = $props();
  let pad: HTMLDivElement, from: { x: number; y: number; m: Mood } | null = null;
  const clamp = (v: number) => Math.min(0.999, Math.max(0, v));
  const d = $derived(formeSvg(mood, seed));

  // Until someone takes hold of it, the shape wanders to show what it can do.
  $effect(() => {
    if (touched || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0, last = 0, t = 0;
    const step = (now: number) => {
      t += last ? Math.min(50, now - last) / 1000 : 0;
      last = now;
      mood = { x: 0.5 - 0.44 * Math.cos(t * 0.62), y: 0.46 + 0.38 * Math.sin(t * 0.41) };
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  });

  function down(e: PointerEvent) {
    pad.setPointerCapture(e.pointerId);
    touched = true;
    from = { x: e.clientX, y: e.clientY, m: { ...mood } };
  }
  function move(e: PointerEvent) {
    if (!from) return;
    const r = pad.getBoundingClientRect();
    mood = { x: clamp(from.m.x + (e.clientX - from.x) / (r.width * 0.8)), y: clamp(from.m.y + (e.clientY - from.y) / (r.height * 0.8)) };
  }
  function key(e: KeyboardEvent) {
    const by: Record<string, [number, number]> = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
    const v = by[e.key];
    if (!v) return;
    e.preventDefault();
    touched = true;
    mood = { x: clamp(mood.x + v[0]), y: clamp(mood.y + v[1]) };
  }
</script>

<div class="pad" bind:this={pad} role="slider" tabindex="0" aria-label="The shape of your day. Left is calm, right is charged, up is light, down is heavy"
  aria-valuemin="0" aria-valuemax="100" aria-valuenow={touched ? Math.round(mood.x * 100) : 50} aria-valuetext={touched ? moodWord(mood) : 'not set yet'}
  onkeydown={key} onpointerdown={down} onpointermove={move} onpointerup={() => (from = null)} onpointercancel={() => (from = null)}>
  <span class="n">light</span><span class="s">heavy</span><span class="w">calm</span><span class="e">charged</span>
  <svg viewBox="-4 -4 108 108" aria-hidden="true" style:transform="translateY({(mood.y - 0.5) * 9}%)"><path {d} fill={colour} /></svg>
</div>

<style>
  .pad { position: relative; width: min(100%, 52svh); aspect-ratio: 1; margin: 0 auto; touch-action: none; display: grid; place-items: center; cursor: grab; }
  .pad:active { cursor: grabbing; }
  svg { width: 78%; height: 78%; overflow: visible; }
  span { position: absolute; font: italic 400 1.0625rem/1 "Forme Text", serif; color: var(--quiet); }
  .n { top: 0; } .s { bottom: 0; }
  .w { left: 0; top: 50%; transform: translate(-30%, -50%) rotate(-90deg); }
  .e { right: 0; top: 50%; transform: translate(36%, -50%) rotate(90deg); }
</style>
