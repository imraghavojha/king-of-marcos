// The rule that a stem up to 15 cm breaks under a car was lost when the cars moved into the engine: nothing asked it any more, and a sapling stopped a bus like a wall.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { VehicleId } from '../../../src/shared/types.ts';
import { stepVehicle } from '../../../src/shared/vehicle.ts';
import { Game } from '../../../src/sim/index.ts';
import { World } from '../../../src/sim/world.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { Variant } from '../../../src/client/world/vegetation/data.ts';
import { girthOf, toughOf } from '../../../src/client/world/vegetation/trunks.ts';
import { slender, trunkRows } from '../../../src/shared/trunks.ts';
import { arena, building, config, wall } from '../arenas.ts';
import { keys } from './both.ts';

const VEGETATION = 'assets/built/vegetation', built = { skip: !existsSync(join(VEGETATION, 'trunks.bin')) };
type Row = [x: number, z: number, r: number, high?: number];
const far = wall([90, 1.5, 90]);
function file(rows: Row[]) {
  const b = new ArrayBuffer(16 + rows.length * 24); new Uint32Array(b, 0, 4).set([0x54474556, rows.length, 6, 0]);
  rows.forEach(([x, z, r, high = 12], i) => new Float32Array(b, 16 + i * 24, 6).set([x, 0, z, r, high, 1])); return b;
}
function drive(kind: VehicleId, r: number, kmh: number, ticks = 45, high = 12) {
  const rows: Row[] = [[0.2, -6, r, high]], g = new Game(config(3), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }] } as never), trunks: file(rows), buildings: [building(far)] }), p = g.s.players[0], v = g.s.vehicles[0];
  g.tick(); p.vehicle = 0; p.stance = 'driving'; v.occupants = [0]; v.speed = v.driveSpeed = kmh / 3.6; v.velocity = [0, 0, -kmh / 3.6];
  let before = 0, after = 0, stood = 0, apart = 0; const W = new World([building(far)]); W.installTrees(file(rows));
  for (let t = 0; t < ticks; t++) {
    const f = keys({ seq: t + 1, moveY: 0.2 }), was = g.s.felled.length, fast = Math.hypot(v.velocity[0], v.velocity[2]);
    W.syncTrees([...g.s.felled]); const own = stepVehicle(structuredClone(v), f, W as never, () => {}).position; g.input(0, f); g.tick();
    apart = Math.max(apart, Math.hypot(own[0] - v.position[0], own[2] - v.position[2]));
    if (g.s.felled.length > was) { before = fast; after = Math.hypot(v.velocity[0], v.velocity[2]); stood = t; }
  }
  return { z: v.position[2], felled: [...g.s.felled], before, after, stood, apart, health: v.health };
}

for (const kind of ['pickup', 'sedan', 'suburban', 'bus'] as const) test(`${kind}: a sapling breaks and costs what it takes to break it, and the driver's own machine expects the same`, () => {
  const o = drive(kind, 0.08, 50), heavy = { pickup: 2050, sedan: 1500, suburban: 2500, bus: 12000 }[kind], loss = o.before - o.after;
  assert.deepEqual(o.felled.length, 2, `it stands, and the car at ${o.z.toFixed(1)}`); assert.ok(o.z < -10, `it came to ${o.z.toFixed(1)}`);
  // 21.5 kJ: a pickup at 50 km/h has 198.
  const due = o.before - Math.sqrt(o.before ** 2 - 2 * 21504 / heavy); assert.ok(loss > due * 0.5 && loss < due * 1.6 + 0.3, `${loss.toFixed(2)} m/s, and ${due.toFixed(2)} are due`);
  assert.ok(o.apart < 1e-6, `${o.apart} m apart`); assert.ok(o.health > 90, `health ${o.health}`);
});
test('a stem of 30 cm stops a car in town traffic and gives way to one at full speed; a grown tree never gives way', () => {
  const slow = drive('sedan', 0.149, 30), fast = drive('sedan', 0.149, 80), grown = drive('bus', 0.3, 80);
  assert.ok(!slow.felled.length && slow.z > -4.5, `${slow.felled} ${slow.z}`); assert.ok(fast.felled.length === 2 && fast.z < -8, `${fast.felled} ${fast.z}`); assert.ok(!grown.felled.length && grown.z > -6, `${grown.z}`);
});
test('nobody pushes a sapling over at walking pace', () => { const o = drive('pickup', 0.08, 10, 30); assert.ok(!o.felled.length && o.z > -4, `${o.felled} ${o.z}`); });
// Seen by the third reviewer in mission 13: an elm of 6.2 m, a sapling to the eye, 58 cm thick for the rules, took the bus from 58 to 3 km/h. Its model is that of a grown tree.
test('a low tree has no trunk like a grown one: what looks like a sapling from the wheel gives way like one', () => {
  for (const [kind, kmh, high] of [['bus', 58, 6.16], ['pickup', 60, 5], ['suburban', 60, 4]] as const) { const o = drive(kind, 0.29, kmh, 45, high); assert.ok(o.felled.length === 2 && o.z < -8, `${kind}, ${high} m high: it came to ${o.z.toFixed(1)}`); assert.ok(o.apart < 1e-6, `${o.apart} m apart`); }
  const o = drive('bus', 0.29, 58, 45, 9); assert.ok(!o.felled.length, 'one of nine metres stands');
});
test('the whole town: no trunk is thicker than a tree of its height has, nothing else has changed, and the picture draws what the rules have', built, () => {
  const read = (f: string) => { let b: Buffer = readFileSync(join(VEGETATION, f)); if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const was = new Float32Array(read('trunks.bin'), 16), now = trunkRows(read('trunks.bin')), plants = new Float32Array(read('instances.bin'), 16), { variants } = JSON.parse(readFileSync(join(VEGETATION, 'plants.json'), 'utf8')) as { variants: Variant[] };
  // The file rounds heights to a few centimetres, which is less than one in a trunk.
  let air = 0, strange = 0, thinner = 0, off = 0, low = 0;
  for (let i = 0; i < now.count; i++) {
    const r = now.data[i * 6 + 3], v = variants[plants[i * 8 + 7]], [wide, tall] = plants.subarray(i * 8 + 4, i * 8 + 6); if (!(r > 0) || !(wide > 0)) continue;
    // The list of plants is made again when houses change, and a list of trunks from before it has them standing where trees were: 824 of them on 1 January.
    if (Math.hypot(was[i * 6] - plants[i * 8], was[i * 6 + 2] - plants[i * 8 + 2]) > 0.05 || Math.abs(was[i * 6 + 4] - v.height * tall) > 0.15) strange++;
    if (r < was[i * 6 + 3] - 1e-6) thinner++; if (now.data[i * 6 + 4] < 6.4 && v.name !== 'sabal' && v.name !== 'liveoak') { low++; assert.ok(r <= 0.15, `tree ${i}, ${now.data[i * 6 + 4].toFixed(1)} m high, is ${(r * 200).toFixed(0)} cm thick`); }
    off = Math.max(off, Math.abs(r - Math.min(v.trunk * wide, v.trunk * Math.sqrt(wide * tall), slender(v.height * tall, toughOf(v.name)))));
    // Air round the bark stops whoever walks, shoots or drives there: up to 30 cm on each side before the file was made again (tools/models/vegetation/trunks.mjs).
    if (r > girthOf(v, wide, tall) + 0.01) air++;
    assert.ok(girthOf(v, wide, tall) <= r + 0.01, `tree ${i} is drawn ${girthOf(v, wide, tall).toFixed(3)} thick and has ${r.toFixed(3)}`);
  }
  assert.equal(strange, 0, 'so many trunks belong to another list of plants');
  assert.equal(air, 0, 'so many trunks are wider than they are drawn');
  assert.ok(low > 4000 && thinner > 5000 && off < 0.01, `${low} low trees, ${thinner} thinner, ${off} off`);
});
