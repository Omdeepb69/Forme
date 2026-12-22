<script lang="ts">
  import type { Mood } from '../lib/types';
  import { formeSvg } from '../lib/forme';
  import { buzz } from '../lib/native';
  let { mood, seed, colour, change }: { mood: Mood; seed: number; colour: string; change: (m: Mood) => void } = $props();
  const d = $derived(formeSvg(mood, seed));
  let from: { x: number; y: number; m: Mood } | null = null, cell = '';
  const clamp = (v: number) => Math.min(0.999, Math.max(0, v));
  function set(m: Mood) {
    const c = `${Math.floor(m.x * 5)}${Math.floor(m.y * 5)}`;
    if (c !== cell) { cell = c; buzz.light(); }
    change(m);
  }
  function key(e: KeyboardEvent) {
    const k: Record<string, [number, number]> = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
    const v = k[e.key];
    if (!v) return;
    e.preventDefault();
    set({ x: clamp(mood.x + v[0]), y: clamp(mood.y + v[1]) });
  }
</script>

<div class="pad" role="slider" tabindex="0" aria-label="Mood. Left is calm, right is charged, up is light, down is heavy" aria-valuenow={Math.round(mood.x * 100)} aria-valuetext="{Math.round(mood.x * 100)} percent charged, {Math.round(mood.y * 100)} percent heavy" onkeydown={key}
  onpointerdown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY, m: { ...mood } }; }}
  onpointermove={(e) => { if (!from) return; const r = e.currentTarget.getBoundingClientRect(); set({ x: clamp(from.m.x + (e.clientX - from.x) / (r.width * 0.8)), y: clamp(from.m.y + (e.clientY - from.y) / (r.height * 0.8)) }); }}
  onpointerup={() => (from = null)} onpointercancel={() => (from = null)}>
  <span class="n">light</span><span class="s">heavy</span><span class="w">calm</span><span class="e">charged</span>
  <svg viewBox="-4 -4 108 108" aria-hidden="true" style:transform="translateY({(mood.y - 0.5) * 9}%)"><path {d} fill={colour} /></svg>
</div>

<style>
  .pad { position: relative; width: 100%; aspect-ratio: 1; margin-top: 18px; touch-action: none; display: grid; place-items: center; cursor: grab; }
  svg { width: 74%; height: 74%; overflow: visible; }
  span { position: absolute; font: italic 400 1.0625rem/1 "Forme Text"; color: var(--quiet); }
  .n { top: 2px; } .s { bottom: 0; } .w { left: -2px; top: 50%; rotate: -90deg; } .e { right: -14px; top: 50%; rotate: 90deg; }
</style>
