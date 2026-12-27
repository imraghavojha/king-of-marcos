import * as T from 'three/webgpu';
import { OVER, reached } from '../../shared/gust.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { tsl, type Node } from '../render/tsl.ts';
import { before, beside } from './clear.ts';
import { lighting } from './lighting.ts';
import { BILLOW, mean, pall } from './wear.ts';

const { Break, Fn, If, Loop, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, float, int, mix, positionGeometry, smoothstep, texture3D, uniform, uniformArray, vec2, vec3, vec4 } = tsl;

/** Directions in which it asks how far the next house is. */
export const WAYS = 32;
/** Metres in front of the lens at which the sheet hangs that it is drawn on. */
const SHEET = 2.5;

export interface Roll {
  /** Metres it runs, metres per second at first (as in src/shared/gust.ts), metres high at most. */
  far: number; speed?: number; high: number;
  /** Half the width of what fell: it is there at once. */
  wide?: number;
  /** Share of the thickness of a fallen house. Less where one should still make out people at eight metres. Default 1. */
  thick?: number;
  tint?: number;
  /**
   * A house seen from far away (`tongues` of a front): its edge is torn into low tongues with high heads between them, one of them comes to whoever looks,
   * its billows are half as large again, its foot is brown, and it takes longer to climb and to tear open.
   */
  tongues?: true;
  /** It goes that way and to both sides, and not back (`side` of a front, turned into the world). */
  side?: readonly [number, number];
}
/** Metres it still swells the other way. */
const BACK = 0.6;
/** What the earth it tears along takes from its light. Its own tint is nearly lost in `greyer`. */
export const EARTH=[.8,.69,.57] as const;
/** Share of its reach that is missing between two tongues, and how much slower such a cloud wears. */
const TORN=.62,SLOW=.62,/** It is as many times wider across the way to him: what fell was a house front, not a point. */ BROAD=1.6;
/** Share of the reach towards (x, z), if a tongue goes towards (tx, tz): both of length 1. The shader works out the same. */
export function tongue(x:number,z:number,tx:number,tz:number) {
  const on=x*tx+z*tz,side=(z*tx-x*tz)/BROAD,turn=Math.atan2(side,on);
  return 1/Math.hypot(on,side)*(1-TORN*(.5-.5*(.5*Math.cos(turn*3)+.3*Math.cos(turn*5)+.2*Math.cos(turn*8))));
}

/** In dust the light goes round so often that little of the sun's own colour is left. Without this the dust of a house was brown towards evening. */
export const greyer = (light: Node, share: Node | number): Node => { const c = light.toConst(); return mix(c, vec3(c.dot(vec3(.2126, .7152, .0722))), share); };

/** How far it can run on every side: houses stop it, cars and what has just fallen do not. The simulation asks the same (src/sim/gust.ts). */
export function ways(from: Vec3, far: number, ctx: Pick<ClientContext, 'world'>, side?: readonly [number, number]): number[] {
  return Array.from({ length: WAYS }, (_, k) => {
    const a = k / WAYS * 2 * Math.PI, dir: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    const back = side ? -(dir[0] * side[0] + dir[2] * side[1]) : 0, limit = back > 0 ? Math.min(far, BACK / back) : far;
    let gone = 0;
    for (let tries = 0; tries < 8 && gone < limit; tries++) {
      const hit = ctx.world.raycast([from[0] + dir[0] * gone, from[1] + OVER, from[2] + dir[2] * gone], dir, limit - gone);
      if (!hit) break;
      gone += hit.distance;
      if (hit.building >= 0) return gone;
      gone += .1;
    }
    return limit;
  });
}

/**
 * The air in the street when a house has come down, or a wall of dust runs out from where a piece struck (src/shared/gust.ts). Not clouds
 * in front of a picture but one low dome of dust, worked out per pixel along the way to what stands there. So it rolls over rubble, cars
 * and people from the ground up, and whoever is near stays a shape. Inside it is made of billows of two to five metres that roll towards
 * whoever looks, over him and past him, bright on the side of the sun and dark in between. They tear open from above (`pall` in wear.ts).
 * The clouds of haze.ts are its torn edge.
 */
export class Pall {
  private readonly mesh: T.Mesh;
  private readonly at = uniform(new T.Vector3());
  /** Metres it has run, metres high, how thick, seconds since it began. */
  private readonly form = uniform(new T.Vector4());
  private readonly tint = uniform(new T.Color());
  /** Metres the billows have rolled on: towards the lens, and up. */
  private readonly rolls = uniform(new T.Vector3());
  /** How much they have swollen, how far torn open, how much dust lies between them. */
  private readonly state = uniform(new T.Vector3(1, 0, 0));
  private readonly to = new T.Vector3();
  /** Where a tongue goes, and 1 if it has any. */
  private readonly tongues = uniform(new T.Vector3(1, 0, 0));
  /** Where the sheet hangs in the world. */
  private readonly hangs = uniform(new T.Matrix4());
  private readonly walls: Node = uniformArray(new Array(WAYS).fill(30), 'float');
  /** How far ahead and how high above the eye the light is asked for. */
  private readonly asks = uniform(new T.Vector2(18, 14));
  private readonly ctx: ClientContext;
  private roll: Roll = { far: 1, high: 1 };
  private rain = 1;
  /** Seconds since it began, or less than nothing if there is none. */
  age = -1;
  constructor(ctx: ClientContext) {
    this.ctx = ctx;
    const api = lighting(ctx)!, steps = ctx.tier === 'high' ? 9 : 6, { at, form, walls } = this, sun = api.environment.sunDirection as Node;
    const sheet = this.hangs.mul(vec4(positionGeometry, 1)).xyz;
    const { rolls, state } = this, shapes = api.render.shapes!;
    // Where a place of the air was when it all began. Near the ground it lags behind, so the billows roll over their own feet.
    const was = (off: Node): Node => off.sub(rolls.mul(vec3(1, 0, 1)).mul(off.y.div(4).clamp().mul(.1).add(.9))).sub(vec3(0, rolls.y, 0)).div(state.x);
    // Billows, about -1 to 1. Real volume: a flat pattern pulled through the air stands there as stripes.
    const lumps = (was: Node): Node => { const n = texture3D(shapes, was.div(11), 0).toConst(); return n.r.sub(.67).mul(1.6).add(n.g.sub(.48).mul(1.5)); };
    const { tongues } = this, times = (a: Node, b: Node): Node => vec2(a.x.mul(b.x).sub(a.y.mul(b.y)), a.x.mul(b.y).add(a.y.mul(b.x))).toConst();
    /** 1 in the middle of the dome, 0 at its edge. */
    const within = (off: Node): Node => {
      // Angles from the tongue that comes to whoever looks, three, five and eight times over: no atan, as this is asked twice in every step.
      const lies = vec2(off.xz.dot(tongues.xy), off.z.mul(tongues.x).sub(off.x.mul(tongues.y)).div(tongues.z.mul(BROAD - 1).add(1))).toConst(), far = lies.dot(lies).toConst(), one = lies.div(far.sqrt().max(.01)).toConst(), two = times(one, one), three = times(two, one), five = times(three, two), eight = times(five, three);
      const lobe = three.x.mul(.5).add(five.x.mul(.3)).add(eight.x.mul(.2)).toConst(), reach = form.x.mul(lobe.mul(.5).sub(.5).mul(TORN).mul(tongues.z).add(1)).toConst();
      const out = far.div(reach.mul(reach).max(.01)).toConst(), up = off.y.max(0).div(form.y.mul(lobe.mul(-.45).mul(out.min(1)).mul(tongues.z).add(1)));
      return float(1).sub(out).sub(up.mul(up));
    };
    /** How thick it is in a place: how far inside, how high up as a share, `t` metres from the lens. */
    const thickness = (off: Node, t: Node, inside: Node, up: Node, hero: Node): { big: Node; dust: Node } => {
      const old = was(off).toConst(), big = lumps(old).toConst(), fine = texture3D(shapes, old.div(3.1).add(vec3(.3, .1, .7)), 0).g.sub(.48).mul(.75).toConst();
      const body = inside.mul(1.6).min(.42).add(big).add(fine).sub(state.y.mul(up.mul(1.6).clamp().mul(.75).add(.55)));
      const between = state.z.mul(inside.mul(3).clamp()).mul(.3).add(inside.mul(2).clamp().mul(.05));
      // Houses stop it, but not above their roofs and not with a straight edge: that stood in the air as a star of rays.
      const along = off.xz.length().toConst(), turn = off.z.atan(off.x).div(2 * Math.PI).add(1).fract().mul(WAYS).toConst(), k = turn.floor().toConst(), wall = mix(walls.element(int(k)), walls.element(int(k.add(1).mod(WAYS))), turn.sub(k)).toConst();
      // Whoever is near stays a shape, and right before the lens there is nothing. Beyond him it is as thick as it can be.
      return { big, dust: smoothstep(0, state.y.mul(.6).add(.34), body).mul(BILLOW).max(between).mul(smoothstep(.5, 4.6, t).add(smoothstep(3.2, 5.2, t).mul(1.4))).mul(before(hero, t)).mul(smoothstep(wall.add(2.2), wall, along.add(big.mul(1.5))).max(smoothstep(4, 9, off.y))).mul(form.z).toConst() };
    };
    /** The way through the dome, a little larger than it is, because its lumps stand out. `deep` is above 0 where a line meets it. */
    const crossing = (eye: Node, ray: Node): { deep: Node; from: Node; to: Node } => {
      // It is wider across the way to him only. With a wide one all round, the way through it was used up before the house.
      const reach = form.x.mul(1.3).add(.5).toConst(), size = vec3(reach, form.y.mul(tongues.z.mul(.4).add(1.3)).add(.5), reach.mul(tongues.z.mul(BROAD - 1).add(1))).toConst(), turned = (v: Node): Node => vec3(v.xz.dot(tongues.xy), v.y, v.z.mul(tongues.x).sub(v.x.mul(tongues.y))), e = turned(eye).div(size).toConst(), way = turned(ray).div(size).toConst();
      const a = way.dot(way).toConst(), b = e.dot(way).toConst(), deep = b.mul(b).sub(a.mul(e.dot(e).sub(1))).toConst(), half = deep.max(0).sqrt().toConst(), from = b.negate().sub(half).div(a).max(.6).toConst();
      return { deep, from, to: b.negate().add(half).div(a).min(from.add(tongues.z.mul(16).add(24))).toConst() };
    };
    const shade = Fn(() => {
      const whole = sheet.toVarying('pallSheet').sub(cameraPosition).toConst(), length = whole.length().toConst(), ray = whole.div(length).toConst();
      const solid = api.exactDistance().mul(length.div(SHEET)).toConst();
      const eye = cameraPosition.sub(at).toConst(), { deep, from, to } = crossing(eye, ray);
      const left = float(1).toVar(), light = float(0).toVar(), foot = float(0).toVar();
      If(deep.greaterThan(0), () => {
        const span = to.sub(from).toConst();
        If(span.greaterThan(.05).and(solid.greaterThan(from)), () => {
          const jitter = api.pixelNoise().toConst(), hero = beside(ray).toConst();
          Loop({ start: int(0), end: int(steps), name: 's' }, ({ s }: Node) => {
            // Short steps near the eye, long ones behind. They are the same whatever stands there and only end at it: with steps of its
            // own every tree stood in the thickest dust as a pale outline.
            const near = from.add(span.mul(float(s).div(steps).pow(1.7))).toConst(), next = from.add(span.mul(float(s).add(1).div(steps).pow(1.7))).toConst();
            If(near.greaterThan(solid), () => { Break(); });
            const t = mix(near, next, jitter).min(solid).toConst(), step = next.min(solid).sub(near).toConst(), off = eye.add(ray.mul(t)).toConst();
            const inside = within(off).toConst(), up = off.y.max(0).div(form.y).toConst();
            If(inside.greaterThan(-.7), () => {
              const { big, dust } = thickness(off, t, inside, up, hero);
              If(dust.greaterThan(.003), () => {
                // Bright where there is less dust a step nearer to the sun, dark in the hollows, darker towards the ground and in the depth of it all.
                const sunward = lumps(was(off.add(sun.mul(1.3)))).toConst(), relief = smoothstep(-.45, .5, big.sub(sunward).sub(sunward.mul(.35)).add(.02));
                const depth = smoothstep(1.5, 0, within(off.add(sun.mul(form.x.mul(.12).add(1.5))))).mul(.4).add(.6), low = mix(1, smoothstep(-.5, 5, off.y).mul(.4).add(.6), smoothstep(.5, 1.2, form.w));
                // From far away its hollows are not black, or it is a ball of cotton.
                const full = relief.mul(depth).mul(low).mul(1.4).add(.05).min(1).toConst(), lit = mix(full, full.mul(.42).add(depth.mul(low).mul(.36)), tongues.z), thin = dust.mul(step).negate().exp().toConst();
                light.addAssign(lit.mul(left).mul(thin.oneMinus())); foot.addAssign(smoothstep(.55, .05, up).mul(left).mul(thin.oneMinus())); left.mulAssign(thin);
              });
            });
            If(left.lessThan(.015), () => { Break(); });
          });
        });
      });
      return vec4(light, left.oneMinus(), foot, 0);
    })().toVar();
    const material = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false }), m = material as Node;
    // Tells the antialiasing where it is dithered. It wants the plain colour, not one multiplied by its cover.
    api.grainy(material); material.name = 'pall'; material.lights = false; material.userData.ownFog = true;
    // The light is asked for at the top of the dust, where the sun gets in, above the cars, the heap and what is still falling. At the sheet itself, close before the lens, whatever stands there threw its shadow on all the dust.
    const ahead = cameraPosition.add(sheet.sub(cameraPosition).normalize().mul(this.asks.x));
    m.positionNode = vec3(ahead.x, ahead.y.max(cameraPosition.y.add(this.asks.y)), ahead.z);
    // Its depth says nothing (nothing is tested against it), so it lies in the middle of what the lens sees. When a car or a wall right before the lens is
    // left out, the picture begins metres further on (`near` in core/camera.ts): behind the sheet. With its real depth all the dust was gone then.
    m.vertexNode = Fn(() => { const flat = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(sheet, 1)).toConst(); return vec4(flat.xy, flat.w.mul(0.5), flat.w); })();
    // The side of the sun keeps some of its warmth, the hollows are grey.
    const lit = shade.x.div(shade.y.max(1e-3)).clamp().toConst();
    m.colorNode = greyer(api.smokeLight(this.tint, lit), mix(.92, .12, lit)).mul(mix(vec3(1), vec3(...EARTH), shade.z.div(shade.y.max(1e-3)).clamp().mul(tongues.z)));
    m.opacityNode = shade.y;
    this.mesh = new T.Mesh(new T.PlaneGeometry(2, 2, 10, 6), material);
    this.mesh.frustumCulled = this.mesh.visible = this.mesh.matrixAutoUpdate = false;
    // Before its own clouds and before the fire of a gun, which has to be seen in it.
    this.mesh.renderOrder = 16; this.mesh.name = 'pall';
    ctx.scene.add(this.mesh);
    // The same dust once more, only how much light it leaves, for the fire that stands in it (render/dust.ts). Fewer steps do: nobody sees it itself.
    const looks = 6;
    const left = (metres: Node): Node => Fn(() => {
      const ray = sheet.toVarying('pallSheet').sub(cameraPosition).normalize().toConst(), eye = cameraPosition.sub(at).toConst(), { deep, from, to } = crossing(eye, ray), sum = vec4(0).toVar(), span = to.sub(from).toConst();
      If(deep.greaterThan(0).and(span.greaterThan(.05)), () => {
        const hero = beside(ray).toConst();
        Loop({ start: int(0), end: int(looks), name: 's' }, ({ s }: Node) => {
          const near = from.add(span.mul(float(s).div(looks).pow(1.7))).toConst(), next = from.add(span.mul(float(s).add(1).div(looks).pow(1.7))).toConst(), t = near.add(next).mul(.5).toConst(), off = eye.add(ray.mul(t)).toConst(), inside = within(off).toConst();
          If(inside.greaterThan(-.7), () => { sum.addAssign(metres.sub(near).clamp(0, next.sub(near)).mul(thickness(off, t, inside, off.y.max(0).div(form.y), hero).dust)); });
        });
      });
      return sum.negate().exp();
    })();
    const twin = api.dustMaterial(left, 'pall, light left'); (twin as Node).vertexNode = m.vertexNode;
    api.render.dust.add(new T.Mesh(this.mesh.geometry, twin), () => {
      if (this.age < 0) return null;
      const eye = ctx.camera.position, from = this.at.value, wide = this.form.value.x * 1.3 + .5, d = Math.hypot(eye.x - from.x, eye.y - from.y, eye.z - from.z);
      return [Math.max(.6, d - wide), d + wide];
    });
    LIVE.push(this);
  }
  begin(from: Vec3, roll: Roll, age = 0) {
    const { weather } = this.ctx.environment;
    this.roll = roll; this.age = age; this.rain = weather === 'rain' || weather === 'storm' ? .4 : 1;
    this.at.value.fromArray(from); this.tint.value.setHex(roll.tint ?? (roll.tongues ? 0xb9ab97 : 0xe2dbd0));
    // Under a ceiling the sun above the roof counts for nothing.
    const eye = this.ctx.camera.position;
    // They roll towards whoever looks. Each player has his own billows, but the same edge and the same height.
    this.to.set(eye.x - from[0], 0, eye.z - from[2]); if (this.to.lengthSq() < 1) this.to.set(1, 0, 0); this.to.normalize();
    this.tongues.value.set(this.to.x, this.to.z, roll.tongues ? 1 : 0);
    if (this.ctx.world.raycast([eye.x, eye.y + .3, eye.z], [0, 1, 0], 14)) this.asks.value.set(6, 1); else this.asks.value.set(18, 14);
    this.walls.array.splice(0, WAYS, ...ways(from, (roll.wide ?? 0) + roll.far, this.ctx, roll.side));
  }
  /** Share of it that is left in a place because of what stops it on that side, as the shader works it out. */
  private lets(x: number, y: number, z: number): number {
    if (!this.roll.side) return 1;
    const turn = ((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * WAYS, k = Math.floor(turn), all = this.walls.array as number[], wall = all[k % WAYS] + (all[(k + 1) % WAYS] - all[k % WAYS]) * (turn - k);
    return Math.max(1 - Math.min(1, Math.max(0, (Math.hypot(x, z) - wall) / 2.2)), Math.min(1, Math.max(0, (y - 4) / 5)));
  }
  /** Whether it comes from the same fall as something that strikes there now. */
  same(from: Vec3) { return this.age >= 0 && this.age < 1.6 && Math.hypot(from[0] - this.at.value.x, from[2] - this.at.value.z) < 16; }
  /** Seconds as src/client/combat/wear.ts counts them. */
  private get worn() { return this.age * (this.roll.tongues ? SLOW : 1); }
  /** Seconds it is still to be seen. */
  get left() { return this.age < 0 ? 0 : (pall.lasts - this.worn) * this.age / Math.max(this.worn, 1e-3); }
  end() { this.age = -1; this.mesh.visible = false; }
  /** Share of the light from a place that gets through to the lens. Clouds are drawn after the dome, so they have to know what lies in front of them. */
  through(at: T.Vector3): number {
    if (this.age < 0) return 1;
    const eye = this.ctx.camera.position, from = this.at.value, form = this.form.value, way = eye.distanceTo(at);
    let sum = 0;
    for (let i = 0; i < 6; i++) {
      const k = (i + .5) / 6, x = eye.x + (at.x - eye.x) * k - from.x, y = Math.max(0, eye.y + (at.y - eye.y) * k - from.y) / Math.max(.1, form.y), z = eye.z + (at.z - eye.z) * k - from.z;
      sum += mean(1 - (x * x + z * z) / Math.max(.01, form.x * form.x) - y * y, y, this.worn) * this.lets(x, y * form.y, z);
    }
    return Math.exp(-BILLOW * form.z * sum / 6 * Math.max(0, way - 1.8));
  }
  /** Whether somebody there breathes it: from when its edge reaches him until it has torn open. */
  chokes(x: number, y: number, z: number) {
    const from = this.at.value, form = this.form.value;
    return this.age > .3 && this.worn < 5 && form.z > .2 && y > from.y - 2 && y < from.y + form.y && Math.hypot(x - from.x, z - from.z) < form.x * .9 && this.lets(x - from.x, y - from.y, z - from.z) > .3;
  }
  /** Whether it is there in this picture. */
  update(dt: number): boolean {
    if (this.age < 0) return false;
    this.age += dt;
    if (this.worn > pall.lasts) { this.end(); return false; }
    const { camera } = this.ctx, { far, speed, high, wide = 0, tongues } = this.roll, s = this.age, w = this.worn, tall = Math.tan(camera.fov * Math.PI / 360) * SHEET * 1.25;
    const run = reached({ t: 0, at: [0, 0, 0], far, speed }, s);
    this.form.value.set(tongues ? Math.max(wide * Math.min(1, .4 + s * 2), run) : wide * Math.min(1, .4 + s * 2) + run, high * pall.high(w), pall.thick(w) * (this.roll.thick ?? 1) * this.rain, s);
    const on = run * .62 + s * .7;
    this.rolls.value.set(this.to.x * on, s * .35, this.to.z * on); this.state.value.set((.75 + .5 * Math.min(1, s / 3) ** 2 * (3 - 2 * Math.min(1, s / 3))) * (tongues ? 2.5 : 1), pall.open(w), pall.fill(w));
    this.mesh.visible = true;
    this.hangs.value.compose(camera.position, camera.quaternion, SCALE.set(tall * camera.aspect, tall, 1)).multiply(FORTH);
    return true;
  }
}
/** Share of the light from a place that comes through all the dust of houses. For what is drawn after the dome and before its clouds. */
export const behind = (at: T.Vector3): number => LIVE.reduce((left, p) => left * p.through(at), 1);
const LIVE: Pall[] = [], SCALE = new T.Vector3(), FORTH = new T.Matrix4().makeTranslation(0, 0, -SHEET);
