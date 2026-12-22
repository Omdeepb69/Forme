<script lang="ts">
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { clock, nowMs, save, store } from '../lib/store.svelte';
  import { stockFor } from '../lib/palette';
  import { todayTheme } from '../lib/ui.svelte';
  import { askToNotify, buzz, isNative, onBack, replan } from '../lib/native';
  import InkField from '../ui/InkField.svelte';
  import SignPad from '../ui/SignPad.svelte';
  import Blank from '../ui/Blank.svelte';

  let at = $state(0), done = $state(false), reminded = $state(false);
  const s = store.db.settings, stock = $derived(stockFor(clock.today));
  const name = $derived(s.name.trim());
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const enter = { y: still ? 0 : 18, duration: 460, easing: cubicOut };
  $effect(() => { if (at > 0) return onBack(() => (at -= 1)); });
  function begin() {
    s.name = name;
    s.wake ||= '07:00';
    s.evening ||= '21:30';
    s.onboardedAt = nowMs();
    save();
    replan();
  }
</script>

<div class="screen stock" style={todayTheme()}>
  {#key at}
    <div class="hold" in:fly={enter}>
      {#if at === 0}
        <div class="page">
          <p class="aside lead">This is a book with one page for every day you live. You set the page in the morning and print it at night.</p>
          <div class="mid">
            <label class="display ask" for="name">Whose book is it?</label>
            <input id="name" class="prose name" bind:value={s.name} maxlength="24" placeholder="Your name" autocomplete="given-name" enterkeyhint="next" onkeydown={(e) => { if (e.key === 'Enter' && name) { e.currentTarget.blur(); at = 1; } }} />
          </div>
          <button class="press" disabled={!name} onclick={() => (at = 1)}>That’s me</button>
        </div>
      {:else if at === 1}
        <InkField lines={[{ id: 'name', text: name, done, dots: false, label: `${name}. Drag across to ink it.` }]} target={96} day={0.55} paper={stock.paper} ink={stock.ink} rising onink={() => (done = true)} ontap={() => (done = true)}>
          {#snippet header()}<div class="space"><p class="aside lead">{done ? 'That’s how you finish something here.' : 'What you haven’t done yet stands up off the page. Its shadow grows as the day goes by.'}</p></div>{/snippet}
          {#snippet footer()}<div class="base">
            {#if done}<p class="aside arrive">Inked, flat, permanent. The shadow is gone.</p><button class="press arrive" onclick={() => (at = 2)}>Go on</button>
            {:else}<p class="display ask">Drag your finger across your name.</p>{/if}
          </div>{/snippet}
        </InkField>
      {:else if at === 2}
        <div class="page">
          <p class="display ask">Sign here, once.</p>
          <p class="aside lead">Each morning you’ll hold your thumb down and this will sign the day’s page. It’s a promise to one person.</p>
          <div class="mid"><SignPad bind:strokes={s.signature} /></div>
          <button class="press" disabled={!s.signature.length} onclick={() => { buzz.medium(); save(); at = 3; }}>That’s my hand</button>
        </div>
      {:else}
        <div class="page">
          <p class="display ask">When does your day open and close?</p>
          <p class="hours">I’m usually up by <Blank type="time" label="Morning" hint="07:00" bind:value={s.wake} />, and I’d like to print the page around <Blank type="time" label="Evening" hint="21:30" bind:value={s.evening} />.</p>
          <div class="mid low">
            {#if isNative}
              {#if reminded}<p class="aside">{s.notify ? 'Forme will tap you on the shoulder, using your own words.' : 'No reminders, then. You can turn them on later in Settings.'}</p>
              {:else}<p class="aside">Forme can remind you at those two times, and quote your own lines back at the hours you choose. That’s all it will ever send.</p><button class="press line" onclick={async () => { await askToNotify(); reminded = true; }}>Remind me</button>{/if}
            {/if}
          </div>
          <button class="press" onclick={begin}>Open the book</button>
          <p class="small quiet private">Everything stays on this phone. No account, nothing sent anywhere.</p>
        </div>
      {/if}
    </div>
  {/key}
</div>

<style>
  .hold { min-height: 100%; height: 100%; }
  .page { min-height: 100%; padding: calc(var(--top) + 48px) var(--edge) calc(24px + var(--bottom)); display: flex; flex-direction: column; }
  .lead { font-size: 1.375rem; line-height: 1.32; max-width: 27ch; margin-top: 10px; }
  .ask { font-size: 2.625rem; display: block; }
  .mid { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 14px; padding: 28px 0; }
  .low { justify-content: flex-end; }
  .name { width: 100%; font-size: 1.75rem; border-bottom: 2.5px solid var(--ink); padding: 8px 0; }
  .space { padding: 36px 0 44px; min-height: 168px; }
  .base { margin-top: auto; padding: 60px 0 calc(24px + var(--bottom)); display: grid; gap: 18px; min-height: 200px; align-content: end; }
  .base .aside { font-size: 1.25rem; }
  .hours { font: 400 1.5rem/1.75 "Forme Text"; padding-top: 26px; }
  .private { text-align: center; padding-top: 14px; }
</style>
