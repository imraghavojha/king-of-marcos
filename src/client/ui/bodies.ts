import type * as THREE from 'three/webgpu';
import { Vector3 } from 'three/webgpu';
import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { Snapshot, Vec3 } from '../../shared/types.ts';
import { above, type Box } from './room.ts';

// Who stands in the picture where: so that a mark does not sit on a head or in the middle of a chest, where its metres cannot be read.

const at = new Vector3(), MOUNTED = ANIMS.indexOf('mounted'), CHARGE = ANIMS.indexOf('mountedCharge'), DEATH = ANIMS.indexOf('death'), HORSE = UNITS.indexOf('cavalry');
/** Further away somebody is smaller than the mark, and it does not hide him. */
const NEAR = 22;

/** Head to foot in pixels, with his arms, or null when he is not before the camera. */
function box(camera: THREE.PerspectiveCamera, [x, y, z]: Vec3, tall: number, wide: number, width: number, height: number): Box | null {
  at.set(x, y + tall, z).project(camera); if (at.z > 1) return null;
  const hx = (at.x * 0.5 + 0.5) * width, top = (0.5 - at.y * 0.5) * height;
  at.set(x, y, z).project(camera); if (at.z > 1) return null;
  const fx = (at.x * 0.5 + 0.5) * width, bottom = (0.5 - at.y * 0.5) * height, half = ((bottom - top) * wide) / tall;
  return bottom > top ? { left: Math.min(hx, fx) - half, right: Math.max(hx, fx) + half, top, bottom } : null;
}

/** Everybody nearer than `far` metres, he himself among them. `me`: where he is drawn. */
export function bodies(camera: THREE.PerspectiveCamera, s: Snapshot, me: { id: number; position: Vec3; vehicle: number | null }, far: number, width: number, height: number, name = 24): Box[] {
  const out: Box[] = [], eye = camera.position, to = Math.min(far, NEAR), add = (p: Vec3, tall = 1.9, wide = 0.38, over = 0) => {
    if (Math.hypot(p[0] - eye.x, p[2] - eye.z) > to + 4) return;
    const b = box(camera, p, tall, wide, width, height); if (b && b.right > 0 && b.left < width) out.push({ ...b, top: b.top - over });
  };
  if (me.vehicle === null) add(me.position);
  // A friend has his name over his head.
  for (const p of s.players) if (p.id !== me.id && p.vehicle === null && p.stance !== 'dead') add(p.position, p.stance === 'downed' ? 1 : 1.9, 0.38, name);
  for (const p of s.people ?? []) add(p.position);
  const a = s.soldiers;
  for (let i = 0; i < a.count; i++) if (a.anim[i] !== DEATH) { const rides = a.anim[i] === MOUNTED || a.anim[i] === CHARGE || a.unit?.[i] === HORSE; add([a.x[i], a.y[i], a.z[i]], rides ? 2.7 : 1.9, rides ? 0.8 : 0.38); }
  return out;
}

/** Over his head. Where there is no room for that, because he stands right before the camera, beside him on the nearer side. */
export function off(x: number, y: number, half: number, up: number, down: number, all: readonly Box[], top: number, width: number): [number, number] {
  const over = above(x, y, half, half, up, down, all);
  if (over[1] >= Math.min(top, y)) return over;
  let left = x, right = x;
  for (const b of [...all].sort((a, b) => b.right - a.right)) if (left + half > b.left && left - half < b.right && y + down > b.top && y - up < b.bottom) left = b.left - half - 4;
  for (const b of [...all].sort((a, b) => a.left - b.left)) if (right + half > b.left && right - half < b.right && y + down > b.top && y - up < b.bottom) right = b.right + half + 4;
  const l = left >= half ? x - left : Infinity, r = right <= width - half ? right - x : Infinity;
  // A wall of people from rim to rim: then as high as it goes.
  return l === Infinity && r === Infinity ? [x, top] : l < r ? [left, y] : [right, y];
}
