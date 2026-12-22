<script lang="ts">
  import { onMount } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { clock, store } from './lib/store.svelte';
  import { toast, todayTheme, ui, type Tab } from './lib/ui.svelte';
  import { replan, setBars, wire } from './lib/native';
  import { mix, stockFor } from './lib/palette';
  import { atTime } from './lib/dates';
  import Onboarding from './screens/Onboarding.svelte';
  import Today from './screens/Today.svelte';
  import Compose from './screens/Compose.svelte';
  import Begin from './screens/Begin.svelte';
  import Evening from './screens/Evening.svelte';
  import Pages from './screens/Pages.svelte';
  import PageView from './screens/PageView.svelte';
  import WeekView from './screens/WeekView.svelte';
  import Ambitions from './screens/Ambitions.svelte';
  import GoalView from './screens/GoalView.svelte';
  import Colophon from './screens/Colophon.svelte';

  const tabs: [Tab, string][] = [['today', 'Today'], ['pages', 'Pages'], ['ambitions', 'Ambitions']];
  const begun = $derived(!!store.db.settings.onboardedAt);
  const sunk = $derived(ui.tab === 'today' && (!!store.db.days[clock.today]?.printedAt || clock.now >= atTime(clock.today, store.db.settings.evening)));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const up = { y: still ? 0 : 60, duration: 420, easing: cubicOut };

  onMount(() => {
    wire(replan);
    replan();
    if (store.recovered) toast('Your latest save was damaged, so Forme opened the one before it.');
  });
  $effect(() => {
    const s = stockFor(clock.today);
    document.documentElement.style.setProperty('--paper', s.paper);
    document.documentElement.style.setProperty('--ink', s.ink);
  });
  $effect(() => {
    const dark = ui.colophon || ui.flow?.kind === 'evening' || (!ui.flow && !ui.page && !ui.week && !ui.goal && ui.tab === 'today' && !!store.db.days[clock.today]?.printedAt);
    const s = stockFor(ui.page ?? ui.week ?? (ui.flow?.kind === 'evening' ? ui.flow.key : clock.today));
    const night = mix(s.ink, '#000000', 0.38), covered = !!(ui.flow || ui.page || ui.week || ui.goal || ui.colophon);
    void setBars({ night: dark, top: dark ? night : s.paper, bottom: dark || (sunk && !covered && begun) ? night : s.paper });
  });
  $effect(() => { if (ui.flow) ui.toast = null; });
  $effect(() => { if (store.saveFailed) toast('Forme could not save. Check that the phone has free space.'); });
</script>

{#if !begun}
  <Onboarding />
{:else}
  <div class="stock shell" style={todayTheme()} inert={!!(ui.flow || ui.page || ui.week || ui.goal || ui.colophon)}>
    {#key ui.tab}
      <main in:fade={{ duration: 160 }}>
        {#if ui.tab === 'today'}<Today />{:else if ui.tab === 'pages'}<Pages />{:else}<Ambitions />{/if}
      </main>
    {/key}
    <nav aria-label="Main" class={{ dark: sunk, night: sunk }}>
      {#each tabs as [id, name]}
        <button aria-current={ui.tab === id ? 'page' : undefined} onclick={() => { if (ui.tab === id) document.querySelector('main .screen')?.scrollTo({ top: 0, behavior: 'smooth' }); ui.tab = id; }}>{name}</button>
      {/each}
    </nav>
  </div>
  {#if ui.goal}<div class="layer" transition:fly={up}>{#key ui.goal}<GoalView id={ui.goal} />{/key}</div>{/if}
  {#if ui.week}<div class="layer" transition:fly={up}><WeekView wk={ui.week} /></div>{/if}
  {#if ui.page}<div class="layer" transition:fade={{ duration: 200 }}><PageView key={ui.page} /></div>{/if}
  {#if ui.colophon}<div class="layer" transition:fly={up}><Colophon /></div>{/if}
  {#if ui.flow}
    <div class="layer" in:fade={{ duration: 180 }} out:fade={{ duration: ui.rising ? 60 : 260 }}>
      {#if ui.flow.kind === 'compose'}<Compose />{:else if ui.flow.kind === 'begin'}<Begin id={ui.flow.line} />{:else}<Evening key={ui.flow.key} />{/if}
    </div>
  {/if}
{/if}

{#if ui.toast}
  <div class="toast stock dark" style={todayTheme()} role="status" transition:fly={{ y: still ? 0 : -20, duration: 240 }}>
    <p>{ui.toast.text}</p>
    {#if ui.toast.undo}<button class="text" onclick={() => { ui.toast?.undo?.(); ui.toast = null; }}>Undo</button>{/if}
  </div>
{/if}

<style>
  .shell, main { position: absolute; inset: 0; }
  .layer { position: absolute; inset: 0; z-index: 10; }
  nav { position: absolute; inset: auto 0 0; z-index: 5; display: flex; justify-content: space-between; padding: 26px var(--edge) calc(8px + var(--bottom)); background: linear-gradient(transparent, var(--paper) 34%); pointer-events: none; }
  nav.night { background: linear-gradient(transparent, var(--night) 40%); }
  nav.night button { color: color-mix(in oklab, var(--paper) 66%, var(--night)); }
  nav.night button[aria-current] { color: var(--paper); box-shadow: inset 0 -3px 0 var(--paper); }
  nav button { pointer-events: auto; min-height: 48px; padding: 0 4px; font: 800 1.25rem/1 "Forme Display"; font-stretch: 72%; color: color-mix(in oklab, var(--ink) 62%, var(--paper)); transition: color 160ms; }
  nav button[aria-current] { color: var(--ink); box-shadow: inset 0 -3px 0 var(--ink); }
  .toast { position: fixed; inset: calc(var(--top) + 8px) 14px auto; z-index: 60; display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 8px 18px; min-height: 56px; }
</style>
