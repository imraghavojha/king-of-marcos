import * as THREE from 'three/webgpu';
import type { TierName } from '../../../shared/types.ts';
import { environment, render, surface } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import type { Person, Shared } from './data.ts';

const { Fn, If, Discard, float, vec2, vec3, vec4, attribute, uniform, uniformArray, texture, uv, mix, smoothstep, normalMap, screenCoordinate, positionGeometry, hash, varying, faceDirection, max, select, positionWorld, normalWorld } = tsl;

// Same order as LAYERS in tools/characters/players/cloth.py.
export const LAYERS = ['denim', 'canvas', 'jersey', 'nylon', 'flannel', 'leather', 'rubber', 'webbing', 'metal', 'plastic', 'rib', 'stitch', 'fleece', 'skin', 'eye', 'hair', 'glass', 'print', 'indigo'] as const;
/** Repeats per metre, roughness, metalness, strength of the weave's relief. */
const LOOK: [number, number, number, number][] = [
  [3.3, 0.86, 0, 1.1], [3.8, 0.88, 0, 1.2], [3.7, 0.93, 0, 1], [3.7, 0.6, 0, 0.5], [3.7, 0.94, 0, 1], [2.5, 0.5, 0, 1], [14, 0.78, 0, 0.6], [20, 0.75, 0, 1], [6, 0.32, 1, 0.3], [8, 0.45, 0, 0.3],
  [1.7, 0.92, 0, 1.3], [60, 0.7, 0, 1], [3.7, 0.96, 0, 1.2], [30, 0.44, 0, 0.35], [1, 0.05, 0, 0], [1, 0.5, 0, 0], [1, 0.03, 0, 0], [1, 0.8, 0, 0], [3.7, 0.85, 0, 1.1],
];

export const WOUNDS = 6;
export interface PersonState { dirt: { value: number }; blood: { value: number }; fade: { value: number }; bends: THREE.Vector4; push: { value: number }; stubble: { value: number }; /** Bullet and blade marks: place on the resting body, then how bad, 0 to 1. */ wounds: THREE.Vector4[] }
export interface PersonMaterials { cloth: THREE.Material; skin: THREE.Material; hair: THREE.Material; glass: THREE.Material; state: PersonState }

const linear = (c: Node): Node => c.pow(2.2);

export function personMaterials(shared: Shared, person: Person, tier: TierName): PersonMaterials {
  const looks = uniformArray(LOOK.map((v) => new THREE.Vector4(...v)), 'vec4');
  const dirt = uniform(0.12), blood = uniform(0), fade = uniform(1), push = uniform(0), stubble = uniform(0.8), bends = new THREE.Vector4(), bent: Node = uniform(bends), wounds = Array.from({ length: WOUNDS }, () => new THREE.Vector4()), sore: Node = uniformArray(wounds, 'vec4');
  /** How close a point of the body is to a wound. Blood runs down, so it reaches further below. */
  const wounded = Fn(() => {
    const p = positionGeometry, worst = float(0).toVar();
    for (let i = 0; i < WOUNDS; i++) { const w = sore.element(i), d = p.sub(w.xyz).toVar(); d.y.assign(d.y.lessThan(0).select(d.y.mul(0.5), d.y)); worst.assign(max(worst, w.w.mul(smoothstep(0.135, 0.012, d.length())))); }
    return worst;
  });
  const tint: Node = attribute('tint', 'vec4'), extra: Node = attribute('extra', 'vec4'), layer: Node = extra.x.mul(255).add(0.5).floor();
  // Close to a wall the camera ends up inside him, so he thins out in a fine screen pattern.
  const thin = (): void => { If(fade.lessThan(0.99), () => { Discard(screenCoordinate.xy.dot(vec2(0.06711056, 0.00583715)).fract().mul(52.9829189).fract().greaterThan(fade)); }); };
  const high = tier !== 'low';

  // ---- clothes and kit
  const cloth = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), look: Node = varying(looks.element(layer.toInt()));
  // Creases gather at elbows and knees as they bend.
  const spot = Fn(() => {
    const p = positionGeometry, side = p.x.sign(), left = p.x.lessThan(0);
    const knee = smoothstep(0.13, 0.03, p.y.sub(0.5).abs()).mul(select(left, bent.z, bent.w)), elbow = smoothstep(0.13, 0.03, p.sub(vec3(side.mul(0.357), 1.219, -0.02)).length()).mul(select(left, bent.x, bent.y));
    return vec4(mix(knee, elbow, smoothstep(0.24, 0.3, p.x.abs())).clamp().mul(1.0).add(0.5), p.y, layer, wounded());
  });
  // One packed value: how creased, height on the body, layer. There are only 16 slots between the vertex and pixel stages.
  const packed: Node = varying(spot()), crease: Node = packed.x, at: Node = packed.z, hurt: Node = packed.w;
  const weave: Node = texture(shared.detail, uv().mul(look.x)).depth(at.add(0.5).floor().toInt());
  const folds: Node = texture(shared.folds, uv().mul(1.9)), turned: Node = vec2(uv().x.mul(0.8).sub(uv().y.mul(0.6)), uv().x.mul(0.6).add(uv().y.mul(0.8))), broad: Node = texture(shared.folds, turned.mul(0.83).add(0.37));
  // How freely this piece creases: a shirt fully, a belt hardly.
  const loose: Node = extra.z, flannel: Node = at.sub(4).abs().lessThan(0.5), printed: Node = at.sub(17).abs().lessThan(0.5), blue: Node = at.lessThan(0.5).or(at.greaterThan(17.5)).select(1, 0);
  const stripe = (x: Node, middle: number, half: number): Node => smoothstep(half + 0.03, half, x.sub(middle).abs());
  // Between the letters there is nothing, in the picture and in the shadow.
  // A bad enough hit tears soft cloth open. The edge follows the threads, so no two tears look alike.
  const ragged: Node = texture(shared.folds, uv().mul(5.3)).b.mul(0.34).add(texture(shared.detail, uv().mul(9)).depth(int0).b.mul(0.12)), edge: Node = hurt.sub(ragged.add(0.4)), soft_: Node = loose.greaterThan(0.2);
  cloth.maskNode = printed.not().or(texture(shared.print, uv()).r.greaterThan(0.5)).and(soft_.and(edge.greaterThan(0)).not());
  cloth.colorNode = Fn(() => {
    thin();
    const w = weave.b.toConst(), ridge = smoothstep(0.52, 0.8, folds.b).toConst(), wear = extra.y.toConst(), base = linear(tint.rgb).toVar();
    If(flannel, () => {
      // Buffalo plaid with a fine pale overcheck. Where warp and weft agree the colour is full.
      const p = uv().mul(11).fract().toConst(), dark = stripe(p.x, 0.25, 0.25).add(stripe(p.y, 0.25, 0.25)).mul(0.5), pale = max(stripe(p.x, 0.75, 0.015), stripe(p.y, 0.75, 0.015));
      base.assign(mix(mix(base, vec3(0.012, 0.011, 0.012), dark), vec3(0.42, 0.36, 0.26), pale.mul(0.5)));
    });
    // Indigo rubs off where cloth stands proud: seams first, then the ridges of folds.
    const rubs = blue.mul(0.8).add(0.2), c = base.mul(w.mul(1.5).add(0.25)).mul(mix(1, broad.a.mul(0.5).add(0.75), blue.mul(0.7).add(0.2))).toVar();
    // Broken threads show pale round a tear.
    c.assign(mix(c, c.mul(1.6).add(0.02), smoothstep(-0.07, 0, edge).mul(soft_.select(1, 0)).mul(0.8)));
    return mix(c, c.mul(1.7).add(0.012), wear.mul(0.5).add(ridge.mul(loose).mul(0.3)).mul(rubs).mul(w.add(0.2)).clamp());
  })();
  cloth.roughnessNode = look.y.add(weave.b.sub(0.5).mul(-0.12)); cloth.metalnessNode = look.z; cloth.aoNode = tint.a;
  cloth.normalNode = Fn(() => {
    const slope = broad.rg.sub(0.5).mul(2).toConst();
    const n = weave.rg.sub(0.5).mul(2).mul(look.w).mul(high ? 0.8 : 0.6).add(folds.rg.sub(0.5).mul(2).mul(crease).mul(loose).mul(0.3)).add(vec2(slope.x.mul(0.8).add(slope.y.mul(0.6)), slope.y.mul(0.8).sub(slope.x.mul(0.6))).mul(loose).mul(0.2)).toConst();
    return normalMap(vec3(n.mul(0.5).add(0.5), 1), vec2(faceDirection, faceDirection));
  })();
  surface(cloth, { porosity: 0.85, puddles: 0, snow: 0.35, dirt: dirt.mul(smoothstep(0.9, 0.1, packed.y).mul(1.6).add(0.55)), blood: blood.add(hurt.mul(hurt).mul(1.5)).clamp(), height: folds.b });

  // ---- skin and eyes
  const skin = new THREE.MeshStandardNodeMaterial(), face: Node = texture(shared.skin, uv()), pores: Node = texture(shared.detail, uv().mul(vec2(24, 33))).depth(int13), eye: Node = varying(layer.equal(14).select(1, 0)), raw: Node = varying(wounded()), under: Node = varying(extra.z).greaterThan(0.9);
  // The body under the clothes is only there inside a tear.
  skin.maskNode = under.not().or(raw.greaterThan(0.3));
  const iris = Fn(() => {
    const r = uv().length().toConst(), a = uv().y.atan(uv().x).toConst(), fibres = hash(a.mul(28).floor()).mul(0.4).add(a.mul(41).sin().mul(0.15)).add(0.75);
    const colour = linear(tint.rgb).mul(fibres).mul(smoothstep(0.12, 0.42, r).mul(0.7).add(0.6)).mul(smoothstep(0.5, 0.42, r).mul(0.75).add(0.25)), white = mix(vec3(0.50, 0.44, 0.40), vec3(0.42, 0.24, 0.19), smoothstep(0.62, 1.0, r));
    // The upper lid and its lashes shade the ball.
    const lid = smoothstep(0.95, 0.2, uv().y).mul(0.4).add(0.6);
    return mix(vec3(0.004), mix(colour, white, smoothstep(0.455, 0.505, r)), smoothstep(0.155, 0.18, r)).mul(lid);
  });
  const flesh = Fn(() => {
    const c = face.rgb.pow(2.2).mul(linear(tint.rgb)).toVar(), dots = smoothstep(0.35, 0.62, texture(shared.detail, uv().mul(vec2(60, 82))).depth(int13).b), beard = extra.y.mul(stubble).toConst();
    // Stubble is dots close up and a blue-grey shade from further off.
    c.assign(mix(c, c.mul(vec3(0.42, 0.43, 0.46)), beard.mul(0.55))); c.assign(mix(c, vec3(0.018, 0.014, 0.013), beard.mul(dots).mul(0.6)));
    // Hollows go red before they go dark, and skin is never one even colour.
    c.assign(c.mul(mix(vec3(1.0, 0.84, 0.76), vec3(1), smoothstep(0.3, 0.95, tint.a)))); c.assign(c.mul(mix(vec3(1.05, 0.95, 0.93), vec3(0.97, 1.01, 1.0), pores.b.mul(0.5).add(folds.a.mul(0.5)))));
    return mix(c, iris(), eye);
  });
  skin.colorNode = Fn(() => { thin(); return flesh(); })();
  // Light that enters skin comes out a little further on, red furthest. It softens the edge between light and shade and reddens it.
  skin.emissiveNode = Fn(() => {
    const l = environment.sunDirection, d = normalWorld.dot(l).toConst(), reach = vec3(0.34, 0.16, 0.10), spread = max(d.add(reach).div(reach.add(1)), 0).pow(1.4).sub(max(d, 0)), sun = render.sun ? render.sun.sunAtPoint(positionWorld.add(l.mul(0.05))) : float(1);
    return flesh().mul(max(spread, 0)).mul(environment.sunColor).mul(sun).div(Math.PI).mul(eye.oneMinus()).mul(0.45).add(flesh().mul(environment.groundRadiance).mul(normalWorld.y.mul(-0.5).add(0.5)).mul(0.22));
  })();
  skin.roughnessNode = mix(float(0.46).add(pores.b.sub(0.5).mul(0.3)).add(extra.y.mul(0.2)), 0.045, eye); skin.metalnessNode = float(0); skin.aoNode = mix(tint.a.mul(0.75).add(0.25), 0.9, eye);
  skin.normalNode = normalMap(vec3(mix(vec2(0.5), pores.rg, eye.oneMinus().mul(0.45)), 1));
  surface(skin, { porosity: 0.15, puddles: 0, snow: 0, dirt: dirt.mul(0.5), blood: blood.mul(0.6).add(raw.mul(1.2)).clamp() });

  // ---- hair, brows and lashes
  // Dithered by coverage: the antialiasing turns the dither into soft strand ends.
  const hair = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaHash: true }), strand: Node = texture(person.hair, uv()), brow: Node = uv().y.greaterThan(0.5).and(uv().y.lessThan(0.625));
  hair.colorNode = Fn(() => { thin(); return linear(tint.rgb).mul(strand.r.mul(1.7).add(0.2)).add(strand.r.pow(3).mul(0.012)); })(); hair.opacityNode = strand.a.mul(brow.select(uv().x.lessThan(0.5).select(1.9, 0.62), 1.25)).clamp();
  hair.roughnessNode = float(0.42).add(strand.r.oneMinus().mul(0.3)); hair.metalnessNode = float(0); hair.aoNode = tint.a.mul(0.55).add(0.45);
  surface(hair, { porosity: 0.5, puddles: 0, snow: 0.3 });

  const glass = new THREE.MeshStandardNodeMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }); glass.colorNode = vec3(0.02); glass.roughnessNode = float(0.03); glass.metalnessNode = float(0); glass.opacityNode = max(0.1, fade.mul(0.14));
  // What the lean renderer reads instead of the shaders above.
  cloth.userData.lean = { kind: 'cloth', map2: shared.folds }; skin.userData.lean = { kind: 'skin', map: shared.skin }; hair.userData.lean = { kind: 'hair', map: person.hair }; glass.userData.lean = { color: 0x020202, opacity: 0.16 };
  return { cloth, skin, hair, glass, state: { dirt, blood, fade, bends, push, stubble, wounds } };
}
const int13: Node = tsl.int(13), int0: Node = tsl.int(0);
