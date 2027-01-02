// What does somebody see who has just come into an act? The second half: the pictures. It waits for the graphics chip by itself.
//   node tools/play/arrivals.mjs <folder of tapes> <folder for pictures> [names without .json ...]
// The tapes come from arrivals.ts. Each gives one sheet without any sign on it: ahead, right, back and left. What the game wanted there is in <name>.json beside it.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { open, takeTurn } from '../bench/page.mjs';
import { before, FRAME } from './hands.mjs';

const [from, out, ...names] = process.argv.slice(2), LEAD = 30, AT_ONCE = 5, SIZE = '1280x800';
mkdirSync(out, { recursive: true });
const list = (names.length ? names : readdirSync(from).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5))).filter((n) => names.length || !existsSync(join(out, `${n}.jpg`)));
console.log('PID', process.pid, list.join(' '));
while (list.length) {
  // Somebody else may have the chip after every few sheets.
  const end = await takeTurn('picture'), some = list.splice(0, AT_ONCE);
  let session = null, tape = null;
  for (const name of some) {
    try {
      const { facts, recording } = JSON.parse(readFileSync(join(from, `${name}.json`), 'utf8')), started = Date.now();
      tape = recording;
      const first = Math.max(0, facts.arrived - LEAD), query = new URLSearchParams({ play: '', lab: '', film: '', mission: facts.mission, tier: 'high', drs: '0', report: 'arrival-tape', from: first / 30 });
      if (!session) session = await open({ query, size: SIZE, ready: 150_000, held: true, before: async (page) => {
        await before(page);
        await page.route('**/lab/reports/arrival-tape/recording.json', (route) => route.fulfill({ json: tape }));
      } });
      else { await session.page.goto(`${new URL(session.page.url()).origin}/?${query}`); await session.page.waitForFunction(() => window.__game?.ready, null, { timeout: 150_000 }); }
      const { page } = session;
      await page.waitForFunction(() => window.__game?.ctx.local, null, { timeout: 60_000 });
      await page.waitForTimeout(2500);
      await page.evaluate(async () => { window.__lab.speed = 0; window.__clock.start(); await new Promise((r) => setTimeout(r, 150)); await document.querySelector('canvas').requestPointerLock(); });
      const tickNow = () => page.evaluate(() => window.__lab.tick), step = () => page.evaluate(async (ms) => {
        const lab = window.__lab; lab.steps = 1; window.__clock.step(ms);
        for (const until = Date.now() + 8000; lab.shownTick < lab.tick && Date.now() < until;) await new Promise((r) => setTimeout(r, 1));
        return [lab.tick, !!window.__game.ctx.film?.holds, lab.apart, lab.build === lab.replay.build];
      }, FRAME);
      let [tick] = [await tickNow()], held = false, filmed = false, parted = null, older = false; const seen = [], shots = [...facts.shots], sides = ['ahead', 'right', 'back', 'left'];
      for (let guard = 0; shots.length && guard < 3000; guard++) {
        const [now, film, apart, same] = await step();
        // The same keys in another build of the game mostly lead to the same place. Whether they did is measured at the end.
        if (!same) older = true;
        // A small difference between two machines of the same language: the place below says whether it matters.
        if (apart !== null) parted ??= apart;
        tick = now;
        if (film !== held) { held = film; filmed ||= film; await page.keyboard[film ? 'down' : 'up']('Space'); }
        if (tick < shots[0]) continue;
        const side = sides[sides.length - shots.length]; shots.shift();
        // Houses are built in the background, and light takes a few pictures to settle.
        await page.evaluate(() => { document.querySelector('#ui').style.opacity = '0'; });
        for (let i = 0; i < 40 && await page.evaluate(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled === false); i++) { await page.waitForTimeout(100); await page.evaluate(() => window.__clock.step(0)); }
        for (let i = 0; i < 8; i++) { await page.evaluate((ms) => window.__clock.step(ms), 4); await page.waitForTimeout(20); }
        const file = join(out, `${name}.${side}.jpg`);
        await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
        seen.push({ side, tick, ...await page.evaluate(() => {
          const { ctx } = window.__game, s = ctx.snapshot, o = s.objective, on = (x) => { if (!x) return null; const v = ctx.camera.position.clone().fromArray(x).project(ctx.camera); return v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1 ? null : [Math.round(640 * (1 + v.x)), Math.round(400 * (1 - v.y))]; };
          return { act: o?.id, film: !!ctx.film?.holds, eye: ctx.camera.position.toArray(), at: s.players[0].position, goal: o?.goal, target: o?.target, way: s.players[0].way, targetOn: on(o?.target), wayOn: on(s.players[0].way) };
        }) });
      }
      if (held) await page.keyboard.up('Space');
      const off = Math.hypot(...facts.at.map((v, i) => v - seen[0].at[i]));
      if (off > 1 || seen[0].act !== facts.act) throw new Error(`${name}: ends in ${seen[0].act}, ${off.toFixed(1)} m from the place of the tape${older ? ', which is of another build: make it anew' : ''}`);
      const files = sides.map((s) => join(out, `${name}.${s}.jpg`)), words = files.flatMap((f) => ['-i', f]);
      execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...words, '-filter_complex', '[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack,scale=1920:-2', '-q:v', '3', join(out, `${name}.jpg`)]);
      for (const f of files) rmSync(f);
      writeFileSync(join(out, `${name}.json`), JSON.stringify({ ...facts, filmed, parted, older, off, seen, errors: session.errors().slice(0, 4) }, null, 1));
      console.log(name, 'done', `${((Date.now() - started) / 1000).toFixed(0)} s`, filmed ? 'film skipped' : '', parted === null ? '' : `parted at ${parted}, stands ${Math.hypot(...facts.at.map((v, i) => v - seen[0].at[i])).toFixed(1)} m from the place of the tape`, seen.some((s) => s.film) ? 'STILL A FILM ON A PICTURE' : '', session.errors().slice(0, 2).join(' | ').slice(0, 300));
    } catch (error) { console.log('FAILED', name, String(error).slice(0, 600)); if (!session) break; }
  }
  await session?.close(); await end();
}
