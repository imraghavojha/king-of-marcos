// The writing on the picture in the game itself, where the ground is brightest. In each place he looks round in eight directions with Tab held, and somebody speaks. Each still view is measured twice: as it was before 1 January 2027 and as it is.
//   node tests/client/bright-game.mjs 08-command-performance:wardrobe,10-epiphany:list [folder]        One page and one job in the picture queue, about 20 s a place, Low.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';
import { room } from '../../tools/play/pages.mjs';
import { contrast } from './contrast.mjs';

const places = process.argv[2].split(',').map((p) => p.split(':')), out = process.argv[3] ?? 'reports/bright'; mkdirSync(out, { recursive: true });
const OLD = '.hud *, #ui > .line, #ui > .line * { text-shadow: 0 1px 3px rgb(0 0 0 / .75) !important; } .hud *::before, #ui > .line::before { display: none !important; } .mark::before { display: block !important; } .hud, #ui > .line { zoom: 1 !important; }';
let server, browser, end, red = 0;
try {
  await room(1); end = await takeTurn('picture');
  server = await createServer({ cacheDir: `node_modules/.vite-bright-${places[0][0].slice(0, 2)}`, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, forwardConsole: false } }); await server.listen();
  browser = await chrome(); const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  for (const [mission, act] of places) try {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lab&go&play&person&mission=${mission}&tier=low&drs=0&act=${encodeURIComponent(act)}`);
    await page.waitForFunction(() => window.__game?.ready && window.__game.ctx.snapshot, null, { timeout: 90_000 }); await page.waitForTimeout(2500);
    await page.evaluate(() => { window.__game.lab.command({ do: 'god', on: true }); }); await page.keyboard.down('Tab');
    const worst = { old: {}, now: {} };
    for (let k = 0; k < 8; k++) {
      await page.evaluate((k) => { const g = window.__game; g.pause(false); g.view.yaw += Math.PI / 4; g.view.pitch = k % 2 ? -0.35 : 0; g.modules.find((m) => m.name === 'ui').events([{ type: 'line', speaker: 'student', id: 'That awning was four hundred dollars.' }], g.ctx); }, k);
      await page.waitForTimeout(k ? 650 : 1500); await page.evaluate(() => window.__game.pause(true)); await page.waitForTimeout(80);
      for (const when of ['old', 'now']) {
        const style = when === 'old' ? await page.addStyleTag({ content: OLD }) : null;
        for (const f of await contrast(page, ['.line.on', '.goal.on'])) if (f.width) { const w = worst[when][f.q]; if (!w || f.box < w.box) { worst[when][f.q] = { ...f, k }; await page.screenshot({ path: join(out, `${mission.slice(0, 2)}-${act}-${f.q.slice(1, 5)}-${when}.jpg`), type: 'jpeg', quality: 86 }); } }
        await style?.evaluate((n) => n.remove());
      }
    }
    await page.keyboard.up('Tab');
    const say = (w) => Object.entries(w).map(([q, f]) => `${q} ${f.box} beside the letters ${f.edge} (direction ${f.k})`).join(', '), low = ['.line.on', '.goal.on'].filter((q) => worst.now[q] && (worst.now[q].box < (q === '.goal.on' ? 3 : 4.5) || worst.now[q].edge < (q === '.goal.on' ? 3 : 4.5))); red += low.length;
    console.log(`${mission} ${act}: before ${say(worst.old)}; now ${say(worst.now)}${low.length ? `  RED ${low}` : ''}`);
  } catch (error) { red++; console.log(`${mission} ${act}: RED ${String(error.message).split('\n')[0]}`); }
} finally { await browser?.close(); await server?.close(); await end?.(); }
console.log(red ? `${red} red` : 'ok'); process.exit(red ? 1 : 0);
