import { Color } from 'three/webgpu';
import { LocalLight } from './lights.ts';

/** One light for everything that burns close together. */
interface Hearth { light: LocalLight; x: number; y: number; z: number; /** Sum of size squared, what it is moving to and what it is now. */ goal: number; now: number; extra: number; heat: number; beat: number }

/** Colour of firelight on walls and ground, linear. As a hue of 0xff8030 it was salmon by the time film had shown it. */
const FLAME = new Color().setRGB(1, 0.3, 0.045);

/** Smaller flames keep the light they came with. */
export const BIG = 1.2;
const TOGETHER = 20;
/** Six with a reach of 88 m cost 4 ms at 1920x1200. So only the three that matter most from where one stands, and one shadow. */
const MOST = 3, FARTHEST = 60;
/** From this size on a fire counts in full. Twenty small ones along a fence are not one burning house: each lights what stands beside it, and together they would paint a whole square orange. */
const WHOLE = 3;
/** How far out of the wall the light stands, in sizes of the fire. Any closer and the wall glares while the street stays dark. */
const OUT = 1.15;
/** Half the width of the flames as a source of light, in sizes of the fire. */
export const CORE = 0.7;

/**
 * Big fires light the place. Whoever makes one adds a light with `fire`, the size of the flames in metres. Neighbours are put together
 * into a few strong lights, so a burning house costs as much as one lamp. Each stands on the open side of the fire, because flames that
 * come out of a window would otherwise light the inside of the wall. They breathe slowly, as large fires do.
 */
export class Hearths {
  /** Height of the highest solid thing at a place. The renderer sets it. */
  top: ((x: number, z: number) => number) | null = null;
  private readonly all: Hearth[] = [];
  /** Where the free air is, per light, so it is looked for only once. */
  private readonly sides = new WeakMap<LocalLight, { x: number; z: number; out: [number, number] }>();

  static takes(light: LocalLight): boolean { return light.fire >= BIG; }

  /**
   * `sky` is the light from outside in lux. Not what the eye is used to: that would grow with the fire, and the fire with it.
   * `spared` makes up for a dawn that is shown darker than it is. `eye` decides which fires matter.
   */
  update(lights: readonly LocalLight[], sky: number, spared: number, dt: number, time: number, eye?: { x: number; z: number }): readonly LocalLight[] {
    const { all } = this;
    for (const h of all) h.goal = h.extra = 0;
    for (const light of lights) {
      if (!Hearths.takes(light) || light.candela <= 0) continue;
      const { x, y, z } = light.position, [ox, oz] = this.outward(light), far = light.fire * OUT, a = x + ox * far, b = y + light.fire * 0.35, c = z + oz * far, area = light.fire ** 2 * Math.min(1, (light.fire / WHOLE) ** 2);
      let near = all.find((h) => Math.hypot(h.x - a, h.y - b, h.z - c) < TOGETHER);
      if (!near) {
        near = { light: new LocalLight({ position: [a, b, c], color: FLAME, candela: 0, radius: 1, shadow: false }), x: a, y: b, z: c, goal: 0, now: 0, extra: 0, heat: 0, beat: Math.random() * 60 };
        all.push(near);
      }
      // The centre of the light follows the hottest flames. The size still follows the burning area.
      near.goal += area;
      // Add only this source's extra power. Its neighbours keep their own strength.
      const power = Math.max(1, light.firePower);
      near.extra += area * (power - 1);
      const share = area * power / (near.goal + near.extra);
      near.x += (a - near.x) * share; near.y += (b - near.y) * share; near.z += (c - near.z) * share;
    }
    // One that is lit already keeps its place a little longer, or two alike would take turns while one walks between them.
    const worth = (h: Hearth): number => h.goal / Math.max(eye ? (h.x - eye.x) ** 2 + (h.z - eye.z) ** 2 : 0, 400) * (h.now > 1 ? 1.4 : 1);
    const first = all.filter((h) => h.goal > 0).sort((p, q) => worth(q) - worth(p));
    first.forEach((h, i) => { h.light.shadow = i === 0; if (i >= MOST) h.goal = 0; });
    // Candela per square metre of flame. At dawn a burning house has to stand up to the sky, and at night the same light would be a sheet of white.
    const strength = Math.min(50_000, 350 + 28 * sky) * spared ** 0.28 * 0.25, ease = 1 - Math.exp(-dt * 2.2);
    for (let i = all.length - 1; i >= 0; i--) {
      const h = all[i], { light } = h, t = time + h.beat;
      h.now += (h.goal - h.now) * ease;
      h.heat += ((h.goal > 0 ? h.extra : 0) - h.heat) * ease;
      if (h.goal === 0 && h.now < 0.05) { light.layer = 0; all.splice(i, 1); continue; }
      const p = light.position, follow = 1 - Math.exp(-dt * 3);
      p.set(p.x + (h.x - p.x) * follow, p.y + (h.y - p.y) * follow, p.z + (h.z - p.z) * follow);
      light.fire = Math.sqrt(h.now);
      light.radius = Math.min(FARTHEST, 14 + light.fire * 6);
      light.candela = (h.now + h.heat) * strength * (0.9 + 0.1 * Math.sin(t * 1.7) + 0.09 * Math.sin(t * 3.9 + 1) + 0.06 * Math.sin(t * 8.3) + 0.04 * Math.sin(t * 13.1 + 2));
    }
    return all.map((h) => h.light);
  }

  private outward(light: LocalLight): [number, number] {
    const { x, y, z } = light.position, known = this.sides.get(light);
    if (known && Math.abs(known.x - x) + Math.abs(known.z - z) < 0.5) return known.out;
    let ox = 0, oz = 0, free = 0;
    for (let i = 0; this.top && i < 16; i++) {
      const a = i * Math.PI / 8, dx = Math.cos(a), dz = Math.sin(a), far = light.fire * OUT + 1.5, high = this.top(x + dx * far, z + dz * far);
      if (Number.isFinite(high) && high < y + 1) { ox += dx; oz += dz; free++; }
    }
    const length = Math.hypot(ox, oz), out: [number, number] = free < 16 && length > 0.5 ? [ox / length, oz / length] : [0, 0];
    this.sides.set(light, { x, z, out });
    return out;
  }
}
