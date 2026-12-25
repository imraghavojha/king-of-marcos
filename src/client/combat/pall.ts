import * as T from 'three/webgpu';
import { OVER, reached } from '../../shared/gust.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { tsl, type Node } from '../render/tsl.ts';
import { lighting } from './lighting.ts';
import { pall } from './wear.ts';

const { Break, Fn, If, Loop, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, float, int, mix, positionGeometry, smoothstep, uniform, uniformArray, vec2, vec3, vec4 } = tsl;

/** Directions in which it asks how far the next house is. */
export const WAYS = 32;
/** How thick it is: light that is lost per metre. At 3 m one sees a body, at 5 m its outline, at 7 m nothing. */
const THICK = .7;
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
}

/** In dust the light goes round so often that little of the sun's own colour is left. Without this the dust of a house was brown towards evening. */
export const greyer = (light: Node, share: Node | number): Node => { const c = light.toConst(); return mix(c, vec3(c.dot(vec3(.2126, .7152, .0722))), share); };

/** How far it can run on every side: houses stop it, cars and what has just fallen do not. The simulation asks the same (src/sim/gust.ts). */
export function ways(from: Vec3, far: number, ctx: Pick<ClientContext, 'world'>): number[] {
  return Array.from({ length: WAYS }, (_, k) => {
    const a = k / WAYS * 2 * Math.PI, dir: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    let gone = 0;
    for (let tries = 0; tries < 8 && gone < far; tries++) {
      const hit = ctx.world.raycast([from[0] + dir[0] * gone, from[1] + OVER, from[2] + dir[2] * gone], dir, far - gone);
      if (!hit) break;
      gone += hit.distance;
      if (hit.building >= 0) return gone;
      gone += .1;
    }
    return far;
  });
}

/**
 * The air in the street when a house has come down, or a wall of dust runs out from where a piece struck (src/shared/gust.ts). Not clouds
 * in front of a picture but one low dome of dust, worked out per pixel along the way to what stands there. So it rolls over rubble, cars
 * and people from the ground up, whoever is near stays a shape, and it thins from above. The clouds of haze.ts are its torn edge.
 */
export class Pall {
  private readonly mesh: T.Mesh;
  private readonly at = uniform(new T.Vector3());
  /** Metres it has run, metres high, how thick, seconds since it began. */
  private readonly form = uniform(new T.Vector4());
  private readonly tint = uniform(new T.Color());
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
    const api = lighting(ctx)!, noise = api.surfaceNoise, steps = ctx.tier === 'high' ? 9 : 6, { at, form, walls } = this, sun = api.environment.sunDirection as Node;
    const sheet = this.hangs.mul(vec4(positionGeometry, 1)).xyz;
    // How much dust there is in a place, and how much of the sun gets there.
    const inside = (p: Node): Node => {
      const off = p.sub(at).toConst(), along = off.xz.length().toConst(), turn = off.z.atan(off.x).div(2 * Math.PI).add(1).fract().mul(WAYS).toConst(), k = turn.floor().toConst();
      const wall = mix(walls.element(int(k)), walls.element(int(k.add(1).mod(WAYS))), turn.sub(k)).toConst();
      const age = form.w, slow = age.mul(.012);
      const big = noise(p.xz.mul(.043).add(vec2(p.y.mul(.031).sub(slow), p.y.mul(.022)))).level(0).r, mid = noise(vec2(p.x.add(p.z.mul(.73)).mul(.092), p.y.mul(.12).sub(age.mul(.03)))).level(0).g, fine = noise(p.xz.mul(.21).add(vec2(slow, p.y.mul(.19)))).level(0).b;
      const lumps = big.sub(.5).mul(.9).add(mid.sub(.5).mul(.7)).add(fine.sub(.5).mul(.3)).toConst();
      const up = off.y.max(0).div(form.y).toConst(), out = along.div(form.x.max(.1)).toConst();
      const body = float(1).sub(out.mul(out)).sub(up.mul(up)).add(lumps).toConst();
      return vec2(smoothstep(0, .3, body).mul(smoothstep(wall.add(.9), wall.sub(.2), along)).mul(lumps.add(1)).mul(mix(1, .45, up.clamp())), body);
    };
    const shade = Fn(() => {
      const whole = sheet.toVarying('pallSheet').sub(cameraPosition).toConst(), length = whole.length().toConst(), ray = whole.div(length).toConst();
      const solid = api.exactDistance().mul(length.div(SHEET)).toConst();
      // The way through the dome, a little larger than it is, because its lumps stand out.
      const size = vec3(form.x.mul(1.35).add(.5), form.y.mul(1.35).add(.5), form.x.mul(1.35).add(.5)).toConst(), eye = cameraPosition.sub(at).div(size).toConst(), way = ray.div(size).toConst();
      const a = way.dot(way).toConst(), b = eye.dot(way).toConst(), deep = b.mul(b).sub(a.mul(eye.dot(eye).sub(1))).toConst();
      const left = float(1).toVar(), light = float(0).toVar();
      If(deep.greaterThan(0), () => {
        const half = deep.sqrt().toConst(), from = b.negate().sub(half).div(a).max(.6).toConst(), to = b.negate().add(half).div(a).min(solid).min(from.add(34)).toConst(), span = to.sub(from).toConst();
        If(span.greaterThan(.05), () => {
          const jitter = api.pixelNoise().toConst();
          Loop({ start: int(0), end: int(steps), name: 's' }, ({ s }: Node) => {
            // Short steps near the eye, long ones behind.
            const u = float(s).add(jitter).div(steps).toConst(), t = from.add(span.mul(u.mul(u))).toConst(), step = span.mul(u.mul(2)).div(steps).toConst(), p = cameraPosition.add(ray.mul(t)).toConst();
            const here = inside(p).toConst(), dust = here.x.mul(smoothstep(.5, 1.9, t)).toConst();
            If(dust.greaterThan(.003), () => {
              const toward = p.sub(at).add(sun.mul(form.x.mul(.3))).div(vec3(form.x, form.y, form.x).max(.1)).toConst();
              // Bright on the side of the sun and at the top, darker inside.
              // Two level slices of the noise, one above the other. A picture pulled through the air at a slant shows its lines as a star of rays.
              const floors = p.y.mul(.45).sub(form.w.mul(.04)).toConst(), floor = floors.floor().toConst(), slice = (n: Node) => noise(p.xz.mul(.17).add(vec2(n.mul(.37), n.mul(.61)))).level(0),
                low = slice(floor).toConst(), next = slice(floor.add(1)).toConst(), curl = mix(low.g.add(low.b), next.g.add(next.b), smoothstep(0, 1, floors.sub(floor))).sub(1),
                lit = smoothstep(.95, -.25, float(1).sub(toward.dot(toward)).add(here.y.mul(.35))).mul(.6).add(.4).mul(curl.mul(.9).add(1).clamp(.45, 1.4)), thin = dust.mul(step).mul(form.z).mul(-THICK).exp().toConst();
              light.addAssign(lit.mul(left).mul(thin.oneMinus())); left.mulAssign(thin);
            });
            If(left.lessThan(.015), () => { Break(); });
          });
        });
      });
      return vec4(light, left.oneMinus(), 0, 0);
    })().toVar();
    const material = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false }), m = material as Node;
    // Tells the antialiasing where it is dithered. It wants the plain colour, not one multiplied by its cover.
    api.grainy(material); material.name = 'pall'; material.lights = false; material.userData.ownFog = true;
    // The light is asked for at the top of the dust, where the sun gets in, above the cars, the heap and what is still falling. At the sheet itself, close before the lens, whatever stands there threw its shadow on all the dust.
    const ahead = cameraPosition.add(sheet.sub(cameraPosition).normalize().mul(this.asks.x));
    m.positionNode = vec3(ahead.x, ahead.y.max(cameraPosition.y.add(this.asks.y)), ahead.z);
    m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(sheet, 1));
    m.colorNode = greyer(api.smokeLight(this.tint, shade.x.div(shade.y.max(1e-3))), .6);
    m.opacityNode = shade.y;
    this.mesh = new T.Mesh(new T.PlaneGeometry(2, 2, 10, 6), material);
    this.mesh.frustumCulled = this.mesh.visible = this.mesh.matrixAutoUpdate = false;
    // Before its own clouds and before the fire of a gun, which has to be seen in it.
    this.mesh.renderOrder = 16; this.mesh.name = 'pall';
    ctx.scene.add(this.mesh);
  }
  begin(from: Vec3, roll: Roll, age = 0) {
    const { weather } = this.ctx.environment;
    this.roll = roll; this.age = age; this.rain = weather === 'rain' || weather === 'storm' ? .4 : 1;
    this.at.value.fromArray(from); this.tint.value.setHex(roll.tint ?? 0xe2dbd0);
    // Under a ceiling the sun above the roof counts for nothing.
    const eye = this.ctx.camera.position;
    if (this.ctx.world.raycast([eye.x, eye.y + .3, eye.z], [0, 1, 0], 14)) this.asks.value.set(6, 1); else this.asks.value.set(18, 14);
    this.walls.array.splice(0, WAYS, ...ways(from, (roll.wide ?? 0) + roll.far, this.ctx));
  }
  /** Whether it comes from the same fall as something that strikes there now. */
  same(from: Vec3) { return this.age >= 0 && this.age < 1.6 && Math.hypot(from[0] - this.at.value.x, from[2] - this.at.value.z) < 16; }
  /** Seconds it is still to be seen. */
  get left() { return this.age < 0 ? 0 : pall.lasts - this.age; }
  end() { this.age = -1; this.mesh.visible = false; }
  /** Share of the light from a place that gets through to the lens. Clouds are drawn after the dome, so they have to know what lies in front of them. */
  through(at: T.Vector3): number {
    if (this.age < 0) return 1;
    const eye = this.ctx.camera.position, from = this.at.value, form = this.form.value, way = eye.distanceTo(at);
    let sum = 0;
    for (let i = 0; i < 6; i++) {
      const k = (i + .5) / 6, x = eye.x + (at.x - eye.x) * k - from.x, y = Math.max(0, eye.y + (at.y - eye.y) * k - from.y) / Math.max(.1, form.y), z = eye.z + (at.z - eye.z) * k - from.z;
      sum += Math.min(1, Math.max(0, (1 - (x * x + z * z) / Math.max(.01, form.x * form.x) - y * y) / .3));
    }
    return Math.exp(-THICK * form.z * sum / 6 * Math.max(0, way - 1.2));
  }
  /** Whether it is there in this picture. */
  update(dt: number): boolean {
    if (this.age < 0) return false;
    if ((this.age += dt) > pall.lasts) { this.end(); return false; }
    const { camera } = this.ctx, { far, speed, high, wide = 0 } = this.roll, s = this.age, tall = Math.tan(camera.fov * Math.PI / 360) * SHEET * 1.25;
    this.form.value.set(wide * Math.min(1, .4 + s * 2) + reached({ t: 0, at: [0, 0, 0], far, speed }, s), high * pall.high(s), pall.thick(s) * (this.roll.thick ?? 1) * this.rain, s);
    this.mesh.visible = true;
    this.hangs.value.compose(camera.position, camera.quaternion, SCALE.set(tall * camera.aspect, tall, 1)).multiply(FORTH);
    return true;
  }
}
const SCALE = new T.Vector3(), FORTH = new T.Matrix4().makeTranslation(0, 0, -SHEET);
