// Plays a mission alone with its pilot, in Node, and writes down every input. The simulation is deterministic, so live.mjs can play
// the same fight again in a browser on any machine, with the real worker, without the pilot's own cost.
// node tools/perf/inputs.mjs --mission 4 --root <release copy or .> --out refs/perf/inputs [--seed 1] [--skill 1] [--limit 18000] [--players 2: the others do what the first does]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { arguments_ } from '../bench/page.mjs';

const args = arguments_(), root = resolve(args.root ?? '.'), out = args.out ?? 'refs/perf/inputs', load = (path) => import(pathToFileURL(`${root}/${path}`).href);
const { CAMPAIGN } = await load('content/missions/index.ts'), { missionFor } = await load('content/missions/campaign.ts'), { createSim } = await load('src/sim/index.ts');
const { INDEX_PATH, tilePath, cutGround } = await load('src/shared/city-load.ts'), { missionTiles } = await load('src/shared/mission-tiles.ts');
const { GROUND_PATH, loadHeight } = await load('src/shared/height.ts'), { PARKED_PATH } = await load('src/shared/parked.ts');
const n = Number(args.mission), id = CAMPAIGN[n - 1], seed = Number(args.seed ?? 1), skill = Number(args.skill ?? 1);
const file = (path) => readFileSync(`${root}/assets/built/${path}`), bytes = (path) => new Uint8Array(file(path)).buffer;
const index = JSON.parse(file(INDEX_PATH)), parked = JSON.parse(file(PARKED_PATH)), mission = await missionFor(id, {});
const ground = loadHeight(bytes(GROUND_PATH));
cutGround(ground, index.cuts ?? []);
const game = await createSim({ mission: id, campaign: {}, seed, players: ['raghav', 'mohit', 'dhruv', 'aadin'].slice(0, Number(args.players ?? 1)).map((character, id) => ({ id, character, name: '' })) }, { mission, ground, cityIndex: index, tiles: missionTiles(index, mission).map((t) => bytes(tilePath(t))), parked });
// Only the pilot this mission needs. Another mission that is being rewritten must not stop the recording.
const pilots = (name) => import(`../../tests/missions/${name}.ts`), one = n === 4 ? await pilots('gladiator-pilot') : n <= 5 ? await pilots('opening-pilot') : n <= 10 ? await pilots('b-pilot') : await pilots('c-pilot');
const { gladiator, pilot } = one, opening = pilot, middle = pilot, end = pilot, plans = n > 5 && n <= 10 ? (await pilots('b-plans')).plans : {}, navigator = n > 10 ? (await pilots('c-path')).navigator : null;
const bot = n === 4 ? { input: gladiator(args.habit ?? 'fighter', seed, game.world) } : n <= 5 ? { input: opening(mission, skill, seed, game.world) } : n <= 10 ? { input: middle(mission, plans[n] ?? {}, skill, seed, game.world) } : end(mission, skill, seed, true, game.world, navigator(game.world));

const inputs = [], soldiers = [], busy = [], ms = [], steps = [], health = [];
let frame = { moveX: 0, moveY: 0, yaw: mission.yaw ?? 0, pitch: 0, buttons: 0, weaponSlot: 0 }, last, since = 0, restores = 0, done = false;
for (let tick = 0; tick < Number(args.limit ?? 18000) && restores < 3; tick++) {
  for (let p = 0; p < Number(args.players ?? 1); p++) game.input(p, { ...frame, seq: tick + 1 });
  inputs.push([frame.moveX, frame.moveY, frame.yaw, frame.pitch, frame.buttons, frame.weaponSlot]);
  const t = performance.now(), { snapshot: s, events } = game.tick();
  ms.push(+(performance.now() - t).toFixed(2));
  soldiers.push(s.soldiers.count); health.push(s.players[0].health);
  busy.push(events.reduce((sum, e) => sum + (e.type === 'collapse' ? e.panels.length * 5 : e.type === 'panelBreak' ? 5 : e.type === 'explosion' ? 12 : /impact|shot|blood|kill/.test(e.type) ? 1 : 0), 0));
  if (s.objective?.id !== last) { since = tick; last = s.objective?.id; steps.push([tick, last ?? null, s.players[0].position.map((v) => Math.round(v))]); }
  if (!s.objective && tick > 60) { done = true; break; }
  if (tick - since > Number(args.patience ?? 5400)) break;
  if (tick) for (const e of events) if (e.type === 'mission') { bot.signal?.(e.phase); if (e.phase === 'restore') restores++; }
  frame = bot.input(s, 0);
}
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/${id}.json`, JSON.stringify({ id, seed, skill, done, last, restores, steps, soldiers, busy, health, ms, inputs }));
const sorted = ms.slice().sort((a, b) => a - b), at = (q) => sorted[Math.floor(q * (sorted.length - 1))];
console.log(id, `${inputs.length} ticks`, done ? 'complete' : `stopped at ${last}`, `${restores} restores, peak ${Math.max(...soldiers)} soldiers, tick p50/p95/max ${at(0.5)}/${at(0.95)}/${at(1)} ms`);
// The ten-second windows worth measuring.
const windows = [], alive = (from) => health.slice(from, from + 420).every((h) => h > 0);
for (let from = 0; from + 300 <= inputs.length; from += 150) if (alive(from)) windows.push([from, Math.max(...soldiers.slice(from, from + 300)), busy.slice(from, from + 300).reduce((a, b) => a + b, 0), steps.filter((x) => x[0] <= from).at(-1)?.[1]]);
console.log(' crowd', JSON.stringify(windows.slice().sort((a, b) => b[1] - a[1]).slice(0, 4)), '\n effects', JSON.stringify(windows.slice().sort((a, b) => b[2] - a[2]).slice(0, 4)));
