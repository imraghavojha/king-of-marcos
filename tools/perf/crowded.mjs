// node --experimental-strip-types tools/perf/crowded.mjs OUT [01 04 11 14 16]
// PROFILE=1 captures V8 samples. CHECK=1 records per-tick hashes, then use CHECK=1 REPLAY=old
// (pass the new output directory as the first argument). Keep the Node version and assets fixed.
// Hashing is outside the timer but can change GC frequency. Use plain runs to judge the budget.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Session as Profiler } from 'node:inspector/promises';
import { resolve } from 'node:path';
import { digest } from './tick-digest.mjs';
import { levelFor } from '../lab/level.ts';
import { Session, Tape } from '../../src/lab/session.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Button } from '../../src/shared/types.ts';
import { forgetEngine } from '../../src/sim/authority.ts';
import { hosted } from '../../server/host-sim.ts';

const [, , out, ...only] = process.argv;
const { PROFILE, CHECK, REPLAY, CROWD = '600', WARM = '90', TICKS = '150', PARTY = '1,4' } = process.env;
const acts = { '01': 'run', '04': 'The bowl', '11': 'wagons', '14': 'forge', '16': 'breach' };
if (!out || (REPLAY && resolve(REPLAY) === resolve(out))) throw Error('Choose a separate output directory');
const profiler = new Profiler();
if (PROFILE) {
  profiler.connect();
  await profiler.post('Profiler.enable');
  await profiler.post('Profiler.setSamplingInterval', { interval: 500 });
}
mkdirSync(out, { recursive: true });
for (const number of only.length ? only : Object.keys(acts).sort()) {
  if (!Object.hasOwn(acts, number)) throw Error('Unknown mission ' + number);
  const mission = CAMPAIGN.find(id => id.startsWith(number + '-')), act = acts[number];
  const level = await levelFor(mission);
  for (const size of PARTY.split(',').map(Number)) {
    const players = CHARACTERS.slice(0, size).map((character, id) => ({ character, id, name: '' }));
    const recipe = { mission, act, seed: 1, players, ...(CROWD && { soldiers: +CROWD }) };
    const { game } = new Session(recipe, level()), sim = size === 1 ? game : hosted(game);
    const file = out + '/' + number + '-' + size;
    const tape = new Tape(size);
    // Stagger the players' turns, bursts and reversals. Keep a portable tape with each report.
    if (!REPLAY) for (let t = 0; t < +WARM + +TICKS; t++) tape.add(players.map(({ id }) => {
      const n = t + id * 27;
      return { seq: t + 1, moveX: n % 100 < 50 ? 0.5 : -0.5, moveY: n % 120 < 80 ? 1 : -1,
        yaw: game.s.players[id].yaw + n * 0.009, pitch: 0, buttons: n % 45 < 12 ? Button.fire : 0, weaponSlot: 0 };
    }));
    const recorded = REPLAY && JSON.parse(readFileSync(REPLAY + '/' + number + '-' + size + '.json'));
    if (recorded && (JSON.stringify(recorded.recipe) !== JSON.stringify(recipe) || recorded.warm !== +WARM)) throw Error('Different recipe');
    const inputs = recorded ? recorded.inputs : tape.pack(), replay = Tape.unpack(inputs, size);
    const ms = [], cpu = [], counts = [], states = [];
    for (let t = 0; t < replay.length; t++) {
      if (PROFILE && t === +WARM) await profiler.post('Profiler.start');
      for (const { id } of players) sim.input(id, replay.frame(t, id));
      const started = process.threadCpuUsage();
      const at = performance.now(), { snapshot, events } = sim.tick();
      if (t >= +WARM) ms.push(performance.now() - at);
      const { user, system } = process.threadCpuUsage(started);
      if (t >= +WARM) cpu.push((user + system) / 1000);
      counts.push(snapshot.soldiers.count);
      if (CHECK) states.push(digest(game.s, events));
    }
    if (PROFILE) {
      const { profile } = await profiler.post('Profiler.stop');
      writeFileSync(file + '.cpuprofile', JSON.stringify(profile));
    }
    if (CHECK) writeFileSync(file + '.states', states.join('\n') + '\n');
    writeFileSync(file + '.json', JSON.stringify({ recipe, inputs, warm: +WARM, counts, ms, cpu }));
    if (CHECK && REPLAY) {
      const expected = readFileSync(REPLAY + '/' + number + '-' + size + '.states', 'utf8').trim().split('\n');
      const diff = states.findIndex((v, i) => v !== expected[i]);
      if (diff !== -1 || expected.length !== states.length) {
        console.error(file, 'differs at tick', diff < 0 ? states.length + 1 : diff + 1);
        process.exitCode = 1;
      }
    }
    ms.sort((a, b) => a - b);
    console.log(number, act, size, Math.min(...counts), Math.max(...counts), 'p50 p95 max',
      ...[0.5, 0.95, 1].map(q => ms[Math.ceil(q * ms.length) - 1].toFixed(2)));
    forgetEngine(game);
  }
}
if (PROFILE) profiler.disconnect();
