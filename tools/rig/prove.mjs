// A green run of this script means that the bad old release is still rejected.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { read, vel, lens, pct } from './read.mjs';
import { check } from './check.mjs';

const folder = process.argv[2];
for (const tape of ['street', 'exit', 'corridor', 'stairs', 'indoors', 'crowd', 'yard', 'cars', 'danger']) {
  const base = join(folder, tape),
    data = read(base),
    { frames, meta, pts } = data;
  assert.deepEqual(meta.window.slice(0, 2), [1280, 800]);
  assert.equal(meta.window[4], 2);
  assert.equal(meta.tier, 'high');
  assert.equal(meta.url, 'http://localhost:8080/?mission=01-quiet-hours&tier=high&drs=0');
  assert.equal(meta.canvas[0], 2560);
  assert.ok(frames.at(-1).t >= 60000 && pts.at(-1) > 59.8e6 && frames.length > 600);
  assert.ok(frames.every((r, i) => r.bones.length === 196 && r.bones.every(Number.isFinite) && (!i || r.t > frames[i - 1].t)));
  assert.equal(
    +execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', base + '.mp4']),
    pts.length,
  );
  const { items } = JSON.parse(readFileSync(join(base + '-worst', 'index.json')));
  assert.equal(items.length, 10);
  assert.ok(items.every((x) => existsSync(x.picture)));
  const bad = check(data);
  const found = (kind, a, b, min) =>
    assert.ok(
      bad.some((x) => x.kind === kind && x.t >= a && x.t <= b && x.value >= min),
      [tape, kind, a, b].join(' '),
    );
  if (tape === 'street') {
    found('twist', 57.7, 58.2, 70);
    found('pace', 6, 8, 5.8);
    assert.ok(pct(frames.filter((r) => r.t > 6500 && r.t < 8000).map(vel)) > 5.8);
  }
  if (tape === 'indoors') {
    found('physics', 16.9, 17.38, 0.99);
    found('collapse', 17, 17.4, 75);
    found('hinge', 17.4, 17.6, 160);
    found('rate', 43.3, 43.6, 7000);
    assert.equal(data.events.length, 0);
  }
  if (tape === 'corridor') {
    found('person', 1.4, 1.7, 0.4);
    found('person', 5.4, 5.7, 0.4);
    assert.ok(pct(frames.filter((r) => r.t > 6500 && r.t < 8000).map(lens)) < 2.5);
  }
  if (tape === 'cars') found('clip', 35.9, 36.3, 0.1);
  console.log(tape, frames.length, 'draws,', pts.length, 'pictures,', items.length, 'strips');
}
