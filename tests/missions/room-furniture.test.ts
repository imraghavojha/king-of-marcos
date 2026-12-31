import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { loadCityTile, tilePath } from '../../src/shared/city-load.ts';
import { World } from '../../src/sim/world.ts';
import { readLooks } from '../../src/client/world/buildings/look.ts';
import { contextOf } from '../../src/client/world/buildings/facade.ts';
import { Frame, MeshSink } from '../../src/client/world/buildings/mesh.ts';
import { furnish } from '../../src/client/world/buildings/furniture.ts';

const path = 'assets/built/' + tilePath('27_-3');
const built = { skip: !existsSync(path) };
const tile = () => loadCityTile(Uint8Array.from(readFileSync(path)).buffer);

test('01 run seed 1, ticks 58–74: the red chair stops a body and the high back stops the lens', built, () => {
  const home = tile().buildings.find((b) => b.name === 'Arba Building 2')!;
  const world = new World([home]);
  assert.ok(world.blocked(3517.15, -25.36, -295.42, 0.3, 1.75));
  assert.ok(world.ray(3516.83, -23.85, -295.28, 0, -1, 0, 0.5) >= 0);
  assert.equal(world.ray(3516.93, -23.85, -295.75, 0, -1, 0, 0.5) >= 0, false, 'air above the seat');
  world.hp[1229] = 0;
  assert.equal(world.ray(3516.83, -23.85, -295.28, 0, -1, 0, 0.5) >= 0, false);
});

test('01 home: cupboards above the separate counter, air between them and the worktop', built, () => {
  const home = tile().buildings.find((b) => b.name === 'Arba Building 2')!;
  const world = new World([home]);
  const lens = (h: number) => world.blocked(3522.385, -25.36 + h, -292.17, 0.04, 0.08, true, true);
  assert.ok(lens(1.6));
  assert.ok(!lens(1.15));
  world.hp[2815] = 0;
  assert.ok(!lens(1.6));
});

test('the same seed and floor used to draw ordinary rooms give them solid furniture', built, () => {
  const { buildings, extra } = loadCityTile(Uint8Array.from(readFileSync('assets/built/' + tilePath('20_5'))).buffer),
    { looks, panels } = readLooks(extra);
  let start = 0,
    furnished = 0;
  for (const [j, b] of buildings.entries()) {
    const c = contextOf(b, looks[j], panels.subarray(start, (start += 4 * b.panels.length)));
    if (c.look.hero) continue;
    const top = Math.max(1, ...b.panels.map((p) => (p.kind === 'roof' ? p.storey : 0)));
    for (const [id, p] of b.panels.entries())
      if (p.kind === 'floor' && p.storey < top && c.meta[id * 4] !== 6) {
        const sink = new MeshSink();
        sink.panel(0);
        furnish(sink, Frame.of(p), p, c, id);
        const mesh = sink.finish(1);
        if (!mesh.index.length) continue;
        furnished++;
        assert.ok(p.furniture?.length, 'missing room ' + b.id + '/' + id);
      }
  }
  assert.ok(furnished > 10);
});

test('the library is furnished only in Quiet Floor, once, on the matching floors', built, async () => {
  const { heroId, INDEX_PATH } = await import('../../src/shared/city-load.ts');
  const { appendStructures } = await import('../../src/sim/structures.ts');
  const { loadMission } = await import('../../content/missions/index.ts');
  const { default: pieces } = await import('../../src/shared/library-furniture.json', { with: { type: 'json' } });
  const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8')),
    id = heroId(index, 'alkek');
  const file = readFileSync('assets/built/' + tilePath(index.buildings[id].tile));
  const shared = new SharedArrayBuffer(file.length);
  new Uint8Array(shared).set(file);
  const library = loadCityTile(shared).buildings.find((b) => b.id === id)!;
  const count = () => library.panels.reduce((n, p) => n + (p.furniture?.length ?? 0), 0);
  const before = count(),
    mission = await loadMission('12-quiet-floor');
  appendStructures([library], await loadMission('13-bus-loop'));
  assert.equal(count(), before);
  appendStructures([library], mission);
  appendStructures([library], mission);
  const { places } = await import('../../src/shared/campus-seats.ts');
  const seats = places('alkek').reduce((n, [, , , , , kind]) => n + (kind === 'theatre' || kind === 'monitor' ? 1 : 2), 0);
  assert.equal(count() - before, pieces.flat().length + seats);
  const world = new World([library]);
  for (const {
    center: [x, y, z],
    half: [, h],
  } of pieces.flat())
    assert.ok(world.blocked(x, y - h, z, 0.05, 1.72));
});

test('01 club, ticks 573 from armed and 267 from drive: the dining chair in the lounge', built, async () => {
  const { readCityTile } = await import('../../src/shared/city-load.ts');
  const blocked = (city: ReturnType<typeof tile>) => {
    const world = new World([city.buildings.find((b) => b.name === 'Arba Clubhouse')!]);
    return world.blocked(3513.69, -31.9, -365.57, 0.3, 1.75);
  };
  assert.equal(blocked(readCityTile(Uint8Array.from(readFileSync(path)).buffer)), false);
  assert.ok(blocked(tile()));
});

test('03 supper: oil tins and flour sacks block bodies and cameras until their own pallet breaks', built, async () => {
  const { INDEX_PATH, readCityTile } = await import('../../src/shared/city-load.ts');
  const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
  const data = Uint8Array.from(readFileSync('assets/built/' + tilePath(index.buildings[1965].tile))).buffer;
  const hall = loadCityTile(data).buildings.find((b) => b.id === 1965)!;
  const world = new World([hall]),
    before = new World([readCityTile(data).buildings.find((b) => b.id === 1965)!]);
  for (const id of [224, 225, 226]) {
    const {
      center: [x, y, z],
    } = hall.panels[id];
    assert.equal(before.blocked(x, y + 0.8, z, 0.02, 0.15), false);
    assert.ok(world.blocked(x, y + 0.8, z, 0.02, 0.15));
    assert.ok(world.blocked(x, y + 1.5, z, 0.03, 0.08, true, true));
    world.hp[id] = 0;
    assert.equal(world.blocked(x, y + 0.8, z, 0.02, 0.15), false);
  }
});

test('01 the crowd goes round the dining chair and between the tables in the clubhouse', built, async () => {
  const { filePastClub, runner, RUNNERS } = await import('../../content/missions/01-quiet-hours/crowd.ts');
  const world = new World([tile().buildings.find((b) => b.name === 'Arba Clubhouse')!]);
  let through = 0;
  for (let tick = 0; tick < 38 * 30; tick++) {
    const t = tick / 30,
      places = filePastClub(() => t);
    for (const n of RUNNERS.keys()) {
      const p = runner(n, t, places[n]);
      if (!p) continue;
      const [x, , z] = p.at;
      if (x < 3506.5 || x > 3517.5 || z < -369.1 || z > -363.9) continue;
      through++;
      assert.equal(world.blocked(x, -31.9, z, 0.27, 1.66), false, 'runner ' + n + ' at ' + tick);
    }
  }
  assert.ok(through > 0);
});

test('13 the leader has a continuous route from the ballroom seats to the doors', built, async () => {
  const { groups } = await import('../../content/missions/13-bus-loop/places.ts');
  const { INDEX_PATH } = await import('../../src/shared/city-load.ts');
  const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
  const data = Uint8Array.from(readFileSync('assets/built/' + tilePath(index.buildings[20].tile))).buffer;
  const { appendStructures } = await import('../../src/sim/structures.ts');
  const { loadMission } = await import('../../content/missions/index.ts');
  const world = new World(appendStructures([loadCityTile(data).buildings.find((b) => b.id === 20)!], await loadMission('13-bus-loop')));
  const route = groups.ballroom.way;
  for (let i = 1; i <= 4; i++) {
    const [x, y, z] = route[i - 1],
      [X, , Z] = route[i],
      steps = Math.ceil(Math.hypot(X - x, Z - z) / 0.09);
    for (let j = 0; j <= steps; j++)
      assert.ok(!world.blocked(x + ((X - x) * j) / steps, y, z + ((Z - z) * j) / steps, 0.3, 1.66), 'segment ' + i);
  }
});

test('12 the coffee bar stools stand in front of the bar and leave with the slats', built, async () => {
  const { INDEX_PATH, readCityTile } = await import('../../src/shared/city-load.ts');
  const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
  const bytes = Uint8Array.from(readFileSync('assets/built/' + tilePath(index.buildings[26].tile))).buffer;
  const b = loadCityTile(bytes).buildings.find((b) => b.id === 26)!;
  const before = new World([readCityTile(bytes).buildings.find((b) => b.id === 26)!]),
    w = new World([b]);
  const stools = b.panels[2287].furniture!;
  assert.equal(stools.length, 5);
  for (const {
    center: [x, , z],
  } of stools) {
    assert.ok(!before.blocked(x, 3.18, z, 0.1, 1.75));
    assert.ok(w.blocked(x, 3.18, z, 0.1, 1.75));
  }
  w.hp[2287] = 0;
  for (const {
    center: [x, , z],
  } of stools)
    assert.ok(!w.blocked(x, 3.18, z, 0.1, 1.75));
});
