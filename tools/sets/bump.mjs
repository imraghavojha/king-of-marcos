// Is it as solid as it looks? At every larger thing of a mission's set: a player runs at it from four sides, a car drives at it, a ray is shot at it.
//
//   tools/heavy.sh node --experimental-strip-types --no-warnings tools/sets/bump.mjs 02 [--part=0/2] [--only=batteries]
//
// Prints how often somebody ended up inside a box, and how deep. The places beside it are looked for on the ground; where there is none, it is left out.
import { levelFor } from '../lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';
import { outline } from '../../src/shared/vehicle.ts';
import { missionId } from './survey.mjs';

const id = missionId(process.argv[2]),
  [part, of] = (process.argv.find((a) => a.startsWith('--part='))?.slice(7) ?? '0/1').split('/').map(Number);
const only = process.argv
  .find((a) => a.startsWith('--only='))
  ?.slice(7)
  .split(',');
const g = new Game({ mission: id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(id))()),
  w = g.world,
  { things } = g.mission.set,
  base = w.panelBase(SET_ID),
  start = g.copy(),
  sum = { walked: 0, reached: 0, driven: 0, struck: 0, shot: 0, seen: 0 },
  bad = [];
/** From his middle to a box: he is 0.34 wide, so up to 0.45 he has reached it, and below 0.25 he is in it. */
const REACH = 0.6;
/** How deep a point, with room `r` round it, is in one of its boxes on the ground plan. */
const deep = (t, x, y, z, r, high) => {
  let most = 0;
  for (const [X, Y, Z, u, h, q, yaw, pitch = 0] of t.boxes) {
    if (pitch || y + high < Y - h || y + 0.55 > Y + h) continue;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      a = Math.abs((x - X) * c - (z - Z) * s) - u,
      b = Math.abs((x - X) * s + (z - Z) * c) - q;
    const out = Math.hypot(Math.max(a, 0), Math.max(b, 0));
    most = Math.max(most, a < 0 && b < 0 ? r + Math.min(-a, -b) : r - out);
  }
  return most;
};
// `p` is another object after every restore.
const quiet = () => {
  g.s.army.view.count = 0;
  p.health = 100;
};
let act = -1,
  fresh,
  p = g.s.players[0];
for (const [i, t] of things.entries()) {
  if (only ? !only.includes(t.key) : i % of !== part) continue;
  const n = t.when[0].acts[0];
  if (n !== act) {
    g.restore(start);
    startAt(g, g.mission.acts[n].id);
    act = n;
    p = g.s.players[0];
    for (let k = 0; k < 3; k++) (quiet(), g.tick());
    fresh = g.copy();
  }
  // Whatever signal it waits for: here it stands, and the others are as they are.
  const up = () => w.hp[base + i] > 0 || w.setPanel(base + i, true);
  const [x, , z] = t.boxes[0].map((_, k) => t.boxes.reduce((s, b) => s + b[k], 0) / t.boxes.length),
    low = Math.min(...t.boxes.map((b) => b[1] - b[4])),
    wide = Math.max(...t.boxes.map((b) => Math.hypot(b[0] - x, b[2] - z) + Math.hypot(b[3], b[5])));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.4,
      X = x + Math.sin(a) * (wide + 1.6),
      Z = z + Math.cos(a) * (wide + 1.6),
      Y = w.groundHeight(X, Z, low + 1.2);
    if (Math.abs(Y - low) > 1 || w.blocked(X, Y + 0.05, Z, 0.36, 1.75)) continue;
    if (p.vehicle !== null) g.s.vehicles.find((v) => v.id === p.vehicle).occupants = [];
    Object.assign(p, { vehicle: null, position: [X, Y, Z], velocity: [0, 0, 0], stance: 'stand' });
    delete p.stunt;
    sum.walked++;
    let most = 0;
    for (let m = 0; m < 45; m++) {
      up();
      quiet();
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: a, pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
      up();
      // He is 1.75 high and round at the top: up to 1.4 he is as wide as that.
      most = Math.max(most, deep(t, ...p.position, REACH, 1.4));
      if (only && (m % 5 === 0 || most > REACH - 0.25))
        console.log(
          `  walks ${p.position.map((o) => o.toFixed(2))}, ${(REACH - most).toFixed(2)} from it${p.stunt ? ', ' + JSON.stringify(p.stunt).slice(0, 60) : ''}`,
        );
    }
    if (most > REACH - 0.45) sum.reached++;
    if (most > REACH - 0.25) bad.push(`${t.key} walked in, ${(REACH - most).toFixed(2)} from his middle`);
    // Straight at the middle of its biggest box.
    const b = t.boxes.reduce((o, c) => (c[3] * c[4] * c[5] > o[3] * o[4] * o[5] ? c : o)),
      from = [X, Y + 1.4, Z],
      far = Math.hypot(b[0] - from[0], b[1] - from[1], b[2] - from[2]);
    sum.shot++;
    const hit = w.ray(...from, (b[0] - from[0]) / far, (b[1] - from[1]) / far, (b[2] - from[2]) / far, far);
    if (hit >= 0) sum.seen++;
    else bad.push(`${t.key} shot through`);
  }
  // The trap of mission 2 begins as soon as a car comes near, and rolls its carts itself.
  if (t.key.startsWith('trapCart')) continue;
  // Not the car that has just been wrecked at the last one.
  g.restore(fresh);
  p = g.s.players[0];
  const v = g.s.vehicles.find((o) => /pickup|sedan|suburban/.test(o.kind) && o.health > 0);
  if (!v || Math.max(...t.boxes.map((b) => b[1] + b[4])) - low < 0.7) continue;
  for (const k of [0, 1, 2, 3]) {
    const a = (k * Math.PI) / 2 + 0.4,
      off = wide + 9,
      X = x + Math.sin(a) * off,
      Z = z + Math.cos(a) * off,
      Y = w.groundHeight(X, Z, low + 1.5);
    let free = Math.abs(Y - low) < 1;
    for (let d = wide + 1.2; d < off + 3 && free; d += 0.8) {
      const q = [x + Math.sin(a) * d, z + Math.cos(a) * d],
        h = w.groundHeight(...q, low + 1.5);
      free = Math.abs(h - low) < 1 && !w.blocked(q[0], h + 0.25, q[1], 1.1, 1.3) && (w.waterHeight(...q) ?? -1e9) < h + 0.2;
    }
    if (!free) continue;
    for (const o of g.s.vehicles)
      if (o !== v && Math.hypot(o.position[0] - x, o.position[2] - z) < off + 6) o.position = [o.position[0], -400, o.position[2]];
    Object.assign(v, {
      position: [X, Y + 0.05, Z],
      yaw: a,
      rotation: [0, Math.sin(a / 2), 0, Math.cos(a / 2)],
      speed: 9,
      health: 100,
      occupants: [0],
    });
    v.velocity = [-Math.sin(a) * 9, 0, -Math.cos(a) * 9];
    p.vehicle = v.id;
    sum.driven++;
    let most = 0,
      near = 99;
    const { front, wide: side } = outline[v.kind];
    for (let m = 0; m < 75; m++) {
      up();
      quiet();
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: a, pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
      up();
      for (const [f, s] of [
        [front, 0],
        [front, side],
        [front, -side],
        [front - 1, 0],
        [0, 0],
      ]) {
        const q = [
          v.position[0] - Math.sin(v.yaw) * f + Math.cos(v.yaw) * s,
          v.position[1] + 0.3,
          v.position[2] - Math.cos(v.yaw) * f - Math.sin(v.yaw) * s,
        ];
        most = Math.max(most, deep(t, ...q, 0, 1));
      }
      if (only && m % 5 === 0)
        console.log(
          `  drives ${v.position.map((o) => o.toFixed(2))} yaw ${v.yaw.toFixed(2)} speed ${v.speed.toFixed(1)}, deep ${most.toFixed(2)}`,
        );
      near = Math.min(near, Math.hypot(v.position[0] - x, v.position[2] - z) - wide - front);
    }
    if (most > 0.02 || near < 0.3) sum.struck++;
    if (most > 0.25) bad.push(`${t.key} driven in ${most.toFixed(2)}`);
    p.vehicle = null;
    v.occupants = [];
    v.position = [v.position[0], -400, v.position[2]];
    break;
  }
}
console.log(id, JSON.stringify(sum), bad.length + ' bad');
for (const line of bad) console.log('  ' + line);
