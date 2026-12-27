import type { ClientContext } from '../core/context.ts';
import { approach, bolt, struck, weatherAt, WEATHER, type Weather } from '../render/weather.ts';
import type { GL, Program } from './gl.ts';

/** Cells of a metre around the camera, each with the height of what covers it. */
const N = 32, MOST = { rain: 3000, splash: 900, snow: 2600 };

/**
 * Rain, its splashes, snow, wet ground and lightning, with the numbers of the full renderer. Every drop is worked out in the vertex shader from the time.
 * Roofs keep it out: a few times a frame somebody looks down from above and writes down what is in the way.
 */
export class Falling {
  readonly now: Weather = { ...WEATHER.clear }; /** How wet and how white the ground is. */ wet = 0; white = 0; /** Brightness of the lightning, 0 most of the time. */ flash = 0;
  private stroke = 0; private next = 4; private asked = bolt.asked; private own = 9; private wrote = [0, 0];
  private readonly heights = new Float32Array(N * N).fill(-1e4); private readonly cells = new Int32Array(N * N * 2).fill(1 << 30); private turn = 0; private roofs: WebGLTexture | null = null; private fresh = false;
  update(ctx: ClientContext, hour: number, dt: number, snap: boolean, seconds: number, own?: Partial<Weather>): void {
    const e = ctx.environment, { now } = this, look = weatherAt(e.weather, hour); approach(now, own ? { ...look, ...own } : look, snap ? 1 : 1 - Math.exp(-dt * 3 / seconds));
    // The ground gets wet or white by itself, faster than it dries. Anyone who sets these values takes over.
    if (e.wetness === this.wrote[0]) e.wetness = this.wrote[0] = snap ? now.wet : e.wetness + (now.wet - e.wetness) * Math.min(1, dt / (now.wet > e.wetness ? 45 : 240));
    if (e.snow === this.wrote[1]) e.snow = this.wrote[1] = snap ? now.white : e.snow + (now.white - e.snow) * Math.min(1, dt / 120);
    this.wet = e.wetness; this.white = e.snow;
    this.own += dt; if (this.asked !== bolt.asked) { this.asked = bolt.asked; this.own = this.stroke = 0; this.next = Math.max(this.next, 6); }
    if (now.lightning > 0.3 && !bolt.kept && (this.next -= dt) < 0) { this.stroke = 1; this.next = 5 + Math.random() * 13; }
    // Two strokes close together, like the real thing.
    const f = this.stroke = Math.max(0, this.stroke - dt * 2.4); this.flash = this.own < bolt.long ? struck(this.own, bolt.long) * now.lightning : f > 0 ? (f ** 3 + (f > 0.55 && f < 0.68 ? 0.7 : 0)) * now.lightning : 0;
  }
  get active(): boolean { return this.now.rain > 0.02 || this.now.snow > 0.02; }
  /** Looks at the cells that just came into reach, and again at a few others, because roofs fall down. */
  shelter(ctx: ClientContext, eye: ArrayLike<number>): void {
    const X = Math.floor(eye[0]) - N / 2, Z = Math.floor(eye[2]) - N / 2, top = eye[1] + 45, { cells, heights } = this; let left = 14, again = 3;
    for (let n = 0; n < N * N && left > 0; n++) {
      const k = this.turn = (this.turn + 1) % (N * N), i = k % N, j = k / N | 0, x = X + ((i - X) % N + N) % N, z = Z + ((j - Z) % N + N) % N, new_ = cells[k * 2] !== x || cells[k * 2 + 1] !== z;
      if (!new_ && again-- <= 0) { again = 0; continue; }
      const hit = ctx.world.raycast([x + 0.5, top, z + 0.5], [0, -1, 0], 90); left--; cells[k * 2] = x; cells[k * 2 + 1] = z; heights[k] = hit ? top - hit.distance : -1e4; this.fresh = true;
    }
  }
  draw(gl: GL, p: Program, time: number, wind: ArrayLike<number>, high: number, drawn: (triangles: number) => void): void {
    gl.activeTexture(gl.TEXTURE1);
    if (!this.roofs) { this.roofs = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.roofs); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, N, N); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); } else gl.bindTexture(gl.TEXTURE_2D, this.roofs);
    if (this.fresh) { this.fresh = false; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RED, gl.FLOAT, this.heights); }
    const { rain, snow } = this.now, go = (kind: number, share: number, most: number): void => { const count = Math.round(Math.min(share, 1) * most); if (share <= 0.02 || !count) return; p.int('uKind', kind); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); drawn(count * 2); };
    // The time starts anew every 20 minutes, before the numbers become too large for the shader.
    p.int('uRoofs', 1).vec('uFall', wind[0], wind[2], time % 1200, high).float('uRain', rain); go(0, rain, MOST.rain); go(1, rain, MOST.splash); go(2, snow, MOST.snow);
  }
}
