// The mark of the way in the game itself, when it has come to rest (it moves aside within a third of a second): he looks straight at where he has to go, from 24 directions of the view around it, with Tab held. Counts the pictures in which the mark or its metres lie on a body: as it was before 1 January 2027 (the same still picture, the mark where the place is) and as it is.
//   node tests/client/mark-game.mjs 12-curtain-call:quiet,09-top-down:lean [folder]        One page and one job in the picture queue, about 25 s a place, Low.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';
import { room } from '../../tools/play/pages.mjs';

const places = process.argv[2].split(',').map((p) => p.split(':')), out = process.argv[3] ?? 'reports/mark'; mkdirSync(out, { recursive: true });
let server, browser, end, red = 0;
try {
  await room(1); end = await takeTurn('picture');
  server = await createServer({ cacheDir: `node_modules/.vite-mark-${places[0][0].slice(0, 2)}`, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, forwardConsole: false } }); await server.listen();
  browser = await chrome(); const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  for (const [mission, act] of places) try {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lab&go&play&person&mission=${mission}&tier=low&drs=0&act=${encodeURIComponent(act)}`);
    await page.waitForFunction(() => window.__game?.ready && window.__game.ctx.snapshot, null, { timeout: 90_000 }); await page.waitForTimeout(2500);
    await page.evaluate(() => { window.__game.lab.command({ do: 'god', on: true }); }); await page.keyboard.down('Tab');
    const n = { looked: 0, was: 0, is: 0 };
    for (let k = 0; k < 24; k++) {
      const found = await page.evaluate(async (k) => {
        const g = window.__game, c = g.ctx, { bodies } = await import('/src/client/ui/bodies.ts'), wait = (ms) => new Promise((done) => setTimeout(done, ms));
        g.pause(false);
        const me = c.local.state, target = () => c.snapshot.players.find((p) => p.id === me.id)?.way ?? c.snapshot.objective?.target, off = ((k % 8) - 3.5) * 0.06, pitch = [-0.25, -0.05, 0.1][Math.floor(k / 8)];
        // Twice: the camera goes round him, so the way to the place turns a little with it.
        for (let i = 0; i < 2; i++) { const to = target(); if (!to) return null; const e = c.camera.matrixWorld.elements, d = Math.atan2(to[0] - e[12], to[2] - e[14]) - Math.atan2(-e[8], -e[10]); g.view.yaw += Math.atan2(Math.sin(d), Math.cos(d)) + (i ? off : 0); g.view.pitch = pitch; await wait(i ? 500 : 200); }
        g.pause(true); await wait(60);
        const m = document.querySelector('.mark'); if (m.style.display === 'none' || m.classList.contains('aside')) return null;
        const to = target(), all = bodies(c.camera, c.snapshot, me, Math.hypot(to[0] - me.position[0], to[2] - me.position[2]), innerWidth, innerHeight);
        const on = () => { const w = m.querySelector('b').getBoundingClientRect(), b = m.getBoundingClientRect(); return all.some((p) => w.right > p.left + 4 && w.left < p.right - 4 && w.bottom > p.top && b.top - 8 < p.bottom); };
        const is = on(), now = [m.style.left, m.style.top], v = c.camera.position.clone().set(to[0], to[1] + 1.6, to[2]).project(c.camera), put = ([x, y]) => { m.style.left = x; m.style.top = y; };
        put([`${(v.x * 0.5 + 0.5) * innerWidth}px`, `${(0.5 - v.y * 0.5) * innerHeight}px`]); const was = on(); window.__put = () => put(now); return { is, was };
      }, k);
      if (!found) continue;
      n.looked++; n.was += found.was; n.is += found.is;
      const shot = (when) => page.screenshot({ path: join(out, `${mission.slice(0, 2)}-${act}-${when}.png`) });
      if (found.was && n.was === 1) await shot('before');
      await page.evaluate(() => window.__put());
      if (found.was && n.was === 1) await shot('after');
      if (found.is) await shot(`red-${k}`);
    }
    await page.keyboard.up('Tab'); if (n.is || !n.looked) red++;
    console.log(`${mission} ${act}: ${n.looked} pictures with the mark, on a body before ${n.was}, now ${n.is}${n.is || !n.looked ? '  RED' : ''}`);
  } catch (error) { red++; console.log(`${mission} ${act}: RED ${String(error.message).split('\n')[0]}`); }
} finally { await browser?.close(); await server?.close(); await end?.(); }
console.log(red ? `${red} red` : 'ok'); process.exit(red ? 1 : 0);
