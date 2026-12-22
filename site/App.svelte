<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { fly, fade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import SetType from '../src/ui/SetType.svelte';
  import { formeSvg, hash } from '../src/lib/forme';
  import { moodInk, moodTitle, moodWord, STOCKS, stockFor } from '../src/lib/palette';
  import { dayKeyAt, fromKey, longDate, MONTHS } from '../src/lib/dates';
  import { RATIO } from '../src/lib/print';
  import Shape from './Shape.svelte';
  import Month from './Month.svelte';
  import { pageFor, printPage, printStory } from './card';
  import DayDemo from './DayDemo.svelte';
  import { visit, type Visit } from './visitors';
  import { QR } from './qr';
  import { APK, IPHONE_LIST, REPO } from './config';
  import answer from './assets/answer.webp';
  import write from './assets/write.webp';
  import shape from './assets/shape.webp';
  import printed from './assets/printed.webp';
  import calendar from './assets/calendar.webp';
  import week from './assets/week.webp';
  import ambition from './assets/ambition.webp';

  const today = dayKeyAt(Date.now()), now = fromKey(today).getMonth(), month = MONTHS[fromKey(today).getMonth()];
  const address = (location.host + location.pathname).replace(/\/(index\.html)?$/, '');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const inApp = /Instagram|FBAN|FBAV|Snapchat|Line\//.test(navigator.userAgent);
  const android = /Android/.test(navigator.userAgent), apple = /iPhone|iPad/.test(navigator.userAgent);
  const nights = [
    { src: answer, alt: 'Each unfinished line, with the choices I did it, a smaller version, or not today', text: 'Say what happened to each line.' },
    { src: write, alt: 'A blank page asking where the day starts', text: 'Write a little. Badly is fine.' },
    { src: shape, alt: 'An orange star shape between calm, charged, light and heavy', text: 'Give the day its shape.' },
    { src: printed, alt: 'A printed page with the headline Half a chapter, twice as good', text: 'Pull the page out of the press.' },
  ];
  const reasons = [
    { what: 'You say when, and what might get in the way.', why: 'People follow through more often when a goal has an if-then plan.', href: 'https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions' },
    { what: 'A missed night is a blank page, and that’s all.', why: 'In a study of new habits, missing one day made no real difference.', href: 'https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit' },
    { what: 'It never tells you off.', why: 'Being kind to yourself after a slip raises the motivation to improve.', href: 'https://pubmed.ncbi.nlm.nih.gov/22645164/' },
    { what: 'You leave a first line for tomorrow.', why: 'In a sleep-lab study, people who wrote a to-do list at bedtime fell asleep faster.', href: 'https://www2.baylor.edu/baylorproud/2018/02/trouble-falling-asleep-baylor-profs-research-identifies-a-simple-trick-that-can-help/' },
  ];
  const enter = { y: still ? 0 : 18, duration: 420, easing: cubicOut };

  let step = $state<'shape' | 'headline' | 'page'>('shape');
  let mood = $state({ x: 0.5, y: 0.45 }), touched = $state(false), headline = $state('');
  let page = $state(''), story = $state<File | null>(null), note = $state(''), printing = $state(false);
  let paper = $state(fromKey(today).getMonth()), seen = $state<Visit | null>(null);
  let top: HTMLElement;
  const stock = $derived(STOCKS[step === 'page' ? now : paper]);
  const colour = $derived(moodInk(mood, stock.paper));
  const title = $derived(headline.trim() || moodTitle(mood));

  // Overscrolling shows the page behind, so it changes paper too.
  $effect(() => { document.documentElement.style.setProperty('--paper', stock.paper); });

  onMount(() => {
    void visit().then((v) => (seen = v));
    // The page is drawn after the browser has looked for the address's #part.
    if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
  // Android gets the file and the steps together. Everyone else goes to the steps first.
  const direct = android && !inApp;
  function fetched() {
    document.getElementById('get')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  }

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

<div class="stock site" style="--paper:{stock.paper};--ink:{stock.ink}">
  <div class="bar">
    <a class="name display" href="#top" aria-label="Forme, back to the top"><img src="./icon.png" width="34" height="34" alt="" />Forme</a>
    {#if direct}<a class="press get" href={APK} onclick={fetched}>Download app</a>
    {:else}<a class="press get" href="#get">Download app</a>{/if}
  </div>
  <main id="top" bind:this={top} class:dark={step === 'page'} class="stage stock">
    <header class="row small">
      <span class="quiet">{longDate(today)}</span>
      {#if seen}<span class="no" in:fade>{seen.mine ? `Visitor no. ${seen.mine.toLocaleString('en')}` : `${seen.total.toLocaleString('en')} visitors`}</span>{/if}
    </header>

    {#if step === 'shape'}
      <section class="step first" in:fly={enter}>
        <h1 class="display q">What shape was your day?</h1>
        <p class="prose pitch">Forme is a journal that prints one page for every day you live. Make today’s here, then keep going on your phone.</p>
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
      <a class="press" href="#get">Get the app and fill the rest</a>
    </section>
  {/if}

  <DayDemo {stock} />

  <section class="night stock dark">
    <div class="wide">
      <h2 class="display h">At night you print the day.</h2>
      <ol class="screens">
        {#each nights as n}
          <li><img class="shot" src={n.src} width="585" height="1266" loading="lazy" alt={n.alt} /><p class="aside">{n.text}</p></li>
        {/each}
      </ol>
    </div>
  </section>

  <section class="wide papers">
    <div class="copy">
      <h2 class="display h">Every month has its own paper.</h2>
      <p class="prose">This one is {STOCKS[paper].name}, for {MONTHS[paper]}. Pick another and the whole page changes, the way the app does on the first of the month.</p>
      <div class="swatches" role="group" aria-label="Papers of the year">
        {#each STOCKS as p, i}
          <button style:background={p.paper} style:color={p.ink} aria-pressed={paper === i} aria-label="{MONTHS[i]}, {p.name}" onclick={() => (paper = i)}>
            <svg viewBox="-4 -4 108 108" aria-hidden="true"><path d={formeSvg({ x: ((i * 5) % 12) / 12, y: ((i * 7) % 11) / 12 }, hash(p.name))} fill="currentColor" /></svg>
            <span>{MONTHS[i].slice(0, 3)}</span>
          </button>
        {/each}
      </div>
    </div>
  </section>

  <section class="wide keep">
    <h2 class="display h">Then you have a book of them.</h2>
    <div class="trio">
      <figure><img class="shot" src={calendar} width="585" height="1266" loading="lazy" alt="December in the app: every printed day as a small coloured shape" /><figcaption class="aside">The month, as shapes you can open and reread.</figcaption></figure>
      <figure><img class="shot" src={week} width="585" height="1266" loading="lazy" alt="A weekly page headed Every line kept, listing what was learned each day" /><figcaption class="aside">The week, told back in your own words.</figcaption></figure>
      <figure><img class="shot" src={ambition} width="585" height="1266" loading="lazy" alt="An ambition called Finish the novel, 25 of 60 pages, with a sealed letter inside" /><figcaption class="aside">The big thing, darker with every line you keep for it.</figcaption></figure>
    </div>
  </section>

  <section class="wide why">
    <h2 class="display h">There’s no streak to lose.</h2>
    <ul>
      {#each reasons as r}
        <li><h3 class="display">{r.what}</h3><p class="prose">{r.why} <a href={r.href} aria-label="The research: {r.what}">The research</a></p></li>
      {/each}
    </ul>
  </section>

  <section class="night stock dark" id="get">
    <div class="wide two">
      <div class="copy">
        <h2 class="display big">Start with tonight.</h2>
        <a class="press" href={APK}>Download for Android</a>
        <p class="small quiet">Free, about 4 MB, for Android 7 and later. No account, and your journal is kept on your phone.</p>
        {#if inApp}<p class="aside">If nothing downloads, open this page in Chrome from the menu in the corner. Some apps block downloads.</p>{/if}
        {#if IPHONE_LIST}<a class="press line" href={IPHONE_LIST}>Tell me when it’s on iPhone</a>
        {:else}<p class={apple ? 'aside' : 'small quiet'}>There’s no iPhone version yet.{apple ? ' You can still print a page here any night.' : ''}</p>{/if}
      </div>
      <div class="copy">
        {#if !touch}
          <div class="scan"><svg viewBox="-3 -3 {QR.size + 6} {QR.size + 6}" role="img" aria-label="QR code for this page" shape-rendering="crispEdges"><rect x="-3" y="-3" width="100%" height="100%" fill="var(--paper)" /><path d={QR.d} fill="var(--night)" /></svg>
            <p class="aside">On a computer? Point your phone’s camera here to open this page on it.</p></div>
        {/if}
        <ol class="steps prose">
          <li>Tap Download, then open <b>Forme.apk</b>.</li>
          <li>Android asks before installing anything from outside the Play Store. Allow it for your browser.</li>
          <li>Tap Install. Updates install over the top, and your journal stays.</li>
        </ol>
      </div>
    </div>
  </section>

  <footer class="wide">
    {#if seen}
      <p class="display big count">{#if seen.mine === seen.total}You’re visitor no. {seen.total.toLocaleString('en')}.{:else}{seen.total.toLocaleString('en')} {seen.total === 1 ? 'visitor' : 'visitors'} so far.{/if}</p>
      {#if seen.mine && seen.mine !== seen.total}<p class="aside">You were no. {seen.mine.toLocaleString('en')}. Good to see you again.</p>{/if}
    {/if}
    <div class="row ends"><a class="text" href="#top">Print another page</a><a class="text" href="https://github.com/{REPO}">Source on GitHub</a></div>
    <p class="small quiet">The pages you make here stay on your device. Visits are counted by <a href="https://abacus.jasoncameron.dev">Abacus</a>, a free counter.</p>
  </footer>
</div>

<style>
  .stage { min-height: calc(100svh - var(--bar)); padding: 6px var(--edge) calc(var(--bottom) + 18px); display: flex; flex-direction: column; background: var(--paper); color: var(--ink); overflow: clip; }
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
  .site { background: var(--paper); color: var(--ink); }
  a.press { text-decoration: none; }
  .bar { position: sticky; top: 0; z-index: 5; height: var(--bar); padding: var(--top) max(var(--edge), calc((100vw - 1080px) / 2)) 0; display: flex; align-items: center; justify-content: space-between; background: var(--paper); }
  .name { white-space: nowrap; overflow-wrap: normal; display: flex; align-items: center; gap: 10px; min-height: 48px; font-size: 1.625rem; text-decoration: none; }
  .name img { border-radius: 8px; }
  .get { width: auto; min-height: 46px; padding: 8px 18px; font-size: 1.125rem; }
  .get { white-space: nowrap; }
  @media (max-width: 350px) { .name { font-size: 1.375rem; } .get { padding-inline: 14px; font-size: 1rem; } }
  .no { font-variant-numeric: tabular-nums; }
  header { min-height: 48px; }
  main, #get { scroll-margin-top: var(--bar); }
  .pitch { display: none; }

  .wide { max-width: calc(1080px + 2 * var(--edge)); margin: 0 auto; padding: 80px var(--edge); }
  .night { background: var(--night); color: var(--paper); }
  .copy { display: grid; gap: 18px; align-content: start; }
  .shot { display: block; width: 100%; height: auto; border-radius: 7.7% / 3.6%; box-shadow: 0 0 0 2px var(--hair); }
  .screens { display: grid; grid-auto-flow: column; grid-auto-columns: min(68vw, 270px); gap: 22px; margin: 34px calc(var(--edge) * -1) 0; padding: 4px var(--edge) 12px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-left: var(--edge); scrollbar-width: none; }
  .screens::-webkit-scrollbar { display: none; }
  .screens li { scroll-snap-align: start; }
  .screens p, figcaption { margin-top: 16px; }
  .swatches { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin-top: 14px; }
  .swatches button { aspect-ratio: 1; padding: 8px; display: grid; grid-template-rows: 1fr auto; justify-items: center; gap: 4px; font-weight: 600; position: relative; }
  .swatches svg { height: 100%; width: 100%; min-height: 0; transition: transform 200ms var(--out); }
  .swatches [aria-pressed='true'] { box-shadow: inset 0 0 0 3px currentColor; }
  .swatches button:focus-visible { outline-offset: -8px; }
  .trio { display: grid; gap: 48px; margin-top: 34px; }
  figure { margin: 0; width: min(100%, 320px); }
  figure:nth-child(even) { justify-self: end; }
  .why ul { display: grid; gap: 34px; margin-top: 34px; }
  .why li { border-top: 2px solid currentColor; padding-top: 16px; display: grid; gap: 10px; align-content: start; }
  .why h3 { font-size: 1.625rem; line-height: 1.08; }
  .big { font-size: clamp(3rem, 13.5vw, 6rem); }
  .two { display: grid; gap: 48px; }
  .steps { display: grid; gap: 14px; list-style: decimal; padding-left: 1.3em; }
  .steps li::marker { font-family: "Forme Display"; font-weight: 800; }
  .scan { display: grid; grid-template-columns: 150px 1fr; gap: 20px; align-items: center; }
  .scan svg { width: 150px; display: block; }
  footer { display: grid; gap: 16px; }
  .count { font-variant-numeric: tabular-nums; }
  .ends { justify-content: flex-start; flex-wrap: wrap; column-gap: 28px; }
  @media (hover: hover) and (pointer: fine) {
    .swatches button:hover svg { transform: scale(1.12) rotate(6deg); }
    .press:hover { opacity: .88; }
  }
  @media (min-width: 640px) {
    .swatches { grid-template-columns: repeat(6, minmax(0, 1fr)); }
    .trio { grid-template-columns: repeat(3, 1fr); gap: clamp(22px, 3.4vw, 40px); }
  }
  @media (min-width: 860px) {
    .wide { padding-block: 120px; }
    .first { max-width: 1080px; display: grid; grid-template: 'q pad' auto 'pitch pad' auto 'foot word' auto / 1fr 1fr; column-gap: 72px; row-gap: 26px; align-content: center; }
    .first .q { grid-area: q; align-self: end; font-size: clamp(4rem, 7.4vw, 6.25rem); margin: 0; }
    .first .pitch { grid-area: pitch; display: block; max-width: 25em; }
    .first :global(.pad) { grid-area: pad; }
    .first .word { grid-area: word; margin: 0; }
    .first .foot { grid-area: foot; margin: 0; align-items: start; max-width: 400px; }
    .first .ask { text-align: left; }
    .h { font-size: clamp(3rem, 5.4vw, 4.5rem); max-width: 14em; }
    .band .h { font-size: 3rem; }
    .screens { grid-auto-flow: row; grid-template-columns: repeat(4, 1fr); margin-inline: 0; padding-inline: 0; overflow: visible; }
    figure:nth-child(even) { margin-top: 72px; }
    .why ul { grid-template-columns: 1fr 1fr; gap: 44px 56px; }
    .two { grid-template-columns: 1fr 1fr; gap: 80px; }
  }
</style>
