<script lang="ts">
  import { typeset } from '../lib/typeset';
  let { text, target = 64, max = undefined, rows = 5, faint = false }: { text: string; target?: number; max?: number; rows?: number; faint?: boolean } = $props();
  let width = $state(0);
  const s = $derived(width ? typeset(text, width, target, max ?? target * 1.9, rows) : null);
</script>

<div class="set" class:faint bind:clientWidth={width} style:height={s ? s.height + 'px' : undefined}>
  {#if s}
    {#each s.rows as r, i}
      <span style="font-size:{r.size}px;font-stretch:{r.stretch}%;top:{s.baselines[i] - r.size}px">{r.text}</span>{' '}
    {/each}
  {/if}
</div>

<style>
  .set { position: relative; width: 100%; font-family: "Forme Display", serif; }
  span { position: absolute; left: 0; white-space: pre; line-height: 1; transform: translateY(var(--drop, 0)); }
  .faint { opacity: .4; }
</style>
