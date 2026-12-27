import type * as THREE from 'three/webgpu';
import type { ClientContext, WorldQuery } from '../core/context.ts';
import type { Hit, Vec3 } from '../../shared/types.ts';
import type { Weather } from '../render/weather.ts';

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, k: number): number => a + (b - a) * k, step = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** The same numbers as in render/index.ts: how bright the average of a picture is shown, for scenes of 0.01, 0.1, 1 ... 10,000 nits. */
const TONE = [0.056, 0.072, 0.094, 0.132, 0.17, 0.2, 0.215];
const tone = (depth: number): number => { const x = clamp(depth + 2, 0, TONE.length - 1.001), i = Math.floor(x); return mix(TONE[i], TONE[i + 1], x - i); };

/** The meter looks at so many spots across and down. */
export const ACROSS = 10, DOWN = 6;
const SPOTS = Array.from({ length: ACROSS * DOWN }, (_, i) => { const x = i % ACROSS, y = Math.floor(i / ACROSS); return { x: (x + 0.5) / ACROSS, y: (y + 0.5) / DOWN, w: Math.exp(-(((x - 4.5) / 4.2) ** 2 + ((y - 2.9) / 2.6) ** 2)) + 0.12, /** One in two is asked whether it lies under a roof. */ some: (x + y) % 2 === 0 }; }), WHOLE = SPOTS.reduce((n, s) => n + s.w, 0), HALF = SPOTS.reduce((n, s) => n + (s.some ? s.w : 0), 0);

export interface Seen { nits: number; /** 1 under the open sky. */ open: number; /** Share of the picture that lies under a roof. */ inside: number; id: number }
/** What the meter reads out of the brightness of its spots, as powers of two in nits. `outdoors` is what the world behind a window counts for, seen from a room. The rule of render/post.ts. */
export function reading(levels: ArrayLike<number>, sky: ArrayLike<number>, within: ArrayLike<number>, open: number, outdoors: number): number {
  const weight = SPOTS.map((s, i) => (sky[i] ? 0.3 : 1) * (within[i] ? 1 : outdoors) * s.w), mean = (of: (i: number) => number): [number, number] => { let sum = 0, all = 1e-4; for (let i = 0; i < SPOTS.length; i++) { const k = weight[i] * of(i); sum += levels[i] * k; all += k; } return [sum / all, all]; };
  const [rough] = mean(() => 1), [fine] = mean((i) => (levels[i] > rough + 2.2 ? 0.2 : 1)), night = (1 - step(-2.5, -0.5, fine)) * open;
  // Someone under a spotlight in a dark hall must keep their colours. At night outdoors firelight is the picture, wherever it stands.
  const [peak, all] = mean((i) => (levels[i] > fine + mix(3.2, 1.8, night) ? (SPOTS[i].w > 0.55 ? 1 : mix(0.15, 0.6, night)) : 0));
  return fine + Math.min(Math.max(peak - fine - mix(3.6, 1.8, night), 0) * 0.6, 2.6) * step(0.015, 0.09, all / WHOLE);
}

/** What the eye has to know about the light of the hour. */
export interface Hour { /** Light on flat ground and light from the sky alone, in lux. */ lux: number; /** The sky, in nits. */ nits: number; /** Height of the sun, as a sine. */ up: number }
/**
 * The eye of the full renderer: how bright a picture is shown. It has to be the same rule in both, or a mission that was lit for one is black or
 * burnt out in the other. render/index.ts explains each step.
 */
export class Sight {
  /** What the eye is used to, as a power of two in nits. */ sight = 10; /** 1 in a room whose lamps decide how things look. */ room = 0; indoor = 0; /** 1 where the light of a room was baked. */ known = 0; exposure = 1; /** 0 at night, 1 by day. */ dark = 1; drama = 0; spared = 1; outdoors = 1;
  /** Share of an hour before sunrise that counts here. */ get print(): number { return this.blue * (1 - this.room); }
  private blue = 0; private dazzled = 0;
  update(dt: number, snap: boolean, now: Weather, hour: Hour, seen: Seen | null, nearby: number, known: boolean, flash: boolean): void {
    const quick = snap || (!!seen && seen.id < 4), { lux } = hour; this.blue = now.blue; this.dazzled = flash ? 0.4 : Math.max(0, this.dazzled - dt);
    this.indoor += ((seen ? step(0.3, 0.9, 1 - seen.open) : this.indoor) - this.indoor) * (quick ? 1 : 1 - Math.exp(-dt * 3));
    let goal = Math.log2(Math.max(lux, Math.min(nearby * 0.35, 60), 0.3) * 0.2 / Math.PI);
    if (seen) {
      const level = Math.log2(Math.max(seen.nits, 1e-3)); goal = mix(level, goal, 0.3 * seen.open); if (lux < 60) goal = Math.min(goal, level + 0.7); if (goal < -4.2) goal += (-4.2 - goal) * 0.5 * seen.open;
    }
    // Before sunrise neither a lamp nor a burning house may make the eye close, or the street gets darker the more light there is in it.
    if (now.blue > 0 && lux > 1) goal = Math.min(goal, mix(goal, Math.log2(0.25 * hour.nits), now.blue * (1 - this.room)));
    goal = clamp(goal, -6.6, 13); if (quick) this.sight = goal; else if (this.dazzled === 0) this.sight += (goal - this.sight) * (1 - Math.exp(-dt / (goal > this.sight ? 0.35 / (1 + Math.max(goal - this.sight - 1, 0)) : 1)));
    const depth = this.sight * Math.LOG10E * Math.LN2, dark = this.dark = clamp((depth + 0.8) / 2.6, 0, 1), under = seen ? step(0.55, 0.95, this.indoor) * step(0.5, 0.8, seen.inside) : this.room;
    this.room += (under - this.room) * (quick ? 1 : 1 - Math.exp(-dt * 2)); this.known += (Number(known) - this.known) * (quick ? 1 : 1 - Math.exp(-dt * 2));
    const stops = now.blue > 0 ? now.stops * (1 - 0.36 * now.blue * this.room) : now.stops; this.drama = (1 - step(0.05, 0.3, Math.abs(hour.up - 0.06))) * now.sun;
    this.spared = Math.min(14, 2 ** (Math.max(-now.stops, 0) * 0.95 * now.blue * (1 - this.room))); this.outdoors = 2 ** ((now.stops - stops) * 0.54 * this.known);
    this.exposure = tone(depth) * 2 ** (stops * 0.6 - 0.3 * this.drama - 0.45 * (1 - now.sun) * dark * (1 - this.indoor)) / 2 ** this.sight;
  }
}

/** What one sees that way. A pane stops a ball, not a look: taken for a wall, a bright window would count as part of the room, and the eye would close until the room is black. */
export function through(world: Pick<WorldQuery, 'raycast'>, from: Vec3, d: Vec3, far: number): Hit | null {
  let gone = 0;
  for (let n = 0; n < 6; n++) { const hit = world.raycast([from[0] + d[0] * gone, from[1] + d[1] * gone, from[2] + d[2] * gone], d, far - gone); if (!hit || hit.surface !== 'glass') return hit && { ...hit, distance: hit.distance + gone }; gone += hit.distance + 0.12; if (gone >= far) return null; }
  return null;
}

/** Where the spots of the meter lie: against the sky, under a roof, in a room. The full renderer reads that from its depth and its map of heights, here a few rays a picture find it out. */
export class Around {
  readonly sky = new Uint8Array(SPOTS.length); readonly within = new Uint8Array(SPOTS.length).fill(1); private readonly under = new Uint8Array(SPOTS.length); private readonly free = [1, 1, 1, 1]; private turn = 0;
  get open(): number { return (this.free[0] + this.free[1] + this.free[2] + this.free[3]) / 4; }
  get inside(): number { let n = 0; for (let i = 0; i < SPOTS.length; i++) if (this.under[i]) n += SPOTS[i].w; return n / HALF; }
  look(ctx: ClientContext, all: boolean, holds: (p: THREE.Vector3) => boolean, at: THREE.Vector3): void {
    const cam = ctx.camera, m = cam.matrixWorld.elements, { world } = ctx, tan = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, eye: [number, number, number] = [m[12], m[13], m[14]];
    for (let n = all ? SPOTS.length : 2; n > 0; n--) {
      const i = this.turn = (this.turn + 1) % SPOTS.length, s = SPOTS[i], x = (s.x * 2 - 1) * tan * cam.aspect, y = (1 - s.y * 2) * tan, l = Math.hypot(x, y, 1), d: [number, number, number] = [(m[0] * x + m[4] * y - m[8]) / l, (m[1] * x + m[5] * y - m[9]) / l, (m[2] * x + m[6] * y - m[10]) / l];
      if (i % 15 === 0) { const k = i / 15, a = k * Math.PI / 2 + 0.47; this.free[k] = world.raycast([eye[0] + Math.cos(a) * 0.1, eye[1] + 0.3, eye[2] + Math.sin(a) * 0.1], [0, 1, 0], 80) ? 0 : 1; }
      const hit = through(world, eye, d, 300); this.sky[i] = !hit && d[1] > 0.02 ? 1 : 0; if (hit) this.within[i] = holds(at.set(hit.point[0], hit.point[1], hit.point[2])) ? 1 : 0; else this.within[i] = 0;
      if (s.some) this.under[i] = hit && hit.distance < 200 && world.raycast([hit.point[0] + hit.normal[0] * 0.12, hit.point[1] + 0.25, hit.point[2] + hit.normal[2] * 0.12], [0, 1, 0], 60) ? 1 : 0;
    }
  }
}
