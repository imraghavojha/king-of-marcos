import * as THREE from 'three/webgpu';
import type { Model } from './library.ts';

/** Where a car can be hit: a lower body and a cabin, in its own frame. */
export function outline(model: Model): THREE.Box3[] {
  const { min, max } = model, h = max.y, belt = model.name === 'bus' || model.name === 'van' ? h : h * 0.66, w = max.x - 0.12;
  const low = new THREE.Box3(new THREE.Vector3(-w, 0.18, min.z), new THREE.Vector3(w, belt, max.z));
  const pickup = model.name.startsWith('truck') || model.name === 'pickup', long = max.z - min.z;
  return belt === h ? [low] : [low, new THREE.Box3(new THREE.Vector3(-w * 0.8, belt, min.z + long * 0.28), new THREE.Vector3(w * 0.8, h, pickup ? min.z + long * 0.62 : max.z - long * 0.14))];
}
const ray = new THREE.Ray(), back = new THREE.Matrix4(), hit = new THREE.Vector3(), best = new THREE.Vector3();
/** Distance along a world ray to the body, or Infinity. `local` gets the point and `normal` the side it struck, in the car's frame. */
export function strike(boxes: THREE.Box3[], body: THREE.Matrix4, origin: THREE.Vector3, direction: THREE.Vector3, local: THREE.Vector3, normal: THREE.Vector3): number {
  ray.origin.copy(origin); ray.direction.copy(direction); ray.applyMatrix4(back.copy(body).invert());
  let near = Infinity;
  for (const box of boxes) {
    if (!ray.intersectBox(box, hit)) continue;
    const d = hit.distanceTo(ray.origin);
    if (d < near) { near = d; best.copy(hit); normal.set(0, 0, 0); let gap = 1; for (const k of ['x', 'y', 'z'] as const) for (const side of ['min', 'max'] as const) { const g = Math.abs(hit[k] - box[side][k]); if (g < gap) { gap = g; normal.set(0, 0, 0)[k] = side === 'max' ? 1 : -1; } } }
  }
  local.copy(best);
  return near;
}
/** The pane at a point on the body, or -1 for sheet metal. */
export function paneAt(model: Model, at: THREE.Vector3): number {
  let found = -1, near = 1;
  model.parts.forEach((p, i) => {
    if (p.kind !== 'glass') return;
    const wide = p.name === 'glassWS' || p.name === 'glassBL' ? 0.85 : 0.52, d = Math.hypot((at.x - p.pivot[0]) / wide, (at.y - p.pivot[1]) / 0.3, (at.z - p.pivot[2]) / 0.62);
    if (d < near) { near = d; found = i; }
  });
  return found;
}
