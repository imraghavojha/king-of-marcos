import * as T from 'three/webgpu';
import type { ClientContext } from '../../../core/context.ts';
import type { Vec3 } from '../../../../shared/types.ts';
import { render, surface, type LocalLight } from '../../../render/api.ts';
import { bowl, west } from '../../../../../content/missions/04-new-year/places.ts';
import { around } from '../compose.ts';
import type { Scene, SetPiece } from '../film.ts';
import { point, type Key } from '../tracks.ts';
import type { Walk } from '../walk.ts';
import { FREE, OPEN, place, star, UPRIGHT } from './gladiator-acting.ts';

/** Two of them, in no hurry, and the lantern one of them carries: they come, they look, they turn and pull. The net can fall anywhere, so the scene brings its own light. */
const WALK: Record<'lamp' | 'other', [at: number, p: Vec3][]> = {
  lamp: [[0.2, [-1.6, 0, -6.4]], [3.4, [0.5, 0, -2.6]], [4.9, [0.5, 0, -2.6]], [9, [0.35, 0, -6.05]]],
  other: [[0.8, [1.9, 0, -7]], [4.4, [-0.75, 0, -2.8]], [5.1, [-0.75, 0, -2.8]], [9, [-0.6, 0, -6.15]]],
};
/** Where his head is: still, and then over the ground behind them. It stays 1.1 m from the player, outside the rim of the real net and its lead weights. */
const DRAG: Key<Vec3>[] = [[0, [0.05, 0.2, -1.27]], [4.9, [0.1, 0.17, -1.19]], [5.5, [0.1, 0.16, -1.37]], [6.2, [0.02, 0.2, -1.75]], [7.0, [0.1, 0.15, -2.4]], [8.6, [0, 0.18, -3.95]]];
function captors(root: T.Group, _ctx: ClientContext): SetPiece {
  let lamp: LocalLight | null = null;
  // The ropes right in front of his eyes. They come along when the net is pulled, which the real one on the player cannot.
  const hemp = surface(new T.MeshStandardNodeMaterial({ color: 0x6d5538, roughness: 0.95 }), { sheltered: true, porosity: 0.9 }), ropes = new T.Group(); root.add(ropes);
  const rope = (a: Vec3, b: Vec3, sag: number) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([0, 0.33, 0.66, 1].map((k) => new T.Vector3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + sag * Math.sin(k * 5), a[2] + Math.sin(k * 4 + a[0] * 9) * 0.03))), 20, 0.0055, 7), hemp); m.frustumCulled = false; m.name = 'net rope'; ropes.add(m); };
  for (const [i, x] of [-0.31, -0.1, 0.12, 0.33].entries()) rope([x - 0.05 + i * 0.02, -0.7, -0.06], [x + 0.07 - i * 0.05, 0.75, 0.05], 0.045 - i * 0.022);
  for (const [i, y] of [-0.03, 0.15, 0.32].entries()) rope([-0.9, y + 0.05, 0.02], [0.9, y + 0.1 - i * 0.07, -0.03], -0.05 + i * 0.012);
  const where = (name: 'lamp' | 'other', t: number) => {
    const keys = WALK[name], n = Math.max(0, keys.findLastIndex(([at]) => t >= at)), [a, p] = keys[n], [b, q] = keys[Math.min(n + 1, keys.length - 1)], u = b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 0;
    const x = p[0] + (q[0] - p[0]) * u, z = p[2] + (q[2] - p[2]) * u, going = t >= a && Math.hypot(q[0] - p[0], q[2] - p[2]) > 0.1; return { x, z, going, yaw: going ? Math.atan2(p[0] - q[0], p[2] - q[2]) : Math.atan2(x, z) };
  };
  return {
    begin() { lamp = render.lights.add({ position: [0, -999, 0], color: 0xffa04a, candela: 0, radius: 9, shadow: true }); },
    update(t) {
      const pull = Math.min(1, Math.max(0, (t - 5) / 0.5)), p = point(DRAG, t); ropes.position.set(p[0], p[1], p[2] - 0.4 - 0.05 * Math.sin(t * 5.2) * pull); ropes.rotation.set(0.06 * Math.sin(t * 6.1) * pull, 0.04 * Math.sin(t * 0.7), 0.1 + 0.05 * Math.sin(t * 7.3) * pull);
      if (!lamp) return; const m = where('lamp', t), v = root.localToWorld(root.position.clone().set(m.x + Math.cos(m.yaw) * 0.42, 0.82 + 0.03 * Math.sin(t * 7), m.z - Math.sin(m.yaw) * 0.42)); lamp.position.copy(v); lamp.candela = 110 * (0.93 + 0.07 * Math.sin(t * 13));
    },
    staged(f, t) { for (const name of ['lamp', 'other'] as const) { const m = where(name, t), v = root.localToWorld(root.position.clone().set(m.x, 0, m.z)); f.actor('film/captor/' + name, 'soldier', [v.x, v.y, v.z], m.going ? 'walk' : 'wait', root.rotation.y + m.yaw, { ground: true }); } },
    end() { lamp?.remove(); lamp = null; },
  };
}

/**
 * The end of Dine In. The net has him, and the picture stays where he is: on the ground, on his side, behind the ropes. A lantern comes,
 * and boots that are in no hurry. They turn, and then the ground moves. It goes black in the middle of the drag.
 */
export const caught: Scene = {
  place: around(), unseen: true, control: Infinity, home: [Infinity, Infinity], facing: [0, 0], leave: 0.35, black: 7.7,
  shots: [{
    at: 0, eye: DRAG,
    look: [[0, [-0.6, 0.4, -5]], [3.4, [0.1, 0.42, -5]], [4.9, [0.1, 0.36, -5]], [8.6, [0, 0.4, -9]]], lens: [[0, 44], [4.6, 39], [8.6, 43]], roll: [[0, 70], [4.6, 80], [5.6, 72], [6.6, 86], [8.6, 74]],
    focus: [[0, [-1.4, 0.3, -5.4]], [3.4, [0.4, 0.2, -2.6]], [5, [0.4, 0.2, -2.6]], [8.6, [0.2, 0.3, -5.85]]], range: 0.6, spread: 4, hand: 2.6,
  }],
  grade: { stops: 0.1, contrast: 1.28, saturation: 0.82, vignette: 0.5, fill: 0.02 }, dress: captors,
  noises: [{ at: 0.1, id: 'net/falls', position: [0, 0.4, 0] }, { at: 0.6, id: 'boots/gravel', position: [0, 0, -4] }, { at: 5.1, id: 'net/drag', position: [0, 0, 0] }],
};

/** Twice a second the whole stand above him puts its feet down. Its light falls through the gaps between the seats. */
function dress(root: T.Group, _ctx: ClientContext): SetPiece {
  let bar: LocalLight | null = null, bars: LocalLight | null = null;
  const at = (p: Vec3): Vec3 => { const v = root.localToWorld(root.position.clone().set(...p)); return [v.x, v.y, v.z]; }, way = (p: Vec3): Vec3 => { const v = root.position.clone().set(...p).transformDirection(root.matrixWorld); return [v.x, v.y, v.z]; };
  return {
    begin() {
      bar = render.lights.add({ position: at([1.15, 3.1, 0.75]), direction: way([-0.145, -1, -0.26]), angle: 0.085, softness: 0.35, color: 0xdfe8ff, candela: 0, radius: 6, shadow: true });
      bars = render.lights.add({ position: at([1.6, 1.9, -8.6]), direction: way([-0.1, -0.12, 1]), angle: 0.5, softness: 0.7, color: 0xffa55c, candela: 0, radius: 11, shadow: true });
    },
    update(t) {
      const beat = Math.exp(-6 * ((t * 1.7) % 1)), leave = Math.min(1, Math.max(0, (FREE + 0.4 - t) / 1.6));
      if (bar) bar.candela = 190 * (1 - 0.28 * beat) * leave; if (bars) bars.candela = 150 * leave;
    },
    end() { bar?.remove(); bars?.remove(); bar = bars = null; },
  };
}

/** Mission 4 opens on the floor. A face in the straw, one bar of light, dust that falls to a beat. He gets up, and it is a cage. */
export const below: Scene = {
  place, star, name: 'Gladiator', control: FREE, home: [FREE - 1.7, FREE + 0.4], facing: [west, 0],
  shots: [
    // One take on the ground: straw in front, the face, and what falls on it.
    { at: 0, eye: [[0, [0.98, 0.17, -1.22]], [OPEN, [0.94, 0.18, -1.18]], [UPRIGHT - 1.2, [0.8, 0.5, -1.3]]], look: [[0, [0.62, 0.17, 0]], [OPEN, [0.62, 0.17, 0]], [4.2, [0.52, 0.42, 0]], [UPRIGHT - 1.2, [0.3, 0.8, 0]]], lens: [[0, 21], [OPEN, 19], [UPRIGHT - 1.2, 30]], focus: [[0, [0.66, 0.15, -0.12]], [OPEN, [0.66, 0.15, -0.12]], [UPRIGHT - 1.2, [0.35, 0.78, -0.1]]], range: 0.07, spread: 5.5, hand: 0.7, grade: { stops: -1.5, saturation: 0.7 } },
    // Stay on the north shoulder. The prisoner on the south side stands between the old camera and the straw.
    { at: UPRIGHT - 1.2, eye: [[UPRIGHT - 1.2, [0.88, 0.95, 1.7]], [FREE, [0.58, 1.62, 1.9]]], look: [[UPRIGHT - 1.2, [0.5, 0.95, -6]], [FREE, [0.6, 1.45, -6]]], lens: [[UPRIGHT - 1.2, 40], [FREE, 47]], focus: [[UPRIGHT - 1.2, [0, 0.7, 0]], [7.6, [0, 1.1, 0]], [9.2, [1.6, 1.3, -6.1]]], range: 0.8, spread: 3.4, hand: 1.3 },
  ],
  grade: { stops: -0.55, contrast: 1.32, saturation: 0.84, vignette: 0.48, grain: 0.45, fill: 0.02 },
  noises: [{ at: 0, id: 'stand/stomp', position: [0, 3.4, -1] }, { at: 3.6, id: 'straw/rustle', position: [0.4, 0.1, -0.2] }, { at: 5.2, id: 'chain/drag', position: [-0.3, 0.1, 0.2] }],
  dress,
};

/**
 * The tunnel, in one shot: from the open cage through the men who wait, to the boards, and out. The player walks all of it. The eye
 * is used to the dark, so the field is white when the boards go up, and it needs a second and a half to become a stadium.
 */
export const tunnel: Walk = {
  on: (f) => f.has('film/tunnel') && !(f.age('mouth/opens') > 4.6) && !f.has('hands/start'),
  back: 1.35, low: 0.16, lens: 37, pace: 0.36,
  ahead: (f) => (f.active('mouth') ? bowl(41, 46, 1.6) : null),
  // Up in a quarter of a second, and then the stadium comes out of it, the nearest things first. Never all white: the men in front stay to be seen.
  veil: (f) => { const t = f.age('mouth/opens'); return t < 0 ? 0 : t < 0.5 ? 0.6 * Math.min(1, t / 0.22) : 0.6 * Math.exp(-(t - 0.5) * 1.9); },
  look: (f) => {
    const t = f.age('mouth/opens');
    return { stops: t < 0 ? -0.85 : -0.85 * Math.max(0, 1 - t / 1.2), contrast: 1.34, saturation: 0.8, vignette: 0.5, haze: 1.9, fill: 0.02 };
  },
};
