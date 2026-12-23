// Pictures of real missions. Plays each one with its own pilot to a few chosen moments, stops time there and photographs what the
// player would see, with all ten modules loaded.
// node tools/bench/moments.mjs --missions 1,4,12 --tier high --out refs/shots/render/missions [--size 1600x900] [--seed 1] [--only start]
//   --set rooms        The dark rooms of missions 9 and 10 instead of the usual moments.
//   --ask "expression"  Prints its value at every picture. `game`, `render` (window.__render) and `ctx` are in scope.
//   --vary list.json   [{ "name": "a", "eval": "...", "undo": "..." }]  Extra pictures of the same instant with something changed.
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arguments_, open, takeTurn } from './page.mjs';

/** Objective and seconds after it begins, and seconds to wait for lamps that warm up slowly. The start of the mission is always taken. */
const MOMENTS = {
  '01-quiet-hours': [['Cut through parking', 12], ['Hold the courtyard', 20]],
  '02-toll-road': [['Cross under the span', 6], ['Break the toll line', 3]],
  '03-dine-in': [['Pass under the neon', 9], ['Stay for supper', 12]],
  '04-new-year': [['Watch the west stand', 16, 9], ['Ride the lists', 4, 9]],
  '05-still-water': [['Pass the reeds', 12], ['Drift past the patrol', 16]],
  '06-home-court': [['Watch the roll call', 14], ['Hold behind the scoreboard', 22]],
  '07-high-water': [['Clear the lower bridge', 8], ['Hold the west bank', 24]],
  '08-command-performance': [['Watch the play', 18], ['Survive the first act', 16]],
  '09-top-down': [['Cross the banquet hall', 8], ['Hold the crossing', 18]],
  '10-epiphany': [['Hear the trial', 10], ['Break up the trial', 22]],
  '11-last-mile': [['Drive to the kitchens', 22], ['Reach the Square', 20]],
  '12-quiet-floor': [['Cross the third floor', 4], ['Cross the study', 5]],
  '13-bus-loop': [['queue', 20], ['tower', 12]],
  '16-quad': [['Bring the tower around', 40], ['Face the remaining captains', 8]],
  '16-first-day': [['Pass the drawn bows', 22], ['Finish the climb', 6]],
};

/** Rooms that were too dark once. `--set rooms` photographs these instead. */
const ROOMS = {
  '09-top-down': [['Cross the banquet hall', 36], ['Clear the tenth floor', 3], ['Hold the crossing', 7]],
  '10-epiphany': [['Search the saloon', 1], ['Search the saloon', 21], ['Fight across the bar', 4], ['Hold the last room', 3]],
};
const args = arguments_(), ids = Object.keys(MOMENTS);
const chosen = args.missions ? args.missions.split(',').map((n) => ids[Number(n) - 1]) : ids;
const tier = args.tier ?? 'high', out = args.out ?? 'refs/shots/render/missions', vary = args.vary ? JSON.parse(await readFile(args.vary, 'utf8')) : [];
await mkdir(out, { recursive: true });
let failed = false;
// A few missions share one turn, about as long as other agents take for one recording.
const TOGETHER = 3; let end = null;

/** Runs in the page: sets up the pilot that belongs to this mission. */
async function prepare({ id, seed }) {
  const game = window.__game, { ctx, view, predictor, input, modules } = game, number = Number(id.slice(0, 2)), { mission, world } = ctx.level;
  const load = (name) => import(/* @vite-ignore */ `/tests/missions/${name}.ts`);
  let step;
  if (number <= 5) { const run = (await load('opening-pilot')).pilot(mission, 1, seed, world); step = (s) => run(s); }
  else if (number <= 10) { const { pilot } = await load('b-pilot'), { plans } = await load('b-plans'), bot = pilot(mission, plans[number] ?? {}, 1, seed, world); step = (s) => bot(s, 0); }
  else { const { pilot } = await load('c-pilot'), { navigator } = await load('c-path'), bot = pilot(mission, 1, seed, true, world, navigator(world)); step = (s) => bot.input(s, 0); step.signal = (phase) => bot.signal(phase); }
  const raf = () => new Promise(requestAnimationFrame), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x)), answer = predictor.answer.bind(predictor);
  let next = null, seq = ctx.snapshot.players[0].ackSeq, was = 0, last = '', since = 0, ticks = 0, blank = 0;
  predictor.answer = (p) => { answer(p); next?.(); };
  modules.push({ name: 'moments', events(events) { for (const e of events) if (e.type === 'mission') step.signal?.(e.phase); } });
  /** Plays until `objective` is `seconds` old. Draws only now and then. */
  window.__play = async (objective, seconds) => {
    const begun = performance.now();
    while (performance.now() - begun < 150_000) {
      const s = ctx.snapshot, p = s.players[0], now = s.objective?.id;
      if (now !== last) { last = now; since = ticks; }
      if (!now && ++blank > 120) return { ok: false, why: 'no objective any more', ticks };
      if (now) blank = 0;
      if (now === objective && ticks - since >= seconds * 30) { input.release(was); was = 0; for (let i = 0; i < 4; i++) await raf(); return { ok: true, ticks, hour: ctx.environment.hour, weather: ctx.environment.weather, camera: ctx.camera.position.toArray().map((v) => +v.toFixed(1)), yaw: +view.yaw.toFixed(2), soldiers: s.soldiers.count }; }
      const f = now ? step(s) : { moveX: 0, moveY: 0, yaw: view.yaw, pitch: view.pitch, buttons: 0, weaponSlot: input.slot }, busy = !!(f.buttons & 3), driving = p.vehicle !== null;
      const yaw = driving && s.vehicles[p.vehicle] ? 2 * Math.atan2(s.vehicles[p.vehicle].rotation[1], s.vehicles[p.vehicle].rotation[3]) : !busy && Math.hypot(f.moveX, f.moveY) < 0.05 && s.objective?.target && Math.hypot(p.position[0] - s.objective.target[0], p.position[2] - s.objective.target[2]) > 2 ? Math.atan2(p.position[0] - s.objective.target[0], p.position[2] - s.objective.target[2]) : f.yaw;
      input.scripted = { moveX: f.moveX, moveY: f.moveY, yaw: wrap(yaw - view.yaw) * (busy ? 0.45 : 0.16), pitch: ((busy ? f.pitch : driving ? -0.14 : -0.06) - view.pitch) * 0.25 };
      input.release(was & ~f.buttons); input.press(f.buttons & ~was); was = f.buttons; input.select(f.weaponSlot);
      view.turn(...input.poll(1 / 30, view.zoom));
      const frame = { ...f, seq: ++seq, moveX: input.moveX, moveY: input.moveY, weaponSlot: input.slot, buttons: input.take() };
      const done = new Promise((r) => { next = r; });
      predictor.step(frame); ctx.transport.send(frame);
      await done; next = null;
      if (++ticks % 40 === 0) await raf();
    }
    return { ok: false, why: `stuck at ${last}`, ticks };
  };
}

for (const [turn, id] of chosen.entries()) {
  if (turn % TOGETHER === 0) { await end?.(); end = await takeTurn('picture'); }
  const session = await open({ query: `play&mission=${id}&tier=${tier}&seed=${args.seed ?? (id.startsWith('02') ? 2 : 1)}`, size: args.size ?? '1600x900', held: true }), { page } = session, started = Date.now();
  const shoot = async (label, settle = 1.5) => {
    await page.waitForTimeout(settle * 1000);
    await page.screenshot({ path: join(out, `${id}-${label}-${tier}.jpg`), type: 'jpeg', quality: 90 });
    if (args.ask) console.log(`${id}-${label}`, JSON.stringify(await page.evaluate(`(() => { const game = window.__game, ctx = game.ctx, render = window.__render; return (${args.ask}); })()`)));
    for (const v of vary) {
      await page.evaluate(`(async () => { const game = window.__game; ${v.eval} })()`);
      await page.waitForTimeout(900);
      await page.screenshot({ path: join(out, `${id}-${label}-${tier}-${v.name}.jpg`), type: 'jpeg', quality: 90 });
      if (v.undo) await page.evaluate(`(async () => { const game = window.__game; ${v.undo} })()`);
    }
  };
  try {
    if (!(await page.evaluate(() => !!window.__game?.ready))) throw new Error('the game did not start');
    await page.waitForFunction(() => window.__game.ctx.snapshot, null, { timeout: 60_000 });
    await page.evaluate(() => window.__game.pause(true));
    await page.waitForFunction(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled ?? true, null, { timeout: 60_000 }).catch(() => console.log(`${id}: buildings still loading`));
    await shoot('0');
    const notes = [];
    if (args.only !== 'start') {
      await page.evaluate(prepare, { id, seed: Number(args.seed ?? (id.startsWith('02') ? 2 : 1)) });
      for (const [index, [objective, seconds, settle]] of (args.set === 'rooms' ? ROOMS : MOMENTS)[id].entries()) {
        const at = await page.evaluate(([o, s]) => window.__play(o, s), [objective, seconds]);
        if (!at.ok) { failed = true; notes.push(`${objective}: ${at.why}`); break; }
        notes.push(`${objective} ${(at.ticks / 30).toFixed(0)}s ${at.weather} ${at.hour?.toFixed?.(2)} at ${at.camera} yaw ${at.yaw}, ${at.soldiers} soldiers`);
        await shoot(String(index + 1), settle);
      }
    }
    const errors = session.errors();
    if (errors.length) failed = true;
    console.log(`${id} ${tier} ${((Date.now() - started) / 1000).toFixed(0)}s | ${notes.join(' | ')}${errors.length ? `\n  errors: ${errors.join('\n  ').slice(0, 900)}` : ''}`);
  } catch (error) { failed = true; console.log(`${id}: ${String(error).slice(0, 400)}`); } finally { await session.close(); }
}
await end?.();
process.exit(failed ? 1 : 0);
