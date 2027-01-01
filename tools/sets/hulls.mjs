// Can a swimmer get into a hull? hulls.mjs NN… [--act=lake] [--bare]: one at every quarter of a metre of the water beside the larger buildings of the
// city. Counted is where the world lets him be, and his head or chest touches what is drawn there.
import { readFileSync, existsSync } from 'node:fs';
import { Triangle, Vector3 } from 'three';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { Game } from '../../src/sim/index.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';
import { levelFor } from '../lab/level.ts';
import { missionId } from './survey.mjs';

const ROOT = 'assets/built/city/buildings/',
  STEP = 0.25,
  CELL = 1,
  /** Feet of a swimmer under the water, and what of him is over his feet (movement.ts). */
  DEEP = 1.24,
  RADIUS = 0.34,
  TALL = 1.75,
  PARTS = [0.95, 1.2, 1.5],
  THICK = 0.12;

/** `bare`: as if the set were not there. */
export async function hulls(nn, { act, bare = false } = {}) {
  const id = missionId(nn),
    options = (await levelFor(id))(),
    g = new Game({ mission: id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, options),
    w = g.world,
    out = [];
  if (act) startAt(g, act);
  g.tick();
  const base = w.panelBase(SET_ID);
  if (base !== undefined && bare) g.mission.set.things.forEach((_, i) => (w.hp[base + i] = 0));
  const wet = (x, z) => {
      const y = w.waterHeight(x, z);
      return y > -1000 && y - w.groundHeight(x, z, y - 0.5) > w.swimDepth(x, z) ? y : null;
    },
    heroes = options.cityIndex.buildings.map((b, i) => ({ ...b, i })).filter((b) => b.hero);
  for (const h of heroes) {
    const slug = options.cityIndex.heroes[h.source],
      path = `${ROOT}heroes/${slug}.mesh`;
    if (!slug || !existsSync(path) || w.panelBase(h.i) === undefined) continue;
    const data = readFileSync(path),
      meshes = readMeshes(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)),
      [X, Y, Z] = JSON.parse(readFileSync(`tools/city/heroes/${slug}/hero.json`)).origin,
      grid = new Map();
    for (const [name, m] of Object.entries(meshes)) {
      if (name === 'far' || !m.position) continue;
      for (let i = 0; i < m.index.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => {
          const j = m.index[i + k] * 3;
          return new Vector3(m.position[j] + X, m.position[j + 1] + Y, m.position[j + 2] + Z);
        });
        const lo = Math.min(a.y, b.y, c.y),
          hi = Math.max(a.y, b.y, c.y),
          y = w.waterHeight(a.x, a.z);
        if (!(y > -1000) || lo > y + 0.6 || hi < y - 0.6) continue;
        const t = new Triangle(a, b, c);
        t.of = name;
        t.panel = m.info ? m.info[m.index[i] * 4] + 256 * m.info[m.index[i] * 4 + 1] : -1;
        for (let x = Math.floor(Math.min(a.x, b.x, c.x) - 0.3); x <= Math.max(a.x, b.x, c.x) + 0.3; x += CELL)
          for (let z = Math.floor(Math.min(a.z, b.z, c.z) - 0.3); z <= Math.max(a.z, b.z, c.z) + 0.3; z += CELL) {
            const k = x + ',' + z;
            if (!grid.has(k)) grid.set(k, []);
            grid.get(k).push(t);
          }
      }
    }
    if (!grid.size) continue;
    const at = new Vector3(),
      near = new Vector3(),
      places = [];
    for (const [k, list] of grid) {
      const [cx, cz] = k.split(',').map(Number);
      for (let x = cx; x < cx + CELL; x += STEP)
        for (let z = cz; z < cz + CELL; z += STEP) {
          const y = wet(x, z);
          if (y === null) continue;
          const feet = y - DEEP;
          if (w.blocked(x, feet, z, RADIUS, TALL)) continue;
          for (const up of PARTS) {
            at.set(x, feet + up, z);
            const hit = list.find((t) => t.closestPointToPoint(at, near).distanceTo(at) < THICK);
            if (hit) {
              places.push([x, feet + up, z, hit]);
              break;
            }
          }
        }
    }
    const groups = [];
    for (const p of places) {
      const o = groups.find((q) => q.some((r) => Math.hypot(r[0] - p[0], r[2] - p[2]) < 1.5));
      o ? o.push(p) : groups.push([p]);
    }
    out.push({
      slug,
      cells: grid.size,
      places: places.length,
      groups: groups
        .sort((a, b) => b.length - a.length)
        .map((q) => {
          const [x, y, z, t] = q[Math.floor(q.length / 2)];
          return { many: q.length, at: [x, y, z], drawn: t.of, triangle: [t.a, t.b, t.c].map((c) => c.toArray()) };
        }),
    });
  }
  return out;
}
if (process.argv[1]?.endsWith('sets/hulls.mjs')) {
  const act = process.argv.find((a) => a.startsWith('--act='))?.slice(6);
  for (const nn of process.argv.slice(2).filter((a) => /^\d\d$/.test(a)))
    for (const h of await hulls(nn, { act, bare: process.argv.includes('--bare') })) {
      console.log(nn, act ?? '', h.slug, 'cells', h.cells, 'places', h.places);
      for (const q of h.groups.slice(0, 12))
        console.log(
          '  ',
          q.many,
          'at',
          q.at.map((v) => v.toFixed(2)).join(),
          q.drawn,
          q.triangle.map((c) => c.map((v) => v.toFixed(2)).join()).join(' | '),
        );
    }
}
