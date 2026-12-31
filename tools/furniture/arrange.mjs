// Fit the same pieces to the doorway clearances of the shipped city. Store the displacements for the baked lean meshes too.
import { writeFileSync } from 'node:fs';
import { index, bytes } from './catalogue.mjs';
import { readCityTile, tilePath } from '../../src/shared/city-load.ts';
import { readLooks, skinOf } from '../../src/shared/building-look.ts';
import { room, roomHulls } from '../../src/shared/room.ts';
import { passages, protect, blocks } from './passages.mjs';
import { arba } from './arba.mjs';
import packed from '../../src/shared/packed-rooms.json' with { type: 'json' };

const out = {};
const shifts = [];
for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (i || j) shifts.push([i * 0.18, j * 0.18]);
shifts.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
function overlap(f, g) {
  if (Math.abs(f.center[1] - g.center[1]) >= f.half[1] + g.half[1] - 0.025) return false;
  const x = f.center[0] - g.center[0],
    z = f.center[2] - g.center[2];
  for (const a of [f.yaw, g.yaw]) {
    const c = Math.cos(a),
      s = Math.sin(a);
    const size = (b, i) => Math.abs(Math.cos(b.yaw - a)) * b.half[i] + Math.abs(Math.sin(b.yaw - a)) * b.half[2 - i];
    if (Math.abs(x * c - z * s) >= size(f, 0) + size(g, 0) || Math.abs(x * s + z * c) >= size(f, 2) + size(g, 2)) return false;
  }
  return true;
}
function plan(b, look, meta) {
  const items = [];
  if (!look.hero) {
    const top = Math.max(1, ...b.panels.map((p) => (p.kind === 'roof' ? p.storey : 0)));
    for (const [id, p] of b.panels.entries()) {
      if (p.kind !== 'floor' || p.storey >= top || meta[id * 4] === skinOf('base')) continue;
      const piece = room(p, look, id);
      if (piece) items.push({ id, boxes: roomHulls(p, piece) });
    }
  } else if (look.hero.startsWith('arba')) {
    for (const { name, id, box } of arba(look.hero, b, true).missing) items.push({ name, id, boxes: [box] });
  } else {
    const site = packed[look.hero];
    if (!site) return;
    for (const [n, [id, i, u, v, w, yaw]] of site.rows.entries()) {
      const [a, h, d, axis, edge, high] = site.shapes[i],
        center = [u, v, w].map((v, i) => v / 1000 + look.origin[i]);
      const boxes = [{ center, half: [a / 1000, h / 1000, d / 1000], yaw: yaw / 10000 }];
      if (high) {
        const turn = yaw / 10000 + (axis === 0 ? Math.PI / 2 : 0);
        boxes.push({
          center: [center[0] + (Math.sin(turn) * edge) / 1000, center[1] + high / 2000, center[2] + (Math.cos(turn) * edge) / 1000],
          half: [(axis === 0 ? d : a) / 1000, (high - 2 * h) / 2000, 0.04],
          yaw: turn,
        });
      }
      items.push({ id, n, boxes });
    }
  }
  if (!items.length) return;
  const { needed, keep } = protect(passages(b), items);
  if (!needed.length) return;
  const walls = b.panels.flatMap((p) => [
    ...(['wall', 'door', 'partition', 'column', 'stair', 'rail'].includes(p.kind) ? [p] : []),
    ...(p.furniture ?? []),
  ]);
  const changes = [];
  for (const o of needed) {
    const p = b.panels[o.id],
      [x, y, z] = o.boxes[0].center;
    const near = (f) => Math.abs(f.center[1] - y) < 3 + f.half[1] && Math.hypot(f.center[0] - x, f.center[2] - z) < 4 + f.half[0] + f.half[2];
    const other = walls.filter(near).concat(items.flatMap((t) => (t === o ? [] : t.boxes.filter(near))));
    const ways = keep.filter((q) => Math.hypot(q[0] - x, q[2] - z) < 5);
    let shift;
    for (const [u, v] of shifts) {
      const c = Math.cos(p.yaw),
        s = Math.sin(p.yaw),
        dx = Math.round((c * u + s * v) * 128) / 128,
        dz = Math.round((c * v - s * u) * 128) / 128;
      const boxes = o.boxes.map((f) => ({ ...f, center: [f.center[0] + dx, f.center[1], f.center[2] + dz] }));
      if (boxes.some((f) => ways.some((at) => blocks(f, at)) || other.some((q) => overlap(f, q)))) continue;
      if (
        !look.hero &&
        boxes.some((f) => {
          const X = f.center[0] - p.center[0],
            Z = f.center[2] - p.center[2],
            turned = Math.abs(Math.sin(f.yaw - p.yaw)) > 0.5;
          return Math.abs(X * c - Z * s) + f.half[turned ? 2 : 0] > p.half[0] || Math.abs(X * s + Z * c) + f.half[turned ? 0 : 2] > p.half[2];
        })
      )
        continue;
      shift = [dx, dz];
      break;
    }
    if (!look.hero) changes.push([o.id, Math.round((p.center[1] + p.half[1]) * 128), ...(shift ?? [])]);
    else if (o.name) changes.push([o.id, o.name, ...o.boxes[0].center, ...(shift ?? [])]);
    else {
      const { center, half, yaw } = o.boxes[0],
        top = Math.max(...o.boxes.map((f) => f.center[1] + f.half[1]));
      changes.push([o.id, o.n, ...center, ...half, yaw, top, ...(shift ?? [])]);
    }
    if (shift)
      for (const f of o.boxes) {
        f.center[0] += shift[0];
        f.center[2] += shift[1];
      }
  }
  out[look.hero?.startsWith('arba') ? look.hero : b.id] = { seed: look.build ?? look.seed, changes };
}
for (const tile of new Set(index.buildings.filter((b) => b.panels).map((b) => b.tile))) {
  const { buildings, extra } = readCityTile(bytes(tilePath(tile))),
    { looks, panels } = readLooks(extra);
  let at = 0;
  for (const [i, b] of buildings.entries()) plan(b, looks[i], panels.subarray(at, (at += 4 * b.panels.length)));
}
writeFileSync(
  new URL('../../src/shared/room-moves.json', import.meta.url),
  '{\n' +
    Object.entries(out)
      .map(([key, value]) => '  ' + JSON.stringify(key) + ':' + JSON.stringify(value))
      .join(',\n') +
    '\n}\n',
);
