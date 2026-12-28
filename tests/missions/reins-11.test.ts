import assert from 'node:assert/strict';
import test from 'node:test';
import { LooseHorses } from '../../src/client/stage/missions/11-horses.ts';
import { Game } from '../../src/sim/index.ts';
import { enter } from '../../src/sim/vehicles.ts';
import type { CompiledBuilding } from '../../src/shared/city.ts';
import { overlap, touch } from '../../content/missions/11-last-mile/crew.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { roads, structures } from '../../content/missions/11-last-mile/places.ts';
import { nearest, track } from '../../content/missions/11-last-mile/wheel.ts';

// Riders beside a car go through nothing: not through each other, not through a wall beside the street, and never further in a step than a horse can go.
// On an empty plain, so that whatever stands there was put there by the test.
const t = track(roads.home), FROM = 300;
function chase(players: number, wood: CompiledBuilding[] = [], speed = 14) {
  const mission = { ...mile, structures: wood, acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: [...Array(players).keys()].map((id) => ({ id, name: '', character: (['raghav', 'aadin', 'mohit', 'dhruv'] as const)[id] })) }, { mission, capacity: 600 });
  for (const v of g.s.vehicles) v.position[1] = 0;
  g.s.next = 'run';
  g.tick();
  g.tick();
  const car = g.s.vehicles[0], c = g.s.counters;
  car.throttleLocked = false;
  Object.assign(c, { stolen: 0, 'garage/back': 1, lid: 1, her: 1, 'her/car': car.id, 'her/took': 9, 'her/safe': 1e9, 'pack/next': 0 });
  car.position = [t.x[FROM], 0, t.z[FROM]];
  car.yaw = Math.atan2(t.x[FROM] - t.x[FROM + 1], t.z[FROM] - t.z[FROM + 1]);
  car.rotation = [0, Math.sin(car.yaw / 2), 0, Math.cos(car.yaw / 2)];
  car.speed = speed;
  for (const p of g.s.players) { p.position = [...car.position]; if (p.vehicle !== car.id) enter(g, p); }
  const v = g.s.army.view, was = new Map<number, [number, number, number]>(), found: string[] = [];
  const mounts = new LooseHorses();
  let most = 0, stood = 0;
  const line = (i: number) => [-0.9, -0.45, 0, 0.45, 0.9].map((f) => [v.x[i] - Math.sin(v.yaw[i]) * f, v.z[i] - Math.cos(v.yaw[i]) * f]);
  for (let k = 0; k < 24 * 30; k++) {
    for (const p of g.s.players) {
      p.health = 100;
      const n = Math.min(t.x.length - 1, nearest(t, car.position[0], car.position[2]) + 6), h = Math.atan2(car.position[0] - t.x[n], car.position[2] - t.z[n]), e = Math.atan2(Math.sin(car.yaw - h), Math.cos(car.yaw - h));
      g.input(p.id, { seq: g.s.time + 1, moveX: Math.max(-1, Math.min(1, e * 2.4)), moveY: car.speed < speed ? 1 : 0, yaw: car.yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
    }
    car.health = 400;
    for (let i = 0; i < v.count; i++) if (g.s.army.groups[g.s.army.group[i]] === 'street') g.s.army.hp[i] = 0;
    const { snapshot } = g.tick();
    mounts.read(snapshot, g.world);
    for (const id of was.keys()) if (c['on/' + id] !== undefined) {
      assert.ok(mounts.horses.has(id), 'rider ' + id + ' lost the horse while boarding');
    }
    for (const [id, h] of mounts.horses) {
      const [x, y, z] = h.position;
      assert.ok(Math.hypot(x - h.previous[0], z - h.previous[2]) < 0.7, 'loose horse ' + id + ' jumped');
      assert.ok(!g.world.blocked(x, y + 0.5, z, 0.25, 1.2), 'loose horse ' + id + ' in wall');
    }
    const led = [...Array(v.count).keys()].filter((i) => g.s.army.hp[i] > 0 && g.s.army.groups[g.s.army.group[i]] === 'pack' && v.flags[i] & 8);
    most = Math.max(most, led.length);
    for (const i of led) {
      const id = v.id[i], w = was.get(id), dx = w ? v.x[i] - w[0] : 0, dz = w ? v.z[i] - w[1] : 0, d = Math.hypot(dx, dz);
      if (w && d > 0.7 && d - w[2] > 0.5) found.push(`${k}: rider ${id} jumps ${d.toFixed(2)} m, the step before was ${w[2].toFixed(2)}`);
      was.set(id, [v.x[i], v.z[i], d]);
      for (const [x, z] of line(i)) if (g.world.blocked(x, 0.5, z, 0.1, 1.2)) { found.push(`${k}: rider ${id} is in a wall at ${x.toFixed(1)} ${z.toFixed(1)}`); break; }
      for (const j of led) if (j > i && line(i).some(([x, z]) => line(j).some(([u, w]) => Math.hypot(u - x, w - z) < 0.3))) found.push(`${k}: riders ${id} and ${v.id[j]} are in each other`);
    }
    stood = Math.max(stood, [...Array(v.count).keys()].filter((i) => g.s.army.hp[i] > 0 && g.s.counters['on/' + v.id[i]] !== undefined).length);
  }
  return { found, most, stood, mounts };
}
test('four players are hunted by a whole pack, and none of them rides through another', () => {
  const { found, most, stood, mounts } = chase(4);
  assert.ok(most >= 4, `only ${most} riders came`);
  assert.ok(stood > 0, 'nobody got onto the bed');
  assert.ok(mounts.horses.size >= stood, 'the horses went away as their riders boarded');
  assert.ok([...mounts.horses.values()].some(h => h.speed === 0), 'no horse ever came to a stop');
  mounts.reset();
  assert.equal(mounts.horses.size, 0);
  assert.deepEqual(found.slice(0, 5), [], `${found.length} times`);
});
test('where a wall stands beside the street they go round it or behind the car', () => {
  const wood = [40, 75, 110].map((n, k): CompiledBuilding => {
    const side = k % 2 ? -3.6 : 3.6, at = FROM + n, dx = t.x[at + 1] - t.x[at], dz = t.z[at + 1] - t.z[at], d = Math.hypot(dx, dz), x = t.x[at] - (dz / d) * side, z = t.z[at] + (dx / d) * side;
    return { ...structures[0], id: structures[0].id + 90 + k, min: [x - 9, -1, z - 9], max: [x + 9, 3, z + 9], panels: [{ ...structures[0].panels[0], center: [x, 1, z], half: [1.2, 1.2, 3], yaw: Math.atan2(-dz, dx) + Math.PI / 2, health: 1e7 }] };
  });
  const { found, most } = chase(1, wood);
  assert.ok(most > 0, 'nobody came');
  assert.deepEqual(found.slice(0, 5), [], `${found.length} times`);
});
test('two trucks that want the same place stand beside each other, with their corners too', () => {
  type Car = Parameters<typeof overlap>[0];
  const truck = (id: number, x: number, z: number, yaw: number) => ({ id, kind: 'pickup', health: 400, occupants: [id], position: [x, 0, z], velocity: [0, 0, 0], speed: 0, yaw }) as unknown as Car;
  for (const wall of [false, true]) for (let k = 0; k < 24; k++) for (const [x, z] of [[1.7, 0.6], [1.9, 4.1], [-1.5, 3.2]]) {
    const a = truck(0, 0, 0, 0), b = truck(1, x, z, (k * Math.PI) / 12);
    // With `wall` the first has no room at all.
    const world = { groundHeight: () => 0, blocked: (u: number, _y: number, w: number) => wall && Math.hypot(u, w) < 1 };
    const c = { g: { s: { vehicles: [a, b], army: { view: { count: 0 } } }, world }, tick: 0, counters: {}, act() {} } as unknown as Parameters<typeof touch>[0];
    for (let n = 0; n < 6; n++) touch(c);
    assert.ok(overlap(a, b)[0] < 0.02, `${overlap(a, b)[0].toFixed(2)} m in each other, turned by ${k * 15} degrees${wall ? ', one at a wall' : ''}`);
  }
});
test('nobody is gone in front of your eyes when the garage begins', () => {
  // Without the ride: the truck would take him away from the two.
  const mission = { ...mile, structures: [], acts: mile.acts!.map((o) => (o.id === 'garage' ? { ...o, big: undefined } : o)) };
  const g = new Game({ seed: 5, mission: mile.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 }), v = g.s.army.view;
  g.s.next = 'garage';
  // In the first tick the act is entered. In the second it begins, and whoever has skipped the way there is brought to the garage.
  g.tick();
  g.tick();
  const p = g.s.players[0], c = (g as unknown as { runtime: { act(a: object): void } }).runtime;
  // A rider and a man on foot, five and seven metres before him.
  for (const [unit, far, side] of [['cavalry', 5, 3.5], ['levy', 7, -4]] as const) c.act({ spawn: { unit, at: [p.position[0] - Math.sin(p.yaw) * far + Math.cos(p.yaw) * side, p.position[1], p.position[2] - Math.cos(p.yaw) * far - Math.sin(p.yaw) * side], group: 'test' } });
  const theirs = () => [...Array(v.count).keys()].filter((i) => g.s.army.hp[i] > 0 && g.s.army.groups[g.s.army.group[i]] === 'test');
  delete g.s.counters.garage;
  const from = [...p.position];
  for (let k = 0; k < 30; k++) g.tick();
  assert.ok(Math.hypot(p.position[0] - from[0], p.position[2] - from[2]) < 1, 'and he stands there too');
  assert.equal(theirs().length, 2, 'they stand there and are looked at');
  const yaw = (p.yaw += Math.PI);
  for (const i of theirs()) [v.x[i], v.z[i]] = [p.position[0] - Math.sin(p.yaw) * -30, p.position[2] - Math.cos(p.yaw) * -30];
  for (let k = 0; k < 12; k++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  assert.equal(theirs().length, 0, 'behind his back they go');
});

test('looking away on an open road cannot bring a pack into the street just behind the truck', async () => {
  const { pack } = await import('../../content/missions/11-last-mile/riders.ts');
  const mission = { ...mile, structures: [] };
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  g.tick();
  const car = g.s.vehicles[0], p = g.s.players[0], v = g.s.army.view;
  car.position = [t.x[FROM], 0, t.z[FROM]];
  p.yaw = car.yaw = Math.atan2(t.x[FROM] - t.x[FROM + 1], t.z[FROM] - t.z[FROM + 1]);
  car.speed = 14;
  p.position = [...car.position];
  p.vehicle = car.id;
  const first = v.count;
  assert.ok(pack(g.runtime as never, car, 2));
  for (let i = first; i < v.count; i++) {
    const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
    assert.ok(d >= 60, 'a rider appeared ' + d.toFixed(1) + ' metres behind the player');
  }
});

test('a downed friend behind the truck still sees the road where the riders would start', async () => {
  const { pack } = await import('../../content/missions/11-last-mile/riders.ts');
  const mission = { ...mile, structures: [] };
  const g = new Game({ seed: 5, mission: mission.id, players: (['raghav', 'aadin', 'mohit', 'dhruv'] as const).map((character, id) => ({ id, name: '', character })) }, { mission, capacity: 600 });
  g.tick();
  const car = g.s.vehicles[0], v = g.s.army.view;
  car.position = [t.x[FROM], 0, t.z[FROM]];
  car.yaw = Math.atan2(t.x[FROM] - t.x[FROM + 1], t.z[FROM] - t.z[FROM + 1]);
  car.speed = 14;
  for (const p of g.s.players) { p.position = [...car.position]; p.yaw = car.yaw; p.vehicle = car.id; }
  const friend = g.s.players[3];
  friend.vehicle = null;
  friend.health = 0;
  friend.stance = 'downed';
  friend.position = [t.x[FROM - 31], 0, t.z[FROM - 31]];
  const first = v.count;
  pack(g.runtime as never, car, 5);
  for (let i = first; i < v.count; i++)
    assert.ok(Math.hypot(v.x[i] - friend.position[0], v.z[i] - friend.position[2]) >= 60, 'a rider started beside the friend');
  friend.position = [...car.position];
  assert.ok(pack(g.runtime as never, car, 5), 'the pack can still enter once the road is clear');
});
