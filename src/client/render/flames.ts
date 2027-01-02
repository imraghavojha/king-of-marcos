import * as THREE from 'three/webgpu';
import type { World } from '../../sim/world.ts';
import { exactDistance, render } from './api.ts';
import type { Decals } from './decals.ts';
import { dustLeftAt } from './dust.ts';
import { BIG } from './fires.ts';
import { fogDepth } from './fog.ts';
import { grainy, pixelNoise } from './gpu.ts';
import { LocalLight, type Lights } from './lights.ts';
import { tsl, type Node } from './tsl.ts';
import { environment, frame } from './uniforms.ts';

const { Fn, If, Loop, Break, attribute, float, vec2, vec3, vec4, mix, smoothstep, positionGeometry, positionView, positionWorld, int, texture3D, screenUV, uv } = tsl;

/** What `smoothstep(0, rim, x)` adds up to from far below up to `x`. */
const filled = (x: Node, rim: Node): Node => { const t = x.div(rim).clamp(); return t.mul(t).mul(t).mul(t.mul(-0.5).add(1)).mul(rim).add(x.sub(rim).max(0)); };

/** An opening in a wall that stands near fires. */
export interface Opening { id: number; at: [number, number, number]; /** Half its width and height. */ half: [number, number]; /** Away from the house, level. */ out: [number, number] }
interface Tongue { x: number; y: number; z: number; out: [number, number]; half: number; height: number; deep: number; /** Height of the opening it comes out of, 0 for a fire of its own. */ hole: number; heat: number; seed: number; /** How much more than the others it gives way to the wind. */ lean: number; /** The size of the fire, for its light. */ fire: number; key: number }

/** Smaller ones are sprites (combat/effects.ts). */
const LEAST = 0.3;
/** How bright a flame lights the dust before it. */
const HALO = 1.05;
const MOST = 20, HOUSE = 2.5;
/** No two fires alike, and none of them a pillar: what burns in the open is as wide as it is high. Three widths, two heights, and one in three leans with the wind. */
const WIDE = [0.66, 0.8, 0.94], TALL = [1.3, 1.6], LEAN = [0.9, 0.9, 2.6];
/** The nearest ones light what stands beside them. The great light of `Hearths` is one for a whole house and says nothing about the car next to the player. */
/** What the world writes for a panel that a moving piece has taken along. */
const GONE = -1;
const NEAR = 4, NEAR_COLOR = new THREE.Color().setRGB(1, 0.36, 0.07);

/**
 * Which windows a fire has reached, the nearest first. Fire climbs, so a window above counts as closer than one beside it, and one well
 * below never catches. A car that burns in the street does not set fire to the house across the pavement.
 */
export function reached(openings: readonly Opening[], fire: { x: number; y: number; z: number; size: number }, most = Math.min(6, Math.round(fire.size))): Opening[] {
  if (fire.size < HOUSE) return [];
  const found: { o: Opening; cost: number }[] = [];
  for (const o of openings) {
    const dx = o.at[0] - fire.x, dy = o.at[1] - fire.y, dz = o.at[2] - fire.z;
    if (Math.abs(dx) + Math.abs(dz) > 14 || Math.abs(dy) > 12) continue;
    const before = Math.abs(dx * o.out[0] + dz * o.out[1]), beside = Math.abs(dx * o.out[1] - dz * o.out[0]);
    if (before > Math.max(1.6, fire.size * 0.6) || dy < -2) continue;
    const cost = beside + before * 0.5 + (dy > 0 ? dy * 0.55 : -dy * 1.4);
    if (cost < fire.size * 1.1 + 0.8) found.push({ o, cost });
  }
  return found.sort((a, b) => a.cost - b.cost).slice(0, most).map((f) => f.o);
}

/**
 * Big flames. Each is a small space that is marched through, so it has depth, tongues that tear off at the top and a white core, and it
 * ends where a wall or a man stands in it. One kind burns by itself; the other fills a window: the room glows behind the dark bars, and
 * the fire leans out over the lintel and climbs the wall. Sprites cannot do that: they hang beside the house.
 */
export class Flames {
  private readonly mesh: THREE.Mesh; private readonly halo: THREE.Mesh; private readonly place: THREE.InstancedBufferAttribute; private readonly form: THREE.InstancedBufferAttribute; private readonly face: THREE.InstancedBufferAttribute;
  private openings: Opening[] | null = null; private of: World | null = null; private supports = new Map<number, number>();
  private readonly known = new WeakMap<LocalLight, { x: number; y: number; z: number; size: number; revision: number; since: number; key: number; seed: number; now: [number, number, number]; windows: { o: Opening; from: number }[] }>();
  private readonly sooted = new Set<number>(); private last = 0;
  private readonly lamps: { light: LocalLight; key: number; now: number; goal: number }[];
  get shown(): boolean { return this.mesh.visible; }
  /** Metres from the lens to the farthest one that is drawn. */
  farthest = Infinity;

  constructor(scene: THREE.Scene, shapes: THREE.Data3DTexture, steps: number, lights: Lights) {
    this.lamps = Array.from({ length: NEAR }, () => ({ light: lights.add({ position: [0, 0, 0], color: NEAR_COLOR, candela: 0, radius: 5, flicker: 0.55, shadow: false }), key: -1, now: 0, goal: 0 }));
    const box = new THREE.BoxGeometry(2, 1, 2).translate(0, 0.5, 0), geometry = new THREE.InstancedBufferGeometry();
    geometry.index = box.index; geometry.setAttribute('position', box.attributes.position);
    const make = (name: string): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); return a; };
    this.place = make('flamePlace'); this.form = make('flameForm'); this.face = make('flameFace'); geometry.instanceCount = 0;
    const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide }), m = material as Node;
    grainy(material); material.name = 'Flames'; material.lights = false; material.userData.ownFog = true;
    // place: foot and seed. form: half the width, height, depth, heat. face: outwards x and z, height of the opening.
    const place = attribute('flamePlace', 'vec4'), form = attribute('flameForm', 'vec4'), face = attribute('flameFace', 'vec4');
    const inWall = face.z.greaterThan(0).select(1, 0), g = positionGeometry, side = g.x.mul(form.x.mul(1.45)), front = mix(g.z.mul(form.z.mul(1.45)), mix(float(-0.4), form.z.mul(1.6), g.z.mul(0.5).add(0.5)), inWall);
    m.positionNode = place.xyz.add(vec3(face.y.mul(side).add(face.x.mul(front)), g.y.mul(form.y), face.x.mul(side).negate().add(face.y.mul(front))));
    const at = place.toVarying('kmFlame'), size = form.toVarying('kmFlameForm'), way = face.toVarying('kmFlameFace');

    const shade = Fn(() => {
      const local = (v: Node): Node => vec3(v.x.mul(way.y).sub(v.z.mul(way.x)), v.y, v.x.mul(way.x).add(v.z.mul(way.y)));
      const eye = local(frame.cameraPosition.sub(at.xyz)).toConst(), whole = positionWorld.sub(frame.cameraPosition).toConst(), length = whole.length().toConst(), ray = local(whole.div(length)).toConst();
      const window = way.z.greaterThan(0).toConst(), hole = way.z, half = size.x, high = size.y, deep = size.z;
      const safe = ray.sign().mul(ray.abs().max(1e-4)).add(ray.equal(0).select(1e-4, 0)).toConst(), low = vec3(half.mul(-1.45), 0, window.select(-0.4, deep.mul(-1.45))).toConst(), top = vec3(half.mul(1.45), high, window.select(deep.mul(1.6), deep.mul(1.45))).toConst();
      const a = low.sub(eye).div(safe).toConst(), b = top.sub(eye).div(safe).toConst(), first = a.min(b).toConst(), second = a.max(b).toConst();
      const solid = exactDistance().mul(length.div(positionView.z.negate().max(0.01))).toConst();
      const from = first.x.max(first.y).max(first.z).max(0.25).toConst(), to = second.x.min(second.y).min(second.z).min(solid).toConst(), step = to.sub(from).max(0).div(steps).toConst();
      // It stands in the dust, not behind it and not on top of it.
      const through = dustLeftAt(from.add(second.x.min(second.y).min(second.z)).mul(0.5)).toConst();
      const left = float(1).toVar(), light = vec3(0).toVar(), before = float(-9).toVar(), wide = window.select(0.62, half).toConst(), seed = at.w;
      // A small one is no danger to the picture. It stays whole nearer to the lens.
      const near = window.select(1, smoothstep(0.4, 1.5, half).mul(0.65).add(0.35)).toConst();
      // It gets air from all sides: hardly any soot, a body that narrows to its tip, yellow right through. Only from the size of a car on does it burn like oil.
      const oily = window.select(1, smoothstep(0.7, 1.5, half)).toConst();
      const blow = local(vec3(environment.wind.x, 0, environment.wind.z)).xz.mul(0.045).toConst();
      If(step.greaterThan(1e-4).and(through.greaterThan(0.004)), () => {
        // Large fires move slowly for their size. Each tongue runs up at about the speed of falling the width of the fire.
        const close = smoothstep(11, 4, vec3(eye.x, eye.y.sub(eye.y.clamp(0, high)), eye.z).length().sub(half)).mul(window.select(0, 1)).toConst(), speed = wide.sqrt().mul(2.3).toConst(), tongue = window.select(half, half.min(2.1)).toConst(), /* A larger fire has more tongues, not larger ones. */ tile = window.select(wide.mul(2.7), tongue.mul(3.4)).toConst(), noise = pixelNoise().toConst();
        Loop({ start: int(0), end: int(steps), name: 's' }, ({ s }: Node) => {
          const t = from.add(step.mul(float(s).add(noise))).toConst(), p = eye.add(ray.mul(t)).toConst(), u = p.y.div(high).clamp().toConst();
          const lean = blow.mul(way.w).mul(u.mul(high)).mul(u.mul(0.7).add(0.3)).toConst();
          const rise = frame.time.mul(speed).toConst(), sway = texture3D(shapes, vec3(p.x, p.y.mul(0.4).sub(rise.mul(0.35)), p.z).div(tile.mul(1.7)).add(seed.mul(2)), 0).toConst();
          // It snakes on the way up, more the higher it gets.
          // In the open each tongue leans its own way, and slowly changes its mind.
          const own = window.select(0, p.x.div(half).mul(1.5).add(seed.mul(19)).add(rise.div(half).mul(0.35)).sin().mul(0.2).add(seed.mul(31).add(rise.div(half).mul(0.21)).sin().mul(0.12)).mul(p.y).mul(u.add(0.4))).toConst();
          const q = vec3(p.x.sub(lean.x).sub(own).add(sway.r.sub(window.select(0.5, 0.67)).mul(wide).mul(u).mul(window.select(1.5, 2.2))), p.y, p.z.sub(lean.y).add(sway.g.sub(0.4).mul(wide).mul(u).mul(window.select(0.25, 1.1)))).toConst();
          const big = texture3D(shapes, vec3(q.x, q.y.mul(0.5).sub(rise.mul(0.5)), q.z).div(tile).add(seed), 0).toConst();
          const fine = texture3D(shapes, vec3(q.x, q.y.mul(0.55).sub(rise.mul(0.8)), q.z).div(tile.mul(0.52)).add(big.g.mul(0.12)).add(seed.mul(3)), 0).toConst();
          const rough = big.r.mul(0.62).add(big.g.mul(0.28)).add(fine.g.mul(0.34)).add(fine.b.mul(0.14)).sub(0.74).toConst();
          // Seen from a few steps away the tongues themselves have tongues, quick and thin.
          const lick = float(0).toVar();
          If(close.greaterThan(0.01).and(p.x.div(half).pow(2).add(p.z.div(deep).pow(2)).lessThan(1.5)), () => { const l = texture3D(shapes, vec3(q.x.add(fine.g.sub(0.36).mul(0.5)), q.y.mul(0.42).sub(rise.mul(1.25)), q.z).div(tile.mul(0.21)).add(seed.mul(5)), 0).toConst(); lick.assign(l.r.sub(0.67).mul(1.1).add(l.g.sub(0.36).mul(0.75)).mul(close)); });
          const body = float(0).toVar(), fume = float(0).toVar(), hot = float(0).toVar(), heap = float(0).toVar();
          If(window, () => {
            // Up to the lintel it stands in the opening, there it swings out and comes back to the wall.
            const over = p.y.div(hole).toConst(), centre = mix(float(-0.05), deep.mul(0.42), smoothstep(0.35, 1.15, over)).mul(smoothstep(high, hole, p.y).mul(0.55).add(0.45)).toConst();
            const thick = mix(float(0.24), deep.mul(0.6), smoothstep(0.4, 1.4, over)).toConst(), across = half.mul(smoothstep(0.9, 3.2, over).mul(-0.42).add(0.98)).toConst();
            const e = vec2(q.x.div(across), q.z.sub(centre).div(thick)).toConst();
            body.assign(e.dot(e).oneMinus().sub(u.mul(1.05)).sub(smoothstep(0.55, 0, over).mul(0.45)));
          }).Else(() => {
            const e = vec2(q.x.div(half), q.z.div(deep)).toConst(), out = e.dot(e).toConst();
            // Several tongues that stand close, each as high as it happens to be at that moment. With one height for all it is a candle.
            const reach = texture3D(shapes, vec3(q.x, rise.mul(0.16), q.z).div(tongue.mul(1.9)).add(seed.mul(7)), 0).r.sub(0.67).mul(7.5).add(0.5).add(p.x.div(half).mul(seed.sub(0.5).sign()).mul(0.22)).clamp(0.12, 1.1).toConst();
            // The foot is no line along the ground. It burns in separate seats, and between them lies something dark.
            const above = p.y.sub(high.mul(0.086)).max(0).div(high).toConst(), low = texture3D(shapes, vec3(p.x.div(half).mul(1.33).add(seed.mul(3)), seed.add(frame.time.mul(0.05)), p.z.div(half).mul(1.33)), 0).r.mul(0.65).add(texture3D(shapes, vec3(p.x.div(half).mul(2.8), frame.time.mul(0.09).add(0.3), p.z.div(half).mul(2.8).add(seed)), 0).g.mul(0.6)).sub(0.65).toConst();
            const seats = smoothstep(0.2, 0, above).mul(float(0.42).sub(low.mul(3.2))).clamp(0, 2).mul(way.z.lessThan(0).select(0, 1)).toConst();
            // The higher, the more it is torn. Pieces come off, stand alone for a moment and go out.
            const torn = big.r.sub(0.67).mul(1.5).add(big.g.sub(0.36).mul(1.15)).add(fine.g.sub(0.36).mul(0.8)).add(lick).mul(u.mul(2).add(1.15));
            body.assign(out.mul(-0.74).sub(out.sqrt().mul(u).mul(1.5).mul(oily.oneMinus())).add(oily.oneMinus().mul(0.22)).add(0.58).sub(seats.mul(oily.mul(0.7).add(0.3))).sub(u.div(reach).mul(0.8)).add(torn).sub(smoothstep(0.55, 1, u).mul(1.9)).sub(smoothstep(0.95, 1.35, p.x.abs().div(half).add(u.mul(0.2))).mul(1.5)).sub(smoothstep(0.3, 0, u).mul(way.z.lessThan(0).select(1.5, 0))));
            // A big fire is so full of soot that one sees only its skin. The skin is patches of yellow and orange with dark between them, not a glow that fades outwards.
            hot.assign(smoothstep(0.3, 0.72, fine.g.mul(0.62).add(fine.b.mul(0.38)).add(big.g.sub(0.36).mul(0.35)).sub(u.mul(0.13)).add(0.02).add(oily.oneMinus().mul(0.14)).add(lick.mul(0.42))).mul(smoothstep(0, 0.13, above.add(low.mul(0.2))).mul(0.65).add(0.35)));
            heap.assign(smoothstep(0, 0.05, low.mul(0.16).add(0.05).sub(above)).mul(smoothstep(1.15, 0.7, vec2(p.x.div(half), p.z.div(deep)).length())).mul(way.z.lessThan(0).select(0, oily.mul(2.4))));
            // Oil and rubber smoke from the first half metre on. It stands in the gaps, wraps round the flame and thins out into the column above.
            If(u.greaterThan(0.1).and(oily.greaterThan(0.02)), () => {
              const at = vec3(q.x.sub(p.y.mul(0.1)), p.y.mul(0.55).sub(rise.mul(0.35)), q.z).div(tile.mul(0.95)).toConst();
              const thick = texture3D(shapes, at.add(vec3(0.4, seed, 0.7)), 0).r.mul(0.7).add(texture3D(shapes, at.mul(1.9).add(0.1), 0).g.mul(0.45)).sub(0.63).toConst();
              const spread = vec2(p.x.sub(lean.x).sub(p.y.mul(0.1)).div(half.mul(u.mul(0.35).add(0.75))), p.z.sub(lean.y).div(deep.mul(u.mul(0.5).add(0.7)))).toConst();
              fume.assign(oily.mul(smoothstep(0, 0.5, thick.mul(2.6).add(spread.dot(spread).oneMinus().mul(0.5))).mul(smoothstep(0.1, 0.4, u)).mul(smoothstep(1, 0.4, u.sub(thick.mul(0.7)))).mul(smoothstep(1, 0.88, u)).mul(smoothstep(1.44, 1.05, p.x.abs().div(half))).mul(smoothstep(1.44, 1.1, p.z.abs().div(deep)))));
            });
          });
          // Whoever stands in front of a burning car must not have the fire in the lens. Toward it the flame is eaten away from its rim, so it stays torn and orange. Only made thinner, its yellow lies over a cold wall like green glass.
          const f = body.add(window.select(rough.mul(u.mul(1.5).add(1.5)), 0)).add(size.w.sub(1)).sub(smoothstep(5, 2.1, t.div(near)).mul(2.7)).toConst(),
            open = smoothstep(2, 2.9, t.div(near)).toConst(), rim = window.select(0.5, 0.17).toConst(), was = before.lessThan(-8).select(f, before).toConst(), change = f.sub(was).toConst();
          // The rim of a flame is thinner than a step. One look per step finds it in one pixel and misses it in the next, and the flame ends in dots. This is the mean of the whole step.
          const flame = change.abs().greaterThan(0.02).select(filled(f, rim).sub(filled(was, rim)).div(change.abs().greaterThan(0.02).select(change, 1)), smoothstep(0, rim, f.add(was).mul(0.5))).clamp().mul(open).mul(window.select(smoothstep(0, 0.3, p.y), 1)).toConst();
          before.assign(f);
          If(flame.greaterThan(0.004), () => {
            const thin = flame.mul(step).div(wide).mul(window.select(3.4, hot.mul(5).add(4))).negate().exp().toConst(), core = window.select(smoothstep(0.1, 1.25, f).mul(u.mul(-0.6).add(1)), smoothstep(close.mul(0.04), close.mul(0.62).add(0.4), f).mul(hot.mul(0.88).add(0.12)).mul(close.mul(u).mul(-0.55).add(1))).toConst();
            const glow = mix(mix(window.select(vec3(0.95, 0.19, 0.022), vec3(0.55, 0.05, 0.006)), window.select(vec3(3.3, 1.42, 0.27), mix(vec3(2.1, 0.5, 0.045), vec3(3.3, 0.92, 0.09), close)), smoothstep(0, 0.42, core)), window.select(vec3(9.5, 6.4, 2.9), mix(vec3(4.6, 2.1, 0.34), vec3(11.5, 6.2, 1.35), close)), smoothstep(0.42, 0.95, core)).toConst();
            light.addAssign(glow.mul(left).mul(thin.oneMinus())); left.mulAssign(thin);
          });
          // Above the tips it turns into smoke that still has their light on it.
          const soot = smoothstep(-0.55, -0.05, f).mul(smoothstep(0.05, -0.05, f)).mul(smoothstep(0.35, 0.8, u)).mul(smoothstep(1, 0.86, u)).mul(open).mul(window.select(0.5, 0)).toConst();
          If(soot.greaterThan(0.01), () => { const thin = soot.mul(step).div(wide).mul(-2.2).exp().toConst(); light.addAssign(vec3(0.085, 0.034, 0.014).mul(left).mul(thin.oneMinus())); left.mulAssign(thin); });
          If(fume.greaterThan(0.01), () => { const thin = fume.mul(open).mul(step).div(wide).mul(-4).exp().toConst(); light.addAssign(vec3(0.03, 0.02, 0.016).add(vec3(0.17, 0.05, 0.012).mul(smoothstep(0.95, 0.25, u)).mul(smoothstep(0.1, 0.5, fine.g))).mul(left).mul(thin.oneMinus())); left.mulAssign(thin); });
          If(heap.greaterThan(0.01), () => { const thin = heap.mul(open).mul(step).div(wide).mul(-4).exp().toConst(); light.addAssign(vec3(0.02, 0.011, 0.008).mul(left).mul(thin.oneMinus())); left.mulAssign(thin); });
          If(left.lessThan(0.02), () => { Break(); });
        });
      });
      // Behind the glass the room is on fire. The bars of the window stand before that and stay black.
      If(window, () => {
        const t = float(0.012).sub(eye.z).div(safe.z).toConst(), p = eye.add(ray.mul(t)).toConst();
        const inside = ray.z.lessThan(0).and(t.greaterThan(0.3)).and(solid.greaterThan(t.add(0.004))).and(p.x.abs().lessThan(half)).and(p.y.greaterThan(0)).and(p.y.lessThan(hole)).toConst();
        If(inside, () => {
          const n = texture3D(shapes, vec3(p.x, p.y.mul(0.6).sub(frame.time.mul(0.9)), p.z).div(2.1).add(seed.mul(5)), 0).toConst(), hot = n.r.mul(0.8).add(n.g.mul(0.5)).sub(p.y.div(hole).mul(0.3)).toConst(), share = smoothstep(0, 0.6, size.w).mul(smoothstep(0, 0.3, p.y)).mul(smoothstep(half, half.sub(0.14), p.x.abs())).toConst();
          light.addAssign(mix(vec3(0.62, 0.15, 0.025), vec3(4.6, 2.3, 0.62), smoothstep(0.3, 0.95, hot)).mul(left).mul(share)); left.mulAssign(share.mul(0.94).oneMinus());
        });
      });
      // With the camera inside a fire the middle of the picture stays free. Only its edge shows the heat, never the whole of it.
      const within = smoothstep(1.5, 0.7, eye.xz.length().div(half)).mul(smoothstep(-0.5, 0.3, eye.y)).mul(smoothstep(high.add(0.5), high.sub(0.5), eye.y)).mul(window.select(0, 1)).toConst();
      const keep = within.mul(smoothstep(0.35, 0.72, /* The picture may fill only a part of its target. */ screenUV.div(frame.scale).sub(0.5).length()).mul(-0.55).add(1)).oneMinus().toConst();
      const clear = fogDepth(whole.div(length), length).negate().exp().mul(through).toConst();
      // A thin flame is orange, its yellow needs depth. Thin yellow over a cold wall is green.
      const deepEnough = smoothstep(0.45, 0.98, left.oneMinus()).toConst();
      light.mulAssign(window.select(vec3(1), mix(vec3(1, 0.42, 0.18), vec3(1), deepEnough)));
      return vec4(light.mul(clear).mul(keep), left.oneMinus().mul(clear).mul(keep));
    })().toVar();
    m.colorNode = shade.xyz.div(shade.w.max(1e-3)); m.opacityNode = shade.w;
    this.mesh = new THREE.Mesh(geometry, material); this.mesh.frustumCulled = false; this.mesh.renderOrder = 28; this.mesh.visible = false; this.mesh.name = 'Flames'; this.mesh.matrixAutoUpdate = false;
    scene.add(this.mesh);
    // What the dust takes from a flame it gives back as a glow without a shape, about twice as wide. In clear air there is none.
    const card = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(2, 2);
    card.index = plane.index; for (const name of ['position', 'uv']) card.setAttribute(name, plane.attributes[name]);
    card.setAttribute('flamePlace', this.place); card.setAttribute('flameForm', this.form); card.setAttribute('flameFace', this.face); card.instanceCount = 0;
    const shine = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), n = shine as Node;
    shine.name = 'Fire in dust'; shine.lights = false; shine.userData.ownFog = true;
    const middle = place.xyz.add(vec3(0, inWall.equal(1).select(face.z.mul(0.9), form.y.mul(0.36)), 0)), wide = form.x.max(form.y.mul(0.36)).mul(3.4);
    n.positionNode = middle.add(frame.cameraWorld.mul(vec4(positionGeometry.xy.mul(wide), 0, 0)).xyz);
    const far = middle.sub(frame.cameraPosition).length().toVarying('kmHaloFar'), heat = form.w.mul(smoothstep(0, 2.5, form.x.mul(form.y))).toVarying('kmHaloHeat'), beat = place.w.toVarying('kmHaloSeed'), broad = wide.toVarying('kmHaloWide');
    n.colorNode = Fn(() => {
      const p = uv().sub(0.5).mul(2).toConst(), solid = exactDistance().mul(positionWorld.sub(frame.cameraPosition).length().div(positionView.z.negate().max(0.01))).toConst();
      // Only the dust before whatever stands here is lit: a man in front of it stays dark.
      const left = dustLeftAt(far.min(solid)).max(0.004).toConst(), thick = left.log().negate().toConst();
      // Light goes round in it, so the billows show and there is no disc: they bend its outline and take turns in it. Warm air carries it up.
      const n = texture3D(shapes, vec3(p.mul(broad).div(30).add(vec2(0, frame.time.mul(-0.05))), beat.mul(7)), 0).toConst(), lump = n.r.sub(0.67).mul(1.6).add(n.g.sub(0.48).mul(0.2)).toConst();
      const q = p.add(vec2(lump.mul(0.34), n.b.sub(0.5).mul(0.5))).mul(vec2(1, p.y.greaterThan(0).select(0.72, 1.25))).toConst(), r = q.length().toConst();
      const fall = r.mul(r).mul(15).add(1).reciprocal().sub(0.0625).max(0).mul(smoothstep(1, 0.6, p.length())).mul(lump.mul(0.75).add(1).clamp(0.3, 1.7)).toConst();
      const pulse = frame.time.mul(6.1).add(beat.mul(40)).sin().mul(0.07).add(frame.time.mul(2.3).add(beat.mul(90)).sin().mul(0.09)).add(1);
      return mix(vec3(1, 0.22, 0.03), vec3(1.15, 0.46, 0.1), smoothstep(0.1, 0.8, fall)).mul(fall).mul(left.oneMinus()).div(thick.mul(0.22).add(1)).mul(heat).mul(pulse).mul(HALO);
    })();
    this.halo = new THREE.Mesh(card, shine); this.halo.frustumCulled = false; this.halo.renderOrder = 27; this.halo.visible = false; this.halo.name = 'Fire in dust'; this.halo.matrixAutoUpdate = false;
    scene.add(this.halo);
  }

  private readonly view = new THREE.Frustum();
  private readonly clip = new THREE.Matrix4();
  private readonly bound = new THREE.Sphere();
  /** Every frame, after the fires have reported their lights. */
  update(lights: readonly LocalLight[], world: World | null, decals: Decals, eye: THREE.Vector3, time: number, instant: boolean, camera?: THREE.PerspectiveCamera): void {
    if (world !== this.of) { this.of = world; this.openings = null; this.supports.clear(); this.sooted.clear(); }
    // Cache window geometry under the title. Damage is still checked at ignition.
    if (world && !this.openings && !render.playing) this.all(world);
    if (time < this.last || !decals.count) this.sooted.clear();
    this.last = time;
    const list: { t: Tongue; far: number }[] = [], taken = new Set<number>();
    const put = (t: Tongue): void => { list.push({ t, far: (t.x - eye.x) ** 2 + (t.y - eye.y) ** 2 + (t.z - eye.z) ** 2 }); };
    for (const light of lights) {
      if (light.fire < LEAST || light.candela <= 0) continue;
      const fire = light.fire, { x, z } = light.position, y = light.position.y - 0.72 * fire;
      let k = this.known.get(light);
      // A jump is a new fire on an old light. One that moves, on a car or on a tower that leans, keeps its shape, and only looks for other windows.
      if (!k || Math.hypot(k.now[0] - x, k.now[1] - y, k.now[2] - z) > 1) this.known.set(light, k = { x, y, z, size: 0, revision: -1, since: time, key: Math.abs(Math.round(x * 7.3) * 31 + Math.round(z * 7.3) * 17) + 1e7, seed: (x * 0.37 + z * 0.71) % 1, now: [x, y, z], windows: [] });
      else if (Math.hypot(k.x - x, k.y - y, k.z - z) > 1) { k.x = x; k.y = y; k.z = z; k.revision = -1; }
      k.now = [x, y, z];
      if (!world) continue;
      if (fire > k.size * 1.2 || k.revision !== world.revision) {
        k.size = Math.max(k.size, fire); k.revision = world.revision;
        const old = k.windows, now = reached(this.all(world), { x, y, z, size: fire }).filter((o) => this.stands(world, o));
        k.windows = now.map((o, i) => old.find((w) => w.o === o) ?? { o, from: instant ? time - 5 : time + 0.5 + i * 0.7 });
      }
      const { key, seed } = k;
      // High up with nothing to stand on it would hang in the air beside the house. There the windows burn instead. Once their wall is
      // gone it burns in the open rooms, and its foot has no edge.
      const high = y - world.groundHeight(x, z, y + 0.5) > 1.6;
      if (!high || !k.windows.length) {
        const wide = light.mouth ? Math.min(light.mouth, fire * WIDE[0]) : fire * WIDE[key % 3];
        // Its foot is inside whatever burns.
        put({ x, y: y - 0.15 * fire, z, out: [0, 1], half: wide, height: fire * (0.15 + TALL[(key >> 2) % 2] * Math.min(1, 0.6 + 0.25 * fire)), deep: Math.min(wide * 0.8, fire * 0.7), hole: high ? -1 : 0, heat: 1, seed, lean: LEAN[(key >> 3) % 3], fire, key });
      }
      for (const { o, from } of k.windows) {
        const grown = THREE.MathUtils.smoothstep(time - from, 0, 1.6);
        if (grown <= 0 || taken.has(o.id)) continue;
        taken.add(o.id);
        const foot = o.at[1] - o.half[1], hole = o.half[1] * 2, more = Math.min(1.25, 0.75 + fire * 0.07);
        put({ x: o.at[0], y: foot, z: o.at[2], out: o.out, half: o.half[0], height: hole * (1 + 1.55 * grown * more), deep: 1.05, hole, heat: 0.25 + 0.8 * grown, seed: (o.id * 0.6180339) % 1, lean: 1, fire: 1.5 * grown, key: o.id });
        if (grown > 0.6 && !this.sooted.has(o.id)) {
          this.sooted.add(o.id);
          decals.add({ kind: 'soot', position: [o.at[0] + o.out[0] * 0.06, o.at[1] + o.half[1] + 0.75, o.at[2] + o.out[1] * 0.06], normal: [o.out[0], 0, o.out[1]], size: o.half[0] * 2.6, seed: o.id % 997, turn: 0, owner: 'flames' });
        }
      }
    }
    list.sort((p, q) => p.far - q.far);
    // Of flames that stand in one another only the nearest is drawn. Drawn over each other they are one bright sheet.
    for (let i = 0; i < list.length; i++) for (let j = list.length - 1; j > i; j--) {
      const a = list[i].t, b = list[j].t;
      if (a.hole <= 0 && b.hole <= 0 && Math.hypot(a.x - b.x, a.z - b.z) < (a.half + b.half) * 0.75 && Math.abs(a.y - b.y) < Math.max(a.height, b.height) * 0.6) list.splice(j, 1);
    }
    // Where there are too many, the small and far ones are not missed.
    if (list.length > MOST) { const worth = (e: { t: Tongue; far: number }): number => e.t.fire ** 2 / (e.far + 9); list.sort((p, q) => worth(q) - worth(p)).length = MOST; list.sort((p, q) => p.far - q.far); }
    this.farthest = list.length ? Math.sqrt(list[list.length - 1].far) : Infinity;
    // Far ones first: they are drawn over one another.
    list.reverse();
    this.shine(list, instant);
    // A flame beyond the picture still lights the room. Reject the draw
    // only if both its volume and the larger dust halo are out of view.
    if (camera && list.length && render.playing) {
      this.view.setFromProjectionMatrix(this.clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        camera.coordinateSystem, camera.reversedDepth);
      let n = 0;
      for (const entry of list) {
        const { t } = entry;
        this.bound.center.set(t.x, t.y, t.z);
        const box = Math.hypot(1.45 * t.half, t.height, Math.max(0.4, 1.6 * t.deep));
        const halo = (t.hole > 0 ? 0.9 * t.hole : 0.36 * t.height) + 3.4 * Math.SQRT2 * Math.max(t.half, 0.36 * t.height);
        this.bound.radius = Math.max(box, halo) + 0.05;
        if (this.view.intersectsSphere(this.bound)) list[n++] = entry;
      }
      list.length = n;
    }
    list.forEach(({ t }, i) => { this.place.setXYZW(i, t.x, t.y, t.z, t.seed); this.form.setXYZW(i, t.half, t.height, t.deep, t.heat); this.face.setXYZW(i, t.out[0], t.out[1], t.hole, t.lean); });
    if (list.length) this.place.needsUpdate = this.form.needsUpdate = this.face.needsUpdate = true;
    (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = (this.halo.geometry as THREE.InstancedBufferGeometry).instanceCount = list.length; this.mesh.visible = list.length > 0;
  }

  /** The nearest flames light the door, the ground and the man beside them, no further than a few metres, and they flicker each in their own way. */
  private shine(list: readonly { t: Tongue; far: number }[], instant: boolean): void {
    const near = [...list].sort((p, q) => p.far - q.far).filter((e) => e.far < 45 ** 2 && (e.t.hole > 0 || e.t.fire >= BIG)).slice(0, NEAR);
    const free = near.filter((e) => !this.lamps.some((l) => l.key === e.t.key));
    for (const lamp of this.lamps) {
      let mine = near.find((e) => e.t.key === lamp.key);
      // One that is no longer among the nearest goes out before its place is taken.
      if (!mine && (lamp.now < 0.03 || instant) && free.length) { mine = free.shift()!; lamp.key = mine.t.key; lamp.now = 0; }
      lamp.now = instant ? Number(!!mine) : lamp.now + (Number(!!mine) - lamp.now) * 0.12;
      const { light } = lamp;
      if (mine) {
        const { t } = mine, size = Math.min(t.fire, 4);
        light.position.set(t.x + t.out[0] * (t.hole > 0 ? 0.9 : 0), t.y + (t.hole > 0 ? t.hole * 0.9 : t.fire * 0.75), t.z + t.out[1] * (t.hole > 0 ? 0.9 : 0));
        light.radius = 5 + size * 0.4; light.wide = size * 0.4;
        // Whoever stands beside the nearest one throws a shadow over the ground.
        light.shadow = mine === near[0] && mine.far < 16 ** 2 ? undefined : false; lamp.goal = size * size * 130 + 650 * Math.min(1, size / 1.2);
      }
      light.candela = lamp.now < 0.01 ? 0 : lamp.goal * lamp.now;
    }
  }

  /** Whether there is dust in the picture for them to light. */
  dusty(on: boolean): boolean {
    const before = this.halo.visible;
    this.halo.visible = on && this.mesh.visible;
    return before !== this.halo.visible;
  }

  private all(world: World): Opening[] {
    if (this.openings) return this.openings;
    const list: Opening[] = [];
    world.boxes.forEach((box, i) => {
      const p = box.panel;
      if (p.kind !== 'window' || p.half[0] < 0.35 || p.half[0] > 2.5 || p.half[1] < 0.4) return;
      list.push({ id: i, at: p.center, half: [p.half[0], p.half[1]], out: [-Math.sin(p.yaw), -Math.cos(p.yaw)] });
      const base = world.panelBase(box.b);
      if (base !== undefined && p.supports.length) this.supports.set(i, base + p.supports[0]);
    });
    return this.openings = list;
  }
  /** The glass may be gone, but not the wall around it. */
  private stands(world: World, { id, at, half, out }: Opening): boolean {
    const wall = this.supports.get(id);
    if (world.hp[id] === GONE || (wall !== undefined && !(world.hp[wall] > 0))) return false;
    // Under the sill there must still be something, or the fire ends in a straight edge in the air, like a burning cloth.
    return world.ray(at[0] + out[0] * 0.7, at[1] - half[1] - 0.18, at[2] + out[1] * 0.7, -out[0], 0, -out[1], 1.3) >= 0;
  }
}
