// node tests/stage/film/batch.mjs jobs.json
// Several recordings in one turn at the graphics chip, so that nobody stands in line an hour for each of them. jobs.json is a list of
// { "minutes": 2, "log": "/tmp/a.log", "done": "/tmp/a-3.0.png", "args": ["--scene", "roof", ...] }; whatever has its `done` already is left out.
// A turn is given back before the twelve minutes are over that everybody has (tools/bench/page.mjs). What is left then gets in line again.
import { spawn } from 'node:child_process';
import { existsSync, openSync, readFileSync } from 'node:fs';
import { takeTurn } from '../../../tools/bench/page.mjs';
const TURN = 11, HOURS = 3 * 3_600_000, jobs = JSON.parse(readFileSync(process.argv[2], 'utf8'));
let child = null; process.on('exit', () => child?.kill('SIGTERM'));
const run = ({ args, log }) => new Promise((done) => {
  const out = openSync(log, 'w'); child = spawn(process.execPath, ['tests/stage/film.mjs', ...args], { stdio: ['ignore', out, out], env: { ...process.env, FILM_HELD: '1' } });
  child.on('exit', (code) => { child = null; done(code); });
});
const tries = new Map();
while (jobs.some((j) => !j.over)) {
  const end = await takeTurn('picture', HOURS), begun = Date.now(), used = () => (Date.now() - begun) / 60_000; let ran = 0;
  for (const j of jobs) {
    if (j.over) continue;
    if (j.done && existsSync(j.done)) { j.over = true; continue; }
    if (ran && used() + j.minutes > TURN) break;
    const from = used(), code = await run(j), n = (tries.get(j) ?? 0) + 1; ran++; tries.set(j, n);
    console.log(`${j.log} exit ${code} after ${(used() - from).toFixed(1)} min`);
    // Once more in the next turn: often somebody else's file was half done.
    j.over = code === 0 || n > 1; if (code !== 0) break;
  }
  await end();
}
process.exit(0);
