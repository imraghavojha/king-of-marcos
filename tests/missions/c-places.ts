import { PARKED_PATH } from '../../src/shared/parked.ts';
// Inspect only compiled local tiles, including the terrain sampled by movement.
import { readFileSync } from 'node:fs';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import { loadCityTile, cutGround, tilesNear, INDEX_PATH, tilePath } from '../../src/shared/city-load.ts';
import { spurs } from '../../content/missions/11-last-mile/places.ts';
import { appendStructures } from '../../src/sim/structures.ts';
import { World } from '../../src/sim/world.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';

const file = (path: string) => readFileSync('assets/built/' + path);
const bytes = (path: string) => {
  const b = file(path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const ground = loadHeight(bytes(GROUND_PATH)),
  index = JSON.parse(file(INDEX_PATH).toString());
cutGround(ground, index.cuts ?? []);
const parked = JSON.parse(file(PARKED_PATH).toString());
// Compare with a future terrain pack that excavates the interiors.
if (process.argv.includes('--graded')) {
  const path = '../../tools/city/heroes/alkek/grade.mjs';
  const { excavate } = await import(path);
  for (const slug of ['alkek', 'lbj-center', 'lbj-garage'])
    excavate(ground, JSON.parse(readFileSync('tools/city/heroes/' + slug + '/hero.json', 'utf8')));
}
for (const id of CAMPAIGN.slice(10)) {
  const m = await loadMission(id);
  const supplies = new Set<string>();
  for (const a of [...(m.setup ?? []), ...m.objectives.flatMap((o) => [...(o.start ?? []), ...(o.finish ?? [])])]) {
    if ('reward' in a && typeof a.at === 'string') supplies.add(a.at);
  }
  const places = { start: { center: m.start, radius: 1 }, ...m.areas };
  if (id.startsWith('11'))
    for (const [key, route] of Object.entries(spurs)) {
      for (const [i, center] of route.entries()) Object.assign(places, { [key + i]: { center, radius: 1 } });
    }
  const tiles = new Set(Object.values(places).flatMap(({ center: [x, , z] }) => tilesNear(index, x, z, 20)));
  const world = new World(
    appendStructures(
      [...tiles].flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings),
      m,
    ),
    ground,
  );
  world.installParked(parked, m);
  console.log(id, 'blocked / missing floors');
  for (const [
    key,
    {
      center: [x, y, z],
      radius,
    },
  ] of Object.entries(places)) {
    if (key === 'whiteboard' || key === 'rope' || key === 'brakePin' || key === 'returnCord' || key === 'guyFoot')
      continue; // elevated shot prop
    const floor = world.groundHeight(x, z, y + 0.65);
    const blocked = world.blocked(x, floor, z, 0.33, 1.74);
    // A valid walking surface can still hide the box underneath it.
    // Match the pickup ray from players.ts, standing directly over it.
    if (supplies.has(key) && world.covered(x, floor + 1, z, x, y + 0.16, z)) {
      console.log(key, 'supply below the floor', floor, y);
      if (process.argv.includes('--strict')) process.exitCode = 1;
    }
    // The target of the boulder is the centre of solid wood. Test the
    // powder side as a walkable floor and the target itself as a wall.
    if (id === '16-quad' && key.endsWith('Wall')) {
      const [u, , v] = m.areas[key.replace('Wall', 'Cast')].center;
      const d = Math.hypot(u - x, v - z);
      const X = x + (1.4 * (u - x)) / d,
        Z = z + (1.4 * (v - z)) / d;
      const step = world.groundHeight(X, Z, y + 0.65);
      if (blocked && Math.abs(step - y) < 0.85 && !world.blocked(X, step, Z, 0.33, 1.74)) continue;
    }
    if (Math.abs(floor - y) < 0.85 && !blocked) continue;
    if (process.argv.includes('--strict')) process.exitCode = 1;
    let nearest = Infinity,
      best = '';
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const xx = x + i,
          zz = z + j,
          yy = world.groundHeight(xx, zz, y + 0.65),
          d = Math.hypot(i, j, yy - y);
        if (Math.abs(yy - y) > 0.85 || world.blocked(xx, yy, zz, 0.33, 1.74) || d >= nearest) continue;
        nearest = d;
        best = [xx, yy, zz].map((n) => n.toFixed(1)).join(',');
      }
    console.log(
      key,
      blocked ? 'blocked' : 'height',
      floor.toFixed(1),
      'expected',
      y,
      'nearest',
      best,
      nearest > radius ? 'OUT' : '',
    );
  }
}
