<script lang="ts">
  import type { Snippet } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { onBack } from '../lib/native';
  let { close, label, children }: { close: () => void; label: string; children: Snippet } = $props();
  $effect(() => onBack(close));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const drawer = (t: number) => 1 - Math.pow(1 - t, 4);
  let start = 0, drag = $state(0), held = false;
  let panel: HTMLElement;
  $effect(() => { const before = document.activeElement as HTMLElement | null; panel.focus(); return () => before?.focus?.({ preventScroll: true }); });
</script>

<div class="scrim" transition:fade={{ duration: 220 }} onclick={close} role="presentation"></div>
<div class="panel dark" role="dialog" aria-modal="true" aria-label={label} tabindex="-1" bind:this={panel} transition:fly={{ y: still ? 0 : 500, opacity: still ? 0 : 1, duration: 380, easing: drawer }} style:translate="0 {drag}px">
  <button class="grip" aria-label="Close" onclick={close}
    onpointerdown={(e) => { held = true; start = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
    onpointermove={(e) => { if (held) drag = Math.max(0, e.clientY - start); }}
    onpointerup={() => { held = false; if (drag > 90) close(); else drag = 0; }}
    onpointercancel={() => { held = false; drag = 0; }}><i></i></button>
  <div class="body">{@render children()}</div>
</div>

<style>
  .scrim { position: fixed; inset: 0; z-index: 40; background: color-mix(in oklab, var(--night) 55%, transparent); }
  .panel { position: fixed; inset: auto 0 0; z-index: 41; max-height: calc(100% - var(--top) - 24px); display: flex; flex-direction: column; outline: none; }
  .grip { display: grid; place-items: center; height: 34px; width: 100%; touch-action: none; flex: none; }
  .grip i { width: 44px; height: 3px; background: var(--faint); }
  .body { overflow: hidden auto; padding: 6px var(--edge) calc(22px + var(--bottom)); scrollbar-width: none; }
</style>
