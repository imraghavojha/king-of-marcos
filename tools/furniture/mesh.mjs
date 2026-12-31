import { moveInterior } from '../../src/client/world/buildings/room-moves.ts';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { clearLanding, landingSlabs } from '../../src/client/world/buildings/kellam.ts';
import { STEP } from '../../src/shared/over.ts';
import { contains } from './arba.mjs';
import { bytes } from './catalogue.mjs';

// Check the packed draw ranges, including the many desks and seats batched into a single
// floor mesh. Two horizontal right triangles sharing their long edge make a rectangular top.
// Keep leads separate from confirmed missing props: these meshes no longer have names.
export function meshAudit(b, look, arranged = false, active = b) {
  const { inside, near, glass } = readMeshes(bytes('city/buildings/heroes/' + look.hero + '.mesh'));
  if (look.hero === 'jc-kellam' && inside)
    for (const id of landingSlabs) clearLanding(inside.position, inside.index, inside.ranges[id * 2], inside.ranges[id * 2 + 1], id);
  if (arranged && inside) moveInterior(b.id, look.build, inside, look.origin);
  const [ox, oy, oz] = look.origin;
  const bare = [],
    tops = [];
  for (const [id, p] of b.panels.entries()) {
    const boxes = [...(p.furniture ?? []).filter((f) => !f.rail)];
    if (p.furnishing) boxes.push(p);
    const live = active.panels[id];
    const unmatched = new Set([...(live.furniture ?? []).filter((f) => !f.rail), ...(live.furnishing ? [live] : [])]),
      floor = p.kind === 'floor' && !p.pitch,
      bottom = p.center[1] + p.half[1];
    if (!floor && !unmatched.size) continue;
    for (const mesh of [inside, near, glass]) {
      if (!mesh) continue;
      const { index, position: v, ranges: r } = mesh,
        start = r[2 * id],
        end = start + r[2 * id + 1];
      const point = (i) => [v[3 * i] + ox, v[3 * i + 1] + oy, v[3 * i + 2] + oz];
      for (let j = start; unmatched.size && j < end; j++) {
        const at = point(index[j]);
        for (const f of unmatched) if (contains(f, at, 0.07)) unmatched.delete(f);
      }
      if (!floor || mesh !== inside) continue;
      const pending = new Set();
      for (let j = start; j < end; j += 3) {
        const a = index[j],
          y = v[3 * a + 1],
          h = y + oy - bottom;
        if (h <= STEP || h > 1.25) continue;
        const t = index[j + 1],
          u = index[j + 2];
        if (v[3 * t + 1] !== y || v[3 * u + 1] !== y) continue;
        for (const [o, l, m] of [
          [a, t, u],
          [t, u, a],
          [u, a, t],
        ]) {
          const x = v[3 * l] - v[3 * o],
            z = v[3 * l + 2] - v[3 * o + 2],
            X = v[3 * m] - v[3 * o],
            Z = v[3 * m + 2] - v[3 * o + 2];
          if (Math.abs(x * X + z * Z) > 0.003) continue;
          const w = Math.hypot(x, z),
            d = Math.hypot(X, Z);
          if (Math.min(w, d) < 0.32 || Math.max(w, d) < 0.4 || Math.max(w, d) > 4 || Math.min(w, d) > 2) break;
          const key = [point(l).join(','), point(m).join(',')].sort().join('/');
          if (!pending.delete(key)) {
            pending.add(key);
            break;
          }
          const center = [ox + (v[3 * l] + v[3 * m]) / 2, bottom + h / 2, oz + (v[3 * l + 2] + v[3 * m + 2]) / 2];
          if (
            boxes.some((f) => contains(f, center, 0.05)) ||
            b.panels.some((q) => q.kind !== 'floor' && !q.opening && contains(q, center, 0.05))
          )
            break;
          const box = { center, half: [w / 2, h / 2, d / 2], yaw: Math.atan2(-z, x), surface: 'wood' };
          const same = tops.find(
            (q) => Math.hypot(q.box.center[0] - center[0], q.box.center[2] - center[2]) < 0.015 && Math.abs(q.box.center[1] - center[1]) < 0.06,
          );
          if (same && same.box.half[1] >= box.half[1]) break;
          const { foot, back } = seat(mesh, id, look.origin, box);
          if (!foot) break;
          if (same) Object.assign(same, { id, box, back });
          else if (!tops.some((q) => contains(q.box, center, 0.005))) tops.push({ id, box, back });
          break;
        }
      }
    }
    for (const box of unmatched) bare.push({ id, box });
  }
  return { bare, tops };
}

// Look for the upper edge of a backrest parallel to a seat edge. Ignore trim,
// objects on top of a desk, and anything with no foot near this floor.
function seat(mesh, id, origin, box) {
  const { position: v, index, ranges: r } = mesh,
    [x, y, z] = box.center.map((v, i) => v - origin[i]);
  const [a, h, d] = box.half,
    c = Math.cos(box.yaw),
    s = Math.sin(box.yaw);
  let foot = false,
    back;
  const start = r[2 * id],
    end = start + r[2 * id + 1],
    bottom = y - h;
  for (let j = start; j < end; j++) {
    const i = 3 * index[j],
      X = v[i] - x,
      Z = v[i + 2] - z;
    if (Math.abs(X) > a + d + 0.1 || Math.abs(Z) > a + d + 0.1) continue;
    const u = X * c - Z * s,
      w = X * s + Z * c,
      height = v[i + 1] - bottom;
    if (Math.abs(u) > a + 0.1 || Math.abs(w) > d + 0.1) continue;
    if (Math.abs(height) < 0.15) foot = true;
    if (h > 0.31 || Math.max(a, d) > 0.36 || height < 0.65 || height > 1.17 || (back && height * 1000 < back[2])) continue;
    const k = 3 * index[j % 3 === 2 ? j - 2 : j + 1];
    if (Math.abs(v[k + 1] - v[i + 1]) > 0.002) continue;
    const dx = v[k] - x,
      dz = v[k + 2] - z,
      U = dx * c - dz * s,
      W = dx * s + dz * c;
    if (Math.abs(U + u) < 0.06 && Math.abs(U - u) > a && Math.abs(W - w) < 0.012 && Math.abs(Math.abs(w) - d) < 0.09)
      back = [2, Math.round(1000 * w), Math.round(1000 * height)];
    if (Math.abs(W + w) < 0.06 && Math.abs(W - w) > d && Math.abs(U - u) < 0.012 && Math.abs(Math.abs(u) - a) < 0.09)
      back = [0, Math.round(1000 * u), Math.round(1000 * height)];
  }
  return { foot, back };
}
