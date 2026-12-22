<script lang="ts">
  import type { Day } from '../lib/types';
  import { drawPrint, loadImage, RATIO } from '../lib/print';
  import { getPhoto, store } from '../lib/store.svelte';
  let { day, detail = true, signed = true }: { day: Day; detail?: boolean; signed?: boolean } = $props();
  let width = $state(0), canvas: HTMLCanvasElement;
  const photoId = $derived(day.notes.find((n) => n.photo)?.photo ?? null);
  const stamp = $derived(JSON.stringify([day.headline, day.mood, day.no, day.lines.map((l) => [l.text, l.state])]));
  $effect(() => {
    void stamp;
    const w = width, id = photoId;
    if (!w) return;
    let live = true;
    const paint = (photo: HTMLImageElement | null) => {
      if (!live) return;
      const k = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(w * RATIO * k);
      const c = canvas.getContext('2d')!;
      c.scale(k, k);
      drawPrint(c, w, day, { photo, detail, signature: signed ? store.db.settings.signature : [] });
    };
    if (id) void getPhoto(id).then((u) => (u ? loadImage(u) : null)).then(paint);
    else paint(null);
    return () => { live = false; };
  });
</script>

<div bind:clientWidth={width} style:aspect-ratio="1 / {RATIO}"><canvas bind:this={canvas} role="img" aria-label="Printed page: {day.headline || day.key}"></canvas></div>

<style>
  div { width: 100%; }
  canvas { width: 100%; height: 100%; display: block; }
</style>
