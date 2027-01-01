// The houses round the spare cars of mission 11 became solid, and the parked cars of those streets with them. Until then they were drawn and had no body, and the thieves drove through them; then they rammed the ones that stand in the lane.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { roads } from '../../content/missions/11-last-mile/places.ts';
import { free, nearest, steer, THIEF, track } from '../../content/missions/11-last-mile/wheel.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('11-last-mile');
const start = () => new Game({ seed: 5, mission: '11-last-mile', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
/** The blue car on the river road with a thief at the wheel, who swerves as far as they do. */
function drives(from: number, to: number, avoids: boolean) {
  const g = start(), car = g.s.vehicles.find((v) => v.tag === 'blue')!, t = track(roads.river), lot = g.world.lot!, h = Math.atan2(t.x[from] - t.x[from + 1], t.z[from] - t.z[from + 1]), had = car.health;
  car.position = [t.x[from], g.world.groundHeight(t.x[from], t.z[from], 60), t.z[from]]; car.yaw = h; car.rotation = [0, Math.sin(h / 2), 0, Math.cos(h / 2)]; car.occupants = [THIEF]; delete car.held; delete g.s.counters['shut/' + car.id];
  let at = from, ticks = 0;
  for (; ticks < 1500 && at < to; ticks++) { const swerves = Math.sin(ticks / 34) * 1.9; at = steer(car, roads.river, at, 20, (n) => (avoids ? free(lot, roads.river, n, swerves) : swerves)); g.s.players[0].health = 100; g.input(0, { seq: ticks + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); }
  return { at, lost: had - car.health, touched: [...lot.changed].map((b) => b.home.id) };
}
test('a thief at the wheel passes the cars that were left in his lane, one across the street as well', () => {
  const r = drives(625, 812, true), blind = drives(625, 812, false);
  // The bump in the road at 708 costs him 2, with and without them.
  assert.ok(r.at >= 812 && !r.touched.length && r.lost < 5, JSON.stringify(r));
  assert.ok(blind.touched.length, 'without looking he would touch them');
});
test('he keeps to his own line where nothing stands, and never leaves the street', () => {
  const { lot } = start().world, t = track(roads.river); let moved = 0;
  for (let at = 10; at < 1300; at++) for (const wants of [-1.9, 0, 1.9]) { const to = free(lot, roads.river, at, wants); assert.ok(Math.abs(to) <= 3.2, `${to} at ${at}`); if (to !== wants) moved++; }
  const alone = [...lot!.bodies.values()].every(({ home }) => Math.hypot(t.x[100] - home.x, t.z[100] - home.z) > 30 || nearest(t, home.x, home.z) > 110);
  assert.ok(moved > 30 && moved < 1800, `${moved}`); if (alone) assert.equal(free(lot, roads.river, 100, 1.9), 1.9);
});
test('the lane before the jury is free', () => {
  const { lot } = start().world; for (let at = 150; at < 190; at++) assert.equal(free(lot, roads.river, at, 2.4), 2.4, `${at}`);
});
