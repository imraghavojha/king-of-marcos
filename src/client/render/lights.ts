import * as THREE from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';
import { tsl, type Node } from './tsl.ts';
import { frame } from './uniforms.ts';

const { Fn, If, Loop, Break, textureLoad, ivec2, int, vec3, vec4, smoothstep, uniform, renderGroup } = tsl;

export interface LightOptions {
  position: Vec3;
  color?: THREE.ColorRepresentation;
  candela: number;
  /** Metres at which the light has faded to nothing. */
  radius: number;
  /** Spot lights only: where it points, half angle in radians and how soft the edge is, 0..1. */
  direction?: Vec3; angle?: number; softness?: number;
  /** 0 steady, 1 wild fire. */
  flicker?: number;
  /** Keeps the light inside a room. */
  room?: THREE.Box3;
  /** Seconds until it is gone. Fades out. */
  seconds?: number;
}

export class LocalLight {
  readonly position = new THREE.Vector3(); readonly color = new THREE.Color(1, 1, 1); readonly direction = new THREE.Vector3(0, -1, 0);
  candela = 0; radius = 1; angle = Math.PI; softness = 0.3; flicker = 0; spot = false; room: THREE.Box3 | null = null;
  life = Infinity; age = 0; readonly seed = Math.random() * 100; alive = true;
  constructor(options: LightOptions) { this.set(options); }
  set(options: Partial<LightOptions>): this {
    if (options.position) this.position.fromArray(options.position);
    if (options.color !== undefined) this.color.set(options.color);
    if (options.candela !== undefined) this.candela = options.candela;
    if (options.radius !== undefined) this.radius = options.radius;
    if (options.direction) { this.direction.fromArray(options.direction).normalize(); this.spot = true; }
    if (options.angle !== undefined) this.angle = options.angle;
    if (options.softness !== undefined) this.softness = options.softness;
    if (options.flicker !== undefined) this.flicker = options.flicker;
    if (options.room !== undefined) this.room = options.room;
    if (options.seconds !== undefined) { this.life = options.seconds; this.age = 0; }
    return this;
  }
  remove(): void { this.alive = false; }
}

// The view is cut into cells. Each cell lists the lights that touch it, so a pixel only looks at those.
const X = 24, Y = 14, Z = 24, NEAR = 0.6, FAR = 420;
const CELLS = X * Y * Z, LIST = 256 * 80, MOST = 512, ROWS = 5;
const sheet = (width: number, height: number, format: THREE.PixelFormat, parts: number): THREE.DataTexture => {
  const texture = new THREE.DataTexture(new Float32Array(width * height * parts), width, height, format, THREE.FloatType);
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
};
const lightSheet = sheet(MOST, ROWS, THREE.RGBAFormat, 4), cellSheet = sheet(X * Y, Z, THREE.RGBAFormat, 4), listSheet = sheet(256, 80, THREE.RedFormat, 1);
const lightData = lightSheet.image.data as Float32Array, cellData = cellSheet.image.data as Float32Array, listData = listSheet.image.data as Float32Array;
const active = uniform(0).setGroup(renderGroup);
const LOG = Z / Math.log(FAR / NEAR);

/** Set each frame from the camera, so the cells can be found from a vertex shader too. */
export class Lights {
  readonly all: LocalLight[] = [];
  /** three.js lights found in the scene last frame. */
  adopted: THREE.Light[] = []; adopting = false;
  private readonly wrapped = new WeakMap<THREE.Light, LocalLight>();
  private readonly picked: LocalLight[] = []; private readonly weight: number[] = [];
  private readonly bounds = new Int32Array(MOST * 6); private readonly counts = new Uint16Array(CELLS); private readonly starts = new Uint32Array(CELLS);
  private readonly center = new THREE.Vector3(); private readonly view = new THREE.Matrix4();
  most = 384;
  /** Brightest light near the camera in lux at the camera. Used for exposure. */
  nearbyLux = 0;

  add(options: LightOptions): LocalLight { const light = new LocalLight(options); this.all.push(light); return light; }
  /** A light that disappears by itself, for muzzle flashes and blasts. */
  flash(options: LightOptions & { seconds: number }): LocalLight { return this.add(options); }
  /** A stadium lamp bank. Reaches far and hits hard. */
  floodlight(options: { position: Vec3; target: Vec3; candela: number; angle?: number; color?: THREE.ColorRepresentation }): LocalLight {
    const [x, y, z] = options.position, [a, b, c] = options.target;
    return this.add({ position: options.position, direction: [a - x, b - y, c - z], candela: options.candela, angle: options.angle ?? 0.5, softness: 0.6, radius: Math.hypot(a - x, b - y, c - z) * 2.2, color: options.color ?? 0xf2f6ff });
  }

  update(camera: THREE.PerspectiveCamera, dt: number, time: number): void {
    const all = this.all;
    let kept = 0;
    for (const light of all) {
      light.age += dt;
      if (light.alive && light.age <= light.life) all[kept++] = light;
    }
    all.length = kept;
    this.picked.length = 0;
    this.view.copy(camera.matrixWorldInverse);
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.zoom, tanX = tanY * camera.aspect;
    this.nearbyLux = 0;
    for (const light of all) this.consider(light, tanX, tanY);
    for (const source of this.adopted) this.consider(this.adopt(source), tanX, tanY);
    if (this.picked.length > this.most) {
      const order = this.picked.map((_, i) => i).sort((a, b) => this.weight[b] - this.weight[a]).slice(0, this.most);
      const chosen = order.map((i) => this.picked[i]);
      this.picked.length = 0; this.picked.push(...chosen);
    }
    this.weight.length = 0;
    active.value = this.picked.length;
    // Nothing in view means nothing to sort or upload. Shaders check the count first.
    if (!this.picked.length) return;
    this.bin(tanX, tanY);
    this.picked.forEach((light, i) => this.write(light, i, time));
    lightSheet.needsUpdate = cellSheet.needsUpdate = listSheet.needsUpdate = true;
  }

  private adopt(source: THREE.Light): LocalLight {
    let light = this.wrapped.get(source);
    if (!light) this.wrapped.set(source, light = new LocalLight({ position: [0, 0, 0], candela: 0, radius: 1 }));
    light.position.setFromMatrixPosition(source.matrixWorld);
    light.color.copy(source.color); light.candela = source.intensity;
    const point = source as THREE.PointLight, spot = source as THREE.SpotLight;
    light.radius = point.distance || Math.min(Math.sqrt(source.intensity / 0.02), 60);
    if (spot.isSpotLight) {
      light.spot = true; light.angle = spot.angle; light.softness = spot.penumbra;
      light.direction.setFromMatrixPosition(spot.target.matrixWorld).sub(light.position).normalize();
    }
    return light;
  }

  private consider(light: LocalLight, tanX: number, tanY: number): void {
    if (light.candela <= 0) return;
    const c = this.center.copy(light.position).applyMatrix4(this.view), r = light.radius, depth = -c.z;
    const lux = light.candela * (light.color.r * 0.2126 + light.color.g * 0.7152 + light.color.b * 0.0722) / Math.max(c.lengthSq(), 9);
    if (c.lengthSq() < r * r * 4 && light.life === Infinity) this.nearbyLux = Math.max(this.nearbyLux, lux);
    if (depth + r < 0 || depth - r > FAR) return;
    if (Math.abs(c.x) - r * Math.hypot(1, tanX) > Math.max(depth, 0) * tanX || Math.abs(c.y) - r * Math.hypot(1, tanY) > Math.max(depth, 0) * tanY) return;
    if (this.picked.length >= MOST) return;
    this.picked.push(light); this.weight.push(lux * r);
  }

  private bin(tanX: number, tanY: number): void {
    const { bounds, counts, starts, center } = this;
    counts.fill(0);
    const slice = (d: number): number => Math.min(Z - 1, Math.max(0, Math.floor(Math.log(Math.max(d, NEAR) / NEAR) * LOG)));
    const each = (i: number, visit: (cell: number) => void): void => {
      const o = i * 6;
      for (let z = bounds[o + 4]; z <= bounds[o + 5]; z++) for (let y = bounds[o + 2]; y <= bounds[o + 3]; y++) for (let x = bounds[o]; x <= bounds[o + 1]; x++) visit((z * Y + y) * X + x);
    };
    this.picked.forEach((light, i) => {
      const c = center.copy(light.position).applyMatrix4(this.view), r = light.radius, depth = -c.z;
      const near = Math.max(depth - r, 0.05), o = i * 6;
      // Widest view of the ball, using its nearest depth. Slightly generous.
      const low = (v: number, tan: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor((Math.min((v - r) / (near * tan), (v - r) / ((depth + r) * tan)) * 0.5 + 0.5) * n)));
      const high = (v: number, tan: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor((Math.max((v + r) / (near * tan), (v + r) / ((depth + r) * tan)) * 0.5 + 0.5) * n)));
      bounds[o] = low(c.x, tanX, X); bounds[o + 1] = high(c.x, tanX, X);
      bounds[o + 2] = low(-c.y, tanY, Y); bounds[o + 3] = high(-c.y, tanY, Y);
      bounds[o + 4] = slice(near); bounds[o + 5] = slice(depth + r);
      each(i, (cell) => { counts[cell]++; });
    });
    let total = 0;
    for (let i = 0; i < CELLS; i++) {
      const room = Math.min(counts[i], LIST - total);
      starts[i] = total; cellData[i * 4] = total; cellData[i * 4 + 1] = 0;
      total += room; counts[i] = room;
    }
    this.picked.forEach((_, i) => each(i, (cell) => {
      const n = cellData[cell * 4 + 1];
      if (n < counts[cell]) { listData[starts[cell] + n] = i; cellData[cell * 4 + 1] = n + 1; }
    }));
  }

  private write(light: LocalLight, i: number, time: number): void {
    const put = (row: number, x: number, y: number, z: number, w: number): void => {
      const o = (row * MOST + i) * 4;
      lightData[o] = x; lightData[o + 1] = y; lightData[o + 2] = z; lightData[o + 3] = w;
    };
    const t = time * 9 + light.seed;
    const waver = 1 - light.flicker * (0.32 + 0.3 * Math.sin(t) * Math.sin(t * 1.73 + 1) + 0.2 * Math.sin(t * 3.1));
    const fade = light.life === Infinity ? 1 : (1 - light.age / light.life) ** 2;
    const power = light.candela * waver * fade;
    put(0, light.position.x, light.position.y, light.position.z, light.radius);
    put(1, light.color.r * power, light.color.g * power, light.color.b * power, light.room ? 1 : 0);
    const edge = Math.cos(light.angle), core = Math.cos(light.angle * (1 - light.softness)), scale = light.spot ? 1 / Math.max(core - edge, 1e-3) : 0;
    put(2, -light.direction.x * scale, -light.direction.y * scale, -light.direction.z * scale, light.spot ? -edge * scale : 1);
    if (light.room) { const { min, max } = light.room; put(3, min.x, min.y, min.z, 0); put(4, max.x, max.y, max.z, 0); }
  }
}

/**
 * Calls `shade` for every light that reaches a point. `direction` points at the light, `lux` is its light there.
 * Works in the vertex shader as well, because cells are found from the world position.
 */
export const eachLight = (position: Node, shade: (light: { direction: Node; lux: Node; distance: Node }) => void): void => {
  Fn(() => {
    If(active.greaterThan(0), () => {
      const view = frame.view.mul(vec4(position, 1)).xyz.toConst(), depth = view.z.negate().max(NEAR).toConst();
      const flat = view.xy.div(depth).mul(frame.lens.xy).mul(vec3(1, -1, 0).xy).mul(0.5).add(0.5);
      const cell = ivec2(flat.mul(vec3(X, Y, 0).xy).clamp(vec3(0).xy, vec3(X - 1, Y - 1, 0).xy)).toConst();
      const deep = int(depth.div(NEAR).log().mul(LOG).clamp(0, Z - 1));
      const entry = textureLoad(cellSheet, ivec2(cell.y.mul(X).add(cell.x), deep)).toConst();
      const start = int(entry.x).toConst(), count = int(entry.y).toConst();
      Loop({ start: int(0), end: int(48), name: 'n' }, ({ n }: Node) => {
        If(n.greaterThanEqual(count), () => { Break(); });
        const at = start.add(n).toConst();
        const id = int(textureLoad(listSheet, ivec2(at.mod(256), at.div(256))).r).toConst();
        const place = textureLoad(lightSheet, ivec2(id, 0)).toConst();
        const toLight = place.xyz.sub(position).toConst(), square = toLight.dot(toLight).toConst();
        If(square.lessThan(place.w.mul(place.w)), () => {
          const tint = textureLoad(lightSheet, ivec2(id, 1)).toConst(), aim = textureLoad(lightSheet, ivec2(id, 2)).toConst();
          const distance = square.sqrt().toConst(), direction = toLight.div(distance.max(1e-3)).toConst();
          const ratio = square.div(place.w.mul(place.w)), window = ratio.mul(ratio).oneMinus().max(0);
          const cone = smoothstep(0, 1, direction.dot(aim.xyz).add(aim.w));
          const power = window.mul(window).div(square.max(0.02)).mul(cone).toVar();
          If(tint.w.greaterThan(0.5), () => {
            const low = textureLoad(lightSheet, ivec2(id, 3)).xyz, high = textureLoad(lightSheet, ivec2(id, 4)).xyz;
            const inside = position.sub(low).min(high.sub(position));
            power.mulAssign(smoothstep(-0.12, 0.02, inside.x.min(inside.y).min(inside.z)));
          });
          If(power.greaterThan(0), () => { shade({ direction, lux: tint.rgb.mul(power), distance }); });
        });
      });
    });
  }, 'void')();
};
