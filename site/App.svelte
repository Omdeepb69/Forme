<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { fly, fade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import SetType from '../src/ui/SetType.svelte';
  import { hash } from '../src/lib/forme';
  import { moodInk, moodTitle, moodWord, stockFor } from '../src/lib/palette';
  import { dayKeyAt, fromKey, longDate, MONTHS } from '../src/lib/dates';
  import { RATIO } from '../src/lib/print';
  import Shape from './Shape.svelte';
  import Month from './Month.svelte';
  import { pageFor, printPage, printStory } from './card';
  import { IPHONE_LIST, REPO } from './config';
  import ink from './assets/ink.webp';

  const today = dayKeyAt(Date.now()), stock = stockFor(today), month = MONTHS[fromKey(today).getMonth()];
  const address = (location.host + location.pathname).replace(/\/(index\.html)?$/, '');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const enter = { y: still ? 0 : 18, duration: 420, easing: cubicOut };

  let step = $state<'shape' | 'headline' | 'page'>('shape');
  let mood = $state({ x: 0.5, y: 0.45 }), touched = $state(false), headline = $state('');
  let page = $state(''), story = $state<File | null>(null), note = $state(''), apk = $state(''), printing = $state(false);
  let top: HTMLElement;
  const colour = $derived(moodInk(mood, stock.paper));
  const title = $derived(headline.trim() || moodTitle(mood));

  onMount(async () => {
    const release = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    apk = release?.assets?.find((a: { name: string }) => a.name.endsWith('.apk'))?.browser_download_url ?? '';
  });

  async function go(to: typeof step) {
    step = to;
    note = '';
    await tick();
    top.scrollIntoView({ block: 'start' });
  }
  async function print() {
    if (printing) return;
    printing = true;
    note = '';
    try {
      const day = pageFor(today, { ...mood }, title);
      const [sheet, tall] = await Promise.all([printPage(day), printStory(day, address)]);
      if (page) URL.revokeObjectURL(page);
      page = URL.createObjectURL(sheet);
      story = new File([tall], `my-day-${today}.png`, { type: 'image/png' });
      await go('page');
    } catch {
      note = 'The page didn’t print. Try once more.';
    }
    printing = false;
  }
  const canShare = $derived(touch && !!story && !!navigator.canShare?.({ files: [story] }));
  async function send() {
    if (!story) return;
    if (canShare) {
      try { await navigator.share({ files: [story] }); return; }
      catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    save();
  }
  function save() {
    if (!story) return;
    const a = document.createElement('a'), url = URL.createObjectURL(story);
    a.href = url;
    a.download = story.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    note = touch ? 'If nothing was saved, press and hold the page above.' : 'Saved to your downloads.';
  }
  function again() {
    headline = '';
    touched = false;
    void go('shape');
  }
</script>

<svelte:head><meta name="theme-color" content={stock.paper} /></svelte:head>

<div class="stock" style="--paper:{stock.paper};--ink:{stock.ink}">
  <main bind:this={top} class:dark={step === 'page'} class="stage stock">
    <header class="row small">
      <span class="quiet">{longDate(today)}</span>
      <a class="text" href="#forme">What is Forme?</a>
    </header>

    {#if step === 'shape'}
      <section class="step" in:fly={enter}>
        <h1 class="display q">What shape was your day?</h1>
        <Shape bind:mood bind:touched seed={hash(today)} {colour} />
        <p class="word display" aria-hidden="true">{moodWord(mood)}</p>
        <div class="foot">
          {#if touched}<button class="press" onclick={() => go('headline')}>That’s today</button>
          {:else}<p class="aside ask">Take hold of it, and drag until it looks like today.</p>{/if}
        </div>
      </section>
    {:else if step === 'headline'}
      <form class="step" in:fly={enter} onsubmit={(e) => { e.preventDefault(); void print(); }}>
        <h1 class="aside lead">If today had a headline</h1>
        <div class="preview"><SetType text={title} target={78} faint={!headline.trim()} /></div>
        <input class="prose" bind:value={headline} maxlength="60" enterkeyhint="done" autocomplete="off" placeholder={moodTitle(mood)} aria-label="Headline" />
        <button class="press" disabled={printing}>Print the page</button>
        <div class="row"><button type="button" class="text" onclick={() => go('shape')}>Back</button><span class="small quiet" role="status">{note}</span></div>
      </form>
    {:else}
      <section class="step result">
        <div class="lip"></div>
        <div class="bed" style:aspect-ratio="1 / {RATIO}"><img src={page} alt="Your printed page: {title}" in:fly={{ y: still ? 0 : '-104%', opacity: still ? 0 : 1, duration: still ? 300 : 1100, easing: cubicOut }} /></div>
        <div class="after" in:fade={{ delay: still ? 0 : 900, duration: 400 }}>
          <button class="press" onclick={send}>{canShare ? 'Share it' : 'Save it'}</button>
          <div class="row">{#if canShare}<button class="text" onclick={save}>Save it</button>{/if}<button class="text" onclick={again}>Make another</button></div>
          <p class="small quiet" role="status">{note || 'Your page is made on this device and isn’t sent anywhere.'}</p>
        </div>
      </section>
    {/if}
  </main>

  {#if step === 'page'}
    <section class="band">
      <h2 class="display h">One day is a shape. A month is a picture.</h2>
      <Month {today} {mood} />
      <p class="aside">The boxed one is yours. The rest of {month} is made up, to show you a full one.</p>
    </section>
  {/if}

  <section class="band app" id="forme">
    <img class="shot" src={ink} width="640" height="1385" loading="lazy" alt="Forme on a phone: a goal being inked with a finger while an unfinished one casts a long shadow" />
    <div class="copy">
      <h2 class="display h">Forme prints one of these every night.</h2>
      <p class="prose">It’s a journal that starts in the morning. You set up to three lines, and they stand up off the paper. Their shadows get longer as the day goes, until you ink them with your finger.</p>
      <p class="prose">At night you write a little, shape the day and print it. Miss a night and you get a blank page. There’s no streak to lose.</p>
      {#if apk}<a class="press" href={apk}>Get it for Android</a>
      {:else}<p class="aside">The Android app is on its way.</p>{/if}
      {#if IPHONE_LIST}<a class="press line" href={IPHONE_LIST}>Tell me when it’s on iPhone</a>
      {:else}<p class="small quiet">There’s no iPhone version yet.</p>{/if}
    </div>
  </section>
</div>

<style>
  .stage { min-height: 100svh; padding: calc(var(--top) + 6px) var(--edge) calc(var(--bottom) + 18px); display: flex; flex-direction: column; background: var(--paper); color: var(--ink); overflow: clip; }
  .stage.dark { background: var(--night); color: var(--paper); }
  header { width: 100%; max-width: 1080px; margin: 0 auto; white-space: nowrap; }
  @media (max-width: 350px) { header { font-size: .8125rem; } }
  .step { flex: 1; width: 100%; max-width: 440px; margin: 0 auto; display: flex; flex-direction: column; }
  .q { font-size: clamp(2.5rem, 12.5vw, 3.5rem); margin: 10px 0 18px; }
  .word { font-size: 2.75rem; text-align: center; margin: 14px 0; }
  .foot { min-height: 62px; margin-top: auto; display: grid; align-items: center; }
  .ask { text-align: center; }
  .lead { margin-top: 22px; }
  .preview { flex: 1; display: grid; align-content: center; padding: 28px 0; }
  input { width: 100%; padding: 12px 0; margin-bottom: 18px; border-bottom: 2px solid currentColor; user-select: text; }
  input:focus-visible { outline: none; border-bottom-width: 3px; padding-bottom: 11px; }
  .lip { height: 7px; background: #000; margin: 14px -8px 0; position: relative; z-index: 1; }
  .bed { overflow: clip; width: min(100%, calc(66svh / 1.42)); margin: 0 auto; }
  .bed img { width: 100%; height: 100%; display: block; -webkit-touch-callout: default; user-select: auto; }
  .lip { width: calc(min(100%, 66svh / 1.42) + 16px); align-self: center; }
  .after { margin-top: 22px; display: grid; gap: 4px; }
  .band { padding: 72px var(--edge); max-width: 484px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: 26px; }
  .h { font-size: clamp(2.125rem, 9.6vw, 3rem); }
  .copy { display: grid; gap: 18px; align-content: center; }
  .shot { width: min(78%, 320px); height: auto; margin: 0 auto; border-radius: 26px; box-shadow: 0 0 0 7px var(--night); }
  a.press { text-decoration: none; }
  @media (min-width: 860px) {
    .app { max-width: 1000px; grid-template-columns: 1fr 1.25fr; gap: 72px; padding-block: 110px; }
  }
</style>
