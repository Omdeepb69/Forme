import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const D = '2026-12-22T';
const lineAt = (t, i) => t.page.evaluate((k) => { const r = document.querySelectorAll('[data-line]')[k].getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width }; }, i);
export const scenarios = {
  'today-morning': { run: async (t) => { await t.open(`now=${D}08:10&seed=some`); await t.shot(); await t.overflow(); } },
  'today-late': { run: async (t) => {
    await t.open(`now=${D}18:40&seed=full&inked=1`); await t.shot();
    const l = await lineAt(t, 0);
    await t.page.mouse.move(l.x + 5, l.y); await t.page.mouse.down();
    for (let i = 1; i < 12; i++) { await t.page.mouse.move(l.x + 5 + l.w * 0.045 * i, l.y); await t.wait(15); }
    await t.shot('-mid'); await t.page.mouse.up(); await t.wait(900);
    t.ok((await t.db()).days['2026-12-22'].lines[0].state === 'standing', 'a half roll must not ink the line');
    await t.drag(l.x + 5, l.y, l.x + l.w - 4, l.y); await t.wait(500); await t.shot('-inked');
    t.ok((await t.db()).days['2026-12-22'].lines[0].state === 'inked', 'a full roll inks the line');
    await t.overflow();
  } },
  'today-night': { run: async (t) => { await t.open(`now=${D}22:40&seed=full`); await t.shot(); } },
  'onboard': { run: async (t) => {
    await t.open(`now=${D}09:00&seed=new`); await t.shot('-1'); await t.page.type('#name', 'Omdeep'); await t.tap('That'); await t.wait(1200); await t.shot('-2');
    const l = await lineAt(t, 0); await t.drag(l.x + 4, l.y, l.x + l.w - 4, l.y); await t.wait(700); await t.shot('-3'); await t.tap('Go on');
    await t.drag(60, 450, 160, 400); await t.drag(160, 400, 300, 470); await t.shot('-4'); await t.tap('That'); await t.shot('-5'); await t.tap('Open'); await t.wait(700); await t.shot('-6'); await t.overflow();
    t.ok((await t.db()).settings.name === 'Omdeep', 'name saved');
  } },
  'compose': { run: async (t) => {
    await t.open(`now=${D}07:30&seed=full&unset=1`); await t.shot('-invite'); await t.tap('Set today'); await t.wait(700); await t.shot('-1');
    await t.page.type('.stick textarea', 'Walk to the river and back'); await t.shot('-live'); await t.page.keyboard.press('Enter'); await t.wait(900); await t.shot('-sentence'); await t.overflow();
    await t.tap('Done'); await t.page.evaluate(() => document.querySelector('.compose, .layer .screen').scrollTo(0, 9999)); await t.wait(300); await t.shot('-sign');
    const b = await t.page.evaluate(() => { const r = document.querySelector('.sign').getBoundingClientRect(); return [r.left + 100, r.top + 50]; });
    await t.page.mouse.move(...b); await t.page.mouse.down(); await t.wait(800); await t.shot('-signing'); await t.wait(1600); await t.page.mouse.up(); await t.wait(1600); await t.shot('-set');
    t.ok((await t.db()).days['2026-12-22'].setAt, 'the day is set');
  } },
  'begin': { run: async (t) => { await t.open(`now=${D}14:00&seed=full`); await t.tap('Fix chapter'); await t.wait(300); await t.shot('-panel'); await t.tap('Begin'); await t.wait(1500); await t.shot('-1'); await t.overflow(); } },
  'evening': { run: async (t) => {
    await t.open(`now=${D}22:05&seed=full&inked=1`); await t.tap('Print the day'); await t.wait(500); await t.shot('-lines'); await t.overflow();
    await t.page.type('.why', 'The queue was forty minutes'); await t.tap('That’s the truth'); await t.shot('-write');
    await t.page.type('.write', 'Rain until four. I fixed the chapter by cutting it in half.'); await t.tap('Next'); await t.tap('Skip'); await t.tap('Skip'); await t.tap('Skip'); await t.wait(400); await t.shot('-shape');
    await t.drag(195, 380, 310, 330); await t.shot('-shape2'); await t.tap('That’s today'); await t.shot('-headline'); await t.page.type('.stick input', 'Half a chapter, twice as good'); await t.shot('-headline2');
    await t.tap('Use it'); await t.page.type('.stick input', 'Ring the bank at nine'); await t.shot('-tomorrow'); await t.tap('Leave it'); await t.shot('-pull0');
    await t.page.mouse.move(195, 200); await t.page.mouse.down(); for (let i = 1; i < 9; i++) { await t.page.mouse.move(195, 200 + i * 15); await t.wait(15); } await t.shot('-pull1'); for (let i = 9; i < 24; i++) { await t.page.mouse.move(195, 200 + i * 15); await t.wait(15); } await t.page.mouse.up(); await t.wait(2300); await t.shot('-done');
    const d = (await t.db()).days['2026-12-22']; t.ok(d.printedAt && d.headline && d.tomorrow, 'the day is printed'); t.ok(d.lines[0].reason.includes('queue'), 'reason kept');
    await t.tap('Goodnight'); await t.wait(3600); await t.shot('-after');
  } },
  'pages': { run: async (t) => {
    await t.open(`now=${D}12:10&seed=full`); await t.tap('Pages'); await t.wait(500); await t.shot('-1'); await t.overflow(); await t.page.evaluate(() => document.querySelector('main .screen').scrollTo(0, 700)); await t.wait(300); await t.shot('-2');
    await t.page.evaluate(() => document.querySelector('main .screen').scrollTo(0, 0)); await t.page.evaluate(() => [...document.querySelectorAll('button.day')].find((b) => b.ariaLabel.startsWith('Sunday 20')).click()); await t.wait(700); await t.shot('-view'); await t.page.evaluate(() => document.querySelector('.layer .screen').scrollTo(0, 520)); await t.wait(300); await t.shot('-view2'); await t.overflow();
    await t.drag(300, 400, 80, 405); await t.shot('-turned');
  } },
  'week': { run: async (t) => { await t.open(`now=${D}12:10&seed=full`); await t.tap('Pages'); await t.page.evaluate(() => document.querySelectorAll('.read')[2].click()); await t.wait(700); await t.shot('-1'); await t.overflow(); await t.page.evaluate(() => document.querySelector('.layer .screen').scrollTo(0, 760)); await t.wait(200); await t.shot('-2'); await t.page.evaluate(() => document.querySelector('.layer .screen').scrollTo(0, 9999)); await t.wait(200); await t.shot('-3'); } },
  'goals': { run: async (t) => {
    await t.open(`now=${D}12:10&seed=full`); await t.tap('Ambitions'); await t.shot('-1'); await t.tap('Finish the novel'); await t.wait(400); await t.shot('-view'); await t.overflow(); await t.tap('Close'); await t.tap('Name another'); await t.page.type('.name', 'Learn to swim'); await t.shot('-new'); await t.tap('Begin it'); await t.wait(300); await t.tap('Write the letter'); await t.page.type('section textarea', 'Hello from the shallow end.'); await t.tap('Seal it'); await t.shot('-sealed');
    t.ok((await t.db()).goals.length === 3, 'ambition saved');
  } },
  'settings': { run: async (t) => { await t.open(`now=${D}12:10&seed=empty`); await t.tap('Settings'); await t.wait(500); await t.shot('-1'); await t.overflow(); } },
  'empty': { run: async (t) => { await t.open(`now=${D}23:30&seed=empty`); await t.shot('-today'); await t.tap('Pages'); await t.shot('-pages'); await t.tap('Ambitions'); await t.shot('-goals'); } },
  'edge-small': { w: 320, h: 568, run: async (t) => {
    await t.open(`now=${D}15:10&seed=long`); await t.shot('-long'); await t.overflow(); await t.page.evaluate(() => document.querySelector('main .screen').scrollTo(0, 9999)); await t.wait(200); await t.shot('-long2');
    await t.tap('Ambitions'); await t.overflow(); await t.tap('Pages'); await t.overflow(); await t.shot('-pages');
  } },
  'edge-1am': { run: async (t) => { await t.open('now=2026-12-23T01:10&seed=keep'); await t.open('now=2026-12-23T01:10&seed=some&today=2026-12-22'); await t.shot(); t.ok((await t.page.evaluate(() => document.querySelector('header').textContent)).includes('Tuesday 22'), '1 am still belongs to Tuesday'); } },
  'edge-late': { run: async (t) => {
    await t.open(`now=${D}18:00&seed=some`); await t.open('now=2026-12-23T08:00&seed=keep'); await t.shot('-offer'); await t.tap('Tuesday was never'); await t.wait(400); await t.shot('-evening');
    await t.tap('That’s the truth'); await t.page.type('.write', 'Half a sentence'); await t.wait(500);
    await t.open('now=2026-12-23T08:05&seed=keep'); await t.tap('Tuesday was never'); await t.wait(300);
    t.ok((await t.page.evaluate(() => document.querySelector('.write')?.value)) === 'Half a sentence', 'the draft and its step survive a reload');
    await t.tap('Next'); for (let i = 0; i < 3; i++) await t.tap('Skip'); await t.tap('That’s'); await t.tap('Use this'); await t.tap('Print without'); await t.wait(1800); await t.shot('-done'); await t.tap('Put it'); await t.wait(3300); await t.shot('-page');
    const d = await t.db(); t.ok(d.days['2026-12-22'].printedAt && !d.days['2026-12-23']?.printedAt, 'only yesterday is printed');
    await t.tap('Close'); await t.tap('Set today'); await t.wait(400); t.ok((await t.db()).draft.length === 0, 'lines are not carried unasked');
  } },
  'edge-stuck': { run: async (t) => {
    await t.open(`now=${D}18:00&seed=some`); await t.open('now=2026-12-23T08:00&seed=keep'); await t.tap('Set today'); await t.wait(500); await t.shot(); await t.overflow();
    const d = (await t.db()).draft; t.ok(d.length === 3 && d[0].moved === 4, 'unprinted lines come back with their count'); t.ok(!(await t.page.$('.sign')), 'a stuck line must be settled before signing');
    await t.tap('Let it go'); t.ok(await t.page.$('.sign'), 'then it can be signed');
  } },
  'edge-away': { run: async (t) => { await t.open(`now=${D}18:00&seed=full`); await t.open('now=2027-01-04T08:00&seed=keep'); await t.shot('-invite'); await t.tap('Pages'); await t.shot('-pages'); await t.overflow(); } },
  'edge-calm': { calm: true, run: async (t) => { await t.open(`now=${D}22:00&seed=full`); await t.tap('Print the day'); await t.tap('That’s the truth'); await t.tap('Too tired'); await t.tap('That’s'); await t.tap('Use this'); await t.tap('Nothing yet'); await t.tap('Print without'); await t.wait(700); await t.tap('Goodnight'); await t.wait(900); t.ok((await t.db()).days['2026-12-22'].printedAt, 'printed with the short path'); await t.shot(); } },
  'edge-undo': { run: async (t) => { await t.open(`now=${D}14:00&seed=some`); await t.tap('Fix chapter'); await t.tap('It’s done'); await t.tap('Undo'); await t.wait(600); t.ok((await t.db()).days['2026-12-22'].lines[1].state === 'standing', 'undo stands the line back up'); await t.tap('Note in the margin'); await t.page.type('.panel textarea', 'A kite over the station'); await t.shot('-note'); await t.tap('Keep it'); await t.wait(500); t.ok((await t.db()).days['2026-12-22'].notes.length === 2, 'note kept'); } },
  'edge-export': { run: async (t) => {
    await t.open(`now=${D}14:00&seed=full`);
    const before = await t.db(); const dl = mkdtempSync(join(tmpdir(), 'forme-'));
    const c = await t.page.createCDPSession(); await c.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl, browserContextId: t.page.browserContext().id });
    await t.page.evaluate(() => [...document.querySelectorAll('.settings')][0].click()); await t.wait(500); await t.tap('Save a copy'); await t.wait(900);
    await t.open(`now=${D}14:00&seed=empty`); await t.tap('Settings'); await t.wait(500);
    const input = await t.page.$('input[type=file]'); await input.uploadFile(dl + '/forme-2026-12-22.json'); await t.wait(500); await t.shot(); await t.tap('Replace this book'); await t.wait(800);
    const after = await t.db(); t.ok(Object.keys(after.days).length === Object.keys(before.days).length && after.goals.length === 2, 'a saved copy restores in full');
  } },
  'months': { w: 1170, h: 1240, run: async (t) => { await t.open('now=2026-12-22T12:00&seed=empty&gallery=1'); await t.wait(1500); await t.shot(); } },
  'half-evening': { run: async (t) => {
    await t.open(`now=${D}18:00&seed=some`); await t.tap('Print early'); await t.page.type('.why', 'The queue'); await t.tap('That’s the truth'); await t.tap('Back'); await t.tap('Close'); await t.wait(500); await t.shot(); await t.overflow();
    const txt = await t.page.evaluate(() => document.querySelector('main').textContent); t.ok(!/Done at|down in ink/.test(txt), 'leaving the evening early keeps lines standing');
    t.ok((await t.db()).days['2026-12-22'].lines.every((l) => l.state === 'standing'), 'state is untouched');
    await t.open('now=2026-12-23T08:00&seed=keep'); await t.tap('Set today'); t.ok((await t.db()).draft.length === 3, 'they still carry over');
  } },
  'half-draft': { run: async (t) => {
    await t.open(`now=${D}07:30&seed=full&unset=1`); await t.tap('Set today'); await t.page.type('.stick textarea', 'Buy lamp oil'); await t.page.keyboard.press('Enter'); await t.wait(500); await t.tap('Close');
    await t.page.evaluate(() => { const d = JSON.parse(localStorage.forme); d.days['2026-12-22'] = { ...d.days['2026-12-21'], key: '2026-12-22', lines: [], setAt: null, tomorrow: 'Call the dentist' }; localStorage.forme = JSON.stringify(d); window.stop(); });
    await t.page.evaluate(() => { const v = localStorage.forme; addEventListener('pagehide', () => { localStorage.forme = v; }); });
    await t.open('now=2026-12-23T08:00&seed=keep'); await t.tap('Set today'); await t.wait(500); const x = (await t.db()).draft.map((l) => l.text); t.ok(x[0] === 'Call the dentist' && x.includes('Buy lamp oil') && !x.includes('Fix chapter four'), 'a stale draft is reseeded: ' + x);
  } },
  'half-note': { run: async (t) => {
    await t.open(`now=${D}07:30&seed=empty`); await t.tap('Note in the margin'); await t.page.type('.panel textarea', 'Frost on the scooter seat'); await t.tap('Keep it'); await t.wait(600); await t.shot();
    t.ok(await t.page.evaluate(() => !!document.querySelector('[data-line][aria-label^="Set today"]') && !document.body.textContent.includes('Nothing set')), 'a note leaves the invitation intact');
    await t.open('now=2026-12-23T08:00&seed=keep'); await t.tap('Tuesday was never'); await t.tap('Close'); await t.tap('Pages'); await t.tap('Tuesday 22'); await t.wait(400); await t.shot('-page'); t.ok((await t.page.evaluate(() => document.querySelector('.layer').textContent)).includes('Frost'), 'a note-only day can still be reached');
  } },
  'half-add': { run: async (t) => {
    await t.open(`now=${D}07:30&seed=empty`); await t.tap('Set today');
    const sign = async () => { const b = await t.page.evaluate(() => { const e = document.querySelector('.sign'); e.scrollIntoView(); const r = e.getBoundingClientRect(); return [r.left + 100, r.top + 50]; }); await t.page.mouse.move(...b); await t.page.mouse.down(); await t.page.waitForFunction(() => !document.querySelector('.sign'), { timeout: 9000 }); await t.page.mouse.up(); await t.wait(1500); };
    await t.page.type('.stick textarea', 'Run'); await t.page.keyboard.press('Enter'); await t.wait(500); await sign(); await t.tap('Run'); await t.tap('It’s done'); await t.tap('Add a line'); await t.wait(400); await t.shot(); await t.page.type('.stick textarea', 'Ring home'); await t.page.keyboard.press('Enter'); await t.wait(500); await sign(); await t.shot('-both');
    const l = (await t.db()).days['2026-12-22'].lines; t.ok(l.length === 2 && l[0].state === 'inked' && l[1].state === 'standing', 'adding a line keeps the inked one');
  } },
};
