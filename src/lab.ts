import { blankDb, blankDay, blankLine, putPhoto, shiftClock } from './lib/store.svelte';
import { addDays, atTime, dayKeyAt } from './lib/dates';
import { promptsFor } from './lib/prompts';
import { hash, rng } from './lib/forme';

/** Test harness, compiled out of release builds. ?now=2026-12-22T08:10&seed=full|empty|keep */
export async function prepare() {
  const q = new URLSearchParams(location.search);
  const at = q.get('now') ? new Date(q.get('now')!).getTime() : Date.now();
  shiftClock(at);
  const seed = q.get('seed');
  if (!seed || seed === 'keep') return;
  const db = blankDb(), today = dayKeyAt(at), r = rng(7);
  if (seed !== 'new') {
    db.settings.name = 'Mira';
    db.settings.onboardedAt = at - 60 * 864e5;
    db.settings.signature = [[0.08, 0.36, 0.12, 0.12, 0.17, 0.08, 0.2, 0.2, 0.22, 0.34, 0.27, 0.14, 0.33, 0.08, 0.35, 0.22, 0.36, 0.35, 0.42, 0.24, 0.45, 0.35, 0.5, 0.24, 0.54, 0.34, 0.6, 0.22, 0.66, 0.32, 0.7, 0.23, 0.74, 0.34, 0.9, 0.28], [0.44, 0.14, 0.455, 0.13, 0.46, 0.14]];
  }
  if (seed === 'full') {
    db.settings.witness = 'Asha';
    db.goals = [
      { id: 'g1', title: 'Finish the novel', why: 'Because I have been telling people about it for six years.', by: addDays(today, 120), target: 60, createdAt: at - 60 * 864e5, finishedAt: null, letter: 'You did it. Was it worth the mornings?', letterOpenedAt: null },
      { id: 'g2', title: 'Run a half marathon', why: 'To be someone who can.', by: '', target: 40, createdAt: at - 40 * 864e5, finishedAt: null, letter: '', letterOpenedAt: null },
    ];
    const texts = [['Write 300 words', 'g1'], ['Call the bank', null], ['Run before breakfast', 'g2'], ['Reply to Dev', null], ['Cook something green', null], ['Fix chapter four', 'g1'], ['Read for half an hour', null]] as const;
    const heads = ['The bank finally picked up', 'Rain, and 300 words', 'Slept through all of it', 'A small win at the market', 'Chapter four is not a chapter', 'Nobody called', 'Legs of stone', 'Dinner on the roof', 'Too many tabs', 'The good kind of tired'];
    const why = ['Too tired', 'Too tired', 'I kept scrolling', 'Afraid of the answer'];
    let no = 1;
    for (let i = 47; i >= 1; i--) {
      const key = addDays(today, -i);
      if ([44, 31, 30, 19, 9, 4].includes(i)) continue;
      const d = blankDay(key);
      d.setAt = atTime(key, '07:20');
      const n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const [text, goalId] = texts[(i + k * 2) % texts.length], v = r();
        const l = { ...blankLine(text), id: `${key}-${k}`, goalId, time: k ? '' : '08:00', state: v < 0.66 ? 'inked' as const : v < 0.8 ? 'partial' as const : 'left' as const };
        if (l.state === 'left') l.reason = why[Math.floor(r() * 4)];
        else l.doneAt = atTime(key, `${String(8 + Math.floor(r() * 4)).padStart(2, '0')}:15`);
        d.lines.push(l);
      }
      d.answers = promptsFor(key);
      d.answers[0].text = 'Woke before the alarm and lay there listening to the water tank fill. The morning went to the draft; the afternoon went to the phone. Walked to the shop the long way.';
      d.answers[1].text = 'I did not reopen the argument with Dev when I could have.';
      if (i % 2) d.answers[2].text = 'Two hours disappeared after lunch.';
      if (i % 3) d.answers[3].text = ['I write better before I have spoken to anyone.', 'The dread was bigger than the phone call.', 'If the shoes are by the door, I go.'][i % 3];
      d.headline = heads[hash(key) % heads.length];
      d.mood = { x: r(), y: r() };
      d.no = no++;
      d.printedAt = atTime(key, '22:10');
      if (i === 1) d.tomorrow = 'Fix chapter four';
      db.days[key] = d;
    }
    const c = document.createElement('canvas');
    c.width = c.height = 600;
    const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, '#eee'); g.addColorStop(1, '#777');
    x.fillStyle = g; x.fillRect(0, 0, 600, 600);
    x.fillStyle = '#222'; x.beginPath(); x.arc(300, 420, 210, Math.PI, 0); x.fill(); x.fillStyle = '#fafafa'; x.beginPath(); x.arc(400, 160, 70, 0, 7); x.fill();
    await putPhoto('labphoto', c.toDataURL('image/jpeg', 0.8));
    const p = db.days[addDays(today, -2)];
    if (p) p.notes.push({ id: 'n1', at: atTime(p.key, '17:40'), text: 'The hill behind the station', photo: 'labphoto' });
  }
  if (seed === 'full' || seed === 'some') {
    const d = blankDay(today);
    d.setAt = atTime(today, '07:42');
    d.lines = [
      { ...blankLine('Call the bank'), id: 'l1', time: '11:00', cue: 'after coffee', obstacle: 'they put me on hold', plan: 'read a chapter while I wait', least: 'find the number', moved: 3 },
      { ...blankLine('Fix chapter four'), id: 'l2', goalId: seed === 'full' ? 'g1' : null, least: 'open the file' },
      { ...blankLine('Run'), id: 'l3', cue: 'before dinner' },
    ];
    if (q.get('inked')) { d.lines[1].state = 'inked'; d.lines[1].doneAt = atTime(today, '09:32'); }
    d.notes.push({ id: 'm1', at: atTime(today, '09:10'), text: 'The tea seller remembered my name.', photo: null });
    db.days[today] = d;
  }
  if (seed === 'long') {
    const d = blankDay(today);
    d.setAt = atTime(today, '07:42');
    d.lines = ['Finish the quarterly accounts reconciliation for the shop upstairs now', 'Apologise', 'Internationalisation documentation'].map((text, i) => ({ ...blankLine(text), id: 'x' + i }));
    db.days[today] = d;
  }
  if (q.get('gallery')) requestAnimationFrame(() => void gallery());
  if (q.get('unset')) delete db.days[today];
  localStorage.setItem('forme', JSON.stringify(db));
}

async function gallery() {
  await document.fonts.ready;
  const { drawPrint, RATIO } = await import('./lib/print');
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;grid-template-columns:repeat(6,1fr);background:#222;gap:6px';
  const heads = ['Rain, and 300 words', 'Nobody called', 'The good kind of tired', 'Slept through all of it', 'Dinner on the roof', 'A small win'];
  for (let m = 1; m <= 12; m++) {
    const day = blankDay(`2026-${String(m).padStart(2, '0')}-1${m % 9}`), r = rng(m * 31), c = document.createElement('canvas');
    Object.assign(day, { headline: heads[m % 6], mood: { x: r(), y: r() }, no: m * 9, lines: [{ ...blankLine('Write 300 words'), state: 'inked' }, { ...blankLine('Run'), state: m % 3 ? 'inked' : 'left' }].slice(0, 1 + (m % 2)) });
    c.width = 380;
    c.height = 380 * RATIO;
    c.style.width = '100%';
    drawPrint(c.getContext('2d')!, 380, day, {});
    host.append(c);
  }
  document.body.append(host);
}
