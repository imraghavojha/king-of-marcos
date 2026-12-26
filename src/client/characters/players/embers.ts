import type { Vec3 } from '../../../shared/types.ts';

/**
 * A man before a fire is a dark shape with a glowing edge. The soft light beside the lens follows the exposure and would show his back as brightly as ever, so it has to give way:
 * this says how far, from where the fire shines, and in which colour. Lamps count as well, the sun does not. His own shadow plays no part, a wall between him and the fire does.
 */
export interface Embers { /** Towards the fire, in the world. */ way: Vec3; /** What arrives from there, as the lamps count it. */ glow: Vec3; /** 0 to 1: how far he is a shape and no more. */ dark: number }
interface Lamp { position: { x: number; y: number; z: number }; color: { r: number; g: number; b: number }; candela: number; fire: number; spot: boolean; alive: boolean }

/** Metres from which a fire still makes a shape of him. */
const FAR = 16;
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function embersOf(lamps: readonly Lamp[], chest: Readonly<Vec3>, lens: Readonly<Vec3>, exposure: number, covered: (l: Lamp) => boolean, out: Embers) {
  const ax = chest[0] - lens[0], ay = chest[1] - lens[1], az = chest[2] - lens[2], a = Math.hypot(ax, ay, az) || 1; let back = 0, front = 0; const way: Vec3 = [0, 0, 0], glow: Vec3 = [0, 0, 0];
  for (const l of lamps) {
    if (!l.alive || l.candela <= 0 || l.spot) continue;
    const x = l.position.x - chest[0], y = l.position.y - chest[1], z = l.position.z - chest[2], d = Math.hypot(x, y, z); if (d > FAR || d < 0.05) continue;
    const near = l.candela / (d * d + l.fire * l.fire) * smooth(FAR, FAR * 0.6, d), much = near * (0.3 * l.color.r + 0.6 * l.color.g + 0.1 * l.color.b); if (much * exposure < 0.02) continue;
    const side = (x * ax + y * ay + z * az) / (d * a), behind = smooth(0.1, 0.7, side), before = smooth(0.1, -0.4, side); if (!behind && !before || covered(l)) continue;
    back += much * behind; front += much * before; const k = much * behind / d; way[0] += x * k; way[1] += y * k; way[2] += z * k; glow[0] += near * behind * l.color.r; glow[1] += near * behind * l.color.g; glow[2] += near * behind * l.color.b;
  }
  const n = Math.hypot(...way); out.dark = n > 0 ? smooth(0.1, 0.5, back * exposure / Math.PI) * back / (back + 2 * front) : 0;
  if (n > 0) for (let i = 0; i < 3; i++) { out.way[i] = way[i] / n; out.glow[i] = glow[i]; }
}
