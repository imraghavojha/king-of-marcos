import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { COUNT, EMPTY, horse, stall, WAYS } from '../../content/missions/15-open-gym/herd.ts';
import { GATE, hall } from '../../content/missions/15-open-gym/places.ts';
import { LOOSE_ONES, RIDE, runs, rider, stands } from '../../content/missions/15-open-gym/ride.ts';

/** Four rounds from chest to croup: together as long and as broad as a horse. */
const rounds = (h: { at: readonly number[]; yaw: number }) => [-0.85, -0.3, 0.3, 0.85].map((a) => [h.at[0] - Math.sin(h.yaw) * a, h.at[2] - Math.cos(h.yaw) * a]);
const apart = (a: number[][], b: number[][]) => Math.min(...a.flatMap((p) => b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));

test('forty-four horses, and no two of them ever in one place', () => {
  const four = [...stands, ...LOOSE_ONES.map((_, k) => runs(k, -1)!)].map(rounds);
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
  // Their own bodies are gone when they go.
  for (const piece of ['herd', 'five']) g.runtime.act({ piece, do: 'remove' });
  // And so are the bars: the front is theirs only after somebody has lifted its bar (opened() in works.ts), and with their first step no gate has one any more. Its body has to go with it.
  const bar = g.s.props.find((p) => p.id === 'gateFront')!.position, lies = () => w.blocked(bar[0], bar[1] - 0.45, bar[2], 0.2, 0.6);
  for (let i = 0; i < 15; i++) g.tick(); assert.ok(lies(), 'the bar of the front lies there until then');
  for (const prop of ['gateFront', 'gateCourt', 'gateEast']) g.runtime.act({ setProp: prop, active: false });
  for (let i = 0; i < 15; i++) g.tick(); assert.ok(!lies(), 'its body has stayed');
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
test('nine horses out of the hall, and no two of them ever in one place', () => {
  for (let t = -1; t < RIDE; t += 0.1) {
    const all = [...stands.map((_, k) => rider(k, Math.max(0, t))), ...LOOSE_ONES.flatMap((_, k) => runs(k, t) ?? [])].map(rounds);
    for (const [i, a] of all.entries()) for (const [j, b] of all.slice(0, i).entries()) assert.ok(apart(a, b) > 0.7, `${t.toFixed(1)}: ${i} in ${j}, ${apart(a, b).toFixed(2)}`);
  }
});
test('nobody walks through a horse that stands, and where they stood is free when they run', async () => {
  const g = new Game({ seed: 1, mission: '15-open-gym', players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor('15-open-gym'))());
  g.tick();
  const inside = () => Array.from({ length: COUNT }, (_, k) => stall(k)).filter(({ at }) => g.world.blocked(at[0], at[1] + 0.3, at[2], 0.28, 1.2)).length;
  assert.equal(inside(), COUNT);
  g.runtime.act({ piece: 'herd', do: 'remove' });
  // The first one has come round and goes after a third of a second.
  for (let i = 0; i < 13; i++) g.tick();
  assert.equal(inside(), 0);
});
