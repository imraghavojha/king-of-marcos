import * as T from 'three/webgpu';
import { Layer, nits, particleLight, softEdge, surfaceNoise } from '../render/api.ts';
import { tsl } from '../render/tsl.ts';

// Fire, steam and spray as upright pictures that turn towards the camera. One quad each, all of a kind share a material.
// The object's scale is the height in metres. Its rotation is not used.
const { Fn, cameraPosition, float, mix, modelWorldMatrix, mx_noise_float: noise, positionGeometry, positionLocal, time, uv, vec2, vec3, vec4 } = tsl;
const quad = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
const middle = new T.PlaneGeometry(1, 1);
// Low shares a program for mist and spray. Keep spray in its own interval like the wick below.
const spray = middle.clone(); { const at = spray.attributes.uv; for (let i = 0; i < 4; i++) at.setX(i, at.getX(i) + 2); }
// The flame of a wick, 19 cm high round its origin. Its picture coordinates begin at 2: by that src/client/lean knows it from a torch, whose shader it shares.
const wick = new T.PlaneGeometry(0.19, 0.19); { const at = wick.attributes.uv; for (let i = 0; i < 4; i++) at.setX(i, at.getX(i) + 2); }
const made: Partial<Record<Kind, T.MeshBasicNodeMaterial>> = {};
export type Kind = 'torchFire' | 'flame' | 'steam' | 'fume' | 'spume' | 'silt';

function material(kind: Kind) {
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
  m.forceSinglePass = true; m.userData.lean = { kind: kind === 'torchFire' || kind === 'flame' ? 'flame' : 'steam' };
  const at = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz, to = cameraPosition.sub(at), side = vec3(to.z, 0, to.x.negate()).normalize();
  // Every one of them burns in its own time.
  const own = at.x.mul(3.7).add(at.z.mul(2.3)).add(positionLocal.z), x = uv().x.sub(0.5).mul(2), y = uv().y;
  if (kind === 'spume') {
    m.lights = false;
    m.positionNode = side.mul(positionLocal.x).add(vec3(0, positionLocal.y, 0));
    // A thin fan of backlit drops. Air between the drops still shows the horse and the water.
    const u = uv().x.sub(2.5).mul(2), v = y.sub(0.5).mul(2);
    const seed = at.x.mul(0.07).add(at.z.mul(0.13)), drift = y.sub(time.mul(1.4));
    const curl = surfaceNoise(vec2(u.mul(0.28).add(seed), drift.mul(0.25))).toConst();
    const fleck = surfaceNoise(vec2(u.mul(0.62).add(curl.r.mul(0.13)), drift.mul(0.76).sub(seed))).toConst();
    const rim = float(1).sub(u.mul(u)).sub(v.mul(v)).clamp().toConst();
    const drops = fleck.b.add(fleck.g.mul(0.51)).add(curl.g.mul(0.64)).add(rim.mul(0.32));
    const white = particleLight(vec3(0.84, 0.93, 1), { thickness: 0.12 }).toConst();
    const shine = white.dot(vec3(0.3, 0.59, 0.11)).mul(1.5).clamp(0.42, 2.5);
    m.colorNode = mix(vec3(0.84, 0.94, 1).mul(shine), white.min(3), 0.22).mul(fleck.g.add(0.68));
    m.opacityNode = drops.smoothstep(1.12, 1.6).mul(rim.smoothstep(0, 0.56)).mul(0.74).mul(softEdge(0.28));
  } else if (kind === 'flame') {
    // Calm: a drop that stands on its wick, blue and thin at the foot, nearly white in the middle. Only its tip wanders.
    m.blending = T.AdditiveBlending; m.positionNode = side.mul(positionLocal.x.mul(0.62)).add(vec3(0, positionLocal.y, 0));
    const u = uv().x.sub(2.5).mul(2), body = Fn(() => {
      const bent = u.add(noise(vec3(time.mul(0.9), y.mul(0.8).sub(time.mul(1.3)), own)).mul(0.3).mul(y.mul(y))), tall = noise(vec3(time.mul(2.2), own, 3)).mul(0.12).add(0.92), up = y.div(tall).clamp();
      return up.pow(0.6).mul(float(1).sub(up).pow(1.15)).mul(1.08).sub(bent.abs()).smoothstep(0, 0.17);
    })();
    const foot = y.smoothstep(0.04, 0.34);
    m.colorNode = nits(mix(vec3(0.16, 0.3, 1), mix(vec3(1, 0.36, 0.07), vec3(1, 0.7, 0.33), body.smoothstep(0.25, 1)), foot), mix(float(130), body.mul(2100).add(500), foot));
    m.opacityNode = body;
  } else if (kind === 'torchFire') {
    // One draw even for a distant burning shelf. A wide fire gains tongues across its base
    // instead of growing a single candle. Use the same moving surface as the fires in the bowl.
    m.blending = T.AdditiveBlending; m.lights = false;
    const metres = modelWorldMatrix.element(1).xyz.length(), broad = metres.smoothstep(0.45, 1.6);
    const width = broad.mul(0.58).add(0.62);
    m.positionNode = side.mul(positionLocal.x.mul(width)).add(vec3(0, positionLocal.y, 0));
    const seed = own.fract(), span = metres.mul(width).clamp(0.38, 4);
    const drift = time.mul(0.83).add(seed.mul(9)), across = x.mul(span);
    const curl = surfaceNoise(vec2(across.mul(0.18).add(seed), y.mul(0.24).sub(drift.mul(0.35)))).toConst();
    const bent = x.add(curl.g.sub(0.5).mul(0.54).mul(y));
    const tongues = surfaceNoise(vec2(bent.mul(span).mul(0.39).sub(seed), y.mul(0.39).sub(drift.mul(0.62)))).toConst();
    const ragged = curl.g.sub(0.5).mul(0.94).add(tongues.g.sub(0.5).mul(1.3)).add(tongues.b.sub(0.5).mul(0.37));
    const fuel = float(0.86).sub(bent.abs().mul(mix(1.42, 0.94, broad))).sub(y.mul(1.25))
      .add(ragged.mul(y.mul(0.82).add(broad.mul(0.42)).add(0.26))).toConst();
    const rim = x.abs().smoothstep(1, 0.72).mul(y.smoothstep(1, 0.76)).mul(y.smoothstep(0, 0.07));
    // The bright part reaches up to half the height. It ended inside the basket, and what stood over the rim was a tuft of dark red.
    const core = fuel.smoothstep(0, 0.62).mul(y.mul(-0.45).add(1));
    m.colorNode = mix(vec3(1.1, 0.27, 0.025), vec3(4.8, 2.3, 0.42), core.mul(core));
    m.opacityNode = fuel.smoothstep(-0.08, 0.24).mul(rim);
  } else {
    const steam = kind === 'steam' || kind === 'fume';
    m.positionNode = side.mul(positionLocal.x).add(vec3(0, positionLocal.y, 0));
    const cloud = Fn(() => {
      const drift = time.mul(steam ? 0.5 : 2.4), a = noise(vec3(x.mul(1.7), y.mul(2.8).sub(drift), own)), b = noise(vec3(x.mul(4.6), y.mul(7).sub(drift.mul(1.7)), own.add(4)));
      const round = float(1).sub(x.mul(x).add(y.sub(0.5).mul(2).pow(2)).sqrt()).max(0);
      return round.mul(steam ? 1.5 : 1.15).add(a.mul(steam ? 0.6 : 0.75)).add(b.mul(steam ? 0.2 : 0.95)).smoothstep(steam ? 0.12 : 0.42, steam ? 1.1 : 0.78);
    })();
    // Steam has the light of the place it is in. It shone by itself, and at night a pot had a pale blue cloud over it that one saw across the whole camp.
    m.colorNode = kind === 'steam' ? particleLight(vec3(0.74, 0.72, 0.7), { thickness: 0.35 }) : nits(kind === 'fume' ? vec3(0.62, 0.5, 0.06) : mix(vec3(0.16, 0.11, 0.07), vec3(0.46, 0.36, 0.26), cloud.mul(y)), 4);
    m.opacityNode = cloud.mul(0.5);
  }
  return m;
}
let surge: T.Mesh | undefined, ring: T.Mesh | undefined;
/** Foam as it tears: cells of two sizes with walls of small bubbles, and holes in them. `p`: metres on the water. About 0 to 1.6. */
function lace(p: any) {
  const wide = surfaceNoise(p.mul(vec2(0.11, 0.09))).r.toConst(), bent = p.add(wide.sub(0.5).mul(0.5)).toConst();
  const big = surfaceNoise(bent.mul(vec2(0.2, 0.16))).a.oneMinus().smoothstep(0.28, 0.8), small = surfaceNoise(bent.mul(vec2(0.61, 0.5)).add(vec2(0.3, 0.7))).a.oneMinus().smoothstep(0.25, 0.8), fine = surfaceNoise(p.mul(vec2(0.9, 0.8))).b;
  return big.mul(0.75).add(small.mul(0.5)).add(fine.sub(0.5).mul(0.55)).add(wide.sub(0.5).mul(1.1));
}
/** What the light makes of it: `much` over 0 is foam. Thin foam lets the water through, thick foam is bright, and what is higher than its neighbour catches the light. */
const foamy = (much: any, beside: any) => { const thick = much.smoothstep(0, 1.15); return { alpha: much.smoothstep(0, 0.5).mul(thick.mul(0.5).add(0.45)), tone: thick.mul(0.5).add(0.3).add(much.sub(beside).mul(1.6).clamp(-0.3, 0.35)).clamp() }; };
/**
 * The lake where it runs up a floor: a lip of dark water a hand and a half high with a white edge, and behind it foam that tears open and is dragged along. In metres, 21.8 wide and 4.6 long.
 * Its front runs towards +z and the origin lies on the water under the lip. The height of the object is how fresh it is: 1 rolling, 0 gone. As it ages the holes grow until only threads are left.
 */
export function foamFront() {
  if (!surge) {
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }), x = positionLocal.x, z = positionLocal.z, fresh = tsl.varying(modelWorldMatrix.element(1).xyz.length());
    // It is torn along its front, and every part of it is at another place a moment later.
    const ragged = noise(vec3(x.mul(0.55), time.mul(0.9), 3)).mul(0.62).add(noise(vec3(x.mul(2.3), time.mul(1.7), 9)).mul(0.2)), d = ragged.sub(z).toConst();
    // Steep in front, long behind.
    const lip = d.sub(0.2).div(d.lessThan(0.2).select(0.13, 0.42)).pow(2).negate().exp(), lump = noise(vec3(x.mul(1.9), z.mul(1.5), time.mul(2.2)));
    m.positionNode = vec3(x, lip.mul(lump.mul(0.12).add(0.27)).add(0.03), z);
    const v = tsl.varying(vec3(d, lip, ragged)), back = v.x, p = vec2(positionGeometry.x, positionGeometry.z.sub(v.z).add(time.mul(0.35))), old = fresh.clamp().oneMinus().mul(0.7);
    const left = back.div(3.6).clamp().oneMinus(), more = left.mul(left).mul(1.2).sub(0.86).sub(old), much = lace(p).add(more).toConst(), f = foamy(much, lace(p.add(vec2(0.02, 0.035))).add(more));
    // Where it breaks: the upper edge of the lip and what falls down its face. Below that one looks at the water itself.
    const edge = back.smoothstep(0.04, 0.17).mul(back.smoothstep(0.26, 0.6).oneMinus()).mul(surfaceNoise(p.mul(vec2(0.35, 0.9))).g.smoothstep(0.32, 0.6)).mul(old.oneMinus()), body = back.smoothstep(-0.02, 0.05).mul(back.smoothstep(0.12, 0.75).oneMinus());
    const white = f.alpha.mul(back.smoothstep(0.02, 0.2)).max(edge.mul(0.92)).toConst();
    m.colorNode = mix(vec3(0.016, 0.042, 0.036), mix(vec3(0.11, 0.155, 0.145), vec3(0.42, 0.46, 0.44), f.tone.max(edge)), white);
    m.opacityNode = white.max(body.mul(0.8)).mul(positionGeometry.x.abs().smoothstep(9.6, 10.9).oneMinus()).mul(back.smoothstep(2.9, 4.2).oneMinus()).mul(fresh.smoothstep(0, 0.2)).clamp();
    surge = new T.Mesh(new T.PlaneGeometry(21.8, 5.6, 150, 40).rotateX(-Math.PI / 2).translate(0, 0, -1.9), m); surge.renderOrder = 20; surge.frustumCulled = false;
  }
  // One for each place where it runs: the hall, and the wake on both sides of what passes.
  const mesh = new T.Mesh(surge.geometry, surge.material); mesh.renderOrder = 20; mesh.frustumCulled = false;
  return mesh;
}
/** Where water works at the foot of the bandstand: a torn hem of foam, 0.6 m wide, that swells and sinks. Origin on the water, in the middle of the bandstand. */
export function foamRing(halfX: number, halfZ: number) {
  if (!ring) {
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), p = positionGeometry.xz, out = p.abs().sub(vec2(halfX, halfZ)).max(0).length().toConst();
    const swell = surfaceNoise(p.mul(0.16).add(time.mul(0.03))).r.sub(0.5).mul(0.5).add(time.mul(1.9).add(p.x).sin().mul(0.05)).add(0.5), near = out.div(swell.max(0.15)).clamp().oneMinus(), more = near.mul(near).mul(1.35).sub(0.95), q = p.add(time.mul(0.06));
    const f = foamy(lace(q).add(more).toConst(), lace(q.add(vec2(0.02, 0.035))).add(more));
    m.colorNode = mix(vec3(0.11, 0.155, 0.145), vec3(0.4, 0.44, 0.42), f.tone); m.opacityNode = f.alpha.mul(out.smoothstep(0, 0.03)).mul(near.smoothstep(0, 0.3)).clamp();
    ring = new T.Mesh(new T.PlaneGeometry(2 * halfX + 1.8, 2 * halfZ + 1.8).rotateX(-Math.PI / 2), m); ring.renderOrder = 20;
  }
  return ring;
}
let day: T.Mesh | undefined, walls: T.Mesh | undefined;
export function dayShaft() {
  if (!day) {
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending });
    const { normalView, positionWorld } = tsl, down = uv().y.oneMinus(), slow = noise(positionWorld.mul(vec3(0.9, 0.5, 0.9)).add(vec3(0, time.mul(0.12), time.mul(0.05)))), grain = noise(positionWorld.mul(vec3(5, 2.2, 5)).add(vec3(0, time.mul(0.3), 0)));
    // Its sides are seen edge on: there it has no end that one could point at.
    const soft = normalView.z.abs().smoothstep(0.05, 0.85), much = soft.mul(down.oneMinus().pow(0.7).mul(0.85).add(0.15)).mul(slow.mul(0.45).add(0.75)).mul(grain.mul(0.25).add(1));
    m.colorNode = nits(vec3(0.72, 0.84, 1), much.mul(95)); m.opacityNode = much.clamp();
    day = new T.Mesh(new T.CylinderGeometry(1.45, 2.05, 3.4, 20, 1, true).translate(0, -1.7, 0), m); day.renderOrder = 20;
  }
  return day;
}
let sheet: T.MeshBasicMaterial | undefined;
/**
 * The roof of the ballroom on the renderer's map of roofs, once it moves and is no longer part of the town. Nobody sees it: it writes neither colour nor depth.
 * Without it the weather's fog and the light of the whole sky stand in the room from the moment it breaks. Origin: the room's own. `lid`: the part where the hole will be.
 */
export function roofMap(lid: boolean) {
  const all = new T.Group(); sheet ??= new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  // Some metres too long on all sides: the map follows in steps, and the room does seven metres a second. Before, daylight swept over the ceiling.
  for (const [x0, x1, z0, z1] of lid ? [[-4.8, -1.6, -0.42, 2.9]] : [[-13, -4.8, -11, 9], [-1.6, 13, -11, 9], [-4.8, -1.6, -11, -0.42], [-4.8, -1.6, 2.9, 9]]) {
    const m = new T.Mesh(new T.BoxGeometry(x1 - x0, 0.14, z1 - z0).translate((x0 + x1) / 2, 3.37, (z0 + z1) / 2), sheet);
    m.layers.set(Layer.fixed); m.castShadow = m.receiveShadow = false; all.add(m);
  }
  return all;
}
export function wetWalls() {
  if (!walls) {
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }), { positionWorld } = tsl, y = positionLocal.y;
    const edge = noise(vec3(positionWorld.xz.mul(1.6), time.mul(0.35))).mul(0.16), foam = noise(vec3(positionWorld.xz.mul(9), y.mul(9).add(time.mul(0.6)))).mul(0.06).add(0.05).sub(y).smoothstep(0, 0.05), wet = y.sub(edge).smoothstep(0.2, 0.42).oneMinus().mul(0.55);
    m.colorNode = mix(vec3(0.012, 0.011, 0.009), vec3(0.42, 0.4, 0.35), foam); m.opacityNode = wet.max(foam.mul(0.85));
    walls = new T.Mesh(new T.BoxGeometry(22.1, 0.62, 9.6, 1, 1, 1).translate(0, 0.27, 1.15), m); walls.renderOrder = 19;
    // Only its four sides: floor and lid of the box are left out.
    const g = walls.geometry as T.BoxGeometry, index = Array.from(g.index!.array); g.setIndex([...index.slice(0, 12), ...index.slice(24, 36)]);
  }
  return walls;
}
export function sprite(kind: Kind) {
  const mesh = new T.Mesh(kind === 'torchFire' ? quad : kind === 'flame' ? wick : kind === 'spume' ? spray : middle, (made[kind] ??= material(kind)));
  mesh.renderOrder = kind === 'torchFire' || kind === 'flame' ? 22 : 21;
  return mesh;
}

let wake: T.Mesh | undefined;
/** Chest first, a low bow to either side, then bubbles left on the water for 13 m (1.5 s at the gallop).
 * Across the pool the path runs west. Clip to the water at both ramps, including after the horse gets out. */
export function poolWake() {
  if (!wake) {
    const g = new T.PlaneGeometry(5, 13.5, 24, 44).rotateX(-Math.PI / 2).translate(0, 0, 6.5);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
    m.lights = false; m.forceSinglePass = true;
    const x = positionGeometry.x.abs(), z = positionGeometry.z, age = z.max(0);
    const bank = age.add(0.04).sqrt().mul(0.52).add(0.08), distance = x.sub(bank).abs();
    const rise = distance.smoothstep(0.49, 0).mul(age.smoothstep(3.6, 0)).mul(z.smoothstep(-0.25, 0.32));
    m.positionNode = positionGeometry.add(vec3(0, rise.mul(0.23), 0));
    const p = tsl.positionWorld, water = p.x.smoothstep(-1186, -1187.4).mul(p.x.smoothstep(-1203, -1201.5));
    const cell = surfaceNoise(p.xz.mul(0.51).add(vec2(time.mul(0.1), 0))).toConst();
    const ripple = surfaceNoise(p.xz.mul(0.21).sub(vec2(time.mul(0.04), 0))).toConst();
    const lip = distance.add(ripple.r.sub(0.5).mul(0.48)).smoothstep(0.57, 0.04);
    // The bow breaks after a metre. Bubbles churn in the middle and disperse into the pool.
    const spread = age.smoothstep(0, 2.6), churn = x.smoothstep(bank.add(0.36), 0.12).mul(spread.mul(0.5).add(0.45));
    const trail = churn.add(lip.mul(spread.mul(-0.68).add(0.96))).clamp();
    const foam = cell.g.mul(0.9).add(cell.a.oneMinus().mul(0.38)).add(ripple.g.mul(0.88)).add(trail.mul(0.32)).smoothstep(1.22, 1.69);
    m.colorNode = mix(vec3(0.18, 0.38, 0.43), vec3(1.1, 1.29, 1.36), foam);
    m.opacityNode = water.mul(z.smoothstep(-0.25, 0.32)).mul(age.smoothstep(13.25, 1)).mul(trail).mul(foam.mul(0.64).add(0.1));
    wake = new T.Mesh(g, m);
  }
  const mesh = new T.Mesh(wake.geometry, wake.material); mesh.renderOrder = 20;
  return mesh;
}
