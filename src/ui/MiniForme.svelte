<script lang="ts">
  import type { Day } from '../lib/types';
  import { drawForme } from '../lib/print';
  let { day, size }: { day: Day; size: number } = $props();
  let canvas: HTMLCanvasElement;
  $effect(() => {
    const k = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = canvas.height = Math.round(size * k);
    const c = canvas.getContext('2d')!;
    c.scale(k, k);
    drawForme(c, day, size / 2, size / 2, size * 0.46);
  });
</script>
<canvas bind:this={canvas} style:width="{size}px" style:height="{size}px" aria-hidden="true"></canvas>
<style>canvas { display: block; }</style>
