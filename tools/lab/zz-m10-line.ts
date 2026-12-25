// zz-m10-line.ts: from 2, 3 and 4 m above his head to where the mast strikes: how much of the way is free, and what stops it.
import { levelFor } from './level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { solidRay } from '../../src/client/core/aim.ts';
import { toLocal } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { WAIT } from '../../content/missions/10-epiphany/moment.ts';
const level = await levelFor('10-epiphany'), g: any = new Game({ seed: 3, mission: '10-epiphany', players: [{ id: 0, name: '', character: 'raghav' }] } as any, level()), c = g.runtime, course = g.world.course!;
startAt(g, 'star');
const heads: [string, Vec3][] = [['middle of the platform', [...WAIT]], ['its front edge', [-181.6, -16.7, 660.3]], ['its left side', [-184.4, -16.6, 657.5]]];
const goals: [string, Vec3][] = [['gable', [-180.3, -10.2, 709.6]], ['gable, 1.5 m up', [-180.3, -8.7, 709.6]], ['drum of the dome', [-179.6, -9.2, 722]]];
for (let n = 0, next = 3.5; n < 3000 && next < 8; n++) {
  const p = g.s.players[0], go = c.counters['mo/go'] === undefined ? -9 : (g.s.time - c.counters['mo/go']) / 30 - 2.6;
  p.position = [...WAIT]; p.velocity = [0, 0, 0]; g.tick();
  if (go < next) continue;
  console.log(`== mast ${go.toFixed(1)} s`); next += go > 5 && go < 6.4 ? 0.2 : 0.75;
  for (const [who, at] of heads) for (const [what, to] of goals) console.log(`  ${who} -> ${what}: ` + [2, 3, 4].map((up) => {
    const eye: Vec3 = [at[0], at[1] + 1.75 + up, at[2]], d = to.map((v, i) => v - eye[i]), far = Math.hypot(...d), way = d.map((v) => v / far) as Vec3, stop = solidRay(g.world, eye, way, far);
    if (stop > far - 1) return `${up} m free`;
    const q = eye.map((v, i) => v + way[i] * stop) as Vec3, k = [0, 1, 2, 3, 4, 5].find((k) => { const l = toLocal(course.poseAt(course.piece(k ? 'mast' + k : 'mast'), g.s.time), q); return Math.abs(l[0]) < 1.8 && Math.abs(l[1]) < 1 && l[2] > -0.5 && l[2] < 10.5; });
    return `${up} m STOPS after ${stop.toFixed(0)} of ${far.toFixed(0)} m, ${k === undefined ? 'house' : 'mast ' + k} (${q.map((v) => v.toFixed(1)).join(' ')})`;
  }).join(', '));
}
process.stdout.write('', () => process.exit(0));
