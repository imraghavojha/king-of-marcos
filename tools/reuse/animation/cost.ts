// Time of the whole animator for four players, and of the parts that are on trial, for four players and thirty people. Milliseconds a picture; the median of nine rounds.
//   node --experimental-strip-types --no-warnings tools/reuse/animation/cost.ts
import { stepMovement } from '../../../src/shared/movement.ts';
import { Fade } from '../../../src/client/characters/reuse/fade.ts';
import { limbs, type Way } from '../../../src/client/characters/reuse/limbs.ts';
import { player } from './rig.ts';
import { seated } from './seat.ts';
const middle = (v: number[]) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
function round(sit: boolean, way: 'ours' | Way | 'mixer') {
  const four = [0, 1, 2, 3].map(() => player()); if (sit) for (const o of four) { o.s.state.vehicle = 1; if (way !== 'ours' && way !== 'mixer') o.a.trial = limbs(way, o.rig); } else if (way === 'mixer') for (const o of four) o.a.mover!.fade = new Fade(0.2);
  const step = (i: number) => { for (const [n, o] of four.entries()) { if (sit) { o.s.seat = seated('pickup', 0, Math.sin(i / 40 + n)); } else { if (i % 2 === 0) o.s.state = stepMovement(o.s.state, { seq: i, buttons: 0, moveX: Math.sin(i / 90 + n) > 0.6 ? 1 : 0, moveY: Math.sin(i / 60 + n) > -0.4 ? 1 : 0, yaw: Math.sin(i / 100 + n), pitch: 0, weaponSlot: 0 }); o.s.position = [...o.s.state.position]; o.s.yaw = Math.sin(i / 100 + n); } o.a.update(1 / 60, o.s, null, null); } };
  for (let i = 0; i < 400; i++) step(i); const v: number[] = []; for (let r = 0; r < 9; r++) { const t = performance.now(); for (let i = 0; i < 200; i++) step(400 + r * 200 + i); v.push((performance.now() - t) / 200); } return middle(v);
}
for (const [sit, ways] of [[false, ['ours', 'mixer']], [true, ['ours', 'lean', 'chain', 'ccd']]] as const) { const base = round(sit, 'ours'); for (const w of ways) { const ms = w === 'ours' ? base : round(sit, w); console.log(`${sit ? 'four at the wheel' : 'four on foot'}  ${w.padEnd(6)} ${ms.toFixed(3)} ms${w === 'ours' ? '' : `, ${ms > base ? '+' : ''}${(ms - base).toFixed(3)}; the same for thirty more people about ${((ms - base) * 7.5).toFixed(2)} ms`}`); } }
