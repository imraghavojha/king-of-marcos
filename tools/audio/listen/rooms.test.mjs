// node --test --experimental-strip-types --no-warnings tools/audio/listen/rooms.test.mjs : what walls, doors and corners do to a sound, and which room is which.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Mixer, OPEN } from '../../../src/client/audio/mixer.ts';
import { ROOMS, Space } from '../../../src/client/audio/space.ts';
import { OP } from '../../../src/client/audio/core.ts';

/** Boxes and rays, and nothing else of the world. [x0, y0, z0, x1, y1, z1, surface] */
function world(...boxes) {
  const w = { rays: 0, distance: 0, boxes: boxes.map((b) => ({ b: 0, panel: { surface: b[6] ?? 'brick' } })), ray(x, y, z, dx, dy, dz, limit) {
    w.rays++; let best = -1; w.distance = limit;
    boxes.forEach((b, i) => { let lo = 0, hi = w.distance; for (const [o, d, a, c] of [[x, dx, b[0], b[3]], [y, dy, b[1], b[4]], [z, dz, b[2], b[5]]]) { if (Math.abs(d) < 1e-9) { if (o < a || o > c) return; continue; } let p = (a - o) / d, q = (c - o) / d; if (p > q) [p, q] = [q, p]; lo = Math.max(lo, p); hi = Math.min(hi, q); } if (hi < lo || lo >= w.distance) return; w.distance = lo; best = i; });
    return best; } };
  return w;
}
const inside = (w, mission = 'x', at = [0, 1.6, 0], hero = undefined) => { const s = new Space(); s.open(w, mission, () => hero); for (let i = 0; i < 90; i++) s.update(1 / 30, ...at, at[1] - 1.6); return s; };
const wall = (surface, high = 9) => [-30, 0, -5.2, 30, high, -5, surface];

test('a wall muffles by what it is made of, and two walls more than one', () => {
  const through = (...b) => inside(world(...b)).muffle(0, 1.6, -12), glass = through(wall('glass')), dry = through(wall('drywall')), brick = through(wall('brick')), two = through(wall('brick'), [-30, 0, -9.2, 30, 9, -9, 'brick']);
  assert.equal(through([0, 0, 40, 1, 1, 41]), 0); assert.ok(0 < glass && glass < dry && dry < brick && brick < two, [glass, dry, brick, two].join(' '));
});
test('an open door lets it through, a low fence nearly all of it', () => {
  const door = inside(world([-30, 0, -5.2, 0.4, 9, -5], [1.6, 0, -5.2, 30, 9, -5])), at = door.muffle(0, 1.6, -12); assert.ok(at > 0 && at <= 0.3, `beside the door: ${at}`);
  assert.equal(door.muffle(1.9, 1.6, -9), 0, 'straight through it'); assert.ok(inside(world(wall('brick', 2.2))).muffle(0, 1.6, -9) <= 0.4);
});
test('a hundred sounds in one frame: few rays, and none of them suddenly in the clear', () => {
  const w = world(wall('brick')), s = inside(w), spots = Array.from({ length: 40 }, (_, k) => [k - 20, 1.6, -14]);
  for (let i = 0; i < 40; i++) { s.update(1 / 30, 0, 1.6, 0, 0); for (const p of spots) s.muffle(...p); }
  s.update(1 / 30, 0, 1.6, 0, 0); w.rays = 0; const all = spots.map((p) => s.muffle(...p)); assert.ok(w.rays <= 12, `${w.rays} rays`); assert.ok(all.every((v) => v === 1), all.join(' '));
});
test('a field is dry, a street answers, a long wet pipe rattles, a hall is a hall', () => {
  assert.equal(inside(world([500, 0, 0, 501, 1, 1])).place, 'field'); assert.equal(inside(world([-9, 0, -60, -8, 9, 60], [8, 0, -60, 9, 9, 60])).place, 'street');
  const pipe = (roof, wide) => world([-60, roof, -60, 60, roof + 0.3, 60, 'concrete'], [-wide - 1, 0, -60, -wide, 9, 60, 'concrete'], [wide, 0, -60, wide + 1, 9, 60, 'concrete'], [-60, 0, -40, 60, 9, -39, 'concrete'], [-60, 0, 39, 60, 9, 40, 'concrete']);
  assert.equal(inside(pipe(2.8, 1.8), 'x', undefined, 'stadium').place, 'tunnel'); assert.equal(inside(pipe(2.8, 1.8)).place, 'corridor', 'dry in a house'); assert.equal(inside(pipe(12, 15)).place, 'gym');
  const { library, stacks, tunnel, field, open } = ROOMS; assert.ok(library.mid > 3 && library.mid > stacks.mid * 3); assert.ok(tunnel.high > 1.5 && tunnel.flutter > 0.5); assert.ok(field.level < open.level / 3);
});
test('a crowd outside is behind the wall when you are inside, and an axe beside you is not', () => {
  const clock = { currentTime: 1 }, said = [], core = { rate: 48000, say: (...a) => said.push(a) }, bank = { manifest: { sfx: {} }, has: () => true, ready: () => true, pick: () => ({ slot: 1, seconds: 1, bytes: 1 }) }, m = new Mixer(clock, bank, core, 'high'); m.frame(0, 1.6, 0, 0, 0, -1);
  const start = (d) => { said.length = 0; clock.currentTime += 5; m.frame(0, 1.6, 0, 0, 0, -1); m.play('mass.surge', 0, 1.6, -d, 0, OPEN); const a = said.find((c) => c[0] === OP.start); return { level: a[10], cut: a[11] }; }, out = start(60), near = start(5);
  m.shell = 0.55; m.walls = 20; const shut = start(60), here = start(5);
  assert.ok(20 * Math.log10(shut.level / out.level) < -4 && shut.cut < out.cut / 4, `${out.cut} ${shut.cut}`); assert.ok(Math.abs(20 * Math.log10(here.level / near.level)) < 3 && here.cut > 6000);
});
