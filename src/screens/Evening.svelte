<script lang="ts">
  import { onMount } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { clock, dayFor, flush, getPhoto, nextNo, nowMs, save, store } from '../lib/store.svelte';
  import { clockText, fromKey, longDate, weekKey } from '../lib/dates';
  import { theme, ui } from '../lib/ui.svelte';
  import { KINDS, promptsFor } from '../lib/prompts';
  import { counted, kept, num, cap, reasons, weekdayOf } from '../lib/insight';
  import { buzz, onBack, replan } from '../lib/native';
  import { notch, sheet as sheetSound, thunk } from '../lib/sound';
  import { sharePrint } from '../lib/share';
  import { hash } from '../lib/forme';
  import { moodInk, moodWord, stockFor } from '../lib/palette';
  import { RATIO } from '../lib/print';
  import SetType from '../ui/SetType.svelte';
  import Print from '../ui/Print.svelte';
  import MoodForme from '../ui/MoodForme.svelte';

  let { key }: { key: string } = $props();
  const day = dayFor(key);
  const late = key !== clock.today;
  if (day.answers.length !== KINDS.length) day.answers = promptsFor(key);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  type Step = 'lines' | 'happened' | 'well' | 'wrong' | 'learned' | 'shape' | 'headline' | 'tomorrow' | 'pull';
  const hadStanding = day.lines.some((l) => l.state === 'standing' || l.state === 'left');
  const FULL: Step[] = [...(hadStanding ? ['lines' as Step] : []), 'happened', 'well', 'wrong', 'learned', 'shape', 'headline', ...(late ? [] : ['tomorrow' as Step]), 'pull'];
  const SHORT: Step[] = [...(hadStanding ? ['lines' as Step] : []), 'shape', 'headline', ...(late ? [] : ['tomorrow' as Step]), 'pull'];
  let short = $state(false);
  const steps = $derived(short ? SHORT : FULL);
  let at = $state(Math.max(0, FULL.indexOf(day.step as Step)));
  const step = $derived(steps[Math.min(at, steps.length - 1)]);
  const answer = $derived(day.answers.find((a) => a.id === step));
  const waiting = $derived(day.lines.filter((l) => l.state === 'standing' || l.state === 'left'));
  const past = reasons(Object.values(store.db.days)).slice(0, 3).map((r) => r.text);
  const mood = $derived(day.mood ?? { x: 0.42, y: 0.42 });
  const colour = $derived(moodInk(mood, stockFor(key).paper));

  let pull = $state(0), pulled = $state(false), out = $state(false), slot = $state(0);
  let grab: number | null = null, tooth = 0;

  onMount(() => onBack(back));
  $effect(() => { if (!pulled) { day.step = step; save(); } });

  function closeKeyboard() { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }

  function next() {
    closeKeyboard();
    if (step === 'shape' && !day.mood) day.mood = { ...mood };
    if (step === 'headline' && !day.headline.trim()) day.headline = moodName();
    day.headline = day.headline.trim();
    at = Math.min(at + 1, steps.length - 1);
    buzz.light();
    save();
  }
  function back() {
    closeKeyboard();
    if (out) return;
    if (pulled) return void goodnight();
    if (at === 0) { save(); ui.flow = null; } else at -= 1;
  }
  function moodName() { return `${/^[aeiou]/.test(moodWord(mood)) && moodWord(mood) !== 'at ease' ? 'An' : 'A'} ${moodWord(mood) === 'at ease' ? 'day at ease' : moodWord(mood) + ' day'}`; }
  function goShort() { short = true; at = hadStanding ? 1 : 0; }

  const toggle = (id: string, s: 'inked' | 'partial' | 'standing') => {
    const l = day.lines.find((x) => x.id === id)!;
    l.state = s;
    l.doneAt = s === 'standing' ? null : nowMs();
    if (s !== 'standing') { l.reason = ''; l.carry = false; }
    notch();
    buzz.light();
    save();
  };

  function move(e: PointerEvent) {
    if (grab === null || pulled) return;
    const d = Math.max(0, e.clientY - grab);
    pull = Math.min(1, d / (slot * RATIO * 0.62));
    const n = Math.floor(pull * 16);
    if (n !== tooth) { tooth = n; notch(); buzz.light(); }
  }
  function release() {
    if (grab === null || pulled) return;
    grab = null;
    if (pull > 0.5) print();
    else pull = 0;
  }
  function print() {
    pulled = true;
    pull = 1;
    for (const l of day.lines) if (l.state === 'standing') l.state = 'left';
    day.no = day.no || nextNo();
    day.printedAt = nowMs();
    day.step = '';
    sheetSound();
    setTimeout(() => { thunk(); buzz.done(); }, still ? 0 : 420);
    void flush();
    replan();
  }
  function goodnight() {
    out = true;
    setTimeout(() => { ui.tab = 'today'; if (late) ui.page = key; ui.flow = null; }, still ? 500 : 2600);
  }
  const all = $derived(counted(day)), n = $derived(all.filter(kept).length);
  const verdict = $derived(!all.length ? `Page ${day.no} of your book.` : n === all.length ? `Page ${day.no}. ${all.length > 1 ? 'Every line' : 'The line'} kept.` : `Page ${day.no}. ${n ? `${cap(num(n))} kept, ${num(all.length - n)} left standing` : 'Nothing kept, and you wrote it down anyway'}. That’s an honest page.`);
</script>

<div class="screen stock dark" style={theme(key)}>
  {#if step !== 'pull'}
    <div class="page">
      <header class="row small"><button class="text" onclick={back}>{at ? 'Back' : 'Close'}</button><span class="quiet">{late ? longDate(key) : clockText(clock.now)}</span></header>
      <div class="progress" aria-hidden="true"><i style:transform="scaleX({(at + 1) / steps.length})"></i></div>

      {#key step}
        <section class="step" in:fly={{ y: still ? 0 : 18, duration: 420, easing: cubicOut }}>
          {#if step === 'lines'}
            <h1 class="display q">{waiting.length > 1 ? 'These are still standing.' : 'This is still standing.'}</h1>
            <ul class="standing">
              {#each day.lines.filter((l) => l.state !== 'released') as l (l.id)}
                <li class:kept={kept(l)}>
                  <SetType text={l.text} target={40} />
                  <div class="acts">
                    <button class="text" aria-pressed={l.state === 'inked'} onclick={() => toggle(l.id, 'inked')}>I did it</button>
                    <button class="text" aria-pressed={l.state === 'partial'} onclick={() => toggle(l.id, 'partial')}>A smaller version</button>
                    <button class="text" aria-pressed={!kept(l)} onclick={() => toggle(l.id, 'standing')}>Not today</button>
                  </div>
                  {#if !kept(l)}
                    <textarea class="prose why" rows="1" bind:value={l.reason} oninput={save} placeholder="In your own words, why?" aria-label="Why {l.text} did not happen"></textarea>
                    {#if past.length && !l.reason}<div class="past">{#each past as p}<button onclick={() => { l.reason = p; save(); }}>{p}</button>{/each}</div>{/if}
                    <label class="carry"><input type="checkbox" bind:checked={l.carry} /><span class="box" aria-hidden="true"></span>Set it again tomorrow</label>
                  {/if}
                </li>
              {/each}
            </ul>
            <button class="press" onclick={next}>That’s the truth of it</button>
          {:else if answer}
            <h1 class="display q">{answer.q}</h1>
            {#if step === 'happened' && day.notes.length}
              <ul class="notes">
                {#each day.notes as nte (nte.id)}<li class="aside quiet"><span class="small">{clockText(nte.at)}</span><div>{#if nte.photo}{#await getPhoto(nte.photo) then src}{#if src}<img {src} alt="" />{/if}{/await}{/if}{nte.text}</div></li>{/each}
              </ul>
            {/if}
            <textarea class="prose write" bind:value={answer.text} oninput={save} aria-label={answer.q} placeholder="Write badly. Nobody is marking it."></textarea>
            <div class="row end">
              {#if step === 'happened' && !answer.text}<button class="text" onclick={goShort}>Too tired for this tonight</button>{:else}<span></span>{/if}
              <button class="press go" onclick={next}>{answer.text.trim() ? 'Next' : 'Skip'}</button>
            </div>
          {:else if step === 'shape'}
            <h1 class="display q">What shape was it?</h1>
            <MoodForme {mood} seed={hash(key)} {colour} change={(m) => { day.mood = m; }} />
            <p class="word display" aria-live="polite">{moodWord(mood)}</p>
            <button class="press" onclick={next}>That’s {late ? weekdayOf(key) : 'today'}</button>
          {:else if step === 'headline'}
            <h1 class="aside lead">If the day had a headline</h1>
            <div class="preview"><SetType text={day.headline || moodName()} target={70} faint={!day.headline} /></div>
            <div class="stick"><input class="prose" bind:value={day.headline} oninput={save} maxlength="60" enterkeyhint="done" placeholder={moodName()} aria-label="Headline" onkeydown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur(); next(); } }} /></div>
            <button class="press" onclick={next}>{day.headline.trim() ? 'Use it' : 'Use this one'}</button>
          {:else if step === 'tomorrow'}
            <h1 class="display q">Leave one line for the morning.</h1>
            <p class="aside quiet lead">Put it down here, so you don’t have to carry it to bed.</p>
            <div class="preview">{#if day.tomorrow.trim()}<SetType text={day.tomorrow} target={64} />{/if}</div>
            <div class="stick"><input class="prose" bind:value={day.tomorrow} oninput={save} maxlength="70" enterkeyhint="done" placeholder="Tomorrow, first" aria-label="First line for tomorrow" onkeydown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur(); next(); } }} /></div>
            <button class="press" onclick={next}>{day.tomorrow.trim() ? 'Leave it there' : 'Nothing yet'}</button>
          {/if}
        </section>
      {/key}
    </div>
  {:else}
    <div class="press-room" role="presentation" onpointerdown={(e) => { if (!pulled && !(e.target as HTMLElement).closest('button')) { grab = e.clientY; tooth = 0; } }} onpointermove={move} onpointerup={release} onpointercancel={release}>
      <div class="lip"></div>
      <div class="bed" bind:clientWidth={slot}>
        <div class="paper" class:free={grab === null} style:transform="translateY({-92 + pull * 92}%)"><Print {day} /></div>
      </div>
      {#if !pulled}
        <div class="hint" out:fade={{ duration: 120 }} style:opacity={1 - pull * 2.4}>
          <p class="display">Pull the page down</p>
          <p class="aside quiet">Once it’s printed, it stays printed. You can only write in its margins.</p>
          <div class="acts"><button class="text" onclick={back}>Not yet</button><button class="text" onclick={print}>Print without pulling</button></div>
        </div>
      {:else}
        <div class="done" in:fade={{ delay: still ? 0 : 900, duration: 500 }}>
          <p class="aside">{verdict}{!late && fromKey(key).getDay() === 0 ? ' The week is ready to read.' : ''}</p>
          <button class="press" onclick={goodnight}>{late ? 'Put it with the others' : 'Goodnight'}</button>
          <div class="acts"><button class="text" onclick={() => sharePrint(day)}>Send it{store.db.settings.witness ? ` to ${store.db.settings.witness}` : ''}</button>{#if store.db.days[key] && fromKey(key).getDay() === 0}<button class="text" onclick={() => { ui.week = weekKey(key); ui.flow = null; }}>Read the week</button>{/if}</div>
        </div>
      {/if}
    </div>
  {/if}
  {#if out}<div class="lights" in:fade={{ duration: still ? 0 : 1100 }}><p class="aside" in:fade={{ delay: still ? 0 : 700, duration: 700 }}>{late ? 'Printed, and in its place.' : day.tomorrow ? 'Tomorrow already has its first line.' : 'That was a whole day. Leave it here.'}</p></div>{/if}
</div>

<style>
  .page { min-height: 100%; padding: calc(var(--top) + 10px) var(--edge) calc(22px + var(--bottom)); display: flex; flex-direction: column; }
  header { min-height: 48px; }
  .progress { height: 2px; background: var(--hair); }
  .progress i { display: block; height: 100%; background: var(--paper); transform-origin: left; transition: transform 420ms var(--out); }
  .step { flex: 1; display: flex; flex-direction: column; padding-top: 30px; }
  .q { font-size: 2.375rem; }
  .lead { margin-top: 10px; font-size: 1.25rem; }
  .write { flex: 1; min-height: 170px; margin: 22px 0 12px; font-size: 1.375rem; }
  .row.end { align-items: center; }
  .go { width: auto; min-width: 128px; }
  .standing { display: grid; gap: 34px; padding: 30px 0; }
  .standing li { transition: opacity 200ms; }
  .standing .text { color: var(--quiet); text-decoration: none; }
  .standing .text[aria-pressed=true] { color: var(--paper); text-decoration: underline; text-decoration-color: currentColor; text-decoration-thickness: 2.5px; }
  .acts { display: flex; gap: 20px; flex-wrap: wrap; }
  .why { border-bottom: 1.5px solid var(--faint); padding: 8px 0; field-sizing: content; min-height: 48px; }
  .past { display: flex; flex-wrap: wrap; gap: 8px; padding-top: 10px; }
  .past button { min-height: 44px; padding: 8px 14px; box-shadow: inset 0 0 0 1.5px var(--faint); font: italic 400 1.0625rem/1.2 "Forme Text"; }
  .carry { position: relative; display: flex; align-items: center; gap: 12px; min-height: 52px; font-weight: 600; }
  .carry input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; }
  .box { width: 22px; height: 22px; box-shadow: inset 0 0 0 2px var(--paper); }
  .carry input:checked + .box { background: var(--paper); box-shadow: inset 0 0 0 2px var(--paper), inset 0 0 0 5px var(--night); }
  .carry input:focus-visible + .box { outline: 2px solid var(--paper); outline-offset: 3px; }
  .notes { display: grid; gap: 10px; padding-top: 18px; }
  .notes li { display: grid; grid-template-columns: 52px 1fr; align-items: baseline; }
  .notes .small { font-style: normal; font-family: "Forme UI"; }
  .notes img { width: 120px; height: 90px; object-fit: cover; display: block; margin-bottom: 4px; }
  .word { font-size: 2.75rem; text-align: center; margin: auto 0 20px; padding-top: 12px; }
  .preview { flex: 1; display: flex; align-items: center; min-height: 160px; padding: 20px 0; }
  .stick { border-bottom: 2px solid var(--paper); margin-bottom: 18px; }
  .stick input { width: 100%; min-height: 54px; font-size: 1.375rem; }
  .press-room { min-height: 100%; display: flex; flex-direction: column; padding-top: calc(var(--top) + 14px); touch-action: none; }
  .lip { height: 7px; margin: 0 10px; background: color-mix(in oklab, var(--night) 40%, black); position: relative; z-index: 2; flex: none; }
  .bed { margin: 0 24px; overflow: hidden; flex: none; position: relative; margin-top: -3px; }
  .paper { cursor: grab; }
  .free { transition: transform 900ms var(--out); }
  .hint { position: absolute; inset: auto var(--edge) calc(26px + var(--bottom)); display: grid; gap: 12px; }
  .hint .display { font-size: 2.75rem; }
  .hint .acts, .done .acts { justify-content: space-between; }
  .done { padding: 18px var(--edge) calc(18px + var(--bottom)); display: grid; gap: 12px; margin-top: auto; }
  .lights { position: fixed; inset: 0; z-index: 50; background: #000; display: grid; place-items: center; padding: 40px; text-align: center; }
  @media (prefers-reduced-motion: reduce) { .free { transition: none; } }
</style>
