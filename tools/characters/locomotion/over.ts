// Over a rail, a wall, a crate and two high ones, tick by tick or summed up. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/over.ts [run|jog|still] [--rows]
import { OVER, OVERJOG, OVERSTILL, VAULTS, Walker } from './course.ts';
const which = process.argv[2] ?? 'run', w = new Walker([0, 0, 0], 'raghav', 'carbine', { run: OVER, jog: OVERJOG, still: OVERSTILL }[which]);
w.seen.position[0] = -17; w.seen.state.position[0] = -17; const rows = process.argv.includes('--rows');
let from = 0, went = 0, last = 0, v0 = 0, tick = -1, jerk = 0, before = [0, 0, 0], name = '', slow = 9;
while (!w.done && w.seen.time < 60) {
  const s = w.step(1 / 60), t = Math.floor(s.time * 30 + 1e-6); if (t === tick) continue; tick = t;
  const p = s.state, v = p.velocity, flat = Math.hypot(v[0], v[2]), on = p.stance === 'mantle', d = -p.position[2], dv = Math.hypot(v[0] - before[0], v[1] - before[1], v[2] - before[2]);
  if (on && !from) { from = s.time; v0 = Math.hypot(before[0], before[2]); jerk = 0; slow = 9; name = s.leg.name; went = d; }
  if (from) { jerk = Math.max(jerk, Math.hypot(v[0] - before[0], v[2] - before[2])); slow = Math.min(slow, flat); }
  if (rows && (on || from)) console.log(s.time.toFixed(2), 'd', d.toFixed(2), 'y', p.position[1].toFixed(2), 'v', flat.toFixed(1), 'up', v[1].toFixed(1), 'dv', dv.toFixed(1), p.stance, p.motion!.action, p.motion!.ticks);
  if (from && !on) { console.log(name.padEnd(12), `${(s.time - from).toFixed(2)} s`, `${(d - went).toFixed(2)} m, speed in ${v0.toFixed(1)} least ${slow.toFixed(1)} out ${flat.toFixed(1)}, most change of speed ahead in a tick ${jerk.toFixed(1)}, then ${p.stance} at ${p.position[1].toFixed(2)}`); from = 0; }
  before = [...v]; last = s.time;
}
console.log('done', last.toFixed(1), VAULTS.length);
