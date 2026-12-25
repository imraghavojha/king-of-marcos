// Nobody drives through a car that a mission has placed. Every mission of the campaign, every act, every car that stands there four seconds
// after it began: a pickup comes at it with 50 km/h, from a side that is free, and drives away again backwards.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { CAMPAIGN, loadMission } from '../../../content/missions/index.ts';
import { acts, startAt } from '../../../src/lab/adapter.ts';
import { cars } from '../../../src/shared/solid.ts';
import { handling, withinVehicle } from '../../../src/shared/vehicle.ts';
import { addVehicle } from '../../../src/sim/vehicles.ts';
import { Yard } from '../boss-yard.ts';

const built = existsSync(new URL('../../../assets/built/city', import.meta.url));
/** Missions with cars. If a new one has some, it belongs here, and into STATUS.md. */
const WITH = ['01-quiet-hours', '02-toll-road', '03-dine-in', '04-new-year', '07-high-water', '08-command-performance', '09-top-down', '11-last-mile', '13-bus-loop', '15-open-gym'];
const RUN = 11;
export interface Meeting { act: string; car: string; held: boolean; /** It drove already. */ drives: boolean; left: number; pushed: number; inside: boolean; /** On its other side, and not by sliding round the end of it. */ beyond: boolean; back: number; /** As fast as it came away from it backwards, m/s, really moved. */ away: number }

export async function meetings(id: string, tell?: (m: Meeting) => void): Promise<{ all: Meeting[]; closed: string[]; seen: number }> {
  const mission = await loadMission(id), done = new Set<string>(), all: Meeting[] = [], closed: string[] = [];
  for (const act of acts(mission)) {
    // Jumping into this act never comes to an end (24 December, before anything was changed here: STATUS.md). The van is the same in all others.
    if (id === '09-top-down' && act.id === 'door') continue;
    const y = Yard.open(mission); startAt(y.g, act.id); y.play(4);
    const { g } = y, { s, world: W } = g, list = s.vehicles.filter((o) => o.kind !== 'horse' && o.kind !== 'glassBoat' && o.position[1] > -500);
    for (const o of list) {
      const key = `${o.tag ?? o.id} ${o.kind}${o.held === undefined ? '' : ', held'}`, name = `${key} ${o.position.map((n) => n.toFixed(0))}`;
      if (done.has(name)) continue; done.add(name);
      // A straight run on level ground without a wall, a thing or another car in the way.
      let from: { x: number; z: number; a: number } | null = null;
      for (let k = 0; k < 24 && !from; k++) {
        const a = o.yaw + (k * Math.PI) / 12, far = RUN + handling[o.kind].length, x = o.position[0] + Math.sin(a) * far, z = o.position[2] + Math.cos(a) * far;
        let free = true, y0 = o.position[1];
        for (let d = 0; d <= far + 3 && free; d += 0.5) {
          const X = o.position[0] + Math.sin(a) * d, Z = o.position[2] + Math.cos(a) * d, Y = W.groundHeight(X, Z, y0 + 0.6);
          free = Math.abs(Y - y0) < 0.3 && !s.vehicles.some((q) => q !== o && withinVehicle(q, X, Z, 2)) && (withinVehicle(o, X, Z, 1.5) || (!W.blocked(X, Y, Z, 1.25, 1.5) && !W.lot?.overlap(X, Y, Z, 1.5, 1.5)));
          y0 = Y;
        }
        if (free) from = { x, z, a };
      }
      if (!from) { closed.push(name); continue; }
      addVehicle(g, 'pickup', [from.x, W.groundHeight(from.x, from.z, o.position[1] + 1.5), from.z], from.a);
      const v = s.vehicles[s.vehicles.length - 1], p = s.players[0], at = [...o.position], drives = Math.hypot(...o.velocity) > 0.5;
      p.vehicle = v.id; p.stance = 'driving'; v.occupants = [p.id]; v.speed = v.driveSpeed = 14; p.health = 100;
      let inside = false, beyond = false, left = 14, least: number[];
      const ahead = () => (o.position[0] - v.position[0]) * -Math.sin(from!.a) + (o.position[2] - v.position[2]) * -Math.cos(from!.a);
      const gone = y.play(1.6, () => ({ moveY: 0.3 }), () => { inside ||= withinVehicle(o, v.position[0], v.position[2], 0); beyond ||= ahead() < 0 && Math.hypot(o.position[0] - v.position[0], o.position[2] - v.position[2]) < handling[o.kind].width + handling.pickup.width; left = Math.min(left, v.speed); return p.vehicle !== v.id; });
      const pushed = Math.hypot(o.position[0] - at[0], o.position[2] - at[2]); least = [...v.position];
      // The mission itself has taken him out of it: nothing is shown by that.
      if (gone) { closed.push(name); continue; }
      let away = 0, last = [...v.position];
      y.play(1.6, () => ({ moveY: -1 }), () => { away = Math.max(away, Math.hypot(v.position[0] - last[0], v.position[2] - last[2]) * 30); last = [...v.position]; return p.vehicle !== v.id; });
      const m = { act: act.id, car: key, held: o.held !== undefined, drives, left, pushed, inside, beyond, back: Math.hypot(v.position[0] - least[0], v.position[2] - least[2]), away };
      all.push(m); tell?.(m);
      // Out of the way of the next one.
      v.occupants = []; p.vehicle = null; p.stance = 'stand'; v.position = [0, -900, 0]; v.held = 0; v.velocity = [0, 0, 0];
      if (o.held === undefined) { o.position = at as typeof o.position; o.speed = o.slip = 0; o.velocity = [0, 0, 0]; }
    }
  }
  return { all, closed, seen: done.size };
}
/** The missions of one test file. There are four, so that they run side by side. */
export function check(ids: readonly string[]) {
  const was = cars.on;
  before(() => { cars.on = false; });
  after(() => { cars.on = was; });
  for (const id of ids) test(`${id}: nobody drives through a car that stands there`, { skip: !built }, async () => {
    const { all, closed, seen } = await meetings(id);
    assert.ok(seen > 0, 'no car any more');
    for (const m of all) {
      assert.ok(!m.inside && !m.beyond, `${m.act}: through ${m.car}`); assert.ok(m.drives || m.left < 12, `${m.act}: ${m.car} costs nothing`);
      assert.ok(!m.held || m.pushed < 0.01, `${m.act}: ${m.car} is held and moved ${m.pushed.toFixed(2)} m`); // Two metres, or free and at speed until a wall behind it ends the way.
      assert.ok(m.left > 5 || m.back > 2 || (m.back > 1 && m.away > 3.5), `${m.act}: hangs in ${m.car}, ${m.back.toFixed(1)} m back`);
    }
    assert.ok(all.length >= closed.length, `only ${all.length} of ${seen} could be reached: ${closed.join(', ')}`);
  });
}
/** All of them in four parts of about the same length. */
export const PARTS = [WITH.slice(0, 2), WITH.slice(2, 6), ['11-last-mile'], WITH.filter((id, n) => n > 5 && id !== '11-last-mile')] as const;
/** No other mission places a car. Whoever adds one adds it to the list above. */
export function others() {
  const here = new URL('../../../content/missions/', import.meta.url);
  for (const id of CAMPAIGN) if (!WITH.includes(id)) for (const file of readdirSync(new URL(id + '/', here))) if (file.endsWith('.ts'))
    assert.doesNotMatch(readFileSync(new URL(id + '/' + file, here), 'utf8'), /\bvehicle: '(pickup|sedan|suburban|bus|golfCart|dirtBike)'/, `${id}/${file} places a car: add it to WITH in tests/sim/driving/meet.ts`);
}
