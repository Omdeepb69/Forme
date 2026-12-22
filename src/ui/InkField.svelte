<script lang="ts" module>
  export interface FieldLine { id: string; text: string; done: boolean; dots: boolean; label: string }
</script>
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';
  import { Relief, type Block } from '../lib/relief';
  import { typeset } from '../lib/typeset';
  import { buzz } from '../lib/native';
  import { roll, thunk } from '../lib/sound';

  let { lines, target = 0, room = 0, day, dusk = 0, paper, ink, onink, ontap, header, under, footer, rising = false }: {
    lines: FieldLine[]; target?: number; room?: number; day: number; dusk?: number; paper: string; ink: string;
    onink: (id: string) => void; ontap?: (id: string) => void; header?: Snippet; under?: Snippet<[string]>; footer?: Snippet; rising?: boolean;
  } = $props();

  let host: HTMLElement, canvas: HTMLCanvasElement;
  let relief: Relief | null = null;
  let flat = $state(false);
  let width = $state(0);
  /** With no fixed target, the largest size whose lines still fit the room is used. */
  const settings = $derived.by(() => {
    if (!width) return [];
    const at = (t: number) => lines.map((l) => typeset(l.text, width, t, t * 1.75, 5));
    if (target) return at(target);
    const space = Math.max(300, room);
    for (const t of [124, 110, 98, 87, 77, 68, 60, 53]) {
      const s = at(t);
      if (s.reduce((n, x) => n + x.height + 58, 0) <= space) return s;
    }
    return at(47);
  });
  const level: Record<string, number> = {};
  const goal: Record<string, number> = {};
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0, rose = 0;

  function measure() {
    if (!relief || !host) return;
    const box = host.getBoundingClientRect();
    const blocks: Block[] = [];
    host.querySelectorAll<HTMLElement>('[data-line]').forEach((el, i) => {
      const r = el.getBoundingClientRect(), l = lines[i], s = settings[i];
      if (!l || !s) return;
      level[l.id] ??= l.done ? 1 : 0;
      blocks.push({ id: l.id, setting: s, x: r.left - box.left, y: r.top - box.top, w: r.width, h: s.height, ink: level[l.id], dots: l.dots });
    });
    relief.layout(box.width, box.height, blocks);
  }
  function animate() {
    frame = 0;
    if (!relief) return;
    let moving = false;
    for (const b of relief.blocks) {
      const g = goal[b.id];
      if (g === undefined) continue;
      const d = g - level[b.id];
      if (Math.abs(d) < 0.004 || still) level[b.id] = g;
      else { level[b.id] += d * 0.16; moving = true; }
      b.ink = level[b.id];
    }
    if (relief.rise < 1) { rose ||= performance.now(); relief.rise = 1 - Math.pow(1 - Math.min(1, (performance.now() - rose) / 1100), 3); moving = true; }
    relief.draw();
    if (moving) frame = requestAnimationFrame(animate);
  }
  const wake = () => { frame ||= requestAnimationFrame(animate); };

  onMount(() => {
    try { relief = new Relief(canvas); } catch { relief = null; }
    if (!relief?.works) { relief = null; flat = true; }
    if (relief && rising && !still) relief.rise = 0;
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    void document.fonts.ready.then(() => { measure(); wake(); });
    return () => { ro.disconnect(); cancelAnimationFrame(frame); roll(0); relief?.destroy(); relief = null; };
  });
  $effect(() => {
    if (!relief) return;
    relief.paper = paper;
    relief.ink = ink;
    relief.day = day;
    relief.dusk = dusk;
    relief.request();
  });
  $effect(() => {
    void settings;
    for (const l of lines) goal[l.id] = l.done ? 1 : 0;
    queueMicrotask(() => { measure(); wake(); });
  });

  let hold: { id: string; x: number; y: number; at: number; rolling: boolean; last: number; notch: number; el: HTMLElement } | null = null;
  function down(e: PointerEvent, l: FieldLine) {
    hold = { id: l.id, x: e.clientX, y: e.clientY, at: performance.now(), rolling: false, last: e.clientX, notch: 0, el: e.currentTarget as HTMLElement };
  }
  function move(e: PointerEvent, l: FieldLine) {
    if (!hold || hold.id !== l.id || l.done) return;
    const dx = e.clientX - hold.x, dy = e.clientY - hold.y;
    if (!hold.rolling) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)) return;
      hold.rolling = true;
      hold.el.setPointerCapture(e.pointerId);
    }
    const r = hold.el.getBoundingClientRect(), far = Math.abs(dx);
    const p = Math.min(1, dx > 0 ? Math.min((e.clientX - r.left) / r.width + 0.05, far / (r.width * 0.6)) : far / (r.width * 0.74));
    level[l.id] = goal[l.id] = Math.max(goal[l.id] ?? 0, p);
    const b = relief?.blocks.find((k) => k.id === l.id);
    if (b) b.ink = level[l.id];
    relief?.request();
    const speed = Math.min(1, Math.abs(e.clientX - hold.last) / 26);
    hold.last = e.clientX;
    roll(0.25 + speed);
    const n = Math.floor(goal[l.id] * 14);
    if (n > hold.notch) { hold.notch = n; buzz.light(); }
    if (goal[l.id] >= 0.97) finish(l);
  }
  function finish(l: FieldLine) {
    hold = null;
    goal[l.id] = 1;
    wake();
    roll(0);
    thunk();
    buzz.heavy();
    onink(l.id);
  }
  function up(l: FieldLine, e?: PointerEvent) {
    if (e) move(e, l);
    const h = hold;
    hold = null;
    roll(0);
    if (!h) return;
    if (h.rolling) {
      if ((goal[l.id] ?? 0) > 0.62) finish(l);
      else { goal[l.id] = 0; wake(); }
    }
  }
  let suppress = false;
</script>

<div class="field" class:flat bind:this={host}>
  <canvas bind:this={canvas} aria-hidden="true"></canvas>
  <div class="inner">
    {@render header?.()}
    <div class="lines" bind:clientWidth={width}>
      {#each lines as l, i (l.id)}
        <div class="line">
          <button data-line style:height={(settings[i]?.height ?? 80) + 'px'} aria-label={l.label}
            onpointerdown={(e) => { suppress = false; down(e, l); }} onpointermove={(e) => { move(e, l); if (hold?.rolling || (!hold && l.done)) suppress = true; }}
            onpointerup={(e) => up(l, e)} onpointercancel={() => up(l)}
            onclick={() => { if (suppress) { suppress = false; return; } ontap?.(l.id); }}>
            {#if flat && settings[i]}{#each settings[i].rows as r, k}<span class:done={l.done} style="font-size:{r.size}px;font-stretch:{r.stretch}%;top:{settings[i].baselines[k] - r.size}px">{r.text}</span>{/each}{/if}
          </button>
          {@render under?.(l.id)}
        </div>
      {/each}
    </div>
    {@render footer?.()}
  </div>
</div>

<style>
  .field { position: relative; min-height: 100%; display: flex; flex-direction: column; }
  canvas { position: absolute; top: 0; left: 0; pointer-events: none; }
  .inner { position: relative; flex: 1; display: flex; flex-direction: column; padding: calc(var(--top) + 18px) var(--edge) 0; }
  .lines { display: flex; flex-direction: column; gap: 30px; }
  button { display: block; position: relative; width: 100%; touch-action: pan-y; }
  span { position: absolute; left: 0; white-space: pre; line-height: 1; font-family: "Forme Display"; opacity: .42; }
  .done { opacity: 1; }
</style>
