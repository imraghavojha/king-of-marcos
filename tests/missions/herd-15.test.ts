import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { COUNT, EMPTY, horse, stall, WAYS } from '../../content/missions/15-open-gym/herd.ts';
import { GATE, hall } from '../../content/missions/15-open-gym/places.ts';
import { stands } from '../../content/missions/15-open-gym/ride.ts';

/** Four rounds from chest to croup: together as long and as broad as a horse. */
const rounds = (h: { at: readonly number[]; yaw: number }) => [-0.85, -0.3, 0.3, 0.85].map((a) => [h.at[0] - Math.sin(h.yaw) * a, h.at[2] - Math.cos(h.yaw) * a]);
const apart = (a: number[][], b: number[][]) => Math.min(...a.flatMap((p) => b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));

test('forty-four horses, and no two of them ever in one place', () => {
  const four = stands.map(rounds);
  for (const w of WAYS) for (let t = 0; t < 46; t += 0.1) {
    const herd = Array.from({ length: COUNT }, (_, k) => horse(k, w, t)).flatMap((h, k) => (h ? [{ k, h, r: rounds(h) }] : []));
    for (const [i, a] of herd.entries()) {
      for (const b of herd.slice(0, i)) if (Math.hypot(a.h.at[0] - b.h.at[0], a.h.at[2] - b.h.at[2]) < 2.5) assert.ok(apart(a.r, b.r) > 0.7, `${w} ${t.toFixed(1)}: ${a.k} in ${b.k}, ${apart(a.r, b.r).toFixed(2)}`);
      for (const s of four) assert.ok(apart(a.r, s) > 0.7, `${w} ${t.toFixed(1)}: ${a.k} in one that waits`);
    }
  }
});
test('they stand in their stalls and go round every wall, post and tree', async () => {
  const g = new Game({ seed: 1, mission: '15-open-gym', players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor('15-open-gym'))()), w = g.world;
  g.tick();
  let asked = 0, leaves = 0;
  // The doors they break open are open.
  for (const way of WAYS) for (const [x, y, z] of GATE[way]) for (const j of w.around(x, z, 1.6)) {
    const { panel, owner } = w.boxes[j];
    if (panel.kind === 'door' && owner === j && Math.hypot(panel.center[0] - x, panel.center[1] - y, panel.center[2] - z) < 1.2) { w.hp[j] = 0; leaves++; }
  }
  assert.equal(leaves, 6);
  const free = (h: { at: readonly number[]; yaw: number }, what: string) => {
    for (const [x, z] of rounds(h)) {
      const y = w.groundHeight(x, z, h.at[1] + 1.2);
      asked++;
      assert.ok(!w.blocked(x, Math.max(y, h.at[1]) + 0.45, z, 0.28, 1), `${what} in something solid at ${x.toFixed(1)} ${z.toFixed(1)}`);
    }
  };
  for (let k = 0; k < COUNT; k++) free(stall(k), 'stall ' + k);
  for (const way of WAYS) for (let k = 0; k < COUNT; k++) for (let t = 0; t < 46; t += 0.2) {
    const h = horse(k, way, t);
    if (!h) break;
    free(h, `${way} ${k} at ${t.toFixed(1)}`);
  }
  assert.ok(asked > 50000, String(asked));
});
test('when the hall is called empty, it is', () => {
  const o = hall(0, 0), ax = hall(1, 0), az = hall(0, 1);
  for (const w of WAYS) for (let k = 0; k < COUNT; k++) {
    const h = horse(k, w, EMPTY);
    if (!h) continue;
    const x = h.at[0] - o[0], z = h.at[2] - o[2], u = x * (ax[0] - o[0]) + z * (ax[2] - o[2]), v = x * (az[0] - o[0]) + z * (az[2] - o[2]);
    assert.ok(Math.abs(u) > 34 || Math.abs(v) > 16, `${w} ${k}: ${u.toFixed(1)} ${v.toFixed(1)}`);
  }
});
