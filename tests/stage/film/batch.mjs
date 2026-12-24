// node tests/stage/film/batch.mjs jobs.json [--once]
// Several recordings in one turn at the graphics chip, so that nobody stands in line an hour for each of them. jobs.json is a list of
// { "minutes": 2, "log": "/tmp/a.log", "done": "/tmp/a-3.0.png", "args": ["--scene", "roof", ...] }; whatever has its `done` already is left out.
// The list is read when the turn has come, so scenes can be added while this waits.
// --once: one turn and no more, whatever is left. For a turn with GPU_FIRST=1, which somebody has to have allowed.
// A turn is given back before the twelve minutes are over that everybody has (tools/bench/page.mjs). What is left then gets in line again.
import { spawn } from 'node:child_process';
import { existsSync, openSync, readFileSync } from 'node:fs';
import { takeTurn } from '../../../tools/bench/page.mjs';
const minutes = Number(process.env.GPU_TURN_MINUTES ?? 12), once = process.argv.includes('--once'), TURN = minutes - 1, HOURS = 4 * 3_600_000;
let child = null; process.on('exit', () => child?.kill('SIGTERM'));
const run = ({ args, log }) => new Promise((done) => {
  const out = openSync(log, 'w'); child = spawn(process.execPath, ['tests/stage/film.mjs', ...args], { stdio: ['ignore', out, out], env: { ...process.env, FILM_HELD: '1' } });
  child.on('exit', (code) => { child = null; done(code); });
});
const tries = new Map(), over = new Set(), left = () => JSON.parse(readFileSync(process.argv[2], 'utf8')).filter((j) => !over.has(j.log) && !(j.done && existsSync(j.done)));
while (left().length) {
  const end = await takeTurn('picture', HOURS), begun = Date.now(), used = () => (Date.now() - begun) / 60_000; let ran = 0;
  for (const j of left()) {
    if (ran && used() + j.minutes > TURN) break;
    const from = used(), code = await run(j), n = (tries.get(j.log) ?? 0) + 1; ran++; tries.set(j.log, n);
    console.log(`${j.log} exit ${code} after ${(used() - from).toFixed(1)} min`);
    // Once more in the next turn: often somebody else's file was half done.
    if (code === 0 || n > 1) over.add(j.log); if (code !== 0 && !once) break;
  }
  await end();
  if (once) break;
}
process.exit(0);
