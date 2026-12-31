import { gunzipSync } from 'node:zlib';
// Geometry in metres, before distance culling. Use the highest LOD at every mark.
import { readFileSync } from 'node:fs';
import { BoxGeometry, Matrix4 } from 'three';
import { catalogue } from '../lab/standing.ts';
import { Part, piece } from '../../src/client/stage/kit.ts';
import { shape, isThing } from '../../src/client/stage/things/index.ts';
import { unpack } from '../../src/client/stage/small.ts';
import { loadTransport, transport } from '../../src/client/stage/transport.ts';
import { ladder } from '../../src/client/stage/props.ts';
import { drawPiece, drawLoose } from '../../src/client/stage/heave-look.ts';
import { box, looks } from '../../src/client/stage/bowl/kit.ts';
import { things, pieces, CAMP_ID } from '../../content/missions/04-new-year/camp.ts';
import { bowl, yaw } from '../../content/missions/04-new-year/places.ts';
import { COUNT, stall, horse } from '../../content/missions/15-open-gym/herd.ts';
import { wayOf } from '../../src/client/stage/herd.ts';
import { tied } from '../../content/missions/02-toll-road/camp.ts';
import { body, item, obstruction, pose } from './compare.mjs';

const models = new Map(),
  air = new Set([
    'actor',
    'spring',
    'light',
    'dust',
    'blaze',
    'sparks',
    'fume',
    'silt',
    'smoke',
    'flame',
    'fire',
    'torchFire',
    'spume',
    'steam',
    'glare',
    'flash',
    'led',
    'ledRed',
    'ledWhite',
    'gush',
    'dayShaft',
    'poolWake',
    'foamRing',
    'rainGlass',
    'rainEdge',
    'rainSill',
    'wetWalls',
    'spray',
    'bore',
    'crest',
    'roofMap',
    'lidMap',
    'surge',
    'lakeSeam',
  ]);
let pack;
export async function loadCars() {
  await loadTransport(
    {
      json: (path) => JSON.parse(readFileSync('assets/built/' + path)),
      buffer: (path) => Uint8Array.from(readFileSync('assets/built/' + path)).buffer,
    },
    'sedan',
  );
  models.set('sedan', transport('sedan').geometry);
}
export function geometry(n) {
  const key = n.model + (n.model === 'ladder' ? n.height : '');
  if (!models.has(key)) {
    pack ??= unpack(Uint8Array.from(gunzipSync(readFileSync('assets/built/things/things.bin'))).buffer);
    const g = isThing(n.model)
      ? shape(n.model)
      : (pack.get(n.model)?.[0] ??
        (n.model === 'ladder'
          ? piece(key, (p) => ladder(p, n.height)).geometry
          : catalogue[n.model]
            ? piece(n.model, catalogue[n.model]).geometry
            : null));
    models.set(key, g);
  }
  return models.get(key);
}
export function stageItem(n, w) {
  const g = geometry(n);
  if (!g) return null;
  const [x, y, z] = n.position,
    floor = n.ground ? w.groundHeight(x, z, y + 0.65) : NaN;
  return item(n.key, n.model, g, pose([x, Math.abs(floor - y) < 2.5 ? floor + 0.015 : y, z], n.yaw, n.pitch, n.roll, n.size), {
    source: 'note',
  });
}
export function campItem(i) {
  const t = things[i],
    v = t.kind === 'box' ? 0 : t.seed % looks[t.kind].length,
    key = 'camp/' + t.kind + '/' + v;
  if (!models.has(key)) {
    const p = new Part();
    (t.kind === 'box' ? box : looks[t.kind][v])(p);
    models.set(key, p.bake());
  }
  const wob = (n) => ((t.seed * n) % 97) / 97 - 0.5,
    fixed = ['tent', 'lean', 'box', 'campfire', 'drums', 'pen'].includes(t.kind);
  const m = pose(
    bowl(t.x, t.z, t.kind === 'pad' ? 0.25 : 0.13),
    yaw + t.turn,
    t.kind === 'pad' ? -1.2 : fixed ? 0 : wob(3) * 0.07,
    fixed ? 0 : wob(7) * 0.07,
    fixed ? 1 : 1 + wob(5) * 0.1,
  );
  return item('camp/' + i, t.kind, models.get(key), m, { source: 'camp' });
}
const courseModels = new WeakMap();
const matrix = ({ p, r }) => new Matrix4().fromArray([...r.slice(0, 3), 0, ...r.slice(3, 6), 0, ...r.slice(6), 0, ...p, 1]);
function course(scene, c) {
  for (const [i, p] of (c?.def.pieces ?? []).entries()) {
    const live = c.here(i);
    if (!live && (!p.stands || c.state.gone.includes(i))) continue;
    const base = matrix(c.pose(i)),
      key = 'course/' + p.id;
    if (!courseModels.has(p)) courseModels.set(p, drawPiece(p));
    const g = courseModels.get(p);
    if (g.index.length) scene.items.push(item(key, p.id, g, base, { source: 'course' }));
    if (live)
      for (const [j, b] of p.blocks.entries()) {
        if (b.holds) continue;
        scene.bodies.push(
          body(key + '/' + j, b.half, base.clone().multiply(pose(b.at, b.yaw, b.pitch)), {
            source: 'block',
            look: b.look,
            from: p.from?.building,
          }),
        );
      }
    if (p.loose) {
      const positions = c.loose(i, c.now);
      for (const [j, d] of p.loose.entries()) {
        const s = positions[j];
        if (!s || s.off) continue;
        if (!courseModels.has(d)) courseModels.set(d, drawLoose(d));
        const m = courseModels.get(d);
        if (!m.index.length) continue;
        scene.items.push(item(key + '/loose/' + j, d.model, m, base.clone().multiply(pose(s.at, d.yaw)), { source: 'loose' }));
      }
    }
  }
}
const horseTorso = new BoxGeometry(0.6, 0.85, 1.85);
function horses(scene, f) {
  const add = (key, p, a) =>
    scene.items.push(
      item(key, 'horse', horseTorso, pose([p[0], p[1] + 1.18, p[2]], a), {
        source: 'horse',
      }),
    );
  if (f.m.id.startsWith('15-')) {
    const t = f.age('herd/go');
    if (t < 0 ? !f.is('officers', 'ridge', 'last', 'complete') : t < 50)
      for (let k = 0; k < COUNT; k++) {
        const h = t < 0 ? stall(k) : horse(k, wayOf(f), t);
        if (h) add('herd/' + k, h.at, h.yaw);
      }
  }
  if (f.m.id.startsWith('02-') && f.is('line', 'strip')) tied.forEach((h, k) => add('tied/' + k, h.position, h.yaw));
}
export function scene(g, f) {
  const w = g.world,
    out = { items: [], bodies: [], unknown: [] };
  for (const n of f.notes) {
    if (air.has(n.model) || n.carrier !== undefined || n.size === 0) continue;
    const obj = stageItem(n, w);
    if (obj) out.items.push(obj);
    else out.unknown.push(n.model);
  }
  for (const b of g.mission.structures ?? []) {
    const start = w.panelBase(b.id);
    if (start === undefined) continue;
    for (const [id, p] of b.panels.entries()) {
      if (!w.active(start + id)) continue;
      for (const [k, part] of [p, ...(p.furniture ?? [])].entries())
        out.bodies.push(
          body(b.name + '/' + id + '/' + k, part.half, pose(part.center, part.yaw, part.pitch), { source: 'structure', id: b.id }),
        );
    }
    if (b.id === CAMP_ID)
      for (const { thing, panels } of pieces)
        if (!panels.length || panels.some((j) => w.active(start + j))) out.items.push(campItem(thing));
  }
  course(out, w.course);
  horses(out, f);
  return out;
}
/** Walls, floors and furniture of the city itself near the things on the stage. */
export function support(g, s) {
  const w = g.world,
    seen = new Set();
  for (const o of s.items) {
    if (!obstruction(o)) continue;
    const p = o.bounds.getCenter(o.box.min.clone()),
      r = Math.min(20, o.bounds.getSize(o.box.min.clone()).length() / 2 + 0.25);
    for (const i of w.around(p.x, p.z, r)) {
      if (seen.has(i) || !w.active(i)) continue;
      seen.add(i);
      const { b, panel: q } = w.boxes[i];
      if (q.opening || q.outline || g.mission.structures?.some((x) => x.id === b)) continue;
      s.bodies.push(
        body('city/' + b + '/' + i, q.half, pose(q.center, q.yaw, q.pitch), {
          support: true,
        }),
      );
    }
  }
  for (const v of g.s.vehicles)
    if (v.kind === 'horse' && v.health > 0) {
      const [x, y, z] = v.position;
      s.bodies.push(body('mount/' + v.id, [0.38, 0.76, 1.1], pose([x, y + 0.98, z], v.yaw), { support: true }));
    }
}
