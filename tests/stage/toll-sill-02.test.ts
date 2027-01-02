// Whoever stood beside the big car of mission 2 saw shoes and hands under its sills, and whole legs when it tipped: they sat in it as high over the road as on a chair.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Euler, Quaternion, Vector3 } from 'three';
import { aboard } from '../../src/client/stage/aboard.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { tollRoad } from '../../src/client/stage/missions/02.ts';
import { FIELDS } from '../../src/shared/car-grid.ts';
import type { Vec3, VehicleState } from '../../src/shared/types.ts';
import { built, game } from './toll-02.ts';

/** Metres over the road, from the meshes of the two cars: the underside and the skin of the roof over the seats. Somebody who ducks reaches 1.09 over his shoes, upright the two at the wheels 1.20 and 1.16 (measured on the bodies). */
const BODY = { suburban: { under: 0.36, roof: 1.84 }, sedan: { under: 0.17, roof: 1.36 } };
const field = (name: string) => FIELDS.findIndex(([n]) => n === name);

for (const [pitch, roll] of [[0, 0], [20, 0], [-12, 25]]) for (const players of [0, 1, 2]) test(`${pitch} and ${roll} degrees, ${players} players in it: nobody is under the floor or through the roof`, built, async () => {
  const { snapshot, mission } = await game(), cars = snapshot.vehicles.slice(1, 3) as VehicleState[];
  for (const [k, v] of cars.entries()) {
    v.position = [2590, -31.9, k ? -411 : -405]; v.occupants = Array.from({ length: players }, (_, i) => i);
    v.chassis = FIELDS.map(() => 0); v.rotation = [0, Math.sin(0.4), 0, Math.cos(0.4)];
    for (const [name, a] of [['yaw', 0.8], ['pitch', pitch * Math.PI / 180], ['roll', roll * Math.PI / 180]] as const) v.chassis[field(name)] = Math.round(a * FIELDS[field(name)][1]);
  }
  snapshot.players[0].position = [2590, -31.3, -408];
  const f = new Frame(mission, { ...snapshot, tick: 9000 }, new Map([['people/out', 3000], ['gate/falls', 8000], ['aboard/walt', 3100], ['aboard/rosa', 3100]]), 'out', 300);
  tollRoad(f);
  const all = f.notes.filter((n) => n.model === 'actor' && (/^held\d/.test(n.key) || n.key === 'person:walt' || n.key === 'person:rosa'));
  assert.equal(all.length, 8);
  const places = new Map<string, Vec3>();
  for (const n of all) {
    const i = n.key === 'person:walt' ? 0 : n.key === 'person:rosa' ? 4 : +n.key.slice(4), v = cars[i >> 2], { under, roof } = BODY[v.kind as 'suburban' | 'sedan'], car = aboard(v), foot = car.at(0, 0, 0), [right, up, back] = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec3[]).map((e) => new Vector3(...car.at(...e)).sub(new Vector3(...foot)));
    const tall = i === 0 ? 1.2 : i === 4 ? 1.16 : 1.09, q = new Quaternion().setFromEuler(new Euler(n.pitch ?? 0, n.yaw, n.roll ?? 0, 'YXZ'));
    const local = (y: number): Vec3 => { const p = new Vector3(0, y, 0).applyQuaternion(q).add(new Vector3(...n.position)).sub(new Vector3(...foot)); return [p.dot(right), p.dot(up), p.dot(back)]; };
    const shoes = local(0), head = local(tall);
    assert.ok(shoes[1] >= under, `${n.key}: shoes ${shoes[1].toFixed(2)} over the road, the car begins at ${under}`);
    assert.ok(head[1] <= roof, `${n.key}: head ${head[1].toFixed(2)}, roof ${roof}`);
    assert.ok(Math.abs(head[0]) < 0.62 && Math.abs(shoes[0]) < 0.62, `${n.key} leans out of the side`);
    for (const [other, at] of places) if (other.startsWith(v.kind)) assert.ok(Math.hypot(at[0] - shoes[0], at[2] - shoes[2]) > 0.4, `${n.key} sits in ${other}`);
    places.set(v.kind + n.key, shoes);
  }
});
