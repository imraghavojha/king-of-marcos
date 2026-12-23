// Check the exterior stair flights and their upper landings in the packed sim.
import fs from 'node:fs';
import { stepMovement, newMotion } from '../../../../src/shared/movement.ts';
import { World } from '../../../../src/sim/world.ts';
import { HeightField } from '../../../../src/shared/height.ts';
import { loadCityTile } from '../../../../src/shared/city-load.ts';
import { survey } from './survey.mjs';
import { edge } from './views.mjs';
import { Site, turn } from '../theatre-center/kit.mjs';
const terrain = new HeightField(fs.readFileSync('assets/built/city/ground/height.bin').buffer);
let runs = 0,
  failed = 0,
  walks = 0;
for (const v of survey.filter((v) => v.group === 'river')) {
  const s = new Site(v.slug),
    marks = JSON.parse(fs.readFileSync(new URL('site.json', s.dir))).places;
  const top = marks['Stair landing'];
  if (!top) continue;
  const b = loadCityTile(new Uint8Array(fs.readFileSync('assets/built/city/buildings/heroes/' + v.slug + '.panels')).buffer)
    .buildings[0];
  const w = new World([b], terrain);
  const e = edge(v),
    a = s.world([e.x, e.y, 0]);
  const foot = s.world(turn([0, 0.02, 0], e.angle, [e.x, e.y]));
  const start = w.groundHeight(foot[0], foot[2], a[1] + 0.8);
  const dist = Math.hypot(top[0] - foot[0], top[2] - foot[2]);
  runs++;
  for (const [from, to] of [
    [marks.Approach, top],
    [top, marks.Approach],
  ]) {
    let p = { position: [...from], motion: newMotion(), velocity: [0, 0, 0], stance: 'stand', vehicle: null };
    for (let t = 0; t <= 168; t++) {
      const dx = to[0] - p.position[0],
        dz = to[2] - p.position[2];
      if (Math.hypot(dx, dz) < 0.21 && Math.abs(to[1] - p.position[1]) < 0.38) {
        walks++;
        break;
      }
      if (t === 168) {
        console.log(v.key, 'player stopped', p.position, 'before', to);
        failed++;
        break;
      }
      p = stepMovement(p, { yaw: Math.atan2(-dx, -dz), pitch: 0, moveX: 0, moveY: 1, seq: t, buttons: 0, weaponSlot: 0 }, w);
    }
  }

  let last = start;
  for (let i = 0; i <= 60; i++) {
    const [x, , z] = foot.map((v, k) => v + ((top[k] - v) * i) / 60);
    const y = w.groundHeight(x, z, last + 0.38);
    if (Math.abs(y - last) > 0.37 || (Math.abs(y - top[1]) > 0.14 && i === 60) || w.blocked(x, y, z, 0.33, 1.74)) {
      console.log(v.key, 'step', i, 'height', y.toFixed(2), 'from', last.toFixed(2), 'target', top[1], 'run', dist.toFixed(1));
      failed++;
      break;
    }
    last = y;
  }
}
console.log({ runs, walks, failed });
if (failed) process.exitCode = 1;
