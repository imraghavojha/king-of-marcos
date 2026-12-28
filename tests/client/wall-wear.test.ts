import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { loadCityTile } from '../../src/shared/city-load.ts';
import { layerOf, PAINTED, UV_SCALE, WALL_HEIGHT } from '../../src/client/world/buildings/mesh.ts';
import { answer } from '../../src/client/world/buildings/worker.ts';

const root = new URL('../../assets/built/city/buildings/', import.meta.url);
const load = (file: string) => {
  const bytes = readFileSync(new URL(file, root));
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
};
const skip = existsSync(new URL('index.json', root)) ? false : 'no town on this machine';

function room(name: string) {
  const manifest = JSON.parse(readFileSync(new URL('index.json', root), 'utf8'));
  const id = manifest.buildings.findIndex((b: { source: string }) => manifest.heroes[b.source] === name);
  assert.ok(id >= 0);
  const tile = manifest.buildings[id].tile, data = load(`tiles/${tile}.bin`);
  const building = loadCityTile(data).buildings.find(b => b.id === id)!;
  return { building, ...answer({ kind: 'near', tile, data, heroes: [[name, load(`heroes/${name}.mesh`)]], id, around: [], broken: [] })! };
}

for (const name of ['arba', 'strahan', 'jc-kellam']) test(`${name} paint wear starts at each partition base even upstairs`, { skip }, () => {
  const { building, inside, origin } = room(name);
  assert.ok(inside);
  const bases = new Set<number>();
  let high = 0, trim = 0;
  for (const [i, panel] of building.panels.entries()) {
    const start = inside.ranges[i * 2], count = inside.ranges[i * 2 + 1];
    for (let j = start; j < start + count; j++) {
      const v: number = inside.index[j], a = v * 4 + 3;
      if (!PAINTED.includes(inside.tint[a])) continue;
      if (panel.kind === 'floor') {
        assert.equal(inside.info[a], 255);
        trim++;
      }
      if (panel.kind !== 'partition' || panel.half[1] < 1 || panel.half[1] * 2 > WALL_HEIGHT || panel.pitch) continue;
      const base = panel.center[1] - panel.half[1], up = inside.position[v * 3 + 1] + origin[1] - base;
      assert.ok(Math.abs(inside.info[a] * WALL_HEIGHT / 255 - up) <= 0.021, `panel ${i}, expected ${up} m`);
      if (up < 0.03) bases.add(Math.round(base));
      if (up > 2) high++;
    }
  }
  assert.ok(high && trim && bases.size, 'walls and slab edges both exercised');
  if (name !== 'strahan') assert.ok(bases.size > 1, 'multiple floor elevations exercised');
});

for (const name of ['strahan', 'landmark-ingram']) test(`${name} walls keep one finish per triangle and leave the trim alone`, { skip }, () => {
  const { building, inside, solid } = room(name);
  assert.ok(inside);
  const folded = name === 'strahan', layer = layerOf(folded ? 'seamMetal' : 'drywall');
  let faces = 0, paint = 0;
  for (const m of [inside, solid]) for (const [i, panel] of building.panels.entries()) {
    if (folded ? panel.build !== 'metalSheet' : panel.kind !== 'partition' || panel.build !== 'drywall') continue;
    const start = m.ranges[i * 2], end = start + m.ranges[i * 2 + 1];
    let low = Infinity, high = -Infinity;
    for (let j = start; j < end; j += 3) {
      const a = m.tint[4 * m.index[j] + 3];
      for (let k = j; k < j + 3; k++) {
        const v = m.index[k];
        assert.equal(m.tint[4 * v + 3], a, `panel ${i}`);
        if (a === layer && folded) {
          low = Math.min(low, m.uv[2 * v]);
          high = Math.max(high, m.uv[2 * v]);
        }
      }
      if (a === layer) faces++;
      if (a === layerOf('paint')) paint++;
    }
    if (high > low) assert.ok(Math.abs((high - low) / UV_SCALE / 0.4 - 10) < 0.02, 'ten tread intervals');
  }
  assert.ok(faces > 0 && paint > 0);
});

for (const name of ['old-main', 'quad-derrick', 'quad-evans']) test(`${name} brick walls have a plaster lining only on the room side`, { skip }, () => {
  const { building, inside, solid } = room(name);
  assert.ok(inside);
  let lined = 0, outside = 0;
  for (const [i, panel] of building.panels.entries()) {
    if (panel.kind !== 'wall' || panel.build !== 'brick') continue;
    for (const m of [inside, solid]) {
      const start = m.ranges[i * 2], end = start + m.ranges[i * 2 + 1];
      for (let j = start; j < end; j += 3) {
        const a = 4 * m.index[j] + 3, layer = m.tint[a];
        if (m === inside && layer === layerOf('drywall')) {
          for (let k = 1; k < 3; k++) assert.equal(m.tint[4 * m.index[j + k] + 3], layer);
          assert.equal(m.info[a - 1], 0);
          lined++;
        }
        if (m === solid && layer === layerOf('brickTan')) outside++;
      }
    }
  }
  assert.ok(lined > 0 && outside > 0, `${lined} plaster and ${outside} brick triangles`);
});
