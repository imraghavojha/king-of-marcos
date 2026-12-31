import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { EDDIES, farOf, FLOORS, layout, matrixOf, rooms, shapeOf, sheetAt, shows, type Item } from '../../src/client/stage/missions/12-rooms.ts';
import { BROTHERS, COPYISTS, NOVICES, READERS, areas, structures } from '../../content/missions/12-quiet-floor/places.ts';
import * as life from '../../content/missions/12-quiet-floor/life.ts';
import { CANE, CLOTH, DRYING, FIVE, HOLE, STANDS, at as well, fireCourse } from '../../content/missions/12-quiet-floor/well.ts';
import { INDEX_PATH, loadCityTile } from '../../src/shared/city-load.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { SOLIDS, solids, written } from './rooms-12.solids.ts';
import { floorOf, inside, outside, unpack, WAYS } from './rooms-12.ways.ts';

// Nothing that looks solid may stand where somebody walks. The ways
// are those of nine games (rooms-12.ways.ts), of the fire and of the ten small situations.
const items = layout(), { games, men, once } = unpack(JSON.parse(readFileSync(WAYS, 'utf8')));
type P = [number, number, number];
interface Body { i: number; o: Item; min: P; max: P; name: string; stands: boolean; low: boolean; flat: boolean }
/** How far a thing reaches in its own directions, its foot at 0. */
const bodies: Body[] = items.map((o, i) => {
  const g = shapeOf(o.kind); if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, k = o.size;
  // What lies on the floor as a sign has been tipped over by a quarter turn.
  const [min, max]: P[] = o.pitch ? [[b.min.x * k, 0, b.min.y * k], [b.max.x * k, 0.02, b.max.y * k]] : [[b.min.x * k, b.min.y * k, b.min.z * k], [b.max.x * k, b.max.y * k, b.max.z * k]];
  const above = o.at[1] - FLOORS[near(o)], top = above + max[1], flat = max[2] - min[2] < 0.03 || top < 0.05;
  return { i, o, min, max, flat, low: !flat && top <= 0.3, stands: !flat && top > 0.3 && above + min[1] < 1.9, name: `${i} ${o.kind} on ${near(o) + 1} at x ${o.at[0].toFixed(1)} z ${o.at[2].toFixed(1)}` };
});
function near(o: Item): number { let k = 0; while (k < 6 && o.at[1] > FLOORS[k + 1] - 0.05) k++; return k; }
/** Into the directions of a thing, and how far from its edge a point is, seen from above. */
const local = ({ o }: Body, x: number, z: number): [number, number] => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = x - o.at[0], dz = z - o.at[2]; return [dx * c - dz * s, dx * s + dz * c]; };
const away = (b: Body, x: number, z: number) => { const [u, v] = local(b, x, z); return Math.hypot(Math.max(b.min[0] - u, u - b.max[0], 0), Math.max(b.min[2] - v, v - b.max[2], 0)); };
const beside = (b: Body, y: number) => y + 1.8 > b.o.at[1] + b.min[1] && y + 0.02 < b.o.at[1] + b.max[1] + 0.3;
/** Things by the metre they stand on, or only their neighbours would be asked thousands of times. */
const cells = new Map<string, Body[]>();
for (const b of bodies) if (!b.flat) { const reach = Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(-b.min[2], b.max[2])) + 0.6; for (let x = Math.floor(b.o.at[0] - reach); x <= b.o.at[0] + reach; x++) for (let z = Math.floor(b.o.at[2] - reach); z <= b.o.at[2] + reach; z++) { const k = x + '/' + z; (cells.get(k) ?? cells.set(k, []).get(k)!).push(b); } }
/** Everything closer to these places than it may be: `stands` metres for what stands, `low` for what one would only tread on. */
function close(list: Iterable<P>, stands: number, low: number, found = new Map<number, string>(), who = ''): Map<number, string> {
  for (const [x, y, z] of list) for (const b of cells.get(Math.floor(x) + '/' + Math.floor(z)) ?? []) if (!found.has(b.i) && beside(b, y)) { const d = away(b, x, z); if (d < (b.stands ? stands : low)) found.set(b.i, `${b.name}: ${d.toFixed(2)} m from ${who} at x ${x.toFixed(1)} z ${z.toFixed(1)}`); }
  return found;
}
function* walk(p: P[]): Generator<P> { for (let i = 0; i < p.length; i++) { yield p[i]; if (i + 1 < p.length) { const d = Math.hypot(...p[i].map((v, k) => p[i + 1][k] - v)), n = Math.ceil(d / 0.12); for (let j = 1; j < n; j++) yield p[i].map((v, k) => v + ((p[i + 1][k] - v) * j) / n) as P; } } }
const none = (found: Map<number, string>) => assert.equal(found.size, 0, `${found.size} in the way:\n` + [...found.values()].join('\n'));

test('nothing stands in the way of the players: quiet, control and pair, seeds 1 to 3', () => {
  assert.equal(games.length, 9); const found = new Map<number, string>(); let n = 0;
  for (const g of games) { const metres = g.ways.reduce((s, w) => s + w.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - w[i][0], p[2] - w[i][2]), 0), 0); assert.ok(metres > 150, `${g.name} goes only ${metres.toFixed(0)} m through the house`); for (const w of g.ways) { n += w.length; close(walk(w), 0.42, 0.2, found, g.name); } }
  assert.ok(n > 5000, `only ${n} points`); none(found);
});
test('nor of anybody of the army, wherever they go in more than one game', () => {
  const found = new Map<number, string>(), strays = new Map<number, string>(); assert.ok(men.flat().length > 10000);
  for (const m of once) close(m, 0.24, 0.06, strays); console.log(`${strays.size} of ${items.length} things lie where somebody of the army has strayed in a single one of the nine games.`);
  for (const m of men) close(m, 0.24, 0.06, found, 'the army'); none(found);
});
test('nor of the fire: where one stands, where one is led, what falls, and the hole', () => {
  const found = new Map<number, string>(), in3 = (p: readonly Vec3[]) => p.map((q) => inside(q));
  close(walk(in3(CANE)), 0.5, 0.2, found, 'the blind man with those who hold on to him'); close(walk(in3(DRYING.slice(4)).map(([x, , z]): P => [x, FLOORS[6], z])), 0.8, 0.4, found, 'the passage under the burning line');
  for (const [k, list] of Object.entries(STANDS)) close(in3(list), 0.45, 0.2, found, 'STANDS.' + k); close(in3(CLOTH.slice(6)), 0.5, 0.3, found, 'the end of the banner');
  // Both fields of the floor on 5, 6 and 7, with everything that is on them.
  for (const b of bodies) if (near(b.o) >= 4) for (let u = HOLE.west - 0.2; u < HOLE.east + 0.3; u += 0.2) for (let v = HOLE.north - 0.2; v < HOLE.south + 0.3; v += 0.2) { const [x, , z] = inside(well(u, v, 0)); if (away(b, x, z) < 0.05) found.set(b.i, `${b.name}: on the floor that falls`); }
  for (const p of fireCourse.pieces!) for (const q of p.blocks) if (/^(beam|shut|gap5|row\d)$/.test(p.id)) {
    const [x, y, z] = inside(p.at), row = p.id.startsWith('row'), k = floorOf(y - 0.3) < 0 ? floorOf(y) : floorOf(y - 0.3);
    // A row of shelves falls to the north and comes to lie on what is there.
    for (const b of bodies) if (near(b.o) === k && !b.flat) for (let u = -q.half[0]; u <= q.half[0]; u += 0.3) for (let v = row ? -2.6 : -Math.max(0.4, q.half[2]); v <= (row ? 0.4 : Math.max(0.4, q.half[2])); v += 0.3) if (away(b, x + q.at[0] + u, z + q.at[2] + v) < 0.05) found.set(b.i, `${b.name}: under ${p.id}`);
  }
  none(found);
});
test('nor of the ten situations and of those who sit at the bell', () => {
  const found = new Map<number, string>(), one = (p: Vec3, who: string, r = 0.4) => close([inside(p)], r, 0.12, found, who);
  close(walk(life.CARRY.map((p) => inside(p))), 0.75, 0.6, found, 'the chest');
  for (const p of life.plays) { for (const m of p.men) one(m.at, p.id); for (const l of p.loop) for (const m of l.men) one(m[0], p.id); }
  for (const [k, p] of Object.entries({ slot: life.OUTSIDE, inside: life.INSIDE, cart: life.CART, behind: life.BEHIND, shoes: life.SHOES, sleeper: life.SLEEPER, chess: life.CHESS.at, wax: life.CHESS.wax, exam: life.EXAM.at, phones: life.PHONES.at, tally: life.TALLY })) one(p, k, 0.6);
  for (const b of BROTHERS) { one(b.at, b.id); for (const p of b.way ?? []) one(p, b.id + ' on his round'); } for (const [x, y, z] of COPYISTS) one([x, y, z], 'a copyist', 0.38); for (const n of NOVICES) one(n.at, 'a novice'); for (const p of READERS) one(p, 'a reader');
  for (const k of ['cable', 'switch', 'rope1', 'rope2', 'rope3', 'rope4', 'list', 'exit', 'breakIn'] as const) one(areas[k].center, k, 0.7);
  none(found);
});

const built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const world = built.skip ? null : await (async () => {
  // Test support against the room before dressing it. A piece cannot support itself.
  const { levelFor } = await import('../../tools/lab/level.ts'), { World } = await import('../../src/sim/world.ts');
  const { tiles, ground } = (await levelFor('12-quiet-floor'))();
  return new World([...tiles!.flatMap(t => loadCityTile(t).buildings), ...structures], ground as import('../../src/shared/height.ts').HeightField);
})();
/** The place in the world of a point of a thing. */
const point = ({ o }: Body, u: number, y: number, v: number): P => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return outside([o.at[0] + u * c + v * s, o.at[1] + y, o.at[2] - u * s + v * c]); };
const between = (a: number, b: number, t: number) => a + (b - a) * t;
test('everything lies on something, hangs on a wall, and is in no wall', built, () => {
  const w = world!, wrong: string[] = [];
  const under = (b: Body, [x, y, z]: P) => w.ray(x, y + 0.12, z, 0, -1, 0, 0.19) >= 0 || bodies.some((c) => c !== b && c.o.at[1] <= b.o.at[1] && Math.abs(c.o.at[1] + c.max[1] - y) < 0.08 && away(c, ...(([p, , q]) => [p, q] as const)(inside([x, y, z]))) < 0.02);
  for (const b of bodies) {
    const { o, min, max } = b, paper = !o.pitch && max[2] - min[2] < 0.03, hangs = o.kind === 'coats' || o.kind === 'pans';
    if (o.kind === 'guide') continue;
    if (paper || hangs) {
      // Behind each corner there has to be wall, and in front of it there has to be none.
      const s = Math.sin(o.yaw), c = Math.cos(o.yaw), [nx, , nz] = ((a, e) => a.map((v, k) => v - e[k]))(outside([s, 0, c]), outside([0, 0, 0]));
      for (const [u, v] of [[0.5, 0.5], [0.06, 0.1], [0.94, 0.1], [0.06, 0.9], [0.94, 0.9]]) { const [x, y, z] = point(b, between(min[0], max[0], u), between(min[1], max[1], v), 0.15); if (w.ray(x, y, z, -nx, 0, -nz, 0.19) < 0) { wrong.push(`${b.name}: no wall behind it`); break; } if (w.ray(x, y, z, nx, 0, nz, 0.3) >= 0 || w.ray(x, y, z, -nx, 0, -nz, 0.135) >= 0) { wrong.push(`${b.name}: something in front of it`); break; } }
      continue;
    }
    const legs = [0.12, 0.5, 0.88].flatMap((u) => [0.12, 0.5, 0.88].map((v) => point(b, between(min[0], max[0], u), 0, between(min[2], max[2], v)))), foot = legs.filter((p) => !under(b, p)).length;
    if (foot > 2) wrong.push(`${b.name}: ${foot} of 9 parts hang in the air`);
    const high = max[1];
    for (const y of high < 0.12 ? [high * 0.7 + 0.01] : [0.1, high * 0.5, high * 0.92]) if (legs.some(([x, , z]) => w.blocked(x, o.at[1] + y, z, 0.02, 0.02))) { wrong.push(`${b.name}: inside something at ${y.toFixed(2)} m`); break; }
  }
  for (const [e, [f, x, z]] of EDDIES.entries()) for (let t = 0; t < 40; t += 2.3) { const a = outside(sheetAt(e, 1, t).at); if (w.ray(a[0], a[1] + 0.1, a[2], 0, -1, 0, 0.25) < 0) { wrong.push(`eddy ${e} on ${f} at ${x} ${z}: no floor`); break; } }
  assert.equal(wrong.length, 0, `${wrong.length} wrong:\n` + wrong.join('\n'));
});
test('two solid things do not stand in each other', () => {
  const wrong: string[] = [], solid = bodies.filter((b) => !b.flat && b.o.kind !== 'guide');
  for (const [i, a] of solid.entries()) for (const b of solid.slice(i + 1)) {
    if (Math.abs(a.o.at[0] - b.o.at[0]) > 3 || Math.abs(a.o.at[2] - b.o.at[2]) > 3) continue;
    const high = Math.min(a.o.at[1] + a.max[1], b.o.at[1] + b.max[1]) - Math.max(a.o.at[1] + a.min[1], b.o.at[1] + b.min[1]); if (high < 0.05) continue;
    let n = 0; for (let u = 0.12; u < 1; u += 0.19) for (let v = 0.12; v < 1; v += 0.19) { const c = Math.cos(a.o.yaw), s = Math.sin(a.o.yaw), x = between(a.min[0], a.max[0], u), z = between(a.min[2], a.max[2], v); if (away(b, a.o.at[0] + x * c + z * s, a.o.at[2] - x * s + z * c) < 0.001) n++; }
    if (n > 3) wrong.push(`${a.name} and ${b.name}: ${Math.round((n / 25) * 100)} %`);
  }
  assert.equal(wrong.length, 0, `${wrong.length} pairs:\n` + wrong.join('\n'));
});
test('no light of its own: in this mission a light is a man', () => {
  for (const o of items) { const f = shapeOf(o.kind).getAttribute('finish'); if (o.kind === 'fireCan') continue; for (let i = 0; i < f.count; i++) assert.equal(f.getZ(i), 0, o.kind + ' glows'); }
});
test('it costs little: draw calls and triangles from every place where somebody has stood', () => {
  const eyes = [...men.flat(), ...once.flat()].filter((_, i) => i % 23 === 0).concat(games.flatMap((g) => g.ways.flat().filter((_, i) => i % 11 === 0))), worst = { draws: 0, triangles: 0, at: '' }, low = { draws: 0, triangles: 0, at: '' };
  const heavy = items.map((o) => shapeOf(o.kind).index!.count / 3);
  for (const [x, y, z] of eyes) for (const [into, near] of [[worst, 1], [low, 0.72]] as const) { const kinds = new Set<string>(); let t = 0; for (const [i, o] of items.entries()) if (shows(o.at, farOf(o.kind) * near, [x, y + 1.62, z])) { kinds.add(o.kind); t += heavy[i]; } into.draws = Math.max(into.draws, kinds.size); if (t > into.triangles) { into.triangles = t; into.at = `x ${x.toFixed(0)} y ${y.toFixed(1)} z ${z.toFixed(0)}`; } }
  console.log(`${eyes.length} places. Large machine: at most ${worst.draws} draws, ${worst.triangles} triangles (${worst.at}). Small laptop: ${low.draws} draws, ${low.triangles} triangles (${low.at}).`);
  assert.ok(eyes.length > 1000); assert.ok(worst.draws <= 48 && worst.triangles < 150000); assert.ok(low.draws <= 44 && low.triangles < 90000);
  for (const o of items) assert.ok(matrixOf(o).determinant() > 0);
});
test('it runs without a window, and the score asks for it', async () => {
  const asked: string[] = []; rooms({ t: 0, put: (k: string) => asked.push(k) } as never); assert.deepEqual(asked, ['rooms']);
  assert.match(readFileSync('src/client/stage/missions/12.ts', 'utf8'), /\n {2}rooms\(f\);/); assert.ok(structures.length > 0 && FIVE === FLOORS[4]);
});
test('the list of what is solid is the furniture as it stands now', () => {
  const list = solids(); assert.ok(list.every((f) => f.length > 10)); assert.equal(readFileSync(SOLIDS, 'utf8'), written(), 'write it again: tests/missions/rooms-12.solids.ts');
  for (const [k, f] of list.entries()) for (const o of f) { const [x, y, z] = inside(o.center); assert.equal(floorOf(y - o.half[1]), k); assert.ok(Math.abs(x) < 34 && Math.abs(z) < 56 && o.half.every((v) => v > 0)); }
});
