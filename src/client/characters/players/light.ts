import * as THREE from 'three/webgpu';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';

// How skin, hair and cloth answer a lamp. Every light of the scene, sun or bulb, goes through `direct`, so a face by a bedside lamp
// and a face in the sun are the same material.
const { float, vec3, vec2, mix, max, smoothstep, normalView, normalViewGeometry, positionView, positionViewDirection, diffuseColor, roughness, uv, dFdx, dFdy, negateOnBackSide } = tsl;
interface Reflected { directDiffuse: Node; directSpecular: Node; indirectDiffuse: Node; indirectSpecular: Node }
interface Lamp { lightDirection: Node; lightColor: Node; reflectedLight: Reflected }
const Physical = THREE.PhysicalLightingModel as unknown as new () => { direct(lamp: unknown, builder: Node): void; indirect(builder: Node): void };
const nothing = { addAssign(): void {} };

/** A narrow highlight on top of the usual one: the film of oil or water over the skin. */
const gloss = (l: Node, n: Node, rough: Node): Node => {
  const v = positionViewDirection, h = l.add(v).normalize(), nh = n.dot(h).clamp(), nl = n.dot(l).clamp(), nv = n.dot(v).clamp().add(1e-3), a2 = rough.pow(4), d = nh.mul(nh).mul(a2.sub(1)).add(1);
  const fresnel = float(0.028).add(v.dot(h).clamp().oneMinus().pow(5).mul(0.972));
  return a2.div(d.mul(d).mul(Math.PI)).mul(fresnel).mul(nl).mul(0.5).div(max(mix(nl.mul(nv).mul(2), nl.add(nv), rough.mul(rough)), 1e-3));
};

export class SkinLight extends Physical {
  private readonly parts: { eye: Node; oral: Node; thin: Node; oil: Node };
  /** eye: 1 on the eyeball. thin: how much light comes through from behind. oil: strength of the second highlight. oral: 1 on teeth and tongue. */
  constructor(parts: { eye: Node; oral: Node; thin: Node; oil: Node }) { super(); this.parts = parts; }
  override direct(lamp: Lamp, builder: Node): void {
    const { lightDirection: l, lightColor: lux, reflectedLight: out } = lamp, { eye, thin, oil } = this.parts, flat = negateOnBackSide(normalViewGeometry);
    super.direct({ ...lamp, reflectedLight: { ...out, directDiffuse: nothing } }, builder);
    // Light wanders below the surface before it comes out, red furthest. So red hardly sees the pores and creeps past the edge of the shade.
    const fine = normalView.dot(l), broad = flat.dot(l), d = vec3(mix(fine, broad, 0.55), mix(fine, broad, 0.32), mix(fine, broad, 0.22)), wrap = mix(vec3(0.20, 0.10, 0.065), vec3(0.18, 0.15, 0.14), eye);
    const soft = d.add(wrap).div(wrap.add(1)).max(0), body = soft.mul(soft.mul(0.35).add(0.65)).mul(1.06), through = broad.negate().mul(0.6).add(0.4).clamp().pow(2).mul(thin).mul(vec3(0.75, 0.16, 0.08));
    out.directDiffuse.addAssign(lux.mul(diffuseColor.rgb).mul(body.add(through)).div(Math.PI));
    out.directSpecular.addAssign(lux.mul(gloss(l, normalView, roughness.mul(0.58).max(0.09))).mul(oil));
    // Under heavy lids the true mirror image of a lamp is mostly hidden, and an eye without a light in it is dead. Film crews put a small
    // lamp near the lens for this. Here the lamp's image moves towards the middle of the eye, still on the side the light comes from.
    const r = positionViewDirection.negate().reflect(flat), spark = smoothstep(0.17, 0.09, r.xy.sub(l.xy.mul(0.34)).sub(vec2(0, 0.02)).length()).mul(smoothstep(-0.3, 0.2, l.z)); out.directSpecular.addAssign(lux.mul(spark).mul(eye).mul(0.8));
    // The finest hairs of a cheek catch the light at the very edge.
    const rim = flat.dot(positionViewDirection).clamp().oneMinus().pow(4); out.directDiffuse.addAssign(lux.mul(rim).mul(broad.add(0.35).clamp()).mul(vec3(0.052, 0.046, 0.042)).mul(eye.oneMinus()).div(Math.PI));
  }
  override indirect(builder: Node): void {
    super.indirect(builder);
    // An eye without a light in it is dead. If no lamp gives one, the brightest part of the room does: a soft pane above the lens.
    const { reflectedLight, irradiance } = builder.context, { eye, oral } = this.parts, r = positionViewDirection.negate().reflect(normalView), pane = smoothstep(0.15, 0.10, r.xy.sub(vec2(-0.17, 0.02)).length()).mul(r.z.greaterThan(0).select(1, 0));
    // It counts as direct light: the lids darken the eye on the screen and would put it out, and the lamp's own glint dies in their shadow.
    reflectedLight.directSpecular.addAssign(irradiance.mul(0.22).add(float(0.045).div(frame.exposure)).mul(pane).mul(eye));
    // Light also reaches teeth through the lips and cheeks. Without it an open mouth is a black hole. It counts as direct light, because the
    // darkening of corners on the screen would take it away again.
    reflectedLight.directDiffuse.addAssign(irradiance.mul(0.22).add(float(0.022).div(frame.exposure)).mul(diffuseColor.rgb).mul(oral));
  }
}

export class HairLight extends Physical {
  private readonly shine: Node;
  constructor(shine: Node) { super(); this.shine = shine; }
  override direct(lamp: Lamp, builder: Node): void {
    void builder; const { lightDirection: l, lightColor: lux, reflectedLight: out } = lamp, v = positionViewDirection;
    // Along the strand: the way v grows on the card.
    const x = dFdx(positionView), y = dFdy(positionView), a = dFdx(uv()), b = dFdy(uv()), t = y.mul(a.x).sub(x.mul(b.x)).mul(a.x.mul(b.y).sub(a.y.mul(b.x)).sign()).normalize().toConst(), n = normalView;
    const h = l.add(v).normalize(), lobe = (shift: number, power: number): Node => { const c = t.add(n.mul(shift)).normalize().dot(h); return c.mul(c).oneMinus().max(0).sqrt().pow(power); };
    const lit = n.dot(l), wrap = lit.add(0.45).div(1.45).clamp(), edge = smoothstep(-0.25, 0.35, lit), behind = v.dot(l).negate().clamp().pow(6).mul(0.9);
    out.directDiffuse.addAssign(lux.mul(diffuseColor.rgb).mul(wrap.mul(0.6).add(behind)).div(Math.PI));
    out.directSpecular.addAssign(lux.mul(edge).mul(lobe(-0.10, 90).mul(0.015).add(vec3(diffuseColor.rgb).mul(1.3).add(0.002).mul(lobe(0.14, 34)).mul(0.12))).mul(this.shine));
  }
}

export class ClothLight extends Physical {
  private readonly fuzz: Node;
  /** fuzz: 0 smooth, 1 a brushed jersey whose loose fibres glow at the edge. */
  constructor(fuzz: Node) { super(); this.fuzz = fuzz; }
  override direct(lamp: Lamp, builder: Node): void {
    super.direct(lamp, builder); const { lightDirection: l, lightColor: lux, reflectedLight: out } = lamp, n = normalView, lit = n.dot(l), rim = n.dot(positionViewDirection).clamp().oneMinus();
    out.directDiffuse.addAssign(lux.mul(this.fuzz).mul(diffuseColor.rgb.mul(0.8).add(0.012)).mul(rim.pow(3).mul(lit.add(0.4).clamp()).mul(0.9).add(lit.add(0.25).div(1.25).clamp().sub(lit.clamp()).mul(0.6))).div(Math.PI));
  }
}

/** A standard material with one of the lights above. `surface()` still works on it. */
export class LitMaterial extends THREE.MeshStandardNodeMaterial {
  static override get type(): string { return 'LitMaterial'; }
  private readonly model: () => unknown;
  constructor(parameters: ConstructorParameters<typeof THREE.MeshStandardNodeMaterial>[0], model: () => unknown) { super(parameters); this.model = model; }
  override setupLightingModel(): THREE.PhysicalLightingModel { return this.model() as THREE.PhysicalLightingModel; }
}
