// Five riders and the places where a horse has to fit. Its rules asked for head and croup only and took the man for 30 cm: where the engine held its flank they went on for ever, and two of five stayed behind
// at the outermost tree of a row. Red since a horse goes on from where the engine leaves it (d98d55f95).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';

type Row = [x: number, z: number, r: number];
function file(rows: Row[]) {
  const b = new ArrayBuffer(16 + rows.length * 24); new Uint32Array(b, 0, 4).set([0x54474556, rows.length, 6, 0]);
  rows.forEach(([x, z, r], i) => new Float32Array(b, 16 + i * 24, 6).set([x, 0, z, r, 9, 1])); return b;
}
const row = (apart: number, r: number) => Array.from({ length: 13 }, (_, k): Row => [(k - 6) * apart, 0, r]);
/** How many of the five come past it in forty seconds, and for how long the slowest of them stands on one spot, ticks. */
function come(rows: Row[], walls: ReturnType<typeof wall>[], shift: number) {
  const g = new Game(config(4), { mission: arena({ start: [0, 0, 16] }), trunks: file(rows), buildings: [building(wall([90, 1.5, 90]), ...walls)] }), a = g.s.army, v = a.view, p = g.s.players[0], through = new Set<number>(), rest = new Map<number, number>(), was = new Map<number, number[]>();
  g.tick(); for (const k of [-2, -1, 0, 1, 2]) g.runtime.act({ spawn: { unit: 'cavalry', at: [k * 2.2 + shift, 0, -16], fixed: true, group: 'a' } });
  let stands = 0;
  for (let t = 0; t < 1200; t++) {
    p.position = [0, 0, 16]; p.velocity = [0, 0, 0]; p.health = 100; g.tick();
    for (let i = 0; i < v.count; i++) {
      const id = v.id[i]; if (v.z[i] > 4) through.add(id); if (t % 15 || through.has(id)) continue;
      const [x, z] = was.get(id) ?? [99, 99], n = Math.hypot(v.x[i] - x, v.z[i] - z) < 0.4 ? (rest.get(id) ?? 0) + 15 : 0; rest.set(id, n); stands = Math.max(stands, n); was.set(id, [v.x[i], v.z[i]]);
    }
  }
  return { through: through.size, stands };
}
for (const [name, apart, r] of [['2.2', 2.2, 0.3], ['3', 3, 0.4], ['1.8', 1.8, 0.2]] as const) test(`five riders come through a row of trees ${name} m apart, and nobody stands at one for longer than three seconds`, () => {
  for (const shift of [0.02, 0.3, 0.6, 0.9]) { const o = come(row(apart, r), [], shift); assert.equal(o.through, 5, `from ${shift}`); assert.ok(o.stands <= 90, `from ${shift} one stood for ${o.stands} ticks`); }
});
test('at a gate as wide as a horse nobody stands at the end of the wall for good', () => {
  for (const shift of [0.02, 0.3, 0.6, 0.9]) { const o = come([[90, 90, 0.3]], [wall([-7.35, 1.5, 0], [6.65, 1.5, 0.2]), wall([7.35, 1.5, 0], [6.65, 1.5, 0.2])], shift); assert.ok(o.stands <= 300, `from ${shift} one stood for ${o.stands} ticks`); }
});
