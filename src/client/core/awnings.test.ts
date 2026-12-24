import assert from 'node:assert/strict';
import test from 'node:test';
import type { Vec3 } from '../../shared/types.ts';
import rows from './awnings.json' with { type: 'json' };
import { Awnings } from './awnings.ts';

// Walks under every awning on the Square and works out how much of the picture is cloth.
const SQUARE = rows.filter(([x, , z]) => Math.hypot(x + 175, z - 690) < 170), all = new Awnings(rows);
const FOV = 60, WIDE = 16 / 9, COLS = 26, LINES = 15, tan = Math.tan((FOV * Math.PI) / 360);
/** The camera of the game, roughly: over the right shoulder, some metres back, turned about a point beside the head. */
function lens(foot: Vec3, yaw: number, pitch: number, back = 2.6): { from: Vec3; at: Vec3 } {
  const from: Vec3 = [foot[0] + 0.45 * Math.cos(yaw), foot[1] + 1.55, foot[2] - 0.45 * Math.sin(yaw)], look = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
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
const floor = (r: readonly number[]) => r[1] - r[6] - r[7] - 2.35;

test('under every awning on the Square, whichever way one looks, cloth is never more than a quarter of the picture', () => {
  let before = 0, after = 0, count = 0;
  const bad: string[] = [], worst: Record<string, number[]> = {};
  for (const r of SQUARE) {
    const [x, , z, yaw, half, deep] = r, near = SQUARE.filter((q) => Math.hypot(q[0] - x, q[2] - z) < 14), ox = -Math.sin(yaw), oz = -Math.cos(yaw);
    for (const out of [0.5, 1, deep + 0.4, deep + 1.4]) for (const along of [-0.7, 0, 0.7]) {
      const u = along * half, foot: Vec3 = [x + ox * out - oz * u, floor(r), z + oz * out + ox * u];
      for (let k = 0; k < 4; k++) for (const pitch of [-0.35, -0.05, 0.12]) {
        const way = yaw + (k * Math.PI) / 2, { from, at } = lens(foot, way, pitch);
        // Not through the wall behind them. That is what rays are for.
        const wall = (at[0] - x) * ox + (at[2] - z) * oz;
        if (wall < 0.25) { const has = (from[0] - x) * ox + (from[2] - z) * oz, t = Math.max(0.08, (has - 0.25) / (has - wall)); for (let i = 0; i < 3; i++) at[i] = from[i] + (at[i] - from[i]) * t; }
        const was = covered(at, way, pitch, near);
        all.duck(from, at);
        const now = covered(at, way, pitch, near);
        count++;
        before = Math.max(before, was);
        after = Math.max(after, now);
        if (process.env.WORST && now > 0.25) (worst[`out ${out.toFixed(0)} way ${k} pitch ${pitch}`] ??= []).push(now);
        if (now > 0.25) bad.push(`${(now * 100).toFixed(0)} % (was ${(was * 100).toFixed(0)}) out ${out.toFixed(1)} along ${along} way ${k} pitch ${pitch} at ${x},${z}`);
      }
    }
  }
  console.log(`${SQUARE.length} awnings, ${count} pictures: cloth at most ${(before * 100).toFixed(0)} % before, ${(after * 100).toFixed(0)} % now, ${bad.length} over a quarter`);
  if (process.env.WORST) for (const [k, v] of Object.entries(worst)) console.log(k, v.length, Math.max(...v).toFixed(2));
  assert.ok(before > 0.5, 'the test sees the fault');
  assert.deepEqual(bad.slice(0, 12), []);
});
test('it sinks and rises, it never jumps', () => {
  for (const r of SQUARE.slice(0, 40)) {
    const [x, , z, yaw, half, deep] = r, ox = -Math.sin(yaw), oz = -Math.cos(yaw);
    for (const pitch of [-0.4, 0]) for (const turn of [0, 1.1, 2.4, 3.6, 5]) {
      let last: Vec3 | undefined;
      // Along the walk and across it, five centimetres at a time.
      for (let i = -160; i < 160; i++) {
        const u = i * 0.05, out = 0.7 + 0.6 * deep * (1 + Math.sin(i / 40)), foot: Vec3 = [x + ox * out - oz * u, floor(r), z + oz * out + ox * u], { from, at } = lens(foot, yaw + turn, pitch);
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
