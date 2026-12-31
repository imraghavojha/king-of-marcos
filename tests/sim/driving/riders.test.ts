// The player's horse and those of the enemy, in the field of mission 15. Nothing told his horse that they are there: at a gallop it carried a knight's horse before its breast for
// twelve metres, their heads in each other (31 December, seen in a film). A knight who wheeled beside him swung his horse's nose into his.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startAt } from '../../../src/lab/adapter.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { levelFor } from '../../../tools/lab/level.ts';

const { front, back } = outline.horse, WIDE = 0.3;
interface Box { x: number; z: number; axes: [number, number][]; half: [number, number] }
const box = (x: number, z: number, yaw: number): Box => { const s = Math.sin(yaw), c = Math.cos(yaw), mid = (front - back) / 2; return { x: x - s * mid, z: z - c * mid, axes: [[-s, -c], [c, -s]], half: [(front + back) / 2, WIDE] }; };
/** Metres that two of them are in each other, below 0 the gap. */
function deep(p: Box, q: Box) {
  let least = Infinity;
  for (const [x, z] of [...p.axes, ...q.axes]) { const s = (b: Box) => b.half[0] * Math.abs(b.axes[0][0] * x + b.axes[0][1] * z) + b.half[1] * Math.abs(b.axes[1][0] * x + b.axes[1][1] * z); least = Math.min(least, s(p) + s(q) - Math.abs((p.x - q.x) * x + (p.z - q.z) * z)); }
  return least;
}

/** He is on his horse in the middle of the field, and one of the knights is where the test wants him, `at` metres before him and `aside` to his right. */
async function meet(ticks: number, at: number, aside: number, turned: (t: number) => number, press: (t: number) => { moveY: number; buttons: number }) {
  const g = new Game({ seed: 1, mission: '15-open-gym', players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('15-open-gym'))()); startAt(g, 'field'); g.tick();
  const p = g.s.players[0], v = g.s.vehicles.find((o) => o.id === p.vehicle)!, a = g.s.army, yaw = v.yaw, s = Math.sin(yaw), c = Math.cos(yaw), [X, , Z] = v.position, x = X - s * at + c * aside, z = Z - c * at - s * aside;
  const far = (i: number) => Math.hypot(a.view.x[i] - X, a.view.z[i] - Z), knights = () => [...Array(a.view.count).keys()].filter((i) => a.hp[i] > 0 && a.view.flags[i] & 8), id = a.view.id[knights().sort((i, j) => far(i) - far(j))[0]], find = () => [...a.view.id.subarray(0, a.view.count)].indexOf(id);
  const out = { longest: 0, most: -9, carried: 0, touched: -1, slow: Infinity, on: true }; let run = 0;
  for (let t = 0; t < ticks; t++) {
    let i = find(); const b = a.view; p.health = 100; v.health = 500;
    b.x[i] = x; b.z[i] = z; b.y[i] = g.world.groundHeight(x, z, v.position[1] + 1); b.yaw[i] = yaw + turned(t); a.herd[i] = 1; b.pose[i] = 8; a.wind[i] = 0;
    g.input(0, { seq: t + 1, moveX: 0, yaw, pitch: 0, weaponSlot: 0, ...press(t) }); g.tick(); i = find();
    if (p.vehicle === null) { out.on = false; break; }
    if (t < 3) continue;
    const d = deep(box(v.position[0], v.position[2], v.yaw), box(b.x[i], b.z[i], b.yaw[i]));
    run = d > 0.05 ? run + 1 : 0; out.longest = Math.max(out.longest, run); out.most = Math.max(out.most, d); out.carried = Math.max(out.carried, Math.hypot(b.x[i] - x, b.z[i] - z));
    if (out.touched < 0 && d > -0.05) out.touched = t; if (out.touched >= 0 && t < out.touched + 20) out.slow = Math.min(out.slow, Math.abs(v.speed));
  }
  if (process.env.SAY) console.log(JSON.stringify(out, (_k, n) => (typeof n === 'number' ? +n.toFixed(2) : n)));
  return out;
}

test('at a gallop he does not ride through a knight on his horse, nor carry him along', async () => {
  for (const [how, turn] of [['across his way', Math.PI / 2], ['facing him', Math.PI], ['with its tail to him', 0]] as const) {
    const o = await meet(150, 24, 0, () => turn, () => ({ moveY: 1, buttons: 8 }));
    assert.ok(o.touched > 0, `${how}: they never met`); assert.ok(o.most < 0.2 && o.longest <= 4, `${how}: ${(o.most * 100).toFixed(0)} cm in each other, for ${o.longest} ticks`);
    assert.ok(o.slow < 4, `${how}: he goes on at ${o.slow.toFixed(1)} m/s`); assert.ok(o.carried < 2.5, `${how}: carried along for ${o.carried.toFixed(1)} m`);
  }
});
test('a knight who wheels beside him keeps the nose of his horse out of his', async () => {
  for (const side of [0.95, -0.95]) {
    const o = await meet(120, 0, side, (t) => t * 0.18, () => ({ moveY: 0, buttons: 0 }));
    assert.ok(o.touched > 0, 'they never met'); assert.ok(o.most < 0.2 && o.longest <= 4, `${(o.most * 100).toFixed(0)} cm in each other, for ${o.longest} ticks`);
  }
});
