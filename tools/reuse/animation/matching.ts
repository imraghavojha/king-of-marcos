// Ours against the search it was written after: the same recordings, the same questions. Ten minutes of keys; every question mover/database.ts gets
// goes into a file, and matching.cpp gives it to the original database.h of orangeduck/Motion-Matching (MIT).
//   node --experimental-strip-types --no-warnings tools/reuse/animation/matching.ts <folder>
import { writeFileSync } from 'node:fs';
import { stepMovement } from '../../../src/shared/movement.ts';
import { Button } from '../../../src/shared/types.ts';
import { db, player } from './rig.ts';

const out = process.argv[2], DIM = 27, WIDTH = 122, asked: number[] = [], took: number[] = [];
const { a, s } = player(), real = db.search.bind(db), shows: Record<string, number> = {}; let pictures = 0, searched = 0, spent = 0;
db.search = (frame, q, walk) => { const t = performance.now(), f = real(frame, q, walk); spent += performance.now() - t; searched++; asked.push(Math.floor(frame), walk ? 1 : 0, f, ...Array.from(q as Float32Array, (v, i) => v / db.scale[i])); took.push(f); return f; };
// Keys as people press them: a way for 0.4 to 2 s, sometimes run, sometimes aimed, the view swinging.
let seed = 7; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let left = 0, x = 0, y = 0, buttons = 0, yaw = 0, spin = 0;
for (let tick = 0; tick < 18000; tick++) {
  if (left-- <= 0) { left = 12 + dice() * 48; const k = Math.floor(dice() * 10); x = [0, 0, 1, -1, 1, -1, 0, 0, 0, 0][k]; y = [1, 1, 1, 1, 0, 0, -1, 0, 1, 0][k]; const r = dice(); buttons = r < 0.25 ? Button.sprint : r < 0.5 ? Button.aim : 0; spin = dice() < 0.4 ? (dice() - 0.5) * 6 : 0; }
  yaw += spin / 30; s.state = stepMovement(s.state, { seq: tick, buttons, moveX: x, moveY: y, yaw, pitch: 0, weaponSlot: 0 });
  for (let i = 0; i < 2; i++) { s.position = [...s.state.position]; s.yaw = yaw; s.zoom = s.state.aiming ? 1 : 0; a.update(1 / 60, s, null, null); pictures++; const n = db.take[Math.floor(a.mover!.locomotionFrame)].name, j = a.mover!.locomotionFrame, c = db.clips.Jog_Loop; const k = j >= c.first && j <= c.last ? 'Jog_Loop' : n; shows[k] = (shows[k] ?? 0) + 1; }
}
const raw = new Float32Array((db.end + 1) * DIM); for (let i = 0; i <= db.end; i++) for (let j = 0; j < DIM; j++) raw[i * DIM + j] = db.data[i * WIDTH + 95 + j];
const ranges: number[] = []; for (let i = 0; i <= db.end;) { const t = db.take[i]; ranges.push(t.first, Math.min(t.last, db.end) + 1); i = t.last + 1; }
writeFileSync(`${out}/features.bin`, raw); writeFileSync(`${out}/ranges.bin`, Int32Array.from(ranges)); writeFileSync(`${out}/asked.bin`, Float32Array.from(asked));
writeFileSync(`${out}/meta.txt`, `${db.end + 1} ${ranges.length / 2} ${asked.length / 30} ${db.clips.ID.last + 1} ${db.clips.FW.first} ${db.clips.FW.last}\n`);
console.log(JSON.stringify({ pictures, searched, msPerSearch: +(spent / searched).toFixed(4), takes: ranges.length / 2, frames: db.end + 1, shows: Object.fromEntries(Object.entries(shows).sort((p, q) => q[1] - p[1]).map(([k, v]) => [k, +(100 * v / pictures).toFixed(1)])) }));
