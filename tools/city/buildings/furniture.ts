import type { Node } from '@gltf-transform/core';
import type { Furniture, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { Frame } from '../../../src/client/world/buildings/mesh.ts';

const furnitureName =
  /(?:desk|sofa|couch|counter|cupboard|cabinet|locker|shel(?:f|ves|ving)|bookcase|table|wardrobe|fridge|car[ _-]?(?:on[ _-]?(?:a[ _-]?)?)?lift|lifted[ _-]?car|sedan|pickup|truck|suv|workbench|banquet|gondola|vending|till|^range|^rack)(?:[^a-z]|$)/i;
const metal = /(?:locker|fridge|car|sedan|pickup|truck|suv|vending|steel)/i;
const cloth = /(?:sofa|couch)/i;

export function furnitureFor(owner: Node, parts: { node: Node; inside: boolean }[], panel: Panel, frame: Frame) {
  const name = owner.getName();
  if (owner.getExtras().furniture === 0) return;
  // An authored solid already belongs to damage, support and navigation.
  // Only the narrow pedestals need a second volume for the tabletop.
  const solid =
    panel.kind !== 'floor' &&
    panel.kind !== 'roof' &&
    panel.kind !== 'stair' &&
    (owner.getExtras().furniture === 1 || furnitureName.test(name));
  if (solid) panel.furnishing = true;
  const pedestal = solid && Math.max(panel.half[0], panel.half[2]) < 0.32;
  if (solid && !pedestal) return;
  const boxes: Furniture[] = [];
  for (const { node, inside } of parts) {
    if (node.getExtras().furniture === 0) continue;
    const explicit = node.getExtras().furniture === 1;
    const named = explicit || pedestal || (node !== owner && furnitureName.test(node.getName()));
    const batched = inside && panel.kind === 'floor' && Math.abs(panel.pitch) < 0.01;
    if (!named && !batched) continue;
    const m = node.getWorldMatrix(),
      label = pedestal ? name : node.getName();
    const surface = metal.test(label) ? 'metal' : cloth.test(label) ? 'cloth' : 'wood';
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity];
    const yaw = Math.atan2(-m[2], m[0]) + Math.atan2(-frame.direction(1, 0, 0)[2], frame.direction(1, 0, 0)[0]);
    for (const prim of node.getMesh()!.listPrimitives()) {
      const pos = prim.getAttribute('POSITION')!,
        idx = prim.getIndices(),
        v = [0, 0, 0];
      if (named) {
        for (let i = 0; i < pos.getCount(); i++) {
          pos.getElement(i, v);
          for (let k = 0; k < 3; k++) {
            lo[k] = Math.min(lo[k], v[k]);
            hi[k] = Math.max(hi[k], v[k]);
          }
        }
        continue;
      }
      // Several kits batch many loose tables into one floor mesh. A pair
      // of horizontal right triangles with the same diagonal describes one top.
      const pending = new Map<string, number>();
      function point(j: number) {
        pos.getElement(idx ? idx.getScalar(j) : j, v);
        return frame.point(
          m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
          m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
          m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14],
        );
      }
      const bottom = panel.center[1] + panel.half[1];
      for (let j = 0; j < (idx?.getCount() ?? pos.getCount()); j += 3) {
        const a = point(j),
          h = a[1] - bottom;
        if (h < 0.5 || h > 1.23) continue;
        const b = point(j + 1),
          c = point(j + 2);
        if (Math.abs(b[1] - a[1]) > 0.002 || Math.abs(c[1] - a[1]) > 0.002) continue;
        for (const [o, p, q] of [
          [a, b, c],
          [b, c, a],
          [c, a, b],
        ]) {
          const x = p[0] - o[0],
            z = p[2] - o[2],
            X = q[0] - o[0],
            Z = q[2] - o[2];
          if (Math.abs(x * X + z * Z) > 0.002) continue;
          const w = Math.hypot(x, z),
            d = Math.hypot(X, Z);
          if (Math.min(w, d) < 0.4 || Math.max(w, d) < 0.85 || Math.max(w, d) > 5 || Math.min(w, d) > 1.85) break;
          const id = [p, q]
            .map((pt) => pt.map((n) => Math.round(n * 1000)).join(','))
            .sort()
            .join('/');
          if (!pending.has(id)) pending.set(id, j);
          else {
            boxes.push({
              surface,
              center: [(p[0] + q[0]) / 2, bottom + h / 2, (p[2] + q[2]) / 2],
              half: [w / 2, h / 2, d / 2],
              yaw: Math.atan2(-z, x),
            });
            pending.delete(id);
          }
          break;
        }
      }
    }
    if (!named) continue;
    const size = hi.map((n, k) => n - lo[k]);
    if (!size.every((n) => n > 0)) continue;
    const mid = hi.map((n, k) => (n + lo[k]) / 2);
    const center = frame.point(
      m[0] * mid[0] + m[4] * mid[1] + m[8] * mid[2] + m[12],
      m[1] * mid[0] + m[5] * mid[1] + m[9] * mid[2] + m[13],
      m[2] * mid[0] + m[6] * mid[1] + m[10] * mid[2] + m[14],
    );
    // Project the local bounds onto upright axes. Handles nonuniform scales
    // and child meshes authored with a rotation relative to the owner.
    const a = Math.atan2(-m[2], m[0]),
      ca = Math.cos(a),
      sa = Math.sin(a);
    const half: Vec3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const u = m[k * 4],
        v = m[k * 4 + 2];
      half[0] += (Math.abs(u * ca - v * sa) * size[k]) / 2;
      half[1] += (Math.abs(m[k * 4 + 1]) * size[k]) / 2;
      half[2] += (Math.abs(u * sa + v * ca) * size[k]) / 2;
    }
    if (
      !explicit &&
      (half[1] < 0.19 || half[1] > 1.6 || Math.min(half[0], half[2]) < 0.15 || Math.max(half[0], half[2]) > 4.5)
    )
      continue;
    boxes.push({ center, half, yaw, surface });
  }
  for (const box of boxes) {
    const duplicate = panel.furniture?.find(
      (b) =>
        Math.abs(b.center[0] - box.center[0]) < 0.04 &&
        Math.abs(b.center[2] - box.center[2]) < 0.04 &&
        Math.abs(Math.max(b.half[0], b.half[2]) - Math.max(box.half[0], box.half[2])) < 0.06,
    );
    if (duplicate) {
      if (box.center[1] + box.half[1] > duplicate.center[1] + duplicate.half[1]) Object.assign(duplicate, box);
    } else (panel.furniture ??= []).push(box);
  }
}
