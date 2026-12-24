import * as T from 'three/webgpu';
import { nits, particleLight, surfaceNoise } from '../render/api.ts';
import { tsl } from '../render/tsl.ts';

// Fire, steam and spray as upright pictures that turn towards the camera. One quad each, all of a kind share a material.
// The object's scale is the height in metres. Its rotation is not used.
const { Fn, cameraPosition, float, mix, modelWorldMatrix, mx_noise_float: noise, positionLocal, time, uv, vec3, vec4 } = tsl;
const quad = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
const middle = new T.PlaneGeometry(1, 1);
const made: Partial<Record<Kind, T.MeshBasicNodeMaterial>> = {};
export type Kind = 'torchFire' | 'steam' | 'fume' | 'spume' | 'silt';

function material(kind: Kind) {
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
  m.forceSinglePass = true; m.userData.lean = { kind: kind === 'torchFire' ? 'flame' : 'steam' };
  const at = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz, to = cameraPosition.sub(at), side = vec3(to.z, 0, to.x.negate()).normalize();
  // Every one of them burns in its own time.
  const own = at.x.mul(3.7).add(at.z.mul(2.3)).add(positionLocal.z), x = uv().x.sub(0.5).mul(2), y = uv().y;
  if (kind === 'torchFire') {
    m.blending = T.AdditiveBlending;
    m.positionNode = side.mul(positionLocal.x.mul(0.62)).add(vec3(0, positionLocal.y, 0));
    const body = Fn(() => {
      const slow = noise(vec3(x.mul(1.1), y.mul(1.5).sub(time.mul(1.9)), own)), fast = noise(vec3(x.mul(2.6), y.mul(3.2).sub(time.mul(3.6)), own.add(9)));
      const bent = x.add(slow.mul(0.44).add(fast.mul(0.26)).mul(y.pow(0.8)));
      const wide = float(1).sub(y).max(0).pow(0.72).mul(y.mul(7).clamp()).mul(0.62).add(fast.mul(0.16).mul(y));
      return wide.sub(bent.abs()).smoothstep(0, 0.34);
    })();
    const hot = body.mul(float(1).sub(y.mul(0.82)));
    m.colorNode = nits(mix(vec3(1, 0.17, 0.025), vec3(1, 0.62, 0.2), hot.smoothstep(0.1, 0.85)), body.mul(2300).mul(hot.mul(0.9).add(0.35)));
    m.opacityNode = body;
  } else {
    const steam = kind === 'steam' || kind === 'fume';
    m.positionNode = side.mul(positionLocal.x).add(vec3(0, positionLocal.y, 0));
    const cloud = Fn(() => {
      const drift = time.mul(steam ? 0.5 : 2.4), a = noise(vec3(x.mul(1.7), y.mul(2.8).sub(drift), own)), b = noise(vec3(x.mul(4.6), y.mul(7).sub(drift.mul(1.7)), own.add(4)));
      const round = float(1).sub(x.mul(x).add(y.sub(0.5).mul(2).pow(2)).sqrt()).max(0);
      return round.mul(steam ? 1.5 : 1.15).add(a.mul(steam ? 0.6 : 0.75)).add(b.mul(steam ? 0.2 : 0.95)).smoothstep(steam ? 0.12 : 0.42, steam ? 1.1 : 0.78);
    })();
    m.colorNode = nits(kind === 'fume' ? vec3(0.62, 0.5, 0.06) : steam ? vec3(0.62, 0.58, 0.54) : kind === 'silt' ? mix(vec3(0.16, 0.11, 0.07), vec3(0.46, 0.36, 0.26), cloud.mul(y)) : mix(vec3(0.3, 0.24, 0.18), vec3(0.74, 0.68, 0.6), cloud), 4);
    m.opacityNode = cloud.mul(steam ? 0.5 : 0.5);
  }
  return m;
}
let water: T.Mesh | undefined;
/**
 * The head of a flood, across a channel. Scale is half its width, the front runs towards -z, the origin lies on the bed.
 * A steep face that leans over a little, then a long back that comes down to the level of the water behind it.
 */
export function bore() {
  if (!water) {
    const { attribute, normalFlat, transformNormalToView } = tsl, across = 110, along = 90, place: number[] = [], index: number[] = [];
    for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) place.push((i / across) * 2 - 1, 0, j / along);
    for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) { const a = j * (across + 1) + i, b = a + across + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T.BufferGeometry(); g.setIndex(index); g.setAttribute('position', new T.Float32BufferAttribute(place, 3)); g.setAttribute('at', new T.Float32BufferAttribute(place, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(place.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new T.MeshStandardNodeMaterial({ side: T.DoubleSide }), at = attribute('at', 'vec3'), u = at.x, q = at.z, face = q.div(0.34).clamp(), back = q.sub(0.34).div(0.66).clamp();
    const lumps = noise(vec3(u.mul(3.4), q.mul(7).add(time.mul(2.3)), time.mul(0.9))), chop = noise(vec3(u.mul(10), q.mul(19).add(time.mul(4.8)), time.mul(1.9))), fine = noise(vec3(u.mul(24), q.mul(41).add(time.mul(8)), time.mul(3)));
    const crest = face.smoothstep(0.25, 1).mul(float(1).sub(back.smoothstep(0, 0.42))), bank = float(1).sub(u.abs().pow(6).mul(0.42));
    const high = face.pow(0.55).mul(0.37).sub(back.smoothstep(0, 0.5).mul(0.175)).mul(bank).add(lumps.mul(0.07).mul(crest.add(0.12))).add(chop.mul(0.045).mul(crest.add(0.3))).add(fine.mul(0.02).mul(crest.add(0.35)));
    // The middle of a river is faster than its edges, and the lip hangs over the foot.
    const run = q.mul(1.9).sub(face.mul(0.62)).add(u.mul(u).mul(0.34)).add(lumps.mul(0.13)).add(chop.mul(0.05)).add(face.mul(float(1).sub(face)).mul(0.4));
    m.positionNode = vec3(u.mul(1.02).add(chop.mul(0.02)), high, run);
    // Foam is torn into threads down the face, and lies in nets on the back.
    const threads = noise(vec3(u.mul(26), q.mul(7).add(time.mul(2.6)), time.mul(1.1))), nets = noise(vec3(u.mul(12), q.mul(22).add(time.mul(3.4)), time.mul(0.8))), grain = noise(vec3(u.mul(55), q.mul(70).add(time.mul(9)), time.mul(3)));
    const foam = mix(threads, nets, face.smoothstep(0.7, 1)).mul(0.95).add(grain.mul(0.4)).add(crest.mul(0.62)).add(float(1).sub(face).pow(3).mul(0.55)).smoothstep(0.34, 0.92);
    m.colorNode = mix(mix(vec3(0.05, 0.031, 0.016), vec3(0.135, 0.088, 0.048), chop.add(0.5).clamp()), vec3(0.5, 0.42, 0.32), foam.mul(0.86));
    m.roughnessNode = float(0.42).add(foam.mul(0.45));
    // The large form is smooth, or every facet would hold its own piece of sky.
    const form = transformNormalToView(vec3(chop.mul(0.7), float(0.35).add(back.mul(1.2)), float(1).sub(back.mul(1.7).clamp()).negate())).normalize();
    m.normalNode = mix(form, normalFlat, 0.5).normalize();
    water = new T.Mesh(g, m); water.frustumCulled = false; water.receiveShadow = true;
  }
  return water;
}
export function sprite(kind: Kind) {
  const mesh = new T.Mesh(kind === 'torchFire' ? quad : middle, (made[kind] ??= material(kind)));
  mesh.renderOrder = kind === 'torchFire' ? 22 : 21;
  return mesh;
}
const flat: Partial<Record<'springBoil' | 'bubbles' | 'lakeSeam', T.Mesh>> = {};
/** Light from below, through a tear in the lake: a thin ragged line that glows into the water on both sides. 5 m long at scale 1. */
export function lakeSeam() {
  if (!flat.lakeSeam) {
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }), { positionWorld, smoothstep } = tsl, p = positionWorld.xz;
    m.forceSinglePass = true; m.name = 'Seam in the lake'; m.blending = T.AdditiveBlending;
    const shape = Fn(() => {
      const x = uv().x.sub(0.5).mul(2), y = uv().y, wide = surfaceNoise(p.mul(0.11)).r.sub(0.5).mul(0.9), fine = surfaceNoise(p.mul(0.63).add(time.mul(0.006))).g.sub(0.5);
      const d = x.sub(wide).add(fine.mul(0.22)).abs(), ends = smoothstep(0, 0.22, y).mul(smoothstep(1, 0.78, y)).mul(smoothstep(1, 0.6, x.abs()));
      return smoothstep(0.07, 0, d.add(fine.abs().mul(0.12))).add(d.mul(-5.5).exp().mul(0.16)).mul(ends);
    })();
    m.colorNode = nits(vec3(0.42, 0.78, 1), shape.mul(520)); m.opacityNode = float(1);
    flat.lakeSeam = new T.Mesh(new T.PlaneGeometry(2.6, 5.4).rotateX(-Math.PI / 2), m); flat.lakeSeam.renderOrder = 3;
  }
  return flat.lakeSeam.clone();
}
/**
 * Foam that lies on water. `springBoil`: water wells up, stays smooth in the middle and pushes a torn ring of foam outwards. `bubbles`: a loose
 * patch of small ones that burst. Both are about 2.5 m long at scale 1, with the origin near one end, and look best a finger above the surface.
 */
export function foam(kind: 'springBoil' | 'bubbles') {
  if (!flat[kind]) {
    const boil = kind === 'springBoil', m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }), { positionWorld, smoothstep, vec2 } = tsl;
    m.forceSinglePass = true; m.name = 'Foam on water';
    const at = uv().sub(0.5).mul(2), own = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xz.mul(0.31), r = at.length(), p = positionWorld.xz;
    const shape = Fn(() => {
      // Two layers take turns, so the foam drifts outwards for ever and never jumps.
      const layer = (shift: number) => { const k = time.mul(boil ? 0.45 : 0.16).add(shift).fract(), q = at.mul(float(1).sub(k.mul(boil ? 0.55 : 0.12))).mul(0.42).add(own).add(shift * 3.1), a = surfaceNoise(q.mul(1.3)).g, b = surfaceNoise(vec2(q.y, q.x).mul(1.9)).b, fine = surfaceNoise(q.mul(5.2)).b; const lace = float(1).sub(a.sub(b).abs().mul(5)).clamp(); return lace.mul(0.62).add(fine.mul(0.55)).mul(float(1).sub(k.mul(2).sub(1).abs())); };
      const lace = layer(0).add(layer(0.5)), torn = surfaceNoise(p.mul(0.21)).r.sub(0.5).mul(0.55), edge = r.add(torn);
      const where = boil ? smoothstep(0.12, 0.6, edge).mul(smoothstep(0.98, 0.62, edge)) : smoothstep(0.85, 0.1, edge).mul(0.8);
      return smoothstep(boil ? 0.5 : 0.62, boil ? 0.86 : 0.92, lace.mul(0.72).add(where.mul(0.5))).mul(where).mul(smoothstep(1, 0.85, r));
    })();
    m.colorNode = particleLight(vec3(0.62, 0.68, 0.66), { thickness: 0.9 }); m.opacityNode = shape.mul(boil ? 0.72 : 0.55);
    const g = new T.PlaneGeometry(boil ? 2.7 : 1.1, boil ? 3.1 : 2.6).rotateX(-Math.PI / 2).translate(0, 0, boil ? 0.9 : 1.05);
    flat[kind] = new T.Mesh(g, m); flat[kind]!.renderOrder = 3;
  }
  return flat[kind]!.clone();
}
