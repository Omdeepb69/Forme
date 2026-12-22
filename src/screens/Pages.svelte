<script lang="ts">
  import { clock, hasContent, printedDays, store } from '../lib/store.svelte';
  import { addDays, fromKey, longDate, MONTHS, weekKey } from '../lib/dates';
  import { blanks, cap, num, weekReport } from '../lib/insight';
  import { theme, ui } from '../lib/ui.svelte';
  import { stockFor } from '../lib/palette';
  import SetType from '../ui/SetType.svelte';
  import MiniForme from '../ui/MiniForme.svelte';

  let width = $state(0), find = $state('');
  const today = clock.today;
  const days = $derived(store.db.days);
  const cell = $derived((width - 44) / 7);
  const pages = $derived(printedDays());
  const months = $derived.by(() => {
    const first = Object.keys(days).filter((k) => hasContent(days[k])).sort()[0] ?? today;
    const out: string[] = [];
    for (let [y, m] = today.split('-').map(Number); `${y}-${String(m).padStart(2, '0')}` >= first.slice(0, 7); m === 1 ? (y--, m = 12) : m--) out.push(`${y}-${String(m).padStart(2, '0')}`);
    return out;
  });
  function weeksOf(month: string) {
    const out: { wk: string; keys: string[] }[] = [];
    for (let wk = weekKey(month + '-01'); wk.slice(0, 7) <= month; wk = addDays(wk, 7)) out.push({ wk, keys: Array.from({ length: 7 }, (_, i) => addDays(wk, i)) });
    return out;
  }
  const count = (month: string) => pages.filter((d) => d.key.startsWith(month)).length;
  function tally(month: string) {
    const n = count(month), b = blanks(month, days, today);
    const p = `${cap(num(n))} ${n === 1 ? 'page' : 'pages'}`;
    if (!b) return `${p} on ${stockFor(month + '-01').name.toLowerCase()} paper.`;
    return `${p}, ${num(b)} blank ${b === 1 ? 'leaf' : 'leaves'}. ${b <= 4 ? 'Any month can spare four.' : 'The next page is the only one that matters.'}`;
  }
  const hits = $derived.by(() => {
    const q = find.trim().toLowerCase();
    if (q.length < 2) return [];
    return [...pages].reverse().filter((d) => [d.headline, ...d.lines.map((l) => l.text), ...d.answers.map((a) => a.text), ...d.notes.map((n) => n.text), ...d.margins.map((n) => n.text)].join(' ').toLowerCase().includes(q)).slice(0, 40);
  });
  const open = (k: string) => { if (k === today && !days[k]?.printedAt) ui.tab = 'today'; else ui.page = k; };
</script>

<div class="screen" bind:clientWidth={width}>
  {#if width}
    {#each months as month, i (month)}
      {@const [y, m] = month.split('-').map(Number)}
      <section class="stock" style={theme(month + '-01')} class:first={i === 0}>
        {#if i === 0 && pages.length > 5}
          <input class="find prose" type="search" bind:value={find} placeholder="Find a word you wrote" aria-label="Search your pages" enterkeyhint="search" />
        {/if}
        {#if i === 0 && find.trim().length > 1}
          <ul class="hits">
            {#each hits as d (d.key)}<li><button onclick={() => (ui.page = d.key)}><span class="small">{longDate(d.key)}</span><span class="display">{d.headline}</span></button></li>{:else}<li class="aside">Nothing written with “{find.trim()}” in it.</li>{/each}
          </ul>
        {:else}
          <h2 aria-label="{MONTHS[m - 1]} {y}"><SetType text={MONTHS[m - 1]} target={110} max={150} rows={1} /></h2>
          <p class="aside tally">{count(month) || i ? tally(month) : pages.length ? `A new month, on ${stockFor(month + '-01').name.toLowerCase()} paper. Nothing on it yet.` : 'Each day you print will leave its shape here. The first one takes about two minutes, tonight.'}</p>
          <div class="days">
            {#each weeksOf(month) as { wk, keys } (wk)}
              <div class="week">
                {#each keys as k}
                  {@const d = days[k]}
                  {#if !k.startsWith(month)}<span></span>
                  {:else if d?.printedAt}<button class="day" aria-label="{longDate(k)}: {d.headline}" onclick={() => open(k)}><MiniForme day={d} size={cell} /></button>
                  {:else if k === today || (k < today && hasContent(d))}<button class="day n" class:today={k === today} aria-label="{longDate(k)}, not printed yet" onclick={() => open(k)}>{fromKey(k).getDate()}</button>
                  {:else}<span class="day n" class:ahead={k > today}>{fromKey(k).getDate()}</span>{/if}
                {/each}
              </div>
              {#if keys.some((k) => days[k]?.printedAt) && (keys[6].startsWith(month) || keys[6] > today) && keys[6].slice(0, 7) >= month}
                <button class="read small" onclick={() => (ui.week = wk)}>{weekReport(wk, days).title}<span aria-hidden="true">Read the week</span></button>
              {/if}
            {/each}
          </div>
        {/if}
      </section>
    {/each}
  {/if}
</div>

<style>
  section { background: var(--paper); color: var(--ink); padding: 44px var(--edge) 52px; }
  section.first { padding-top: calc(var(--top) + 36px); }
  section:last-child { padding-bottom: calc(120px + var(--bottom)); min-height: 62vh; }
  section.first:last-child { min-height: 100%; }
  .find { width: 100%; min-height: 50px; border-bottom: 1.5px solid var(--faint); margin-bottom: 26px; appearance: none; }
  .find::-webkit-search-cancel-button { display: none; }
  .hits { display: grid; gap: 22px; }
  .hits button { display: grid; gap: 4px; width: 100%; }
  .hits .display { font-size: 1.75rem; }
  .tally { padding: 6px 0 24px; max-width: 30ch; }
  .week { display: grid; grid-template-columns: repeat(7, 1fr); }
  .day { aspect-ratio: 1; display: grid; place-items: center; min-width: 0; }
  button.day { transition: transform 140ms var(--out); }
  button.day:active { transform: scale(.9); }
  .n { font-weight: 600; font-variant-numeric: tabular-nums; color: var(--quiet); }
  .ahead { color: var(--faint); }
  .today { color: var(--ink); box-shadow: inset 0 0 0 2.5px var(--ink); }
  .read { display: flex; justify-content: space-between; width: 100%; min-height: 44px; align-items: center; margin-bottom: 8px; border-bottom: 1.5px solid var(--hair); font-weight: 600; }
  .read span { text-decoration: underline; text-underline-offset: 4px; text-decoration-color: var(--faint); }
</style>
