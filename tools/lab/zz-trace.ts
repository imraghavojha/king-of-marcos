// Scratch of mission 11: why a step of the garage goes out of sight. Twice a second: share of rays that arrive, height and middle in the picture. zz-trace.ts <habit> <seed> [step,step]
import { Audience, sight } from './view.ts';
import { watch, type Habit } from './moments.ts';
import { level } from './zz-garage.ts';
import { simBuild } from './level.ts';
import { toLocal } from '../../src/shared/course.ts';
const [habit, seed, only] = process.argv.slice(2), A = Audience.prototype as any, after = A.after;
let first = -1;
A.after = function (tick: number, s: any, events: any, looks: any, matters: any[], guide: any) {
  const out = after.call(this, tick, s, events, looks, matters, guide);
  if (matters.length && first < 0) first = tick;
  if (tick % 15 === 0) for (const m of matters) { if (only && !only.split(',').includes(m.step)) continue;
    const i = habit === 'stays behind' ? +(process.argv[5] ?? 0) : 0, p = s.players[i], x = sight(this.world, this.eyes[i], p, m), k = this.world.course, l = toLocal(k.pose(k.piece('bed'), k.now), p.position);
    const v = s.soldiers, men = []; for (let j = 0; j < v.count; j++) { const d = Math.hypot(v.x[j] - p.position[0], v.z[j] - p.position[2]); if (d < 9 && v.anim[j] !== 9) men.push(`${v.id[j]}:${d.toFixed(1)}${v.pose[j] ? 'p' : ''}`); }
    console.log(`${((tick - first) / 30).toFixed(1).padStart(5)} ${m.step.padEnd(7)} ${x.good ? 'GOOD' : '----'} rays ${x.reached.toFixed(2)} high ${x.height.toFixed(2)} middle ${x.middle?.map((n: number) => n.toFixed(1)) ?? 'out'} | yaw ${looks[i][0].toFixed(2)} pitch ${looks[i][1].toFixed(2)} at ${l.map((n: number) => n.toFixed(1))} ${p.stance}${p.stunt ? '/' + p.stunt.kind : ''} hp${p.health | 0} men ${men.join(' ')} ${guide ? 'led' : ''}`); }
  return out;
};
watch('11-last-mile', await level(), simBuild(), habit as Habit, +seed, 'garage');
