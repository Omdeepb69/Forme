<script lang="ts">
  import { untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import { clock, goalPages, nowMs, save, store, uid } from '../lib/store.svelte';
  import type { Goal } from '../lib/types';
  import { longDate, shortDate, dayKeyAt } from '../lib/dates';
  import { todayTheme, toast, ui } from '../lib/ui.svelte';
  import { mix, stockFor } from '../lib/palette';
  import { buzz, onBack } from '../lib/native';
  import { thunk } from '../lib/sound';
  import SetType from '../ui/SetType.svelte';
  import Blank from '../ui/Blank.svelte';

  let { id }: { id: string } = $props();
  const goal = $derived(store.db.goals.find((g) => g.id === id) ?? null);
  const fresh = untrack(() => id === 'new');
  let edit = $state(fresh), sure = $state(false);
  let form = $state(untrack(() => { const g = store.db.goals.find((x) => x.id === id); return { title: g?.title ?? '', why: g?.why ?? '', by: g?.by ?? '', target: String(g?.target ?? 60) }; }));
  let letter = $state(''), writing = $state(false);
  const s = $derived(stockFor(clock.today));
  const pages = $derived(goal ? goalPages(goal) : []);
  const ready = $derived(!!goal?.letter && (!!goal.finishedAt || (!!goal.by && goal.by <= clock.today)));
  const close = () => { if (edit && !fresh) edit = false; else ui.goal = null; };
  $effect(() => onBack(close));

  function keep() {
    const target = Math.min(1000, Math.max(5, parseInt(form.target) || 60)), title = form.title.trim();
    if (!title) return;
    if (goal) Object.assign(goal, { title, why: form.why.trim(), by: form.by, target });
    else {
      const g: Goal = { id: uid(), title, why: form.why.trim(), by: form.by, target, createdAt: nowMs(), finishedAt: null, letter: '', letterOpenedAt: null };
      store.db.goals.push(g);
      ui.goal = g.id;
    }
    edit = false;
    buzz.medium();
    save();
  }
  function seal() { goal!.letter = letter.trim(); letter = ''; writing = false; thunk(); buzz.heavy(); save(); }
  function release() {
    const at = store.db.goals.findIndex((g) => g.id === id), gone = store.db.goals[at];
    store.db.goals.splice(at, 1);
    ui.goal = null;
    save();
    toast('Let go. The pages it touched are still yours.', () => { store.db.goals.splice(at, 0, gone); save(); });
  }
</script>

<div class="screen stock" style={todayTheme()}>
  <div class="page">
    <header class="row"><button class="text" onclick={close}>{edit && !fresh ? 'Back' : 'Close'}</button>{#if goal && !edit}<button class="text" onclick={() => (edit = true)}>Edit</button>{/if}</header>
    {#if edit || !goal}
      <div class="live">{#if form.title.trim()}<SetType text={form.title} target={92} />{:else}<h1 class="display ask">Say it like a title.</h1>{/if}</div>
      <input class="prose name" bind:value={form.title} maxlength="48" placeholder="Finish the novel" aria-label="Ambition" autocapitalize="sentences" enterkeyhint="done" onkeydown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      <label class="why"><span class="small">Why it matters, on a morning when it doesn’t seem to</span><textarea class="prose" rows="2" bind:value={form.why} maxlength="240"></textarea></label>
      <p class="sentence">I’ll give it <Blank label="Number of pages" hint="60" bind:value={form.target} /> pages of my life, by <label class="date">{form.by ? shortDate(form.by) + ' ' + form.by.slice(0, 4) : 'no fixed date'}<input type="date" aria-label="Target date" min={clock.today} bind:value={form.by} onclick={(e) => { try { e.currentTarget.showPicker(); } catch { /* opens by itself */ } }} /></label>.</p>
      <button class="press low" disabled={!form.title.trim()} onclick={keep}>{fresh ? 'Begin it' : 'Keep changes'}</button>
      {#if goal && !fresh}
        {#if sure}<div class="acts"><button class="text" onclick={release}>Yes, let it go</button><button class="text" onclick={() => (sure = false)}>Keep it</button></div>
        {:else}<button class="text" onclick={() => (sure = true)}>Let this ambition go</button>{/if}
      {/if}
    {:else}
      <h1 class="title" style:color={mix(s.paper, s.ink, goal.finishedAt ? 1 : 0.17 + 0.83 * Math.min(1, pages.length / goal.target))}><SetType text={goal.title} target={104} /></h1>
      <p class="small count">{goal.finishedAt ? `Finished ${shortDate(dayKeyAt(goal.finishedAt))}, in ${pages.length} pages` : `${pages.length} of ${goal.target} pages${goal.by ? `, by ${longDate(goal.by)}` : ''}`}</p>
      {#if goal.why}<p class="prose lead">{goal.why}</p>{/if}

      <section>
        {#if ready && !goal.letterOpenedAt}
          <h2 class="display">There’s a letter here from you.</h2><button class="press" onclick={() => { goal.letterOpenedAt = nowMs(); thunk(); buzz.done(); save(); }}>Break the seal</button>
        {:else if goal.letterOpenedAt}
          <h2 class="small">Written {shortDate(dayKeyAt(goal.createdAt))}, opened {shortDate(dayKeyAt(goal.letterOpenedAt))}</h2><p class="prose lead" in:fly={{ y: 20, duration: 600 }}>{goal.letter}</p>
        {:else if goal.letter}
          <h2 class="display">A letter is sealed inside.</h2><p class="aside">It opens {goal.by ? `on ${longDate(goal.by)}, or ` : ''}when you finish. Not before.</p>
        {:else if !goal.finishedAt}
          <h2 class="display">Write to whoever gets there.</h2>
          {#if writing}
            <textarea class="prose" rows="6" bind:value={letter} aria-label="Letter to your future self" placeholder="Dear {store.db.settings.name},"></textarea><button class="press" disabled={!letter.trim()} onclick={seal}>Seal it</button>
          {:else}<p class="aside">A letter to the you who finishes this. It stays shut until then, even from you.</p><button class="text" onclick={() => (writing = true)}>Write the letter</button>{/if}
        {/if}
      </section>

      {#if pages.length}
        <section><h2 class="small">Every page that went into it</h2><ul>{#each pages.slice(0, 60) as p (p.line.id)}<li><button class="row" onclick={() => { if (p.day.printedAt) ui.page = p.day.key; }}><span>{p.line.text}</span><span class="small quiet">{shortDate(p.day.key)}</span></button></li>{/each}</ul></section>
      {:else if !goal.finishedAt}<section><p class="aside">When you set a line in the morning, tap it and choose this ambition. It will start to darken.</p></section>{/if}
      {#if !goal.finishedAt}<button class="press line low" onclick={() => { goal.finishedAt = nowMs(); buzz.done(); thunk(); save(); }}>It’s finished</button>{/if}
    {/if}
  </div>
</div>

<style>
  .page { min-height: 100%; display: flex; flex-direction: column; padding: calc(var(--top) + 6px) var(--edge) calc(24px + var(--bottom)); }
  .live { padding: 24px 0 14px; min-height: 130px; display: grid; align-items: end; } .ask { font-size: 3rem; }
  .name { width: 100%; min-height: 56px; font-size: 1.5rem; border-bottom: 2.5px solid var(--ink); }
  .why { display: grid; gap: 6px; padding-top: 30px; } .why span { font-weight: 600; } .why textarea { border-bottom: 1.5px solid var(--faint); padding-bottom: 6px; }
  .sentence { font: 400 1.375rem/1.75 "Forme Text"; padding: 26px 0; }
  .date { position: relative; box-shadow: inset 0 -1.5px 0 var(--faint); } .date input { position: absolute; inset: 0; width: 100%; opacity: 0; }
  .low { margin-top: auto; }
  .title { padding-top: 26px; } .count { font-weight: 600; padding: 8px 0 22px; } .lead { font-size: 1.5rem; line-height: 1.36; }
  section { border-top: 2.5px solid var(--ink); margin: 30px 0 0; padding: 24px 0 0; } section:empty { display: none; }
  section h2.display { font-size: 2rem; margin-bottom: 10px; } section h2.small { font-weight: 600; margin-bottom: 12px; }
  section textarea { border-bottom: 2px solid var(--ink); margin: 8px 0 16px; }
  li button { width: 100%; min-height: 48px; border-bottom: 1.5px solid var(--hair); } li:last-child { margin-bottom: 34px; }
  .acts { display: flex; gap: 24px; } section + .low { margin-top: 34px; }
</style>
