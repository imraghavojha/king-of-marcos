// tools/heavy.sh node --experimental-strip-types tools/furniture/audit.mjs > reports/furniture/audit.jsonl
// One record per furnished building. Mission membership is by loaded tile, including
// neighbours. 'before' lists missing collision, 'remaining' and 'bare' are post-load.
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { readCityTile, loadCityTile, tilePath } from '../../src/shared/city-load.ts';
import { readLooks, skinOf } from '../../src/shared/building-look.ts';
import { room, roomHulls, reserveSeats } from '../../src/shared/room.ts';
import { libraryRooms, libraryId } from '../../src/shared/library-furniture.ts';
import { campusSeats } from '../../src/shared/campus-seats.ts';
import { campus } from './campus.mjs';
import { contains } from './arba.mjs';
import { solids } from '../../tests/missions/rooms-12.solids.ts';
import { index, bytes } from './catalogue.mjs';
import { arba } from './arba.mjs';
import { meshAudit } from './mesh.mjs';

const venues = campus();
const missions = new Map();
for (const id of CAMPAIGN) {
  for (const key of missionTiles(index, await loadMission(id))) {
    if (!missions.has(key)) missions.set(key, []);
    missions.get(key).push(id);
  }
}
function same(box, point) {
  return box.center.every((x, i) => Math.abs(x - point.center[i]) < 0.001) && box.half.every((x, i) => Math.abs(x - point.half[i]) < 0.001);
}
function generated(b, look, meta) {
  const items = [],
    bare = [];
  const top = Math.max(1, ...b.panels.map((p) => (p.kind === 'roof' ? p.storey : 0)));
  for (const [id, p] of b.panels.entries()) {
    if (p.kind !== 'floor' || p.storey >= top || meta[id * 4] === skinOf('base')) continue;
    const piece = room(p, look, id, b.id),
      boxes = piece ? roomHulls(p, piece) : [];
    for (const box of boxes) if (!p.furniture?.some((f) => same(f, box))) items.push({ name: piece.name, id, box });
    for (const box of p.furniture ?? []) if (!box.rail && !boxes.some((f) => same(f, box))) bare.push({ id, box });
  }
  return { missing: items, bare };
}
function summarize(items) {
  const byName = {};
  for (const { name, id, box } of items) (byName[name] ??= []).push([id, ...box.center.map((n) => +n.toFixed(3))]);
  return byName;
}
for (const [tile, ids] of missions) {
  const file = bytes(tilePath(tile)),
    { buildings, extra } = readCityTile(file),
    live = loadCityTile(file).buildings,
    { looks, panels } = readLooks(extra);
  let first = 0;
  for (const [i, b] of buildings.entries()) {
    const look = looks[i],
      slug = look.hero,
      meta = panels.subarray(first, (first += b.panels.length * 4));
    let result;
    if (!slug) {
      result = generated(b, look, meta);
      result.bare = generated(live[i], look, meta).bare;
    } else if (slug.startsWith('arba')) {
      result = arba(slug, b);
      result.bare = arba(slug, live[i]).bare;
    } else {
      const { tops, bare } = meshAudit(b, look, true, live[i]);
      result = { missing: tops.map((o) => ({ ...o, name: o.back ? 'seat' : 'rectangular top' })), bare };
    }
    if (slug === 'strip-tapo')
      for (const id of [224, 225, 226]) {
        const p = b.panels[id],
          [x, y, z] = p.center,
          bottom = y + p.half[1],
          top = y - p.half[1] + (id === 224 ? 3.225 : 2.26);
        result.missing.push({ name: 'stock', id, box: { center: [x, (bottom + top) / 2, z], half: [0.535, (top - bottom) / 2, 0.49] } });
      }
    if (b.id === libraryId) {
      const {
          origin: [x, , z],
          yaw,
        } = venues.alkek,
        c = Math.cos(yaw),
        s = Math.sin(yaw);
      for (let v = 19; v <= 27; v += 2)
        result.missing.push({
          name: 'bar stool',
          id: 2287,
          box: { center: [x - 14.7 * c - v * s, 3.58, z + 14.7 * s - v * c], half: [0.265, 0.4, 0.265] },
        });
    }
    const { missing, bare, conditional = [] } = result;
    const active = live[i],
      record = { tile, id: b.id, building: slug ?? b.name ?? look.family, missions: ids };
    if (missing.length || bare.length || conditional.length || b.panels.some((p) => p.furnishing || p.furniture?.some((f) => !f.rail))) {
      const absent = () => missing.filter(({ id, box }) => !active.panels[id].furniture?.some((f) => same(f, box)));
      const remaining = absent(),
        reserved = {};
      for (const id of ids)
        if (id === '08-command-performance' || id === '10-epiphany') {
          reserveSeats([active], id);
          const seats = absent().filter((o) => !remaining.includes(o));
          if (seats.length) reserved[id] = summarize(seats);
        }
      console.log(JSON.stringify({ ...record, before: summarize(missing), remaining: summarize(remaining), bare, conditional, reserved }));
    }
    if (venues[slug]) {
      const {
          origin: [x, , z],
          yaw,
          rows,
        } = venues[slug],
        c = Math.cos(yaw),
        s = Math.sin(yaw);
      const mission = slug === 'alkek' ? '12-quiet-floor' : '13-bus-loop';
      const before = new Set(active.panels.flatMap((p) => p.furniture ?? []));
      campusSeats([active], mission);
      const requested = rows.flatMap(([id, u, v, y, a, kind]) => {
        const part = (name, h, d = 0) => ({
          name,
          id,
          box: { center: [x + u * c - v * s + Math.sin(yaw + a) * d, y + h, z - u * s - v * c + Math.cos(yaw + a) * d] },
        });
        if (kind === 'monitor') return [part(kind, 1.073)];
        const theatre = kind === 'theatre';
        return [
          ...(theatre && slug === 'alkek' ? [] : [part(kind, 0.45)]),
          part(kind + ' back', theatre ? 0.81 : 0.72, theatre ? 0.187 : 0.206),
        ];
      });
      const remaining = requested.filter(({ id, box }) => !active.panels[id].furniture?.some((f) => !before.has(f) && contains(f, box.center)));
      const bare = active.panels.flatMap((p, id) =>
        (p.furniture ?? [])
          .filter((f) => !before.has(f) && !requested.some((o) => o.id === id && contains(f, o.box.center)))
          .map((box) => ({ id, box })),
      );
      console.log(
        JSON.stringify({
          ...record,
          building: slug + ' seating',
          missions: [mission],
          before: summarize(requested),
          remaining: summarize(remaining),
          bare,
        }),
      );
    }
    if (b.id === libraryId) {
      const placed = solids()
        .flat()
        .map((box) => ({ id: null, name: box.kind, box }));
      libraryRooms([active]);
      const child = active.panels.flatMap((p) => p.furniture ?? []);
      console.log(
        JSON.stringify({
          ...record,
          building: 'alkek stage',
          missions: ['12-quiet-floor'],
          before: summarize(placed),
          remaining: summarize(placed.filter((o) => !child.some((f) => same(f, o.box)))),
          bare: [],
        }),
      );
    }
  }
}
