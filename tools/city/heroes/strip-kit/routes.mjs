// Check the same packed tiles and neighbouring buildings as a walk mission.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { g } from './levels.mjs';
import { World } from '../../../../src/sim/world.ts';
import {
  cutGround,
  heroId,
  loadCityTile,
  setPanels,
  Structure,
  tilesNear,
} from '../../../../src/shared/city-load.ts';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';

const dir = new URL('../', import.meta.url);
const built = 'assets/built/city/buildings/';
const index = JSON.parse(readFileSync(built + 'index.json'));
const load = (file) => {
  const bytes = readFileSync(built + file);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
};
cutGround(g, index.cuts);
const slugs = process.argv.slice(2);
const standalone = slugs[0] === '--standalone';
if (standalone) slugs.shift();
if (!slugs.length)
  slugs.push(
    ...readdirSync(dir).filter(
      (n) => /^(strip|lake|river)-/.test(n) && existsSync(new URL(n + '/site.json', dir)),
    ),
  );
let total = 0,
  samples = 0;
const stats = [];
for (const slug of slugs) {
  const site = JSON.parse(readFileSync(new URL(slug + '/site.json', dir)));
  const id = heroId(index, slug);
  assert(id >= 0, slug + ' is missing from the city. Run the full compiler first.');
  const tiles = new Set([index.buildings[id].tile]);
  for (const route of site.routes)
    for (const [x, , z] of route) {
      for (const tile of tilesNear(index, x, z, 12)) tiles.add(tile);
    }
  const buildings = [...tiles].flatMap((t) => loadCityTile(load('tiles/' + t + '.bin')).buildings);
  if (standalone) {
    const direct = loadCityTile(load('heroes/' + slug + '.panels')).buildings[0];
    buildings.splice(
      buildings.findIndex((b) => b.id === id),
      1,
      { ...direct, id },
    );
    const claims = JSON.parse(readFileSync(new URL(slug + '/hero.json', dir))).replaces.slice(1);
    for (let i = buildings.length - 1; i >= 0; i--)
      if (claims.includes(index.buildings[buildings[i].id].source)) buildings.splice(i, 1);
  }
  const w = new World(buildings, g),
    building = buildings.find((b) => b.id === id);
  const fragments = readMeshes(load('heroes/' + slug + '.mesh'));
  const counts = ['near', 'glass', 'inside', 'far'].map((k) => fragments[k].index.length / 3);
  assert.equal(fragments.near.ranges.length / 2, building.panels.length, slug + ' tile is out of date');
  for (const [i] of [...(site.windows ?? []), ...(site.actors ?? [])]) assert(building.panels[i]);
  stats.push([slug, id, building.panels.length, ...counts, site.routes.length]);
  assert(counts[0] + counts[1] <= 60000 && counts[2] <= 120000 && counts[3] <= 1500);
  for (const [i, p] of building.panels.entries()) {
    if (p.kind !== 'wall' || p.storey) continue;
    const fell = new Structure(building).remove([i]);
    assert(
      !fell.some((j) => ['wall', 'roof'].includes(building.panels[j].kind)),
      slug + ' wall ' + i + ' brought down a structural neighbour',
    );
  }
  if (slug === 'strip-tapo') {
    const { areas, ladders, coldLine, cases, rack } =
      await import('../../../../content/missions/03-dine-in/places.ts');
    const { tollGate, camp } = await import('../../../../content/missions/02-toll-road/places.ts');
    for (const [action, key] of [
      [coldLine, 'Cooler release'],
      [cases, 'Cases'],
      [rack, 'Overhead rack'],
      [tollGate, 'Toll gate'],
      [camp, 'Camp'],
    ]) {
      assert.equal(action.collapse, id);
      assert.deepEqual(new Set(action.panels), new Set(site.groups[key]));
    }
    for (const n of [
      'booth',
      'steward',
      'pass',
      'counter',
      'kitchen',
      'cooler',
      'hinge',
      'prep',
      'aisle',
      'hatchTurn',
      'roof',
      'roofTurn',
      'vent',
      'edge',
      'throat',
      'speaker',
      'awning',
    ]) {
      const [x, y, z] = areas[n].center,
        foot = w.groundHeight(x, z, y + 0.39);
      assert(!w.blocked(x, foot, z, 0.33, 1.74), n + ' inaccessible');
    }
    for (const {
      foot: [x, y, z],
      height,
    } of ladders)
      for (let up = 0; up < height; up += 0.09) {
        assert(!w.blocked(x, y + up, z, 0.31, 1.75), 'ladder blocked at ' + up);
      }
    for (const group of Object.values(site.groups)) {
      assert.deepEqual(new Structure(building).remove(group), [], 'unexpected collapse outside the mission group');
    }
    for (const number of [44, 45, 72, 73]) assert.equal(building.panels[number].kind, 'door');
    for (const [name, key] of [
      ['toll', 'Toll gate'],
      ['camp', 'Camp'],
    ]) {
      assert.deepEqual(new Set(setPanels(index, slug, name)), new Set(site.groups[key]));
    }
  }
  if (slug === 'river-center') {
    const { cribs, building: target } = await import('../../../../content/missions/07-high-water/places.ts');
    assert.equal(target, id);
    assert.deepEqual(
      cribs,
      [1, 2, 3].map((n) => site.groups['Stage ' + n][0]),
    );
    const structure = new Structure(building);
    for (const n of [2, 1, 3]) {
      const anchor = site.groups['Stage ' + n];
      const fell = structure.remove(anchor);
      assert.equal(fell.length, 4);
      assert.deepEqual(new Set([...anchor, ...fell]), new Set(setPanels(index, slug, 'span-' + n)));
    }
  }
  for (const [route, points] of site.routes.entries()) {
    const fails = new Set();
    for (const pts of [points, points.slice().reverse()]) {
      let foot = pts[0][1];
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1],
          q = pts[i],
          n = Math.ceil(Math.hypot(...p.map((v, k) => v - q[k])) / 0.09);
        for (let j = 0; j <= n; j++) {
          const [x, y, z] = p.map((v, k) => v + ((q[k] - v) * j) / n);
          foot = w.groundHeight(x, z, foot + 0.39);
          if (
            w.blocked(x, foot, z, 0.33, 1.74) ||
            w.blocked(x, foot, z, 0.31, 1.75) ||
            Math.abs(foot - y) > 0.55
          ) {
            if (fails.size < 2) fails.add([x, foot, z].map((n) => n.toFixed(2)).join(' '));
          }
          samples++;
        }
      }
    }
    if (fails.size) {
      console.log(slug, route, 'BLOCKED at ' + [...fails].join(', '));
      process.exitCode = 1;
    }
    total++;
  }
}
console.table(
  stats.map(([slug, id, panels, near, glass, inside, far, routes]) => ({
    slug,
    id,
    panels,
    near,
    glass,
    inside,
    far,
    routes,
  })),
);
console.log(total, 'bidirectional routes,', samples, 'positions for each capsule');
