// A vehicle that stands goes into the engine's step at rest and comes out at up to 1828 m/s (src/physics/driver.ts, `go`). Mission 7, `drift`, seed 5: the bus.
// It is up to 0.55 m deep in solid pieces of the ground whose faces look almost straight up. Its body may not move up or down, so the solver uses the 1/6000 of that
// normal that points sideways: an impulse of 1e13 to 1e16. `bound()` lets it through, because nothing that takes part is faster than SLOW.
// node --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings docs/audit/cases/vehicle-at-rest-speed.ts
import { Game } from '../../../src/sim/index.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import { startAt } from '../../../src/lab/adapter.ts';
import RAPIER from '@dimforge/rapier3d-compat';
const level = await levelFor('07-high-water');
const g = new Game({ seed: 5, mission: '07-high-water', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
for (let i = 0; i < 120; i++) g.tick();
startAt(g, 'drift'); g.tick();
// What the last vehicle touched, read from outside.
const P = (RAPIER as any).World.prototype, pair = P.contactPair, stepped = P.step; let touched: string[] = [], dts: number[] = [];
P.step = function (...a: any[]) { dts.push(this.timestep); return stepped.apply(this, a); };
P.contactPair = function (own: any, o: any, cb: any) { return pair.call(this, own, o, (m: any, flip: boolean) => {
  const b = o.parent(), t = o.translation(), v = b?.linvel(), me = own.parent(); let sum = 0, deep = 0; for (let k = 0; k < m.numContacts(); k++) { sum += m.contactImpulse(k); deep = Math.min(deep, m.contactDist(k)); }
  if (sum > 0) touched.push(`shape ${o.shapeType()} ${b ? (b.isKinematic() ? 'kinematic' : b.isDynamic() ? 'dynamic' : 'fixed') + ' v ' + [v.x, v.y, v.z].map((q: number) => q.toFixed(1)) : 'static'} at ${[t.x, t.y, t.z].map((q: number) => q.toFixed(2))} half ${JSON.stringify(o.halfExtents?.() ?? o.radius?.() ?? null)} depth ${deep.toFixed(3)} normal ${JSON.stringify(m.normal())} contacts ${m.numContacts()} impulse ${sum.toExponential(1)} mass ${me.mass()} `); cb(m, flip); }); };
const W = g.world as any, f = (n: number) => +n.toFixed(2);
let i = 0, shown = 0; const drive = W.drive.bind(W);
W.drive = (v: any, at: any, ...rest: any[]) => {
  touched = []; dts = []; const a = { ...at }, met = drive(v, at, ...rest), out = Math.hypot(at.vx, at.vz);
  if (out > 25 && shown++ < 30) console.log(i, v.kind, v.tag ?? v.id, 'in', f(a.x), f(a.y), f(a.z), 'yaw', f(a.yaw), 'v', f(a.vx), f(a.vz), 'turn', f(a.turn), '| out', f(at.x), f(at.z), 'v', f(at.vx), f(at.vz), 'turn', f(at.turn), '| slip', f(v.slip ?? 0), 'speed', f(v.speed), 'met', met ? `wall ${f(met.wall)} car ${f(met.car)} cars ${met.cars.map((c: any) => `${c[0].tag ?? c[0].kind} ${f(c[1])},${f(c[2])} blow ${f(c[4])}`)}` : 'nothing', '| steps', dts.join(), 'mass', rest[0], touched.map((t) => '\n      ' + t).slice(0, 4).join(''));
  return met;
};
for (; i < 108; i++) {
  for (const p of g.s.players) { p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); }
  const bus = g.s.vehicles.find((o) => o.tag === 'gate')!, v0 = [bus.speed, ...bus.velocity];
  for (const e of g.tick().events) if (e.type === 'soldierDeath' && e.cause === 'vehicle') console.log(i, 'dead', e.unit, e.cause, e.position.map(f).join(), 'push', e.impulse.map(f).join(), 'bus before', v0.map(f).join(), 'after', f(bus.speed), bus.velocity.map(f).join(), 'at', bus.position.map(f).join());
}
