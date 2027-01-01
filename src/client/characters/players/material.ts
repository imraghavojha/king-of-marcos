import * as THREE from 'three/webgpu';
import type { TierName } from '../../../shared/types.ts';
import { surface } from '../../render/api.ts';
import { pixelNoise } from '../../render/gpu.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { MELTS } from '../../core/near.ts';
import type { Person, Shared } from './data.ts';
import { ClothLight, HairLight, LitMaterial, SkinLight } from './light.ts';

const { Fn, If, Discard, float, vec2, vec3, vec4, attribute, uniform, uniformArray, texture, uv, mix, smoothstep, normalMap, screenCoordinate, positionGeometry, hash, varying, faceDirection, max, select, positionLocal, normalLocal, positionView, positionViewDirection, normalViewGeometry, dFdx, dFdy } = tsl;

// Same order as LAYERS in tools/characters/players/cloth.py.
export const LAYERS = ['denim', 'canvas', 'jersey', 'nylon', 'flannel', 'leather', 'rubber', 'webbing', 'metal', 'plastic', 'rib', 'stitch', 'fleece', 'skin', 'eye', 'hair', 'glass', 'print', 'indigo'] as const;
/** Repeats per metre, roughness, metalness, strength of the weave's relief. */
const LOOK: [number, number, number, number][] = [
  [3.3, 0.96, 0, 1.1], [3.8, 0.97, 0, 1.2], [3.7, 0.97, 0, 1], [3.7, 0.8, 0, 0.5], [3.7, 0.98, 0, 1], [2.5, 0.62, 0, 1], [14, 0.78, 0, 0.6], [20, 0.88, 0, 1], [6, 0.32, 1, 0.3], [8, 0.45, 0, 0.3],
  [1.7, 0.92, 0, 1.3], [60, 0.7, 0, 1], [3.7, 0.96, 0, 1.2], [30, 0.44, 0, 0.35], [1, 0.05, 0, 0], [1, 0.5, 0, 0], [1, 0.03, 0, 0], [1, 0.8, 0, 0], [3.7, 0.95, 0, 1.1],
];

export const WOUNDS = 6;
export interface PersonState { dirt: { value: number }; blood: { value: number }; fade: { value: number }; /** 1: what of him comes near the lens dissolves there. */ melts: { value: number }; /** Water in the clothes: up to which height in the world, and how much of it is still there, 0 to 1. */ soaked: { value: THREE.Vector2 }; bends: THREE.Vector4; push: { value: number }; stubble: { value: number }; /** How far his mouth is open, 0 to 1. */ mouth: { value: number }; /** 0 rested, 1 a bad night: shadows under the eyes, red lids. */ tired: { value: number }; /** A fire behind him: which way, and how far he is only a shape before it; what arrives from there. See embers.ts. */ way: { value: THREE.Vector4 }; glow: { value: THREE.Vector3 }; /** Bullet and blade marks: place on the resting body, then how bad, 0 to 1. */ wounds: THREE.Vector4[] }
export interface PersonMaterials { cloth: THREE.Material; skin: THREE.Material; limb: THREE.Material; hair: THREE.Material; brow: THREE.Material; glass: THREE.Material; state: PersonState }

const linear = (c: Node): Node => c.pow(2.2);

/** The skin of his body: colour of the corners of an arm or a leg, and where on the sheet it lies. For what shows in torn clothes. */
function bodySkin(person: Person): { tint: [number, number, number]; uv: [number, number] } {
  const g = person.kinds.find((k) => k.name === 'limb')?.geometry, at = g?.attributes.position, tint = g?.attributes.tint, uv = g?.attributes.uv; if (!at || !tint || !uv) return { tint: [0.5, 0.35, 0.28], uv: [0.5, 0.5] };
  // The upper arm: bare in no light of its own, not as brown as a hand and not as red as an elbow.
  let best = 0, near = Infinity; for (let i = 0; i < at.count; i++) { const d = Math.hypot(Math.abs(at.getX(i)) - 0.3, at.getY(i) - 1.3, at.getZ(i)); if (d < near) { near = d; best = i; } }
  return { tint: [0, 1, 2].map((k) => tint.getComponent(best, k) ** 2.2) as [number, number, number], uv: [uv.getX(best), uv.getY(best)] };
}

export function personMaterials(shared: Shared, person: Person, tier: TierName): PersonMaterials {
  const looks = uniformArray(LOOK.map((v) => new THREE.Vector4(...v)), 'vec4');
  const dirt = uniform(0.12), blood = uniform(0), fade = uniform(1), melts = uniform(0), soaked: Node = uniform(new THREE.Vector2(-1e4, 0)), push = uniform(0), stubble = uniform(0.8), mouth = uniform(0), tired = uniform(0.25), way: Node = uniform(new THREE.Vector4(0, 0, 1, 0)), glow: Node = uniform(new THREE.Vector3()), behind = { way, glow }, bends = new THREE.Vector4(), bent: Node = uniform(bends), wounds = Array.from({ length: WOUNDS }, () => new THREE.Vector4()), sore: Node = uniformArray(wounds, 'vec4');
  /** How close a point of the body is to a wound. Blood runs down, so it reaches further below. */
  const wounded = Fn(() => {
    const p = positionGeometry, worst = float(0).toVar();
    for (let i = 0; i < WOUNDS; i++) { const w = sore.element(i), d = p.sub(w.xyz).toVar(); d.y.assign(d.y.lessThan(0).select(d.y.mul(0.5), d.y)); worst.assign(max(worst, w.w.mul(smoothstep(0.135, 0.012, d.length())))); }
    return worst;
  });
  const tint: Node = attribute('tint', 'vec4'), extra: Node = attribute('extra', 'vec4'), layer: Node = extra.x.mul(255).add(0.5).floor();
  // Close to a wall the camera ends up inside him, so he thins out in a fine screen pattern.
  // With the lens at his shoulder only what comes near it does, an arm or the pack, and he stays in the picture.
  const thin_ = (): void => { If(fade.lessThan(0.99).or(melts.greaterThan(0.5)), () => { Discard(screenCoordinate.xy.dot(vec2(0.06711056, 0.00583715)).fract().mul(52.9829189).fract().greaterThan(fade.min(mix(1.01, smoothstep(MELTS[0], MELTS[1], positionView.length()).mul(1.01), melts)))); }); };
  const high = tier !== 'low';

  // ---- clothes and kit
  const soft: Node = varying(layer.equal(2).or(layer.equal(12)).or(layer.equal(10)).or(layer.equal(4)).select(1, 0)), cloth = new LitMaterial({ side: THREE.DoubleSide }, () => new ClothLight(soft, behind)), look: Node = varying(looks.element(layer.toInt()));
  // The rule that thins out leaves in front of the camera is not meant for people, who are looked at from half a metre.
  cloth.userData.nearFade = false;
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
  // Close to, a T-shirt is rows of loops and a jacket is threads. The scans are too coarse for that, so the last millimetre is drawn. It fades before it could shimmer.
  const metres: Node = uv().mul(1000), blurred: Node = max(dFdx(metres).length(), dFdy(metres).length()), knitted: Node = at.sub(2).abs().lessThan(0.5), close: Node = smoothstep(0.5, 0.16, blurred).mul(high ? 1 : 0).mul(at.lessThan(4.5).or(at.greaterThan(17.5)).select(1, 0));
  // Denim is a fine straight twill: ridges a millimetre apart, all leaning one way. The scan shows its threads ten times as long and in every direction, which looked like fur, so little of it is left.
  const blued: Node = at.lessThan(0.5).or(at.greaterThan(17.5));
  const wale: Node = metres.x.mul(knitted.select(5.2, 9.5)), course: Node = metres.y.mul(knitted.select(6.3, 9.5)).add(knitted.select(wale.sin().abs().mul(1.9), 0)), twill: Node = metres.x.mul(6.3).add(metres.y.mul(3.6)), loops: Node = select(blued, vec2(0.87, 0.49).mul(twill.cos()).mul(0.26), vec2(wale.cos(), course.cos()).mul(knitted.select(0.30, 0.22))).mul(close), hollow: Node = select(blued, twill.sin().mul(0.8), wale.cos().mul(0.5).add(course.sin().mul(0.5))).mul(close);
  // How freely this piece creases: a shirt fully, a belt hardly.
  const loose: Node = extra.z, flannel: Node = at.sub(4).abs().lessThan(0.5), printed: Node = at.sub(17).abs().lessThan(0.5), blue: Node = at.lessThan(0.5).or(at.greaterThan(17.5)).select(1, 0);
  const stripe = (x: Node, middle: number, half: number): Node => smoothstep(half + 0.03, half, x.sub(middle).abs());
  // Between the letters there is nothing, in the picture and in the shadow.
  // A bad enough hit tears soft cloth open. The edge follows a soft cloud and the threads, so no two tears look alike; along the ridges of the creases it was a tangle of orange worms. The cloth itself shows the skin in the tear, nothing is cut out:
  // in a real hole one looked past the leg into an empty trouser, and a hurt knee was taken for a lost leg. See players-tears.test.ts.
  const ragged: Node = texture(shared.folds, uv().mul(3.1)).a.mul(0.34).add(texture(shared.detail, uv().mul(9)).depth(int0).b.mul(0.12)), edge: Node = hurt.sub(ragged.add(0.4)), soft_: Node = loose.greaterThan(0.2), open: Node = smoothstep(0, 0.09, edge).mul(soft_.select(1, 0));
  cloth.maskNode = printed.not().or(texture(shared.print, uv()).r.greaterThan(0.5));
  const body = bodySkin(person), bare: Node = texture(shared.skin, vec2(body.uv[0], body.uv[1])).level(3).rgb.pow(2.2).mul(vec3(...body.tint));
  cloth.colorNode = Fn(() => {
    thin_();
    const w = mix(weave.b, 0.5, blue.mul(0.72)).toConst(), ridge = smoothstep(0.52, 0.8, folds.b).toConst(), wear = extra.y.toConst(), base = linear(tint.rgb).toVar();
    If(flannel, () => {
      // Buffalo plaid with a fine pale overcheck. Where warp and weft agree the colour is full.
      const p = uv().mul(11).fract().toConst(), dark = stripe(p.x, 0.25, 0.25).add(stripe(p.y, 0.25, 0.25)).mul(0.5), pale = max(stripe(p.x, 0.75, 0.015), stripe(p.y, 0.75, 0.015));
      base.assign(mix(mix(base, vec3(0.012, 0.011, 0.012), dark), vec3(0.42, 0.36, 0.26), pale.mul(0.5)));
    });
    // Indigo rubs off where cloth stands proud: seams first, then the ridges of folds.
    const rubs = blue.mul(0.8).add(0.2), c = base.mul(hollow.mul(0.16).add(1)).mul(w.mul(1.5).add(0.25)).mul(mix(1, broad.a.mul(0.5).add(0.75), blue.mul(0.7).add(0.2))).toVar();
    // Broken threads show pale round a tear.
    c.assign(mix(c, c.mul(1.6).add(0.02), smoothstep(-0.07, 0, edge).mul(soft_.select(1, 0)).mul(0.8)));
    const whole = mix(c, c.mul(1.7).add(0.012), wear.mul(0.5).add(ridge.mul(loose).mul(0.3)).mul(rubs).mul(w.add(0.2)).clamp());
    // The skin lies deeper than the cloth, so the rim throws a shade on it.
    return mix(whole, bare.mul(smoothstep(0, 0.14, edge).mul(0.65).add(0.35)), open);
  })();
  const cloth_ = cloth.colorNode;
  // Cloth drinks: dark and heavy up to the water, and a hand's breadth above it in tongues along the folds.
  const drunk: Node = smoothstep(0.07, -0.05, tsl.positionWorld.y.sub(soaked.x).add(folds.b.sub(0.5).mul(0.16)).add(broad.a.sub(0.5).mul(0.1))).mul(soaked.y);
  // Blood soaks in: thick and nearly black at the wound, thinner outwards until nobody can say where it ends. The blood of `surface` follows the relief it is given, and
  // along the creases it became a tangle of red worms with sharp edges.
  // In the tear the skin lies under it: dark all over, thicker at the rim, thinner in a few streaks along the limb, where a little skin comes through. Clean skin in it shone like a lamp.
  const smeared: Node = smoothstep(0.35, 0.75, texture(shared.folds, uv().mul(vec2(4.2, 0.55)).add(0.21)).a).mul(0.08).add(0.92), rim: Node = smoothstep(0.12, 0, edge);
  const soaks: Node = max(smoothstep(0.06, 0.62, hurt.mul(broad.a.mul(1.1).add(0.55))), smoothstep(0.6, 1, broad.a).mul(blood).mul(0.7)).max(smoothstep(-0.08, 0, edge).mul(soft_.select(1, 0)).mul(0.8)), stain: Node = mix(soaks, max(rim, smeared), open).clamp();
  cloth.colorNode = Fn(() => { const c = (cloth_ as Node).toConst(); return mix(c, c.mul(mix(0.14, 0.05, open)).add(mix(vec3(0.016, 0.0013, 0.0011), vec3(0.05, 0.0032, 0.0026), open)), stain.mul(mix(0.94, 1, open))); })().mul(mix(vec3(1), vec3(0.4, 0.41, 0.43), drunk));
  cloth.roughnessNode = mix(look.y.add(weave.b.sub(0.5).mul(-0.12)), look.y.mul(0.4).add(0.08), drunk); cloth.metalnessNode = look.z; cloth.aoNode = tint.a;
  cloth.normalNode = Fn(() => {
    const slope = broad.rg.sub(0.5).mul(2).toConst();
    const n = weave.rg.sub(0.5).mul(2).mul(look.w).mul(blue.mul(-0.75).add(1)).mul(high ? 0.8 : 0.6).add(folds.rg.sub(0.5).mul(2).mul(crease).mul(loose).mul(0.3)).add(vec2(slope.x.mul(0.8).add(slope.y.mul(0.6)), slope.y.mul(0.8).sub(slope.x.mul(0.6))).mul(loose).mul(soft.mul(0.28).add(0.2))).add(loops).mul(open.mul(0.85).oneMinus()).toConst();
    return normalMap(vec3(n.mul(0.5).add(0.5), 1), vec2(faceDirection, faceDirection));
  })();
  surface(cloth, { porosity: 0.85, puddles: 0, snow: 0.35, dirt: dirt.mul(smoothstep(0.9, 0.1, packed.y).mul(1.6).add(0.55)), height: folds.b });
  // Rain makes a wall or a road shine, but woven cloth only dark: the water sits in the threads. `surface` gave a coat in the rain the gloss of plastic. Only what has been under water shines.
  const woven: Node = varying(layer.lessThan(5).or(layer.equal(7)).or(layer.equal(10)).or(layer.equal(12)).or(layer.equal(18)).select(1, 0)); cloth.roughnessNode = max(cloth.roughnessNode as Node, woven.mul(mix(0.8, 0.4, drunk)).mul(stain.mul(-0.3).add(1))).sub(open.mul(0.3));

  // ---- skin and eyes
  // Two sheets: colour and, in its alpha, where light shines through (ears) or a bad night shows (round the eyes); relief, gloss, and the roots of a beard.
  const face: Node = texture(shared.skin, uv()), pores: Node = texture(shared.pores, uv()), ball: Node = layer.equal(14);
  // The vertex stage may hand over sixteen values and three.js needs most of them, so ours travel four at a time.
  const kinds: Node = varying(vec4(ball.select(1, 0), ball.select(smoothstep(0.2, 0.4, extra.y), 0), ball.select(0, smoothstep(0.42, 0.22, tint.r)), ball.select(0, smoothstep(0.12, 0.02, tint.a)))), eye: Node = kinds.x, oral: Node = kinds.y, scalp: Node = kinds.z, inner: Node = kinds.w;
  const places: Node = varying(vec4(wounded(), extra.z, extra.z.greaterThan(0.9).select(0, extra.z.mul(1.67)), smoothstep(0.058, 0.066, positionGeometry.x.abs()))), raw: Node = places.x, wet: Node = places.z, ear: Node = places.w;
  // Between the hairs the skin is dark and dull.
  const mark: Node = face.a.oneMinus(), thin: Node = mark.mul(ear), night: Node = mark.mul(ear.oneMinus()), root: Node = pores.a.oneMinus();
  // Metres of skin in one pixel. A pore is a millimetre wide: when it gets smaller than two pixels its slopes only speckle the shine, so they fade to what the wider unevenness of a face still needs, and the skin gets a little rougher instead.
  const grain: Node = max(dFdx(positionView).length(), dFdy(positionView).length()), poreSeen: Node = smoothstep(0.0007, 0.0002, grain);
  // Which way the eye's own coordinates run: across the iris and up.
  const sight = (() => { const x = dFdx(positionView), y = dFdy(positionView), a = dFdx(uv()), b = dFdy(uv()), det = a.x.mul(b.y).sub(a.y.mul(b.x)).sign(); return { x: x.mul(b.y).sub(y.mul(a.y)).mul(det).add(1e-9).normalize(), y: y.mul(a.x).sub(x.mul(b.x)).mul(det).add(1e-9).normalize() }; })();
  const skinned = (limb: boolean): THREE.MeshStandardNodeMaterial => {
    const skin = new LitMaterial({}, () => new SkinLight({ eye: limb ? float(0) : eye.mul(oral.oneMinus()), oral: limb ? float(0) : max(oral, inner.mul(0.3)), thin, // Cheeks are dull, forehead, nose, lids and the lower lip are not. The sheet says where.
      oil: limb ? float(0.06) : mix(mix(scalp.oneMinus().mul(smoothstep(0.60, 0.46, pores.b).mul(0.30).add(0.05)), 1.5, max(eye, wet)), 0.35, oral), wet: limb ? float(0) : wet.mul(eye.oneMinus()).mul(oral.oneMinus()), sight }, behind));
    const iris = Fn(() => {
      // The iris lies behind the clear dome of the cornea, so it shifts as you move past it.
      const { x: pu, y: pv } = sight, v = positionViewDirection, dome = smoothstep(0.52, 0.36, uv().length());
      const q = uv().sub(vec2(v.dot(pu), v.dot(pv)).mul(0.17).mul(dome)).toConst(), r = q.length().toConst(), w = q.y.atan(q.x).toConst();
      const fibres = hash(w.mul(34).floor()).mul(0.30).add(hash(w.mul(13).floor().add(70)).mul(0.25)).add(w.mul(41).sin().mul(0.10)).add(0.62), ring = smoothstep(0.20, 0.27, r).mul(smoothstep(0.38, 0.29, r));
      const colour = linear(tint.rgb).mul(fibres).mul(smoothstep(0.14, 0.40, r).mul(0.55).add(0.75)).add(linear(tint.rgb).mul(vec3(1.25, 1.0, 0.7)).mul(ring).mul(0.35)).mul(smoothstep(0.475, 0.40, r).mul(0.86).add(0.14)).mul(1.25);
      const o = uv().length().toConst(), veins = texture(shared.folds, uv().mul(vec2(0.21, 0.5))).b.mul(0.7).add(texture(shared.folds, uv().mul(vec2(0.5, 1.3))).b.mul(0.3)), red = smoothstep(0.55, 0.95, uv().x.abs()).mul(tired.mul(0.55).add(0.35)).add(smoothstep(0.62, 0.8, veins).mul(tired.mul(0.45).add(0.12))).clamp();
      const white = mix(vec3(0.33, 0.285, 0.26), vec3(0.28, 0.11, 0.085), red);
      // The upper lid and its lashes shade the ball, and the corners lie deep.
      const lid = smoothstep(0.62, 0.05, uv().y).mul(0.55).add(0.45).mul(smoothstep(1.02, 0.55, uv().x.abs()).mul(0.45).add(0.55));
      const globe = mix(vec3(0.0025), mix(colour, white, smoothstep(0.445, 0.515, o)), smoothstep(0.150, 0.178, r)).mul(lid);
      // Teeth and tongue are drawn with the eyes: wet things that are not skin.
      // Between lips that are only just apart there is shade, not a row of white teeth: a shadow map cannot see a gap of a millimetre.
      return oral.greaterThan(0.5).select(linear(tint.rgb).mul(mouth.mul(0.88).add(0.12)), globe);
    });
    const flesh = Fn(() => {
      const c = face.rgb.pow(2.2).mul(linear(tint.rgb)).toVar(); c.assign(mix(c, vec3(c.dot(vec3(0.3, 0.6, 0.1))), 0.12));
      // Blood drinks green and blue light. A bedside lamp gives hardly any of either, so under it cheeks, nose and ears would be as yellow as the rest: they get a deeper tone as well.
      const rosy = face.r.div(face.g.max(0.001)).sub(1.38).mul(2.6).clamp(0, 1); c.mulAssign(vec3(1).sub(vec3(0.16, 0.42, 0.36).mul(rosy).mul(0.5)));
      if (!limb) {
        const beard = extra.y.mul(stubble).toConst();
        // Stubble: a blue-grey shade below the skin, and the cut hairs themselves.
        c.assign(mix(c, c.mul(vec3(0.49, 0.53, 0.54)), beard.mul(0.78))); c.assign(mix(c, vec3(0.014, 0.011, 0.010), beard.mul(root).mul(0.85)));
        // Too little sleep: blue below the eyes, red at the rims.
        c.assign(c.mul(mix(vec3(1), vec3(0.70, 0.56, 0.62), night.mul(tired).mul(0.9)))); c.assign(mix(c, vec3(0.30, 0.095, 0.075), wet.mul(tired.mul(0.35).add(0.30))));
      }
      // Hollows go red before they go dark.
      c.assign(c.mul(mix(vec3(1.0, 0.82, 0.74), vec3(1), smoothstep(0.25, 0.95, tint.a))));
      return limb ? c : eye.greaterThan(0.5).select(iris(), c);
    });
    skin.colorNode = Fn(() => { thin_(); return flesh(); })();
    const dull: Node = pores.b.add(poreSeen.oneMinus().mul(0.05)); skin.roughnessNode = limb ? dull.add(0.02) : mix(mix(mix(dull.add(extra.y.mul(0.12)), 0.95, scalp), 0.16, wet), 0.115, eye); skin.metalnessNode = float(0); skin.aoNode = limb ? tint.a.mul(0.8).add(0.2) : mix(tint.a.mul(0.75).add(0.25), 0.85, eye);
    skin.normalNode = normalMap(vec3(pores.rg.sub(0.5).mul(poreSeen.mul(0.85).add(0.45)).mul(limb ? 1 : eye.oneMinus()).mul(0.5).add(0.5), 1));
    surface(skin, { porosity: 0.15, puddles: 0, snow: 0, dirt: dirt.mul(0.5), blood: blood.mul(0.6).add(raw.mul(1.2)).clamp() }); return skin;
  };
  const skin = skinned(false), limb = skinned(true);

  // ---- hair, brows and lashes
  // Dithered by coverage with another pattern in every picture: the antialiasing adds the pictures up to soft strand ends. (alphaHash is fixed to the body,
  // so the same pixels were missing in every picture and the edge stayed a staircase.) Further off the strands are finer than a pixel and are filled up.
  const stranded = (brows: boolean): THREE.MeshStandardNodeMaterial => {
    const strand: Node = texture(person.hair, uv()), hair = new LitMaterial({ side: THREE.DoubleSide }, () => new HairLight(tint.a.mul(strand.r.mul(1.1).add(0.35).clamp(0, 1.5)), strand.r.sub(0.45).mul(0.10), behind)), card: Node = uv().y.greaterThan(0.5).and(uv().y.lessThan(0.625)), far: Node = smoothstep(0.7, 5, positionView.z.negate());
    hair.colorNode = Fn(() => { thin_(); return linear(tint.rgb).mul(strand.r.mul(brows ? card.select(0.35, 1.35) : 1.35).add(0.12)).mul(mix(0.88, 1, smoothstep(0, 0.3, uv().y.mul(2)))); })(); 
    // A card has soft sides and a soft root, or one sees a roof of little tiles.
    const lane: Node = uv().x.mul(8).fract(), feather: Node = smoothstep(0, 0.34, lane).mul(smoothstep(1, 0.66, lane)).mul(smoothstep(0, 0.05, uv().y)), cover: Node = strand.a.mul(brows ? card.select(uv().x.lessThan(0.5).select(1.25, 1.1), feather.mul(1.1)) : uv().y.lessThan(0.5).select(feather, 1).mul(mix(2.1, 2.8, far))).clamp();
    // Cards that lie on each other get their own share of the pattern, or they would all be missing in the same pixel.
    hair.maskNode = cover.greaterThan(pixelNoise().add(uv().x.mul(8).floor().mul(0.618)).add(tint.g.mul(97)).fract().max(0.004)); hair.maskShadowNode = strand.a.greaterThan(0.4);
    // Cards a few millimetres apart threw square shadows on each other. They cast from a centimetre further in: on the wall and the neck nobody can tell.
    if (!brows) hair.castShadowPositionNode = positionLocal.sub(normalLocal.normalize().mul(0.01));
    // A card has the normal of the head below it, whichever side of it is seen. Turned over like the back of a leaf, every fifth card was lit from inside the head: dark tiles.
    hair.normalNode = normalViewGeometry; hair.roughnessNode = float(0.55); hair.metalnessNode = float(0); hair.aoNode = tint.a.mul(0.6).add(0.4); hair.userData.nearFade = false;
    surface(hair, { porosity: 0.5, puddles: 0, snow: brows ? 0 : 0.3 }); return hair;
  };
  const hair = stranded(false), brow = stranded(true);

  const glass = new THREE.MeshStandardNodeMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }); glass.colorNode = vec3(0.02); glass.roughnessNode = float(0.03); glass.metalnessNode = float(0); glass.opacityNode = max(0.1, fade.mul(0.14));
  glass.userData.nearFade = false;
  // What the lean renderer reads instead of the shaders above.
  cloth.userData.lean = { kind: 'cloth', map2: shared.folds }; skin.userData.lean = limb.userData.lean = { kind: 'skin', map: shared.skin }; hair.userData.lean = brow.userData.lean = { kind: 'hair', map: person.hair }; glass.userData.lean = { color: 0x020202, opacity: 0.16 };
  return { cloth, skin, limb, hair, brow, glass, state: { dirt, blood, fade, melts, soaked, bends, push, stubble, mouth, tired, way, glow, wounds } };
}
const int0: Node = tsl.int(0);
