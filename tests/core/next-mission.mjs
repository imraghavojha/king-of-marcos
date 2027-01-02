// From one mission to the next, in the real pages with the real picture at Low: the mission from its last act, its closing film seen and skipped, the save, the way on offered, the next mission
// opened by that line, and the player walks in it. After the last one: the credits and back to the title. The hand of last-act.mjs puts the player where he would have to go; the closing itself,
// the save, the screens and the next page are the game's own. One page, one job in the picture queue, a minute to a minute and a half for each mission.
//   node tests/core/next-mission.mjs [from] [to] [folder]
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';
import { room } from '../../tools/play/pages.mjs';
import { headless } from '../stage/film/headless.mjs';

const from = Number(process.argv[2] ?? 1), to = Number(process.argv[3] ?? 16), out = process.argv[4] ?? 'reports/core/next-mission'; mkdirSync(out, { recursive: true });
const rest = (ms) => new Promise((r) => setTimeout(r, ms)); let vite, browser, end, red = 0;
/** The simulation's worker with the hand in it. */
const helped = (was) => {
  const body = 'import { lastAct } from "/tests/core/last-act.mjs"; let hand = null;\n' + was.replace('let game = await make();', '$& if (new URLSearchParams(self.name).has("last")) hand = lastAct(game);')
    .replace(/\w+\.input\(data\.player, data\.frame\);/, '$& hand?.before();').replace(/postMessage\(\{\s*type: ["']tick["']/, 'if (hand) { hand.after(events); if (hand.told.complete && !hand.said) { hand.said = true; console.info("LASTACT " + JSON.stringify(hand.told)); } }\n$&');
  if (!/hand = lastAct/.test(body) || !/hand\?\.before/.test(body) || !/LASTACT/.test(body)) throw Error('the worker has changed, the hand does not fit any more'); return body;
};
try {
  vite = await createServer({ cacheDir: 'node_modules/.vite-next-mission', logLevel: 'error', server: { port: 5950, strictPort: false, hmr: false, forwardConsole: false, watch: null } }); await vite.listen();
  helped(await (await fetch(`http://localhost:${vite.config.server.port}/src/client/core/solo-worker.ts?worker_file&type=module`)).text()); await vite.warmupRequest('/src/client/core/main.ts').catch(() => {});
  await room(1); end = await takeTurn('picture');
  const home = `http://localhost:${vite.config.server.port}/`; browser = await chrome(); const page = await browser.newPage({ viewport: { width: 960, height: 540 } }); page.setDefaultTimeout(30_000); await headless(page);
  let errors = [], told = null;
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { const t = m.text(); if (t.startsWith('LASTACT ')) told = JSON.parse(t.slice(8)); else if (m.type() === 'error') errors.push(t.slice(0, 300)); });
  await page.addInitScript(([done, at]) => { if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' })); if (!localStorage.getItem('kom-save')) localStorage.setItem('kom-save', JSON.stringify({ version: 2, done, campaign: {}, character: 'raghav', name: '', difficulty: 'regular', at })); }, [CAMPAIGN.slice(0, from - 1), CAMPAIGN[from - 1]]);
  await page.route((u) => u.pathname.endsWith('/solo-worker.ts'), async (route) => { const response = await route.fetch(); await route.fulfill({ response, body: helped(await response.text()) }); });
  const lit = () => page.evaluate(() => document.activeElement?.textContent ?? '').catch(() => ''), shoot = (name) => page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 78, timeout: 8000 }).catch(() => {});
  const press = (key) => page.keyboard.press(key, { delay: 70 }).catch((e) => { if (!/context was destroyed|navigat/i.test(e.message)) throw e; });
  const enter = async (mission) => { const t = Date.now(); await page.waitForURL((u) => u.searchParams.get('mission') === mission, { timeout: 20_000 }); await page.waitForFunction(() => document.activeElement?.textContent === 'Start', null, { timeout: 150_000, polling: 100 }); await press('Enter'); await page.waitForFunction(() => window.__game?.ctx.snapshot?.players.length && !document.querySelector('#ui > .card:not(.off)'), null, { timeout: 60_000, polling: 50 }); return (Date.now() - t) / 1000; };
  const look = () => page.evaluate(async () => { const { SCENES, ENDS } = await import('/src/client/stage/film/index.ts'), f = window.__game.ctx.film, names = { ...SCENES, ...Object.fromEntries(Object.entries(ENDS).map(([m, s]) => ['end of ' + m, s])) }; return { active: !!f?.active, holds: !!f?.holds, t: f?.time ?? 0, closes: !!f?.closes, name: f?.active ? Object.keys(names).find((k) => names[k] === f.scene) ?? '?' : '', screen: document.querySelector('.screen.comes')?.innerText.replace(/\s+/g, ' ') ?? '' }; });
  /** Holds the key until the film is gone. */
  const skip = async () => { const t = Date.now(); await page.keyboard.down('Space'); while ((await look()).active && Date.now() - t < 20_000) await rest(60); await page.keyboard.up('Space'); return (await look()).active ? null : (Date.now() - t) / 1000; };
  for (let k = from; k <= to; k++) {
    const id = CAMPAIGN[k - 1], next = CAMPAIGN[k], n = id.slice(0, 2), row = { mission: id, next: next ?? 'credits', ok: false, films: [] }, began = Date.now(); errors = []; told = null; let step = 'opens at its last act';
    try {
      await page.goto(`${home}?mission=${id}&last=1`); row.load = await enter(id); step = 'comes to its end'; await shoot(`${n}a-last-act`);
      // Whatever film runs is looked at for a second and a half, then skipped. The last one is the closing.
      for (const t = Date.now(); ; await rest(80)) {
        const now = await look(); if (now.screen) break; if (Date.now() - t > 160_000) throw Error('no end after 160 s');
        if (now.active && now.t > 1.5) { await shoot(`${n}b-film-${now.name.replace(/\W+/g, '-')}`); const film = { name: now.name, closes: now.closes, at: +now.t.toFixed(1) }; row.films.push(film); film.skip = await skip(); if (film.skip === null) throw Error(`the film ${now.name} cannot be skipped`); }
      }
      row.end = told; await page.waitForTimeout(500); row.screen = (await look()).screen; await shoot(`${n}c-end`);
      /* 4 has none: they stand before the lit town, and the picture goes dark. */ if (id !== '04-new-year' && !row.films.some((f) => f.closes)) errors.push('no closing film was seen');
      step = 'is kept as finished'; row.save = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('kom-save')); return { done: s.done, at: s.at }; });
      if (!row.save.done.includes(id) || (next && row.save.at !== next)) throw Error(`the save says ${JSON.stringify(row.save)}`); row.save = `${row.save.done.length} done, on with ${row.save.at}`;
      if (next) {
        step = 'offers the next'; row.offers = await lit(); if (/^(Leave|Credits|)$/.test(row.offers)) throw Error(`the light is on "${row.offers}"`); await press('Enter'); step = 'opens the next'; row.nextLoad = await enter(next);
        step = 'the player walks in the next'; const t = Date.now(); let moved = 0; await page.waitForTimeout(600); row.opening = (await look()).name || 'none'; let held = (await look()).active ? await skip() : 0; if (held === null) throw Error('its first film cannot be skipped');
        const at = () => page.evaluate(() => { const c = window.__game.ctx, me = c.local?.state ?? c.snapshot.players[0]; return { p: [...me.position], act: c.snapshot.objective?.id, vehicle: me.vehicle }; });
        for (let i = 0; i < 40 && moved < 0.5; i++) { const was = await at(), key = 'wsad'[i % 4]; await page.keyboard.down(key); await page.waitForTimeout(700); await page.keyboard.up(key); const now = await at(); moved = Math.hypot(now.p[0] - was.p[0], now.p[2] - was.p[2]); row.act = now.act + (now.vehicle !== null ? ' (in a vehicle)' : ''); }
        row.moved = +moved.toFixed(1); row.control = +((Date.now() - t) / 1000).toFixed(1); await shoot(`${n}d-next`); if (moved < 0.5) throw Error(`he moves ${moved.toFixed(2)} m`);
      } else {
        step = 'the credits'; for (let i = 0; i < 6 && await lit() !== 'Credits'; i++) await press('ArrowDown'); await press('Enter'); await page.waitForFunction(() => (document.querySelector('.credits')?.textContent ?? '').length > 200); row.credits = await page.evaluate(() => document.querySelector('.credits').textContent.length); await shoot(`${n}d-credits`); await press('Escape'); await page.waitForTimeout(400);
        step = 'back to the title'; if (await lit() !== 'Credits') throw Error(`out of the credits the light is on "${await lit()}"`); await press('ArrowDown'); if (await lit() !== 'Leave') throw Error(`not Leave but "${await lit()}"`); await press('Enter'); await page.getByRole('button', { name: /^Play( alone)?$/ }).waitFor() /* the browser says Play, the app Play alone */; await page.waitForTimeout(800); row.title = await page.evaluate(() => document.querySelector('#ui').innerText.replace(/\s+/g, ' ')); await shoot(`${n}e-title`);
      }
      row.ok = errors.length === 0; if (errors.length) step = 'errors in the page';
    } catch (error) { row.why = `${step}: ${String(error.message).split('\n')[0].slice(0, 260)}`; row.says = await page.evaluate(() => document.querySelector('#ui')?.innerText.replace(/\s+/g, ' ').slice(0, 200) ?? '').catch(() => '?'); await shoot(`${n}x-red`); }
    row.errors = [...new Set(errors)]; row.took = Math.round((Date.now() - began) / 1000); if (!row.ok) red++; console.log(JSON.stringify(row)); appendFileSync(join(out, 'rows.jsonl'), JSON.stringify(row) + '\n');
  }
} catch (error) { red++; console.log('STOPPED', String(error.stack ?? error).slice(0, 800)); }
finally { await browser?.close().catch(() => {}); await vite?.close().catch(() => {}); await end?.(); }
process.exit(red ? 1 : 0);
