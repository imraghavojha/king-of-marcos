import * as THREE from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';
import { tsl, type Node } from './tsl.ts';
import { frame } from './uniforms.ts';
import { CORE, Hearths } from './fires.ts';
import { PLAIN } from './quality.ts';

const { Fn, If, Loop, Break, textureLoad, float, ivec2, int, vec3, vec4, smoothstep, uniform, renderGroup } = tsl;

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
  /** true: first in line for one of the few shadows. false: never. Otherwise it is judged by how much it lights. */
  shadow?: boolean;
  /** Metres of flame, for something that burns. From 1.2 on the renderer works out its light and reach, and `candela` only says whether it is lit. See fires.ts. */
  fire?: number;
  /** Metres. How wide the thing is that glows. Nearer than this its light hardly grows any more. Without it a flash half a metre from a shoulder burns the cloth white. */
  wide?: number;
}

export class LocalLight {
  readonly position = new THREE.Vector3(); readonly color = new THREE.Color(1, 1, 1); readonly direction = new THREE.Vector3(0, -1, 0);
  candela = 0; radius = 1; fire = 0; wide = 0; angle = Math.PI; softness = 0.3; flicker = 0; spot = false; room: THREE.Box3 | null = null; shadow: boolean | undefined;
  /** Radiant power per unit of flame area. Does not change flame geometry or shadow radius. */
  firePower = 1;
  /** Set while it owns a shadow map. */
  layer = 0; matrix: THREE.Matrix4 | null = null; power = 0;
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
    if (options.shadow !== undefined) this.shadow = options.shadow;
    if (options.fire !== undefined) this.fire = options.fire;
    if (options.wide !== undefined) this.wide = options.wide;
    if (options.seconds !== undefined) { this.life = options.seconds; this.age = 0; }
    return this;
  }
  remove(): void { this.alive = false; }
}

// The view is cut into cells. Each cell lists the lights that touch it, so a pixel only looks at those.
const X = 24, Y = 14, Z = 24, NEAR = 0.6, FAR = 420;
const CELLS = X * Y * Z, MOST = 512, ROWS = 9, LIST_ROWS = 16, PAIR = 512, LIST = MOST * LIST_ROWS * 8, DEEPEST = 48;
// One sheet for everything, because a shader may only read 16 textures and materials need most of them. Rows from the top: what
// each light is, which part of the list belongs to each cell, and the list itself, eight lights to a texel.
const CELL_ROW = ROWS, LIST_ROW = ROWS + Z;
const sheet = (width: number, height: number, format: THREE.PixelFormat, parts: number): THREE.DataTexture => {
  const texture = new THREE.DataTexture(new Float32Array(width * height * parts), width, height, format, THREE.FloatType);
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
};
const lightSheet = sheet(MOST, LIST_ROW + LIST_ROWS, THREE.RGBAFormat, 4), lightData = lightSheet.image.data as Float32Array;
const LIST_OFFSET = LIST_ROW * MOST * 4;
/** Where a cell's entry sits in the sheet. */
const cellAt = (cell: number): number => ((CELL_ROW + Math.floor(cell / (X * Y))) * MOST + cell % (X * Y)) * 4;
const lastDepth = uniform(0).setGroup(renderGroup);
/** Lights that reach across everything, such as stadium banks. They come first in the sheet and every pixel looks at them, instead of filling every cell. */
const wide = uniform(0).setGroup(renderGroup);
const WIDE_FROM = 90, MOST_WIDE = 8;
const LOG = Z / Math.log(FAR / NEAR);

/** Set each frame from the camera, so the cells can be found from a vertex shader too. */
export class Lights {
  readonly all: LocalLight[] = [];
  /** three.js lights found in the scene last frame. */
  adopted: THREE.Light[] = []; adopting = false;
  private readonly wrapped = new WeakMap<THREE.Light, LocalLight>();
  readonly picked: LocalLight[] = []; private readonly weight: number[] = [];
  private readonly counts = new Uint16Array(CELLS); private readonly starts = new Uint32Array(CELLS);
  /** Cells touched by each light, one after the other, and where each light's cells end. */
  private touched = new Uint16Array(16384); private readonly ends = new Uint32Array(MOST);
  private readonly center = new THREE.Vector3(); private readonly view = new THREE.Matrix4();
  most = 384;
  /** Off for a renderer that takes the brightest few and has no use for the cells. */
  cells = true;
  /** Longest list a cell may have this frame and how many entries all lists take, for the bench. */
  depth = DEEPEST; listed = 0;
  /** Brightest light near the camera in lux at the camera. Used for exposure. */
  nearbyLux = 0;
  /** Light from the sky in lux, and the big fires that are judged by it. */
  sky = 100; readonly hearths = new Hearths();
  /** A dawn that is shown darker than it is would take the lamps down with it. This gives their light back. Flashes and big fires see to themselves. */
  spared = 1;

  add(options: LightOptions): LocalLight { const light = new LocalLight(options); this.all.push(light); return light; }
  /** A light that disappears by itself, for muzzle flashes and blasts. */
  flash(options: LightOptions & { seconds: number }): LocalLight { return this.add(options); }
  /** A stadium lamp bank. Reaches far and hits hard. */
  floodlight(options: { position: Vec3; target: Vec3; candela: number; angle?: number; color?: THREE.ColorRepresentation; shadow?: boolean }): LocalLight {
    const [x, y, z] = options.position, [a, b, c] = options.target;
    return this.add({ position: options.position, direction: [a - x, b - y, c - z], candela: options.candela, angle: options.angle ?? 0.5, softness: 0.6, radius: Math.hypot(a - x, b - y, c - z) * 2.2, color: options.color ?? 0xf2f6ff, shadow: options.shadow });
  }

  /** Works out which lights are in view and how bright each one is right now. */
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
    for (const light of all) if (!Hearths.takes(light)) this.consider(light, tanX, tanY);
    for (const light of this.hearths.update(all, this.sky, this.spared, dt, time, camera.position)) this.consider(light, tanX, tanY);
    for (const source of this.adopted) this.consider(this.adopt(source), tanX, tanY);
    // Most important first, because a cell that is too full drops the end of its list.
    const order = this.picked.map((_, i) => i).sort((a, b) => this.weight[b] - this.weight[a]), chosen = order.slice(0, this.most).map((i) => this.picked[i]);
    this.picked.length = 0; this.picked.push(...chosen);
    this.weight.length = 0;
    const far = this.picked.filter((l) => l.radius > WIDE_FROM).sort((a, b) => b.candela - a.candela).slice(0, MOST_WIDE);
    if (far.length) { const near = this.picked.filter((l) => !far.includes(l)); this.picked.length = 0; this.picked.push(...far, ...near); }
    wide.value = far.length;
    lastDepth.value = 0;
    // With no lights the depth test rejects every point, including the near slice.
    if (!this.picked.length) return;
    // A point beyond the farthest lamp sphere gets neither direct nor
    // bounced light. Include wide lights too. One metre covers rounding of
    // the view matrix and the first slice, which starts at NEAR.
    const view = this.view.elements;
    for (const light of this.picked) {
      const { x, y, z } = light.position;
      const depth = -(view[2] * x + view[6] * y + view[10] * z + view[14]);
      lastDepth.value = Math.max(lastDepth.value, depth + light.radius + 1);
      const t = time * 9 + light.seed, waver = 1 - light.flicker * (0.32 + 0.3 * Math.sin(t) * Math.sin(t * 1.73 + 1) + 0.2 * Math.sin(t * 3.1));
      light.power = light.candela * waver * (light.life === Infinity ? (Hearths.takes(light) ? 1 : this.spared) : (1 - light.age / light.life) ** 2);
    }
    if (this.cells) this.bin(tanX, tanY);
  }
  /** Sends them to the shaders, once it is known which ones cast shadows. */
  upload(): void {
    if (!this.picked.length) return;
    this.picked.forEach((light, i) => this.write(light, i));
    lightSheet.needsUpdate = true;
  }

  /** The lights a pixel at this place looks at, read back from the sheet the way the shader does. For tests. */
  at(position: THREE.Vector3, camera: THREE.PerspectiveCamera): LocalLight[] {
    const p = position.clone().applyMatrix4(camera.matrixWorldInverse), depth = Math.max(-p.z, NEAR), tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.zoom;
    if (depth > lastDepth.value) return [];
    const cell = (v: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor((v * 0.5 + 0.5) * n)));
    const x = cell(p.x / depth / tan / camera.aspect, X), y = cell(-p.y / depth / tan, Y), z = Math.min(Z - 1, Math.max(0, Math.floor(Math.log(depth / NEAR) * LOG))), entry = cellAt((z * Y + y) * X + x), found = this.picked.slice(0, wide.value as number);
    for (let n = 0; n < lightData[entry + 1]; n++) { const at = lightData[entry] + n, both = n < 4 ? lightData[entry + 2 + (n >> 1)] : lightData[LIST_OFFSET + (at >> 1)]; found.push(this.picked[at & 1 ? Math.floor(both / PAIR) : both % PAIR]); }
    return found;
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
    const { counts, starts, center } = this, first = wide.value as number;
    counts.fill(0);
    const slice = (d: number): number => Math.min(Z - 1, Math.max(0, Math.floor(Math.log(Math.max(d, NEAR) / NEAR) * LOG)));
    const column = (v: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor((v * 0.5 + 0.5) * n)));
    /** Every cell a light's ball touches. Each depth slice only sees the part of the ball that reaches into it. */
    const each = (light: LocalLight, visit: (cell: number) => void): void => {
      const c = center.copy(light.position).applyMatrix4(this.view), x = c.x, y = -c.y, depth = -c.z, r = light.radius;
      for (let z = slice(Math.max(depth - r, 0.05)), last = slice(depth + r); z <= last; z++) {
        const from = z === 0 ? 0.05 : NEAR * Math.exp(z / LOG), to = NEAR * Math.exp((z + 1) / LOG), gap = Math.max(0, from - depth, depth - to);
        if (gap >= r) continue;
        const cut = Math.sqrt(r * r - gap * gap), low = (v: number, tan: number, wide: number): number => Math.min((v - wide) / (from * tan), (v - wide) / (to * tan)), high = (v: number, tan: number, wide: number): number => Math.max((v + wide) / (from * tan), (v + wide) / (to * tan));
        const y0 = low(y, tanY, cut), y1 = high(y, tanY, cut);
        if (y1 < -1 || y0 > 1 || low(x, tanX, cut) > 1 || high(x, tanX, cut) < -1) continue;
        for (let j = column(y0, Y), jn = column(y1, Y); j <= jn; j++) {
          const top = (j * 2 / Y - 1) * tanY, foot = ((j + 1) * 2 / Y - 1) * tanY;
          const off = Math.max(0, Math.min(top * from, top * to) - y, y - Math.max(foot * from, foot * to));
          if (off >= cut) continue;
          const half = Math.sqrt(cut * cut - off * off);
          let x0 = low(x, tanX, half), x1 = high(x, tanX, half);
          // The first and last rows of depth also serve points outside the
          // grid. Inside it, find the nearest point in this row's trapezoid
          // in (height, depth) by projecting onto the nearer side ray.
          if (z > 0 && z < Z - 1) {
            let d = Math.max(from, Math.min(depth, to)), dy = 0;
            if (y < top * d || y > foot * d) {
              const slope = y < top * d ? top : foot;
              d = Math.max(from, Math.min(to, (depth + slope * y) / (1 + slope * slope)));
              dy = slope * d - y;
            }
            // Convexity bounds every lit point in the row by a disc about
            // (x,d). Its tangent rays trim the loose interval from the two
            // slice ends. Allow a centimetre for GPU coordinate rounding.
            const radius2 = (r + 0.01) ** 2 - dy * dy - (d - depth) ** 2;
            if (radius2 <= 0) continue;
            const span = d * d - radius2;
            if (span > 0.001) {
              const extent = Math.sqrt(radius2 * (x * x + span));
              x0 = Math.max(x0, (x * d - extent) / (span * tanX));
              x1 = Math.min(x1, (x * d + extent) / (span * tanX));
            }
          }
          if (x1 < -1 || x0 > 1) continue;
          for (let i = column(x0, X), xn = column(x1, X); i <= xn; i++) visit((z * Y + j) * X + i);
        }
      }
    };
    // Finding the cells is the expensive half, so they are found once and kept for the second round.
    let found = 0;
    for (let i = first; i < this.picked.length; i++) {
      each(this.picked[i], (cell) => {
        if (found === this.touched.length) { const more = new Uint16Array(found * 2); more.set(this.touched); this.touched = more; }
        counts[cell]++; this.touched[found++] = cell;
      });
      this.ends[i] = found;
    }
    // When everything does not fit, every cell gives up its least important lights together, instead of the far ones losing all.
    let deepest = DEEPEST, total = 0;
    for (; deepest > 4; deepest -= 4) {
      total = 0;
      for (let i = 0; i < CELLS; i++) total += (Math.min(counts[i], deepest) + 1) & ~1;
      if (total <= LIST) break;
    }
    this.depth = deepest; this.listed = total;
    total = 0;
    for (let i = 0; i < CELLS; i++) {
      const at = cellAt(i);
      counts[i] = Math.min(counts[i], deepest, LIST - total);
      starts[i] = total; lightData[at] = total; lightData[at + 1] = 0;
      total += (counts[i] + 1) & ~1;
    }
    for (let i = first, k = 0; i < this.picked.length; i++) for (; k < this.ends[i]; k++) {
      const cell = this.touched[k], at = cellAt(cell), n = lightData[at + 1];
      if (n >= counts[cell]) continue;
      // The cell header has two spare channels. Use them for the first
      // four light IDs so short lists need no dependent texture fetch.
      const slot = n < 4 ? at + 2 + (n >> 1) : LIST_OFFSET + ((starts[cell] + n) >> 1);
      if (n & 1) lightData[slot] += i * PAIR; else lightData[slot] = i;
      lightData[at + 1] = n + 1;
    }
  }

  private write(light: LocalLight, i: number): void {
    const put = (row: number, x: number, y: number, z: number, w: number): void => {
      const o = (row * MOST + i) * 4;
      lightData[o] = x; lightData[o + 1] = y; lightData[o + 2] = z; lightData[o + 3] = w;
    };
    const { power } = light;
    put(0, light.position.x, light.position.y, light.position.z, light.radius);
    put(1, light.color.r * power, light.color.g * power, light.color.b * power, (light.room ? 1 : 0) + light.layer * 2 + 0.49 * (light.spot ? (1 - Math.cos(Math.min(light.angle, Math.PI))) / 2 : 1));
    const edge = Math.cos(light.angle), core = Math.cos(light.angle * (1 - light.softness)), scale = light.spot ? 1 / Math.max(core - edge, 1e-3) : 0;
    put(2, -light.direction.x * scale, -light.direction.y * scale, -light.direction.z * scale, light.spot ? -edge * scale : Hearths.takes(light) ? 10 + (light.fire * CORE) ** 2 : light.wide ? 10 + light.wide ** 2 : 1);
    if (light.layer && light.matrix) for (let r = 0; r < 4; r++) { const e = light.matrix.elements; put(5 + r, e[r], e[r + 4], e[r + 8], e[r + 12]); }
    if (light.room) { const { min, max } = light.room; put(3, min.x, min.y, min.z, 0); put(4, max.x, max.y, max.z, 0); }
  }
}

/** Metres of reach from which on houses stand in the way of a light. A lamp at a door reaches less: the map of heights is so coarse that its light would lie on the wall beside it in stripes. */
const FAR_LIGHT = 30;
/** Smallest share of the picture's white a lamp must add to a pixel to be worth its price, with ?plain=faint. */
const FAINT = 0.0004;
/**
 * Calls `shade` for every light that reaches a point. `wall` says how much gets past the houses, for far-reaching lights without a shadow map.
 * `face`: which way the surface looks, if it is one. `direction` points at the light, `lux` is its light there.
 * Works in the vertex shader as well, because cells are found from the world position.
 */
export const eachLight = (position: Node, shade: (light: { direction: Node; lux: Node; distance: Node; core: Node; /** Metres it reaches. */ reach: Node }) => void, shadow?: (layer: Node, clip: Node, direction: Node) => Node, bounce?: (lux: Node, spread: Node) => void, wall?: (direction: Node, distance: Node) => Node, face?: Node, litSide?: (direction: Node) => Node): void => {
  Fn(() => {
    const view = frame.view.mul(vec4(position, 1)).xyz.toConst(), depth = view.z.negate().max(NEAR).toConst();
    If(depth.lessThanEqual(lastDepth), () => {
      const flat = view.xy.div(depth).mul(frame.lens.xy).mul(vec3(1, -1, 0).xy).mul(0.5).add(0.5);
      const cell = ivec2(flat.mul(vec3(X, Y, 0).xy).clamp(vec3(0).xy, vec3(X - 1, Y - 1, 0).xy)).toConst();
      const deep = int(depth.div(NEAR).log().mul(LOG).clamp(0, Z - 1));
      const entry = textureLoad(lightSheet, ivec2(cell.y.mul(X).add(cell.x), deep.add(CELL_ROW))).toConst();
      const start = int(entry.x).toConst(), count = int(entry.y).toConst();
      const visit = (id: Node): void => {
        const place = textureLoad(lightSheet, ivec2(id, 0)).toConst();
        const toLight = place.xyz.sub(position).toConst(), square = toLight.dot(toLight).toConst();
        If(square.lessThan(place.w.mul(place.w)), () => {
          const tint = textureLoad(lightSheet, ivec2(id, 1)).toConst(), aim = textureLoad(lightSheet, ivec2(id, 2)).toConst();
          const distance = square.sqrt().toConst(), direction = toLight.div(distance.max(1e-3)).toConst();
          const ratio = square.div(place.w.mul(place.w)), window = ratio.mul(ratio).oneMinus().max(0);
          const cone = smoothstep(0, 1, direction.dot(aim.xyz).add(aim.w));
          // Flames are metres wide. As a mere point they would burn a white spot into the wall beside them and look pale in front of it.
          const core = aim.w.sub(10).max(0).toConst(), power = window.mul(window).div(square.add(core).max(0.02)).mul(cone).toVar(), kept = float(1).toVar();
          // Flames throw their light in tongues. Lit evenly, a burning wall looks like a stage under floodlights.
          If(core.greaterThan(0), () => {
            const t = frame.time, wave = (x: number, y: number, z: number, beat: number, off: number): Node => position.dot(vec3(x, y, z)).sub(t.mul(beat)).add(off).sin();
            power.mulAssign(wave(0.62, 0.45, 0.5, 3.1, 0).mul(0.13).add(wave(0.3, 0.8, -0.24, 4.3, 1.7).mul(0.1)).add(wave(-0.4, 0.15, 0.55, 2.3, 4).mul(0.09)).add(1));
          });
          If(tint.w.mod(2).greaterThan(0.75), () => {
            const low = textureLoad(lightSheet, ivec2(id, 3)).xyz, high = textureLoad(lightSheet, ivec2(id, 4)).xyz;
            const inside = position.sub(low).min(high.sub(position));
            kept.assign(smoothstep(-0.12, 0.02, inside.x.min(inside.y).min(inside.z)));
            power.mulAssign(kept);
          });
          // A lamp whose share of this pixel nobody can see is not asked for its shadow or its shine.
          if (PLAIN.has('faint')) power.mulAssign(smoothstep(FAINT * 0.5, FAINT, tint.x.max(tint.y).max(tint.z).mul(power).mul(frame.exposure)));
          // Only a few lamps have a shadow map. A great fire without one would shine through a whole house and light its corridors like a box.
          if (wall) If(tint.w.mod(2).lessThan(0.75).and(place.w.greaterThan(FAR_LIGHT)).and(power.greaterThan(0)), () => { kept.assign(wall(direction, distance)); If(tint.w.lessThan(1.5), () => { power.mulAssign(kept); }); });
          // What comes back from the floor and walls. In a room it hardly depends on where you stand.
          if (bounce) bounce(tint.rgb.mul(window).mul(window).mul(cone).mul(kept).div(square.max(1)), tint.rgb.mul(window).mul(window).mul(kept).mul(tint.w.fract().div(0.49)).div(square.add(10)));
          // Bumps cannot see a lamp through the back of the wall. Fade the
          // last ten degrees on the underlying face, leaving bounce alone.
          if (face) power.mulAssign(smoothstep(0, 0.17, face.dot(direction)));
          if (litSide) If(litSide(direction).lessThanEqual(0), () => { power.assign(0); });
          if (shadow) If(tint.w.greaterThan(1.5).and(power.greaterThan(0)), () => {
            // A wall the light only grazes is as coarse in the map as stairs, and would shade itself in stripes. So the question is asked a little in front of it.
            const p = vec4(face ? position.add(face.mul(distance.mul(0.009).min(0.12))) : position, 1).toConst(), row = (r: number): Node => textureLoad(lightSheet, ivec2(id, 5 + r)).dot(p);
            power.mulAssign(shadow(tint.w.mul(0.5).floor().sub(1), vec4(row(0), row(1), row(2), row(3)), direction));
          });
          If(power.greaterThan(0), () => { shade({ direction, lux: tint.rgb.mul(power), distance, core, reach: place.w }); });
        });
      };
      Loop({ start: int(0), end: int(MOST_WIDE), name: 'k' }, ({ k }: Node) => {
        If(k.greaterThanEqual(int(wide)), () => { Break(); });
        visit(k);
      });
      Loop({ start: int(0), end: int(DEEPEST), name: 'n' }, ({ n }: Node) => {
        If(n.greaterThanEqual(count), () => { Break(); });
        const both = int(n.lessThan(2).select(entry.z, entry.w)).toVar();
        If(n.greaterThanEqual(4), () => {
          const pair = start.add(n).div(2).toConst(), four = pair.div(4).toConst();
          both.assign(int(textureLoad(lightSheet, ivec2(four.mod(MOST), four.div(MOST).add(LIST_ROW))).element(pair.mod(4))));
        });
        visit(n.mod(2).equal(1).select(both.div(PAIR), both.mod(PAIR)).toConst());
      });
    });
  }, 'void')();
};
