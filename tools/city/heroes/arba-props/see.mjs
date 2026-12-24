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
    const [x0, y0, x1, y1] = site.outline, hollow = site.court !== false && Math.abs(x) < 9.2 && Math.abs(y) < 8, inside = x > x0 && x < x1 && y > y0 && y < y1 && h > -0.5 && h < site.top && !hollow;
    const court = site.court !== false && Math.abs(x) < 9.5 && Math.abs(y) < 8.3 && h > -1.5, storey = Math.floor((h + 0.3) / 3.25);
    const within = (r) => r.bounds && Math.abs(r.floor - oy - storey * 3.25) < 0.5 && x > r.bounds[0] && x < r.bounds[2] && y > r.bounds[1] && y < r.bounds[3];
    const flat = inside ? Object.values(site.rooms).find(within)?.flat : undefined;
    let way; if (inside && !flat) for (const [name, box] of Object.entries(site.ways ?? {})) if (gap(box, x, y) < 0.25) { way = name; if (gap(box, x, y) === 0) break; }
    spots[site.slug] = { inside, court, floor: oy + storey * 3.25, flat, way, x, y, site };
  }
  return spots;
}

/** `c`: { depth, slug, room, near }, `d`: metres from the eye to its box. */
export function seen(c, d, eyeY, spots, reach) {
  const r = c.room, limit = reach[c.depth] * (r?.near ?? 1) * (c.near ? 1.12 : 1), spot = spots[c.slug];
  if (!r) return d < limit;
  // From a corridor one does not look out into the yards; a stair hall is open towards them, and so is the ground floor near a door.
  if (r.yard) return d < limit && !(spot.way && !spot.way.startsWith('stairs') && spot.site.ways && (spot.floor > spot.site.origin[1] + 1 || d > 16));
  const rise = Math.abs(eyeY - 1.6 - r.floor), same = Math.abs(spot.floor - r.floor) < 1;
  // Corridors look into the court through their windows, and only from there can one look in.
  if (r.court && spot.court) return c.depth ? c.depth < 2 && d < 9 && rise < 2 : d < 17 && rise < 8;
  if (!spot.inside) return Boolean(r.windows) && d < limit && rise < 14;
  if (r.flat) {
    if (r.flat === spot.flat) return same;
    if (!same || spot.flat || !r.open) return false;
    if (!r.door || !spot.way) return d < Math.min(limit, 9);
    const away = Math.hypot(r.door[0] - spot.x, r.door[1] - spot.y) * (c.near ? 0.9 : 1);
    return r.way === spot.way && away < [8, 4.5, 2.6][c.depth];
  }
  if (r.way && (spot.way || spot.flat) && spot.site.ways) {
    const stairs = r.way.startsWith('stairs');
    if (spot.flat) return same && d < (c.near ? 5.6 : 5) && !stairs;
    if (r.way === spot.way) return stairs ? rise < 4.6 && d < limit : same && d < (c.depth === 2 ? 9 : c.depth ? 20 : limit);
    // Round a corner, or up and down the flight one stands beside
    if (stairs) return d < (c.near ? 6 : 5.4) && (same || rise < 4.6 && c.depth === 0);
    return same && d < (c.near ? 5 : 4.4);
  }
  // Stairs show the floors above and below. From inside a home the way out shows only through its door.
  return r.windows ? rise < 4.6 && d < (spot.flat ? Math.min(limit, 16) : limit) : same && d < (spot.flat ? Math.min(limit, 18) : limit);
}
