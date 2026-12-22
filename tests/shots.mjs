// Usage: node tests/shots.mjs <outDir> <group...>   Needs a lab build: FORME_LAB=1 npx vite build --outDir <dir>, passed as LAB_DIR.
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { scenarios } from './scenarios.mjs';

const [, , out, ...groups] = process.argv;
const root = process.env.LAB_DIR;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = http.createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname;
  try { const b = await readFile(join(root, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': types[extname(p)] ?? 'text/html' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const port = server.address().port;
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--hide-scrollbars'] });
const picked = Object.entries(scenarios).filter(([n]) => !groups.length || groups.some((g) => n.startsWith(g)));
let failed = 0;
async function run([name, s]) {
  const context = await browser.createBrowserContext(), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
  await page.setViewport({ width: s.w ?? 390, height: s.h ?? 844, deviceScaleFactor: s.dpr ?? Number(process.env.DPR ?? 1), isMobile: true, hasTouch: true });
  if (s.calm) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  let n = 0;
  const t = {
    page, wait: (ms) => new Promise((ok) => setTimeout(ok, ms)),
    open: async (q) => { await page.goto(`http://127.0.0.1:${port}/?${q}`); await page.waitForSelector('.screen'); await t.wait(700); },
    shot: async (tag = '') => page.screenshot({ path: join(out, `${name}${tag || (n++ ? n : '')}.png`) }),
    tap: async (text, sel = 'button') => {
      const h = await page.evaluateHandle((x, s2) => [...document.querySelectorAll(s2)].filter((e) => e.offsetParent !== null && !e.closest('[inert]') && (e.textContent.trim().startsWith(x) || e.getAttribute('aria-label')?.startsWith(x))).pop(), text, sel);
      if (!h.asElement()) throw new Error(`no "${text}"`);
      await h.asElement().click(); await t.wait(500);
    },
    drag: async (x1, y1, x2, y2, steps = 14) => { await page.mouse.move(x1, y1); await page.mouse.down(); for (let i = 1; i <= steps; i++) { await page.mouse.move(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps); await t.wait(12); } await page.mouse.up(); await t.wait(700); },
    db: () => page.evaluate(() => JSON.parse(localStorage.getItem('forme'))),
    ok: (c, m) => { if (!c) throw new Error(m); },
    overflow: async () => { const o = await page.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('button,p,h1,h2,li,label,span,input,textarea')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && e.offsetParent && (r.right > W + 1 || r.left < -1) && !e.closest('[data-bleed]'); }).map((e) => e.className + ':' + e.textContent.slice(0, 30)); }); if (o.length) throw new Error('overflow ' + JSON.stringify(o.slice(0, 5))); },
  };
  try { await s.run(t); if (errors.length) throw new Error(errors.join(' | ')); console.log('ok  ', name); }
  catch (e) { failed++; console.log('FAIL', name, e.message.slice(0, 600)); await t.shot('-FAIL').catch(() => {}); }
  await context.close();
}
const queue = [...picked];
await Promise.all([0, 1].map(async () => { while (queue.length) await run(queue.shift()); }));
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
