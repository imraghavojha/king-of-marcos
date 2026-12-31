// The actor's feet must fit the requested x,z. No spawn relocation, snapping
// to the nearest square or treating a clear point beside a target as success.
import { support } from '../../src/shared/movement.ts';
import { STEP } from '../../src/shared/over.ts';

export const radius = 0.31,
  height = 1.66;
export function feet(w, [x, y, z]) {
  const floor = support(w, x, z, y + STEP);
  const at = [x, Number.isFinite(floor) && Math.abs(y - floor) <= STEP ? floor : y, z];
  if (w.blocked(...at, radius, height)) {
    const hit = w.boxes[w.stopped];
    return {
      at,
      issue: 'blocked',
      by: hit
        ? (hit.owner !== w.stopped ? 'furniture' : hit.panel.kind) + ' ' + hit.b + '/' + w.stopped
        : w.post >= 0
          ? 'trunk ' + w.post
          : 'terrain, vehicle or course',
    };
  }
  return Math.abs(floor - y) <= STEP ? { at } : { at, issue: 'no floor within one step', floor };
}

// Include both endpoints. Follow the floor through a slope or a threshold,
// never interpolate through the air to a second storey.
export function line(w, [x, y, z], [u, v, t]) {
  const n = Math.max(1, Math.ceil(Math.hypot(x - u, z - t) / 0.16));
  for (let k = 1; k <= n; k++) {
    const X = x + ((u - x) * k) / n,
      Z = z + ((t - z) * k) / n;
    const h = support(w, X, Z, y + STEP);
    if (!(Math.abs(h - y) <= STEP) || w.blocked(X, h, Z, radius, height)) return false;
    y = h;
  }
  return Math.abs(y - v) <= 0.025;
}

// Land is the game's metre grid. Its links can pass a narrower body and
// predate the act's doors. Check each used link again in the current world.
export function walking(w, land) {
  const ends = new Map(),
    tested = new Int8Array(land.count * 8);
  function anchors(p, forward) {
    const key = p.join('/') + forward;
    if (ends.has(key)) return ends.get(key);
    const [x, y, z] = p,
      points = [];
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const k = land.at(x + i, y, z + j, 1.5);
        if (k < 0) continue;
        const q = land.point(k);
        if (w.blocked(...q, radius, height)) continue;
        if (forward ? line(w, p, q) : line(w, q, p)) points.push(k);
      }
    ends.set(key, points);
    return points;
  }
  const seen = new Uint32Array(land.count),
    parent = new Int32Array(land.count),
    queue = new Int32Array(land.count),
    target = new Uint32Array(land.count);
  let serial = 0;
  return (a, b) => {
    const [X, , Z] = b;
    if (Math.hypot(a[0] - X, a[2] - Z) < 24 && line(w, a, b)) return 'walk';
    const roots = anchors(a, true),
      goals = anchors(b, false);
    if (!roots.length || !goals.length) return 'no grid approach';
    if (!roots.some((i) => goals.some((j) => land.part[i] === land.part[j]))) return 'separate grid regions';
    // Find a candidate in the unweighted grid first. Test only links on
    // that path against the live world. Exclude every failing link before
    // searching again. Failed and good links are reused throughout this act.
    // A long detour no longer consumes the budget merely by covering ground.
    for (;;) {
      serial++;
      for (const j of goals) target[j] = serial;
      let used = 0,
        goal = -1;
      for (const i of roots) {
        seen[i] = serial;
        parent[i] = -1;
        queue[used++] = i;
      }
      for (let head = 0; head < used; head++) {
        const i = queue[head];
        if (target[i] === serial) {
          goal = i;
          break;
        }
        for (let d = 8 * i; d < 8 * i + 8; d++) {
          const j = land.links[d];
          if (j < 0 || tested[d] < 0 || seen[j] === serial) continue;
          seen[j] = serial;
          parent[j] = d;
          queue[used++] = j;
        }
      }
      if (goal < 0) break;
      let pass = true;
      for (let j = goal; parent[j] >= 0;) {
        const d = parent[j],
          i = d >> 3;
        if (!tested[d]) tested[d] = line(w, land.point(i), land.point(j)) ? 1 : -1;
        if (tested[d] < 0) pass = false;
        j = i;
      }
      if (pass) return 'walk';
    }
    return 'no checked grid path';
  };
}
