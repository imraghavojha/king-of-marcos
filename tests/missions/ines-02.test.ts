import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Whoever gets into a car goes to its door first, and whoever is sent somewhere goes round the car that stands in front of it.
const skip = !existsSync('assets/built/' + INDEX_PATH), level = skip ? null : await levelFor('02-toll-road');
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
// One game for all of them: to build the city takes far longer than everything that happens here. Each case begins with a clean car park.
let one: Game | null = null;
function lot() {
  const g = one ?? new Game({ seed: 1, mission: '02-toll-road', players: [{ id: 0, character: 'raghav', name: '' }] }, level!());
  if (!one) g.tick();
  one = g;
  for (const k in g.s.counters) if (k.startsWith('ines/')) delete g.s.counters[k];
  g.s.people = g.s.people.filter((h) => h.id !== 'ines' && h.id !== 'extra'); g.s.errands = {};
  g.runtime.act({ director: false });
  for (const v of g.s.vehicles) v.occupants = [];
  const p = g.s.players[0]; p.vehicle = null; p.stance = 'stand';
  return g;
}
const floor = (g: Game, x: number, z: number): Vec3 => [x, g.world.groundHeight(x, z, -26), z];
const put = (v: Game['s']['vehicles'][number], at: Vec3, yaw: number) => { v.position = [...at]; v.yaw = yaw; v.speed = 0; v.velocity = [0, 0, 0]; v.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; };

for (const [name, dx, dz] of [['in front of it', 0, -5], ['on the driver’s side', -4, 0], ['behind it', 1, 5], ['at the passenger’s door', 3, 0]] as const)
  test('Ines gets into a car through its door, and starts ' + name, { skip }, () => {
    const g = lot(), v = g.s.vehicles[0], n = g.s.counters, at = floor(g, 2400, -372);
    g.runtime.act({ goto: 'ines' });
    for (const id of ['ines/open', 'ines/alarm', 'life/receipt/void']) n[id] = g.s.time;
    put(v, at, 0); v.occupants = [0]; g.s.players[0].vehicle = v.id;
    // Beyond the reach of the dining room: up here nobody counts her home yet.
    const up = floor(g, 2460, -372); put(v, up, 0);
    g.runtime.act({ person: 'ines', kind: 'neighbour', at: floor(g, up[0] + dx, up[2] + dz) });
    let last: Vec3 = [...g.runtime.person('ines')!.position], t = 0;
    for (; t < 200 && n['ines/in'] === undefined; t++) {
      put(v, up, 0); g.s.players[0].health = 100;
      g.tick();
      const h = g.runtime.person('ines');
      if (!h) break;
      assert.ok(flat(h.position, last) < 0.25, `no jump on foot at ${t}: ${flat(h.position, last).toFixed(2)}`);
      last = [...h.position];
    }
    assert.ok(n['ines/in'] !== undefined, 'she is in it');
    const seat = [up[0] + 0.36, 0, up[2] + 0.2];
    assert.ok(flat(last, seat) < 1.6, `from the door to the seat: ${flat(last, seat).toFixed(2)} m`);
  });

test('whoever is sent past a parked car goes round it, also when somebody sits in it', { skip }, () => {
  for (const manned of [false, true]) for (const yaw of [0, Math.PI / 2, 0.7]) {
    const g = lot(), v = g.s.vehicles[0], from = floor(g, 2396, -378), to = floor(g, 2396, -362), mid = floor(g, 2396.3, -370);
    put(v, mid, yaw);
    if (manned) { v.occupants = [0]; g.s.players[0].vehicle = v.id; } else g.s.players[0].position = floor(g, 2380, -385);
    g.runtime.act({ person: 'extra', kind: 'neighbour', at: from });
    g.runtime.act({ person: 'extra', to, pace: 'run' });
    let t = 0;
    for (; t < 300 && flat(g.runtime.person('extra')!.position, to) > 1.2; t++) {
      put(v, mid, yaw); g.s.players[0].health = 100;
      g.tick();
      const [x, , z] = g.runtime.person('extra')!.position;
      assert.ok(!withinVehicle(v, x, z, 0.1), `in the car at ${t}, ${manned ? 'manned' : 'empty'}, turned ${yaw}`);
    }
    assert.ok(t < 300, `arrives, ${manned ? 'manned' : 'empty'}, turned ${yaw}`);
  }
});
