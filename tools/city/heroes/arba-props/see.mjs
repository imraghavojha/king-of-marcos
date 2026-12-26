// Which rooms can be seen from where. Plain numbers, no three.js: the game asks it every frame, arba/reach.mjs measures with it.
//
// A block knows its ways (corridors n s e w and the stair halls, as rectangles) and for every flat the door to its way. From a corridor one sees
// that corridor, the next one only round the corner, a stair hall beside its mouth, and into a flat only through its open door. What stands behind
// closed walls is not drawn, however near it is.
const REACH = { low: [34, 13, 0], medium: [48, 22, 10], high: [70, 34, 16], lean: [24, 9, 0] };
export const reachOf = (tier) => REACH[tier] ?? REACH.high;
const gap = ([x0, y0, x1, y1], x, y) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));

/** Where the eye is in each block: outdoors, in the court, or on a storey, and there in which flat or way. */
export function locate(sites, eye) {
  const spots = {};
  for (const site of Object.values(sites)) if (site.origin) {
    const [ox, oy, oz] = site.origin, dx = eye.x - ox, dz = eye.z - oz, k = Math.cos(site.yaw), q = Math.sin(site.yaw), x = dx * k - dz * q, y = -(dx * q + dz * k), h = eye.y - oy;
    // Only a block with corridors round a court has one. The clubhouse is a house all through.
    site.around ??= site.court !== false && Object.values(site.rooms ?? {}).some((r) => r.court);
    const [x0, y0, x1, y1] = site.outline, hollow = site.around && Math.abs(x) < 9.2 && Math.abs(y) < 8, inside = x > x0 && x < x1 && y > y0 && y < y1 && h > -0.5 && h < site.top && !hollow;
    const court = site.around && Math.abs(x) < 9.5 && Math.abs(y) < 8.3 && h > -1.5, storey = Math.floor((h + 0.3) / 3.25);
    const within = (r) => r.bounds && Math.abs(r.floor - oy - storey * 3.25) < 0.5 && x > r.bounds[0] && x < r.bounds[2] && y > r.bounds[1] && y < r.bounds[3];
    const flat = inside ? Object.values(site.rooms).find(within)?.flat : undefined;
    let way; if (inside && !flat) for (const [name, box] of Object.entries(site.ways ?? {})) if (gap(box, x, y) < 0.25) { way = name; if (gap(box, x, y) === 0) break; }
    spots[site.slug] = { inside, court, floor: oy + storey * 3.25, flat, way, x, y, site };
  }
  return spots;
}

/** `c`: { depth, slug, room, near }, `d`: metres from the eye to its box in the world. */
export function seen(c, d, eyeY, spots, reach) {
  const r = c.room, limit = reach[c.depth] * (r?.near ?? 1) * (c.near ? 1.12 : 1), spot = spots[c.slug];
  if (!r) return d < limit;
  const rise = Math.abs(eyeY - 1.6 - r.floor), same = Math.abs(spot.floor - r.floor) < 1, more = c.near ? 1.12 : 1;
  // Whoever stands in one block, or in its court, sees nothing of what is inside another
  if (!spot.inside && !spot.court) for (const s of Object.values(spots)) if (s !== spot && s.site.ways && (s.court || (s.inside && (s.flat || (s.way && !s.way.startsWith('stairs')))))) return Boolean(r.yard || r.front) && !s.court && Boolean(s.flat) && d < limit;
  if (r.front) return !spot.inside && !spot.court && d < limit;
  // Nor do corridors and courts look out into the yards; a stair hall is open towards them, and so is the ground floor near a door.
  if (r.yard) return d < limit && !(spot.site.ways && (spot.court || (spot.way && !spot.way.startsWith('stairs') && (spot.floor > spot.site.origin[1] + 1 || d > 16))));
  // Corridors look into the court through their windows, and only from there can one look in.
  if (r.court && spot.court) return c.depth ? c.depth < 2 && d < 9 && rise < 2 : d < 17 && rise < 8;
  if (!spot.inside) return !spot.court && Boolean(r.windows) && d < limit * 0.6 && rise < 14;  // through a window
  // The blocks stand at an angle, so a box in the world says little about how near a room is. Its own outline does.
  const near = r.box ? gap(r.box, spot.x, spot.y) : d, toDoor = r.door ? Math.hypot(r.door[0] - spot.x, r.door[1] - spot.y) : Infinity;
  if (r.flat) {
    if (r.flat === spot.flat) return same && (!r.behind || near < 3.2 * more);
    if (!same || spot.flat || !r.open || r.behind) return false;
    return spot.way && r.door ? r.way === spot.way && toDoor < [8, 4.5, 2.6][c.depth] * more : near < Math.min(limit, 9);
  }
  if (r.way && spot.site.ways) {
    const stairs = r.way.startsWith('stairs'), away = gap(spot.site.ways[r.way] ?? r.box, spot.x, spot.y);
    if (spot.flat) { const own = Object.values(spot.site.rooms).find((o) => o.flat === spot.flat && o.door); return same && !stairs && own?.way === r.way && Math.hypot(own.door[0] - spot.x, own.door[1] - spot.y) < 5 * more; }
    if (r.way === spot.way) return stairs ? (c.depth ? rise < 2.6 : rise < 4.6) : same && near < (c.depth === 2 ? 9 : c.depth ? 20 : limit);
    // Round a corner, or up and down the flight one stands beside
    if (stairs) return away < 5.4 * more && same;
    return same && away < 4.4 * more && near < 9;
  }
  // The rest: the clubhouse, and painted walls
  return r.windows ? rise < 4.6 && d < (spot.flat ? Math.min(limit, 16) : limit) : same && near < (spot.way || spot.flat ? 14 : limit);
}
