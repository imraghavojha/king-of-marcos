import * as T from 'three/webgpu';
import { environment, moving, particleLight, smokeLight, softEdge, surfaceNoise } from '../render/api.ts';
import { tsl, type Node } from '../render/tsl.ts';
import { frame } from '../render/uniforms.ts';
import { EARTH, greyer } from '../combat/pall.ts';
import { sprite } from './sprites.ts';

/**
 * The wave of mission 7 and what flies off it, and the jets that shoot out of a dam. One body and one cloud each, one draw call each.
 * Everything moves in the vertex shader, so nothing is uploaded while it runs.
 *
 * All of it stands in the frame of the thing: x across, -z the way the wave runs, +z the way a jet shoots, the origin on the bed. The scale of
 * the wave and its spray is half the width of the channel in metres. Heights and lengths do not grow with it.
 */
const { attribute, cameraPosition, cameraWorldMatrix, float, fract, floor, mix, modelWorldMatrix, modelWorldMatrixInverse, sin, smoothstep, transformNormalToView, uv, varying, vec2, vec3, vec4 } = tsl;
/** The rim of the crest under a dark sky, as bright as it is shown. */
const COLD: Node = tsl.vec3(0.105, 0.13, 0.155);
const PI = Math.PI, HIGH = 3.1, FACE = 0.45, STEEP = 4, LONG = 11;
/** Metres of it that lie over the edge of each wall: whoever places it makes it that much wider than the channel. */
export const SPILLS = 3.4;
let low = false;
/** Asked before the first of them is made. */
export const sparse = (yes: boolean) => { low = yes; };

const wide: Node = modelWorldMatrix.mul(vec4(1, 0, 0, 0)).length();
/** Metres along the skin of the wave, from its foot over the lip and down its back. */
const along = (a: Node): Node => a.div(FACE).clamp().mul(STEEP).add(a.sub(FACE).div(1 - FACE).clamp().mul(LONG));
/** -1 to 1: rollers that tumble down the face, and swell that stays behind on the back. */
const lobes = (x: Node, a: Node, t: Node): Node => {
  const arc = along(a), back = a.sub(FACE).div(1 - FACE).smoothstep(-0.05, 0.3);
  const down = surfaceNoise(vec2(x.mul(0.083), arc.mul(0.095).add(t.mul(0.34)))).level(0).r, left = surfaceNoise(vec2(x.mul(0.083).add(0.37), arc.mul(0.095).sub(t.mul(0.5)))).level(0).r;
  return mix(down, left, back).sub(0.5).mul(2.6).clamp(-1, 1);
};
/** How far up a wall the water is, 0 to 1 from two metres before it, and how far over its edge. */
const climbs = (x: Node): Node => x.abs().sub(wide.sub(SPILLS)), nears = (d: Node): Node => d.add(3.2).div(3.2).clamp().pow(2), over = (d: Node): Node => d.div(SPILLS).clamp();
/** Four main surges across the channel. The apron and its spray use the same advancing edge, in metres. */
const tongues = (x: Node, t: Node): Node => {
  const lane = x.div(wide.sub(SPILLS).max(1)), phase = lane.mul(4 * PI).add(t.mul(0.73)).add(lane.mul(5).sub(t.mul(0.95)).sin().mul(0.95));
  const surge = phase.sin().mul(0.5).add(0.5), push = lane.mul(7).add(t.mul(1.65)).sin().mul(0.52).add(2.4);
  return surge.mul(push).mul(0.5).add(2.1);   // Longer ones hung down from it like icicles, and went through whoever ran before it.
};
const crown = (x: Node): Node => x.div(wide.sub(SPILLS).max(1)).abs().clamp().pow(2).mul(0.26).oneMinus().add(0.1);
const skin = (u: Node, a: Node, t: Node): Node => {
  const x = u.mul(wide), f = a.div(FACE).clamp(), b = a.sub(FACE).div(1 - FACE).clamp(), lobe = lobes(x, a, t), wall = climbs(x);
  const chop = surfaceNoise(vec2(x.mul(0.36).add(0.3), along(a).mul(0.125).add(t.mul(0.62)))).level(0).g.sub(0.5).mul(3).clamp(-1, 1);
  const heave = surfaceNoise(vec2(x.mul(0.052).add(t.mul(0.08)), t.mul(0.06).add(0.61))).level(0).r.sub(0.5).mul(3.4).clamp(-1, 1), spikes = surfaceNoise(vec2(x.mul(0.63).add(0.13), along(a).mul(0.16).add(t.mul(1.3)))).level(0).b.sub(0.5).mul(3.4).clamp(-1, 1);
  const torn = f.smoothstep(0, 0.4).mul(b.mul(0.75).oneMinus()), lip = f.smoothstep(0.55, 0.92).mul(b.smoothstep(0, 0.16).oneMinus()), body = b.smoothstep(0, 0.4).oneMinus();
  // Here and there a piece of the lip is let go: it falls forward and lower, and the next one stands up beside it.
  const falls = surfaceNoise(vec2(x.mul(0.045).add(0.7), t.mul(0.19))).level(0).g.smoothstep(0.55, 0.74).mul(lip);
  // An advancing apron of dirty foam. It piles up first, then folds back into the rising face.
  const inside = over(wall).oneMinus(), out = tongues(x, t), foot = f.smoothstep(0.02, 0.18).mul(f.smoothstep(0.23, 0.57).oneMinus());
  const lump = foot.mul(chop.mul(0.15).add(lobe.mul(0.14)).add(0.23)).mul(inside);
  const bank = crown(x).add(heave.mul(0.2)).sub(1).mul(body).add(1).mul(over(wall).smoothstep(0, 1).mul(0.76).oneMinus());
  const rough = lobe.mul(0.18).add(chop.mul(0.09)).add(spikes.mul(0.07)).mul(torn).mul(inside);
  // Run-up against the two banks surrounds the men nearest the walls as the centre passes.
  const surge = nears(wall).mul(inside).mul(foot.add(lip.mul(0.35))).mul(0.75);
  const height = f.mul(1.27).sub(f.mul(f).mul(0.27)).mul(HIGH);
  const y = mix(height, 1, b.smoothstep(0, 0.85)).mul(bank).add(rough).add(lump).add(surge).sub(falls.mul(0.68)).sub(f.smoothstep(0, 0.15).oneMinus().mul(0.55));
  // A rise of three metres over about three metres of run. The steeper sections break out and fall over the shallows.
  const run = mix(out, float(3.25), f.smoothstep(0.2, 0.8)).mul(f.oneMinus()).mul(inside);
  const z = run.negate().sub(surge).sub(lump.mul(0.7)).sub(rough.mul(0.7)).sub(lip.mul(heave.mul(0.46).add(0.28))).sub(falls.mul(1.24)).add(b.mul(LONG)).add(over(wall).mul(2.6));
  return vec3(x, y, z).div(wide);
};

let body: T.Mesh | undefined;
/** The head of the flood: a face of black water higher than a man that rolls over itself, white where it tears, and a long back that goes under the river behind it. */
export function bore() {
  if (body) return body;
  const across = low ? 40 : 72, rows = low ? 30 : 64, at: number[] = [], still: number[] = [], tint: number[] = [], index: number[] = [];
  // The shape as it stands, for the small renderer, which draws corners and nothing else.
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= across; i++) {
    const u = (i / across) * 2 - 1, a = j / rows, f = Math.min(1, a / FACE), b = Math.max(0, (a - FACE) / (1 - FACE)), W = 9, wild = Math.sin(u * 9 + a * 21) * 0.5 + Math.sin(u * 23 - a * 37 + 1.7) * 0.35 + Math.sin(u * 47 + a * 61) * 0.2, torn = Math.min(1, f * 2.5) * (1 - 0.75 * b), k = b * b * (3 - 2 * b);
    at.push(u, a, 0);
    const side = Math.abs(u) * W / (W - SPILLS), out = Math.min(1, Math.max(0, (Math.abs(u) * W - W + SPILLS) / SPILLS));
    const bank = 1 + (0.1 - 0.26 * Math.min(1, side) ** 2 + 0.15 * Math.sin(u * 7 + 0.5)) * Math.max(0, 1 - 2.5 * b);
    const ahead = 3.25 + (0.12 + 1.2 * Math.sin(side * 4 * PI + u * 2)) * (1 - f);
    const y = ((1.27 - 0.27 * f) * f * HIGH * (1 - k) + k) * bank * (1 - 0.76 * out * out * (3 - 2 * out)) + wild * 0.4 * torn - 0.55 * Math.max(0, 1 - 7 * f);
    still.push(u, y / W, (-(1 - f) * ahead * (1 - out) + b * LONG + 2.6 * out - wild * 0.5 * torn) / W);
    const white = Math.min(1, Math.max(0, (0.26 + wild * 0.51) * (1 - k) + 0.15 * Math.sin(u * 51 + f * 28)));
    const clear = Math.min(1, b * 8);
    tint.push(0.11 - 0.097 * clear + 0.5 * white, 0.074 - 0.057 * clear + 0.44 * white, 0.043 - 0.022 * clear + 0.36 * white);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) { const a = j * (across + 1) + i, c = a + across + 1; index.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new T.BufferGeometry(); g.setIndex(index);
  g.setAttribute('position', new T.Float32BufferAttribute(still, 3)); g.setAttribute('at', new T.Float32BufferAttribute(at, 3)); g.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); g.computeVertexNormals();
  const m = new T.MeshStandardNodeMaterial(), P: Node = attribute('at', 'vec3'), u: Node = P.x, a: Node = P.y, now: Node = environment.time, before: Node = environment.timePrevious;
  m.name = 'flood';
  const here = skin(u, a, now);
  m.positionNode = moving(here, skin(u, a, before));
  // Two more points beside each one say which way the skin looks. Smooth: no facet holds a piece of sky of its own.
  const lean: Node = varying(skin(u, a.add(0.012), now).sub(skin(u, a.sub(0.012), now)).cross(skin(u.add(0.03), a, now).sub(skin(u.sub(0.03), a, now))).normalize());
  const on: Node = varying(vec2(u.mul(wide), along(a))), back: Node = on.y.sub(STEEP).div(LONG).clamp(), roll: Node = now.mul(mix(1, -0.35, back.smoothstep(0, 0.1)));
  const large: Node = surfaceNoise(vec2(on.x.mul(0.26), on.y.mul(0.085).add(roll.mul(0.45)))).toConst(), small: Node = surfaceNoise(vec2(on.x.mul(0.86).add(0.2), on.y.mul(0.22).add(roll.mul(1.25)))).toConst();
  // Wet and heavy. It is white only where it tears: along the lip, where the foot ploughs the bed, and in long rags that are left behind on the back.
  const lip: Node = on.y.sub(STEEP * 0.97).div(0.95).pow(2).negate().exp(), up: Node = on.y.div(STEEP), wall: Node = climbs(on.x), side: Node = nears(wall);
  // Aerated water spills down in sheets of bubbles while darker pockets of silt well up through them.
  const front: Node = back.smoothstep(0.02, 0.18).oneMinus(), foot: Node = up.smoothstep(0.18, 0.65).oneMinus();
  const fold: Node = vec2(on.x.mul(1.67), on.y.mul(0.68)).add(large.rg.sub(0.5).mul(0.68)).toConst();
  const churn: Node = surfaceNoise(fold.mul(0.32).add(vec2(0, now.mul(0.83)))).toConst();
  const grain: Node = surfaceNoise(fold.mul(1.24).add(vec2(now.mul(0.27), now.mul(1.96)))).toConst();
  const bubbles: Node = grain.b.mul(0.22).add(churn.g.mul(0.36)).add(small.r.mul(0.42)).toConst();
  const froth: Node = bubbles.add(large.g.sub(0.5).mul(0.18)).add(foot.mul(0.08)).add(lip.mul(0.105)).add(side.mul(0.05)).smoothstep(0.565, 0.73);
  // Only the advancing face carries silt. The long streaks on the reverse run down into the black river.
  const clear: Node = back.smoothstep(0, 0.125).toConst();
  const trail: Node = small.r.mul(0.57).add(large.g.mul(0.23)).add(grain.b.mul(0.2)).add(lip.mul(0.11)).smoothstep(0.55, 0.715);
  const foam: Node = mix(froth, trail.mul(back.mul(-0.32).add(0.84)), clear).toConst();
  const silt: Node = mix(vec3(0.048, 0.031, 0.018), vec3(0.128, 0.085, 0.049), large.r.smoothstep(0.25, 0.75));
  const milk: Node = mix(vec3(0.36, 0.28, 0.195), vec3(0.7, 0.62, 0.5), grain.g.smoothstep(0.26, 0.68));
  const river: Node = mix(vec3(0.013, 0.017, 0.021), vec3(0.34, 0.265, 0.185), foam);
  m.colorNode = mix(mix(silt, milk, foam), river, clear);
  // A wet edge picks up the sky, but even the light scattered by the bubbles has travelled through silt.
  const muddyLight: Node = mix(vec3(0.028, 0.02, 0.012), vec3(0.17, 0.138, 0.1), foam).mul(front.mul(0.72).add(lip.mul(0.45)));
  const light: Node = mix(muddyLight, COLD.mul(foam).mul(0.7), clear);
  m.emissiveNode = light.div(frame.exposure).mul(0.56).add(environment.flash.rgb.mul(environment.flash.w).mul(light).mul(2.45));
  // The lens reaches the surface during the sweep. Keep a broad wet highlight there, with no repeated pinstripes.
  const detail = tsl.positionView.z.negate().smoothstep(1.3, 5.5);
  m.roughnessNode = mix(mix(0.32, foam.mul(0.34).add(0.225), detail), foam.mul(0.29).add(0.116), clear);
  m.normalNode = transformNormalToView(lean.normalize().add(vec3(small.g.sub(0.5).mul(0.5).add(grain.r.sub(0.5).mul(front).mul(0.73)).add(churn.b.sub(0.5).mul(front).mul(0.79)), small.b.sub(0.5).mul(0.25).add(churn.g.sub(0.5).mul(foot).mul(0.83)), large.g.sub(0.5).mul(0.45)).mul(detail))).normalize();
  body = new T.Mesh(g, m); body.name = 'Flood'; body.frustumCulled = false; body.receiveShadow = true;
  return body;
}

/** Quads that turn to the lens, each with four numbers of its own. */
function cloud(count: number) {
  const g = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(1, 1), own = new Float32Array(count * 4);
  g.setIndex(quad.index); g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  // The golden ratio and its relatives: evenly spread, and never two alike.
  for (let i = 0; i < count; i++) own.set([(i + 0.5) / count, (i * 0.61803) % 1, (i * 0.7548776) % 1, (i * 0.5698402) % 1], i * 4);
  g.setAttribute('own', new T.InstancedBufferAttribute(own, 4)); g.instanceCount = count;
  return g;
}
const chance = (a: Node, k: number): Node => fract(sin(a.mul(12.9898).add(k * 7.233)).mul(43758.5453));
interface Puff { /** In metres in the frame of the thing. */ at: Node; size: Node; /** How much taller than wide. */ tall?: Node; alpha: Node; tone: Node; seed: Node }
function spray(name: string, count: number, puff: (own: Node) => Puff, scaled: boolean) {
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), own: Node = attribute('own', 'vec4'), { at, size, tall = float(1), alpha, tone, seed } = puff(own);
  m.name = name; m.lights = false; m.fog = false; m.userData.lean = { skip: true };
  const middle: Node = modelWorldMatrix.mul(vec4(scaled ? at.div(wide) : at, 1)).xyz.toVar(), turn: Node = seed.mul(6.283), q: Node = attribute('position', 'vec3');
  const X: Node = q.x.mul(turn.cos()).sub(q.y.mul(turn.sin())), Y: Node = q.x.mul(turn.sin()).add(q.y.mul(turn.cos()));
  // Nothing goes into the bed: a sheet cut off by the ground is a sheet.
  const place: Node = middle.add(cameraWorldMatrix.element(0).xyz.mul(X.mul(size))).add(cameraWorldMatrix.element(1).xyz.mul(Y.mul(size).mul(tall)));
  m.positionNode = modelWorldMatrixInverse.mul(vec4(place, 1)).xyz;
  // Nothing becomes a wall in front of the lens.
  const look: Node = varying(vec3(alpha.mul(smoothstep(2.2, 7, cameraPosition.distance(middle).sub(size.mul(0.5)))), tone, seed)), p: Node = uv();
  const big: Node = surfaceNoise(p.mul(0.21).add(vec2(look.z, look.z.mul(1.7)))), fine: Node = surfaceNoise(p.mul(0.55).add(vec2(look.z.mul(2.3), environment.time.mul(0.05))));
  const round: Node = p.sub(0.5).length().mul(2), torn: Node = smoothstep(1, 0.25, round.add(big.r.sub(0.5).mul(1.5)).add(fine.g.sub(0.5).mul(1.3)));
  // Water is not smoke: thrown about in a cloud of drops, the light of a fire loses most of its colour, and what is left of the evening keeps the cloud cold.
  const warm: Node = particleLight(mix(vec3(0.24, 0.26, 0.28), vec3(0.74, 0.81, 0.88), look.y).mul(fine.g.mul(0.5).add(0.78)), { thickness: 0.5 }).toConst(), lit: Node = mix(warm, vec3(0.8, 0.96, 1.12).mul(warm.dot(vec3(0.3, 0.59, 0.11))), scaled ? 0.72 : 0.2).mul(scaled ? 1 : 0.8).add((scaled ? COLD : vec3(0.1, 0.1, 0.095)).mul(look.y.mul(0.28).add(0.08)));
  // Drops let light through: with the lightning behind it a cloud of them is the brightest thing there is.
  m.colorNode = lit.add(environment.flash.rgb.mul(environment.flash.w).mul(frame.exposure).mul(look.y.mul(0.8)));
  m.opacityNode = torn.mul(look.x).mul(softEdge(0.35));
  if (scaled) {
    // The loose edge of the garage pall (combat/haze.ts), carried by the water instead of hanging in the air.
    const square = p.sub(0.5).mul(2), core = float(1).sub(square.dot(square));
    const grit = surfaceNoise(p.mul(1.78).add(vec2(look.z, environment.time.mul(0.54)))).b;
    const density = big.r.mul(1.25).add(fine.g.mul(0.6)).add(grit.mul(0.3)).sub(1.03);
    const toe = look.y.lessThan(0.4);
    const spatter = grit.add(fine.g.mul(0.43)).smoothstep(0.57, 0.84);
    const solid = core.mul(1.05).add(density.mul(1.75)).smoothstep(0, 0.94).mul(toe.select(spatter, 1)).toConst();
    const sun = solid.mul(0.5).oneMinus().mul(0.7).add(big.g.mul(0.4));
    const wet = greyer(smokeLight(vec3(0.86, 0.81, 0.73), sun), 0.64).mul(vec3(...EARTH));
    const tint = mix(vec3(0.3, 0.255, 0.2), vec3(0.88, 0.83, 0.72), look.y);
    m.colorNode = wet.add(tint.mul(0.16)).mul(toe.select(vec3(0.56, 0.52, 0.46), vec3(1))).add(environment.flash.rgb.mul(environment.flash.w).mul(frame.exposure).mul(tint).mul(0.72));
    m.opacityNode = solid.mul(round.smoothstep(0.58, 1).oneMinus()).mul(look.x).mul(softEdge(0.5));
  }
  const mesh = new T.Mesh(cloud(count), m); mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = 21;
  return mesh;
}
/** For the small renderer: a few of the upright pictures it knows, which move by themselves. */
function few(kind: 'spume' | 'silt', places: readonly (readonly [x: number, y: number, z: number, size: number])[]) {
  const g = new T.Group();
  for (const [x, y, z, size] of places) { const s = sprite(kind); s.position.set(x, y, z); s.scale.setScalar(size); g.add(s); }
  return g;
}

let mist: T.Object3D | undefined;
/** What the wave throws up: mist torn off the lip, white water that bursts out at the foot, and drops that fly ahead of it. */
export function crest(): T.Object3D {
  if (mist) return mist;
  if (low) return (mist = few('spume', [-0.65, -0.42, -0.2, 0, 0.19, 0.39, 0.58].flatMap((x, i) => [[x, 0.36 + 0.03 * (i % 2), 0.05, 0.24], [x + 0.1, 0.1, -0.38, 0.31]] as const)));
  return (mist = spray('flood spray', 330, (own) => {
    // Allocate the foot evenly along the channel. A puff starts in front of its own tongue, never inside the roller.
    const foot = own.x.lessThan(0.27), drop = own.x.greaterThan(0.56), life = foot.select(0.47, drop.select(0.87, 1.06));
    const clock = environment.time.div(life).add(own.y), age = fract(clock), turn = floor(clock).add(own.z.mul(19));
    const a = chance(turn, 1), b = chance(turn, 2), c = chance(turn, 3), t = age.mul(life);
    const x = own.w.mul(2).sub(1).mul(wide.sub(SPILLS - 0.35)).add(a.sub(0.5).mul(0.45));
    const toe = tongues(x, environment.time), high = crown(x).mul(HIGH);
    const low = vec3(x, b.mul(0.56).add(0.11).add(t.mul(3.4)).sub(t.mul(t).mul(4.9)), toe.negate().add(b.mul(0.61)).sub(t.mul(c.mul(1.2))));
    const thrown = vec3(x, high.mul(0.77).add(t.mul(b.mul(3.2).add(1.25))).sub(t.mul(t).mul(4.9)), float(-1).sub(t.mul(c.mul(4.4).add(2.6))));
    const veil = vec3(x, high.sub(b.mul(0.72)).add(t.mul(c.mul(1.2).add(0.75))).sub(t.mul(t).mul(0.52)), t.mul(2.8).sub(1.25));
    const at = foot.select(low, drop.select(thrown, veil));
    const size = foot.select(age.mul(0.74).add(c.mul(0.5)).add(0.59), drop.select(b.mul(0.055).add(0.044), age.mul(1.25).add(0.91)));
    const fade = age.smoothstep(0, 0.13).mul(age.smoothstep(0.34, 1).oneMinus());
    return { at, size, tall: drop.select(2.2, 1), alpha: fade.mul(foot.select(0.63, drop.select(0.98, 0.29))), tone: foot.select(b.mul(0.32).add(0.05), 1), seed: a };
  }, true));
}

const TUBE = 0.62;
/** Way of a jet out of a hole: straight and hard at first, then it falls. In metres, for a hole as wide as a hand. */
const flies = (t: Node): Node => vec3(0, t.mul(0.55).sub(t.mul(t).mul(1.75)), t.mul(4.6));
/** Metres from the hole down to where it lands, and how much faster than on that way it goes so that it falls like water, whatever its size. Both by gushes(). */
const ofJet = (name: 'deep' | 'pace', or: number): Node => tsl.uniform(or).onObjectUpdate(({ object }: { object: T.Object3D }) => (object.userData[name] as number | undefined) ?? or);
/** Where on its way a jet of this size has fallen so far. */
const landsAfter = (deep: number, size: number) => Math.min(2.4, (0.55 + Math.sqrt(0.3025 + (7 * Math.max(0.05, deep)) / size)) / 3.5);
/** `most`: how large it gets. The speed must not follow a size that changes, or the whole jet jumps. */
export function gushes(g: T.Object3D, at: readonly number[], yaw: number, size: number, most: number, ground: (x: number, z: number, y: number) => number) {
  const kept = g.userData as { deep?: number; from?: string }, from = `${at[0].toFixed(1)} ${at[1].toFixed(1)} ${at[2].toFixed(1)}`;
  if (kept.from !== from) {
    kept.from = from;
    let deep = 1;
    // Where it lands is lower or higher than right under the hole, and that moves where it lands.
    for (let n = 0; n < 3; n++) { const far = 4.6 * most * landsAfter(deep, most); deep = Math.max(0.1, Math.min(3, at[1] - ground(at[0] + Math.sin(yaw) * far, at[2] + Math.cos(yaw) * far, at[1]))); }
    kept.deep = deep;
  }
  for (const part of g.children) { part.userData.deep = kept.deep; part.userData.pace = Math.sqrt(9.8 / (3.5 * most)); }
}
let core: T.BufferGeometry | undefined, coreLook: T.MeshStandardNodeMaterial | undefined, jetGeometry: T.Mesh | undefined;
/** Water under pressure out of a hole: a rope that frays, drops beside it that fall as fast, and spray only where it lands. */
export function gush(): T.Object3D {
  const g = new T.Group(), deep = ofJet('deep', 1), pace = ofJet('pace', 1.7);
  const last: Node = deep.div(wide).mul(7).add(0.3025).sqrt().add(0.55).div(3.5).min(2.4);
  if (!core) {
    const round = 10, rows = 26, at: number[] = [], still: number[] = [], tint: number[] = [], index: number[] = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= round; i++) {
      const t = (j / rows) * TUBE, w = (i / round) * 2 * PI, r = 0.13 + 0.17 * (t / TUBE);
      at.push(j / rows, w, 0); still.push(Math.cos(w) * r, 0.55 * t - 1.75 * t * t + Math.sin(w) * r, 4.6 * t); const pale = 0.62 + 0.14 * Math.sin(i * 5 + j * 1.3); tint.push(pale, pale * 0.96, pale * 0.88);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < round; i++) { const a = j * (round + 1) + i, c = a + round + 1; index.push(a, a + 1, c, a + 1, c + 1, c); }
    core = new T.BufferGeometry(); core.setIndex(index); core.setAttribute('position', new T.Float32BufferAttribute(still, 3)); core.setAttribute('at', new T.Float32BufferAttribute(at, 3)); core.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); core.computeVertexNormals();
    const m = (coreLook = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, alphaTest: 0.5 })), P: Node = attribute('at', 'vec3'), u: Node = P.x, w: Node = P.y, now: Node = environment.time; m.name = 'gush';
    const rope = (time: Node): Node => {
      const t: Node = u.mul(last), n: Node = surfaceNoise(vec2(w.mul(0.159 * 0.5), t.sub(time.mul(pace)).mul(0.55))).level(0);
      const r: Node = u.mul(0.05).add(0.08).mul(n.r.sub(0.5).mul(1.9).add(n.g.sub(0.5).mul(2.2)).mul(u.mul(0.8).add(0.5)).add(1).max(0.25)).mul(u.smoothstep(0.86, 1).mul(0.6).oneMinus());
      return flies(t).add(vec3(w.cos().mul(r), w.sin().mul(r), 0));
    };
    m.positionNode = moving(rope(now), rope(environment.timePrevious));
    // River water is dark. Only where it tears is it white, and it tears more the further it has come.
    const on: Node = varying(vec3(w.mul(0.159), u.mul(last), u)), streak: Node = surfaceNoise(vec2(on.x.mul(3), on.y.mul(0.8).sub(now.mul(pace).mul(0.8)))).g;
    m.colorNode = mix(mix(vec3(0.05, 0.055, 0.052), vec3(0.2, 0.215, 0.215), wide.smoothstep(0.35, 0.8)), vec3(0.46, 0.49, 0.5), streak.add(on.z.mul(0.2)).smoothstep(0.4, 0.74));
    // From a third of the way on it comes apart into threads and drops. Whole to the end it was a rope.
    m.opacityNode = surfaceNoise(vec2(on.x.mul(2).add(0.37), on.y.mul(0.9).sub(now.mul(pace).mul(0.9)))).r.add(on.z.smoothstep(mix(float(0.2), float(-0.25), wide.smoothstep(0.35, 0.8)), 0.95).oneMinus().mul(0.6)); m.roughnessNode = mix(float(0.22), float(0.6), streak);
  }
  const rope = new T.Mesh(core, coreLook); rope.frustumCulled = false; rope.receiveShadow = true; g.add(rope);
  if (low) { g.add(few('spume', [[0, -0.9, 4.5, 1.3], [0.3, -0.7, 3.8, 0.9]])); return g; }
  jetGeometry ??= spray('gush spray', 130, (own) => {
    // All sizes here are metres in the world. They were as large on a jet of thirty centimetres as on one of three metres, and that was a bank of smoke.
    const lands: Node = own.x.greaterThan(0.45), big: Node = wide.clamp(0.3, 1.4), life: Node = lands.select(big.mul(0.22).add(0.26), last.div(pace)), clock: Node = environment.time.div(life).add(own.y), age: Node = fract(clock), turn: Node = floor(clock).add(own.z.mul(23)), a = chance(turn, 1), b = chance(turn, 2), c = chance(turn, 3), t: Node = age.mul(life);
    const along: Node = flies(age.mul(last)).add(vec3(a.sub(0.5), b.sub(0.62), 0).mul(age.mul(0.34).add(0.1)));
    const burst: Node = flies(last).add(vec3(a.sub(0.5).mul(t.mul(4.2).add(0.2)).mul(big), t.mul(b.mul(1.5).add(0.7)).mul(big.add(0.5)).sub(t.mul(t).mul(4.9)).add(0.03), c.mul(2.8).sub(0.8).mul(t).mul(big)).div(wide));
    return { at: lands.select(burst, along), size: lands.select(age.mul(0.24).add(0.07).mul(big.add(0.25)), b.mul(0.035).add(0.025).mul(big.add(0.7))), tall: lands.select(1, 2.6), alpha: age.mul(12).clamp().mul(lands.select(age.oneMinus().mul(0.42), 0.6)), tone: lands.select(b.mul(0.3).add(0.25), 0.45), seed: a };
  }, false);
  g.add(jetGeometry.clone());
  return g;
}
