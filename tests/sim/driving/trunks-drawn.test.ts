// Found while filming mission 3: live oaks grow at a slant, and for the rules every trunk stood upright over its foot. At the height of a chest the bark was half a metre beside what stopped people, cars and shots:
// they stood in the tree on one side and against air on the other.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import type { Variant } from '../../../src/client/world/vegetation/data.ts';
import { slim } from '../../../src/client/world/vegetation/trunks.ts';
import { Button as B } from '../../../src/shared/types.ts';
import { Trees, trunkRows } from '../../../src/shared/trunks.ts';
import { Game } from '../../../src/sim/index.ts';
import { World } from '../../../src/sim/world.ts';
import { stepMovement } from '../../../src/shared/movement.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const VEGETATION = 'assets/built/vegetation', built = { skip: !existsSync(join(VEGETATION, 'plants.bin')) };
const read = (f: string) => { let b: Buffer = readFileSync(join(VEGETATION, f)); if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const part = (l: number[], f: number) => l.sort((a, b) => a - b)[Math.floor((l.length - 1) * f)];

test('the whole town: the bark that is drawn is the bark that stops, at the knee, the chest and the head', built, () => {
  const trees = new Trees(trunkRows(read('trunks.bin'))), rows = new Float32Array(read('instances.bin'), 16), info = JSON.parse(readFileSync(join(VEGETATION, 'plants.json'), 'utf8')) as { bark: { vertices: number; indices: number }; variants: (Variant & { lods: { bark: [number, number] }[] })[] };
  const body = read('plants.bin'), n = info.bark.vertices, at = new Float32Array(body, 0, n * 3), shape = new Int8Array(body, n * 12, n * 4), girth = new Float32Array(body, n * 24, n), index = new Uint32Array(body, n * 28, info.bark.indices);
  const trunk = info.variants.map((v) => { const [f, c] = v.lods[0].bark, l: number[] = []; for (let q = f; q < f + c; q += 3) { const t = index.subarray(q, q + 3); if (t.every((k) => girth[k] >= v.trunk * 0.55)) l.push(...t); } return l; });
  const over: Record<string, number[]> = {}, air: Record<string, number[]> = {};
  // Junipers and crepe myrtles have several stems, cypresses a foot like a bell: no post is like them.
  for (let i = 0; i < trees.count; i += 23) {
    const [x, , z, turn, wide, tall] = rows.subarray(i * 8, i * 8 + 6), v = info.variants[rows[i * 8 + 7]], name = v.name; if (!v.tree || !['liveoak', 'elm', 'pecan', 'redoak'].includes(name) || !(trees.data[i * 6 + 3] > 0)) continue;
    const limbs = Math.min(Math.sqrt(wide * tall), wide * slim(v, wide, tall)), c = Math.cos(turn), s = Math.sin(turn), foot = trees.data[i * 6 + 1], l = trunk[rows[i * 8 + 7]]; let beyond = -Infinity, under = -Infinity;
    const points = l.map((k) => { const g = (girth[k] * (limbs - wide)) / 127, X = at[k * 3] * wide + shape[k * 4] * g, Z = at[k * 3 + 2] * wide + shape[k * 4 + 2] * g; return [x + X * c + Z * s, at[k * 3 + 1] * tall + (shape[k * 4 + 1] * g), z + Z * c - X * s]; });
    for (const h of [0.5, 1.1, 1.7]) for (let q = 0; q < points.length; q += 3) for (let e = 0; e < 3; e++) {
      const a = points[q + e], b = points[q + ((e + 1) % 3)]; if ((a[1] - h) * (b[1] - h) >= 0) continue;
      const t = (h - a[1]) / (b[1] - a[1]), gap = trees.gap(i, a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, foot + h, foot + h);
      beyond = Math.max(beyond, gap); under = Math.max(under, -gap);
    }
    if (beyond > -Infinity) { (over[name] ??= []).push(beyond); (air[name] ??= []).push(under); }
  }
  const said = Object.keys(over).map((k) => `${k}, ${over[k].length}: ${[over[k], air[k]].map((l) => [0.5, 0.9, 1].map((f) => (part(l, f) * 100).toFixed(0)).join('/')).join(' cm of bark outside, ')} cm of air`).join('; ');
  if (process.env.SAY) console.log(said);
  // Half of them, and nine of ten. A cross section is no circle, and a thick one keeps a rest.
  for (const k in over) assert.ok(part(over[k], 0.5) < 0.16 && part(over[k], 0.9) < 0.3 && part(air[k], 0.5) < 0.16 && part(air[k], 0.9) < 0.3, said);
});

/** x, z, radius, and its slant: over its foot, and for each metre up. */
type Row = [x: number, z: number, r: number, ox: number, oz: number, sx: number, sz: number];
function file(rows: Row[], high = 10) {
  const b = new ArrayBuffer(16 + rows.length * 40); new Uint32Array(b, 0, 4).set([0x54474556, rows.length, 6, 4]);
  rows.forEach(([x, z, r, ...l], i) => { new Float32Array(b, 16 + i * 24, 6).set([x, 0, z, r, high, 1]); new Float32Array(b, 16 + rows.length * 24 + i * 16, 4).set(l); }); return b;
}
const OAK: Row = [0, 0, 0.4, 0.05, 0, 0.5, 0], far = wall([90, 1.5, 90]);
/** The middle of a trunk at this height, as the file says it. */
const middle = ([x, z, , ox, oz, sx, sz]: Row, h: number) => { const k = Math.max(-0.5, Math.min(2.4, h)); return [x + ox + sx * k, z + oz + sz * k]; };

test('a shot meets a trunk that stands at a slant where it is at that height, from every side and at every angle', () => {
  const rows: Row[] = [OAK, [7, 3, 0.3, 0, 0.1, -0.2, 0.6], [-5, 6, 0.25, 0, 0, 0, 0]], t = new Trees(trunkRows(file(rows))); let hits = 0;
  for (let k = 0; k < 4000; k++) {
    const r = rows[k % 3], a = k * 0.7, [X, Z] = middle(r, 1), from = [X + Math.sin(a) * 6, 0.2 + ((k * 7) % 40) / 10, Z + Math.cos(a) * 6], aim = [X + ((k * 13) % 30) / 20 - 0.75, ((k * 11) % 45) / 10, Z + ((k * 17) % 30) / 20 - 0.75], d = aim.map((v, i) => v - from[i]), l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l;
    // In steps of two millimetres, without any of the arithmetic.
    let near = 12; for (let s = 0; s < 12 && near === 12; s += 0.002) { const h = from[1] + d[1] * s; if (h < -0.5 || h > 6) continue; for (const q of rows) { const [x, z] = middle(q, h); if (Math.hypot(from[0] + d[0] * s - x, from[2] + d[2] * s - z) < q[2]) { near = s; break; } } }
    const hit = t.ray(from[0], from[1], from[2], d[0], d[1], d[2], 12), found = hit < 0 ? 12 : t.distance;
    // A graze of less than a step may be missed by the search.
    if (near === 12 && hit >= 0) { const h = from[1] + d[1] * (found + 0.001), [x, z] = middle(rows[hit], h); assert.ok(Math.abs(Math.hypot(from[0] + d[0] * (found + 0.001) - x, from[2] + d[2] * (found + 0.001) - z) - rows[hit][2]) < 0.003, `${k}: hit at ${found}, and there is nothing`); continue; }
    assert.ok(Math.abs(found - near) < 0.02, `${k}: ${found}, and it is at ${near}`); if (hit >= 0) hits++;
  }
  assert.ok(hits > 1500, String(hits));
});
test('the grid finds a trunk at a slant wherever it reaches, once', () => {
  const rows = Array.from({ length: 300 }, (_, k): Row => [((k * 7919) % 1000) / 12 - 40, ((k * 104729) % 1000) / 12 - 40, 0.1 + ((k * 31) % 50) / 100, 0.1, -0.1, ((k * 7) % 17) / 10 - 0.8, ((k * 5) % 17) / 10 - 0.8]), t = new Trees(trunkRows(file(rows, 14)));
  for (let k = 0; k < 1500; k++) {
    const x = ((k * 3571) % 900) / 10 - 45, z = ((k * 6301) % 900) / 10 - 45, bare = rows.some((r) => Array.from({ length: 60 }, (_, j) => middle(r, (1.7 * j) / 59)).some(([X, Z]) => Math.hypot(x - X, z - Z) < r[2] + 0.298)), full = rows.some((r) => Array.from({ length: 60 }, (_, j) => middle(r, (1.7 * j) / 59)).some(([X, Z]) => Math.hypot(x - X, z - Z) < r[2] + 0.302));
    const hit = t.hit(x, 0, z, 0.3, 1.7) >= 0; if (bare === full) assert.equal(hit, bare, `${x} ${z}`);
    const seen: number[] = []; t.around(x, z, 2, (i) => seen.push(i)); assert.equal(new Set(seen).size, seen.length);
  }
});
test('people walk up to a slanting oak on every side and are never in it, and the own machine expects the same', () => {
  const mirror = new World([building(far)]); mirror.installTrees(file([OAK])); let touched = 0, worst = Infinity;
  for (let k = 0; k < 16; k++) for (const buttons of [0, B.sprint]) {
    const a = (k * Math.PI) / 8, [X, Z] = middle(OAK, 0.8), g = new Game(config(4), { mission: arena({ start: [X + Math.sin(a) * 4, 0, Z + Math.cos(a) * 4] } as never), trunks: file([OAK]), buildings: [building(far)] }), p = g.s.players[0];
    for (let t = 0; t < 60; t++) {
      const f = keys({ seq: t + 1, moveY: 1, yaw: a, buttons }), own = stepMovement(structuredClone(p), f, mirror); g.input(0, f); g.tick(); assert.deepEqual(p.position, own.position, `from ${k}, tick ${t}`);
      assert.ok(Math.abs(p.position[1]) < 0.02, `from ${k} he climbs it: ${p.position}`); assert.equal(p.stance, 'stand', `from ${k} he ducks for a tree, tick ${t}`);
      // From his shins to his head.
      for (let h = 0.45; h <= 1.7; h += 0.05) { const [x, z] = middle(OAK, h), gap = Math.hypot(p.position[0] - x, p.position[2] - z) - OAK[2]; worst = Math.min(worst, gap); if (gap < 0.45) touched++; }
    }
  }
  assert.ok(touched > 100, 'nobody came to it'); assert.ok(worst > 0.25, `${worst.toFixed(2)} m from the bark to his middle`);
});
test('a car stops at the bark of a slanting oak on the side it leans to, and beside its foot on the other', () => {
  const stop = (way: 1 | -1) => { const g = new Game(config(3), { mission: arena({ setup: [{ vehicle: 'sedan', at: [way * 9, 0, 0], yaw: (way * Math.PI) / 2 }] } as never), trunks: file([OAK]), buildings: [building(far)] }), p = g.s.players[0], v = g.s.vehicles[0]; g.tick(); p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; for (let t = 0; t < 120; t++) { g.input(0, keys({ seq: t + 1, moveY: 0.35 })); g.tick(); } return Math.abs(v.position[0]); };
  const over = stop(1), behind = stop(-1); assert.ok(over > behind + 0.2 && over < 9 && behind < 9, `under the slant ${over.toFixed(2)}, behind it ${behind.toFixed(2)}`);
});
