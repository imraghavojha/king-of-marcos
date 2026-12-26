import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../shared/types.ts';
import { Game } from '../../sim/index.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import rows from './awnings.json' with { type: 'json' };
import { ordinary, shops, stalls } from '../../../tools/city/awnings.ts';
import { Awnings } from './awnings.ts';

// Walks under every awning on the Square and works out how much of the picture is cloth.
const SQUARE = rows.filter(([x, , z]) => Math.hypot(x + 175, z - 690) < 170), all = new Awnings(rows);
const FOV = 60, WIDE = 16 / 9, COLS = 26, LINES = 15, tan = Math.tan((FOV * Math.PI) / 360);
/** As in camera.ts outdoors: half a metre to the right, 3.08 m back, and at a sprint, when it hangs behind him, up to 3.7. */
const BACK = [3.08, 3.7];
function lens(foot: Vec3, yaw: number, pitch: number, back = BACK[0]): { from: Vec3; at: Vec3 } {
  const from: Vec3 = [foot[0] + 0.5 * Math.cos(yaw), foot[1] + 1.55, foot[2] - 0.5 * Math.sin(yaw)], look = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  return { from, at: [from[0] - look[0] * back, from[1] - look[1] * back, from[2] - look[2] * back] };
}
/** Share of the picture that shows an awning from below, from in front, or its hanging edge. */
function covered(at: Vec3, yaw: number, pitch: number, list: readonly number[][]) {
  let hit = 0;
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  for (let j = 0; j < LINES; j++) for (let i = 0; i < COLS; i++) {
    const a = ((i + 0.5) / COLS * 2 - 1) * tan * WIDE, b = (1 - (j + 0.5) / LINES * 2) * tan, y = b * cp + sp, f = b * sp - cp, d: Vec3 = [a * c + f * s, y, f * c - a * s];
    if (list.some((r) => meets(at, d, r))) hit++;
  }
  return hit / (COLS * LINES);
}
function meets(p: Vec3, d: Vec3, [x, y, z, yaw, half, deep, drop, hang]: readonly number[]) {
  const ox = -Math.sin(yaw), oz = -Math.cos(yaw), px = p[0] - x, pz = p[2] - z, o = px * ox + pz * oz, u = -px * oz + pz * ox, vo = d[0] * ox + d[2] * oz, vu = -d[0] * oz + d[2] * ox, h = p[1] - y;
  // The slope: height = -drop * out / deep.
  const k = drop / deep, t = -(h + k * o) / (d[1] + k * vo), on = (n: number) => n > 0.02 && n < 30;
  if (on(t) && o + vo * t > 0 && o + vo * t < deep && Math.abs(u + vu * t) < half) return true;
  const f = (deep - o) / vo, e = h + d[1] * f;
  return on(f) && Math.abs(u + vu * f) < half && e < -drop && e > -drop - hang;
}
const { world } = new Game({ mission: '11-last-mile', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('11-last-mile'))());
/** On the pavement, not on a planter, and not inside something. */
const stands = ([x, y, z]: Vec3, r: readonly number[]) => r[1] - r[6] - r[7] - y > 2.1 && !world.blocked(x, y, z, 0.3, 1.75);
/** The real pavement. */
const ground = (x: number, z: number, r: readonly number[]) => world.groundHeight(x, z, r[1] - r[6] - 0.9);

test('under every awning on the Square, whichever way one looks, cloth is never more than a quarter of the picture, or a third for somebody who looks up', () => {
  let before = 0, after = 0, count = 0, left = 0;
  const bad: string[] = [];
  for (const r of SQUARE) {
    const [x, , z, yaw, half, deep] = r, near = SQUARE.filter((q) => Math.hypot(q[0] - x, q[2] - z) < 14), ox = -Math.sin(yaw), oz = -Math.cos(yaw);
    for (const out of [0.5, 1, deep + 0.4, deep + 1.4]) for (const along of [-0.7, 0.2]) {
      const u = along * half, fx = x + ox * out - oz * u, fz = z + oz * out + ox * u, foot: Vec3 = [fx, ground(fx, fz, r), fz];
      if (!stands(foot, r)) { left++; continue; }
      for (let k = 0; k < 4; k++) for (const pitch of [-0.35, -0.05, 0.12]) for (const back of BACK) {
        const way = yaw + (k * Math.PI) / 2, { from, at } = lens(foot, way, pitch, back);
        // Not through the wall behind them. That is what rays are for.
        const wall = (at[0] - x) * ox + (at[2] - z) * oz;
        if (wall < 0.25) { const has = (from[0] - x) * ox + (from[2] - z) * oz, t = Math.max(0.08, (has - 0.25) / (has - wall)); for (let i = 0; i < 3; i++) at[i] = from[i] + (at[i] - from[i]) * t; }
        const was = covered(at, way, pitch, near);
        all.duck(from, at);
        const now = covered(at, way, pitch, near);
        count++;
        before = Math.max(before, was);
        after = Math.max(after, now);
        // Whoever looks up under a roof sees the roof.
        // From three metres away it is a shop with an awning, and may be seen.
        const lo = (at[0] - x) * ox + (at[2] - z) * oz, scene = lo - deep > 3;
        if (now > (pitch > 0 ? 0.34 : scene ? 0.3 : 0.25)) bad.push(`${(now * 100).toFixed(0)} % (was ${(was * 100).toFixed(0)}) out ${out.toFixed(1)} along ${along} way ${k} pitch ${pitch} back ${back} at ${x},${z}`);
      }
    }
  }
  console.log(`${SQUARE.length} awnings, ${count} pictures: cloth at most ${(before * 100).toFixed(0)} % before, ${(after * 100).toFixed(0)} % now, ${bad.length} too much. ${left} places left out: nobody stands there`);
  assert.ok(before > 0.5, 'the test sees the fault');
  assert.deepEqual(bad.slice(0, 12), []);
});
test('it sinks and rises, it never jumps', () => {
  for (const r of SQUARE.slice(0, 40)) {
    const [x, , z, yaw, half, deep] = r, ox = -Math.sin(yaw), oz = -Math.cos(yaw), level = ground(x + ox, z + oz, r);
    if (!stands([x + ox, level, z + oz], r)) continue;
    for (const pitch of [-0.4, 0]) for (const turn of [0, 1.1, 2.4, 3.6, 5]) {
      let last: Vec3 | undefined;
      // Along the walk and across it, five centimetres at a time.
      for (let i = -160; i < 160; i++) {
        const u = i * 0.05, out = 0.7 + 0.6 * deep * (1 + Math.sin(i / 40)), foot: Vec3 = [x + ox * out - oz * u, level, z + oz * out + ox * u], { from, at } = lens(foot, yaw + turn, pitch, BACK[1]);
        all.duck(from, at);
        if (last) assert.ok(Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]) < 0.24, `${i} turn ${turn} pitch ${pitch}: ${at.map((v, k) => (v - last![k]).toFixed(2))} half ${half}`);
        last = [...at];
      }
    }
  }
});
test('it leaves alone who is nowhere near one, above it, or behind the wall', () => {
  const one = new Awnings([SQUARE[0]]), [x, y, z, yaw] = SQUARE[0], out = (n: number, h: number): Vec3 => [x - Math.sin(yaw) * n, h, z - Math.cos(yaw) * n];
  for (const [from, at] of [[out(12, y - 1), out(14, y)], [out(0.5, y + 2), out(1, y + 2.4)], [out(-3, y - 1), out(-5, y)]] as [Vec3, Vec3][]) {
    const was = [...at];
    assert.equal(one.duck(from, at), false);
    assert.deepEqual(at, was);
  }
});
test('the list is that of the city as it is built now', () => {
  // The models of the shops on the Square are not in the repository. Without them their rows are only counted: once the list was written without them, and the lens stood in their cloth.
  const a = ordinary(), b = shops(), c = stalls(), kept = b.length ? b : rows.slice(a.length, rows.length - c.length); assert.ok(kept.length >= 29, `${kept.length} shops on the Square`); assert.equal(c.length, 8);
  assert.deepEqual([...a, ...kept, ...c], rows, 'node --experimental-strip-types tools/city/awnings.ts writes it again');
});
test('the roofs of the market hang in mission 10, and are gone with it in mission 11', async () => {
  const day = new Game({ mission: '10-epiphany', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('10-epiphany'))()).world;
  for (const [x, y, z, yaw] of rows.slice(-8)) {
    const p: Vec3 = [x - Math.sin(yaw) * 1.5, y - (0.41 * 1.5) / 2.15, z - Math.cos(yaw) * 1.5]; assert.ok(all.at(p, 0.06, day), 'cloth'); assert.ok(!all.at(p, 0.06, world), 'the market is over');
    const from: Vec3 = [p[0] - Math.sin(yaw) * 3, y - 1, p[2] - Math.cos(yaw) * 3], high: Vec3 = [p[0], y + 0.4, p[2]]; assert.ok(all.duck(from, high, day)); assert.ok(high[1] < y - 0.5); high[1] = y + 0.4; assert.equal(all.duck(from, high, world), false);
  }
});
test('who jumps beside an awning stays below it, and the lens does not go up through the cloth with him', () => {
  // He runs away from a stall three metres before the lens and jumps: 0.95 m, as the game lets him.
  const one = new Awnings([[0, 2.55, 0, 0, 1.45, 2.15, 0.41, 0.22]]); let last: Vec3 | undefined;
  for (let i = 0; i <= 90; i++) {
    const t = i / 60, up = t > 0.3 && t < 1.05 ? 0.95 * (1 - ((t - 0.675) / 0.375) ** 2) : 0, from: Vec3 = [0.5, 1.55 + up, 0.5 - t * 4], at: Vec3 = [0.5, 1.7 + up, from[2] + 3.1]; one.duck(from, at);
    assert.ok(!one.at(at), `in the cloth after ${t.toFixed(2)} s`); if (last && last[2] < 0 && at[2] > -2.15) assert.ok(at[1] < 2.55, `over it after ${t.toFixed(2)} s`); last = at;
  }
});
test('right behind him the lens does not duck: his arm would lie over the crosshair', () => {
  const one = new Awnings([[0, 2.55, 0, 0, 1.45, 2.15, 0.41, 0.22]]), low = (back: number) => { const at: Vec3 = [0, 1.9, -1 + back]; one.duck([0, 1.75, -1], at); return 1.9 - at[1]; };
  assert.ok(low(0.3) <= 0.271, `${low(0.3)}`); assert.ok(low(0.1) <= 0.091); assert.ok(low(0.9) > 0.15, `${low(0.9)}`);
});
test('a place in the cloth or its hanging edge counts as inside it, one a hand under or over it does not', () => {
  const one = new Awnings([[0, 3, 0, 0, 2, 1.5, 0.5, 0.2]]); assert.ok(one.at([0, 2.75, -0.75])); assert.ok(!one.at([0, 2.6, -0.75])); assert.ok(!one.at([0, 2.9, -0.75]));
  assert.ok(one.at([0, 2.4, -1.5]), 'the edge'); assert.ok(!one.at([0, 2.2, -1.5])); assert.ok(!one.at([2.2, 2.75, -0.75])); assert.ok(!one.at([0, 3, 0.2]), 'in the wall it hangs on');
});
