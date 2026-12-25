import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Frame } from '../score.ts';
import { render, type Grade } from '../../render/api.ts';
import { ease, smooth } from '../../characters/players/maths.ts';
import type { Look } from './film.ts';
import type { Handhold } from './touch.ts';

/** One unbroken shot from behind in which the player has every control. Only the lens, the distance and the light are the film's. */
export interface Walk {
  /** True while it goes on. It fades in and out, so there is no edge to it. */
  on(f: Frame): boolean;
  /** Metres from the head to the camera, never more than the player's own camera has, and how far below its height. */
  back: number; low: number;
  /** Keeps the whole step to the side that the game's camera has, however near it comes: a shoulder at the edge instead of a head in the middle. */
  beside?: true;
  /** Metres further to the side than that, so that what hangs on the player's back does not hide whoever they talk to. Given up where the game's own camera has no room. */
  wide?: number;
  /** Where hands lie while it goes on. */
  holds?: readonly Handhold[];
  /** Height of the picture in degrees. */
  lens: number;
  /** How fast people walk here, as a share of the stick. Sprinting ignores it. */
  pace?: number;
  /** What is far ahead and sharp behind the shoulder. Left out, everything is sharp. */
  ahead?(f: Frame): Vec3 | null;
  /** Light that blinds, 0 to 1. A night field stays black however long it is exposed, so this lies over the picture. */
  veil?(f: Frame): number;
  /** The light may change with what happens, for example when a door opens. */
  look(f: Frame): Look;
}
type Tint = Omit<Look, 'fill'>;
const aside = new T.Vector3();
const RESTS: Required<Tint> = { stops: 0, contrast: 0, saturation: 0, vignette: 0, grain: 0, warmth: 0, haze: 0 };

export class Walks {
  /** 0 the game's own camera, 1 the walk's. */
  k = 0;
  /** How much of the picture is white now. */
  veil = 0;
  /** 1 where nothing slows anybody down. */
  get pace() { return this.now?.pace === undefined ? 1 : 1 + (this.now.pace - 1) * this.k; }
  /** Hands have somewhere to be. */
  get holds() { return this.k > 0.5 ? this.now?.holds ?? null : null; }
  get busy() { return !!this.now; }
  private now: Walk | null = null; private ahead: Vec3 | null = null; private want: Look = {}; private usual: Grade | null = null; private mine = false;
  update(f: Frame, dt: number, list: readonly Walk[], free: boolean) {
    const next = free ? list.find((w) => w.on(f)) ?? null : null; if (next) this.now = next;
    this.k = ease(this.k, next ? 1 : 0, next ? 1.1 : 1.6, dt); if (!next && this.k < 0.004) { this.k = 0; this.now = null; }
    if (this.now) { this.want = this.now.look(f); this.ahead = this.now.ahead?.(f) ?? null; }
    this.veil = this.now?.veil ? this.now.veil(f) * this.k : 0;
  }
  /** After the player's camera has been placed. `head` is the player's own, in the world. */
  apply(ctx: ClientContext, head: Vec3) {
    const w = this.now, k = smooth(0, 1, this.k); if (!w || k <= 0) { this.end(); return; }
    const cam = ctx.camera, p = cam.position, dx = p.x - head[0], dy = p.y - head[1], dz = p.z - head[2], far = Math.hypot(dx, dy, dz) || 1, near = 1 + (Math.min(1, w.back / far) - 1) * k;
    // On the line that the game's camera has already found free, so it can never end up in a wall.
    p.set(head[0] + dx * near, head[1] + dy * near - w.low * k, head[2] + dz * near); cam.fov += (w.lens - cam.fov) * k;
    // What coming nearer has taken from the step to the side. The game's camera went that far out from the head before it went back, so it is free too.
    if (w.beside) { aside.set(1, 0, 0).applyQuaternion(cam.quaternion); const lost = (dx * aside.x + dz * aside.z) * (1 - near) + (w.wide ?? 0) * k * smooth(w.back, w.back + 0.6, far); p.x += aside.x * lost; p.z += aside.z * lost; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (!this.mine) { this.mine = true; this.usual = render.grade; }
    const usual = this.usual!, mixed: Grade = { ...usual }, { fill = 0.15, ...tint } = this.want;
    for (const name of Object.keys(tint) as (keyof Tint)[]) if (name in RESTS) mixed[name] = usual[name] + (tint[name]! - usual[name]) * k;
    render.grade = mixed; render.fill = 0.5 + (fill - 0.5) * k;
    if (!this.ahead) render.lens = null;
    if (this.ahead) { const d = Math.hypot(this.ahead[0] - p.x, this.ahead[1] - p.y, this.ahead[2] - p.z); render.lens = { distance: d, range: d * 0.45, spread: 1.6 * k }; }
  }
  end() { if (!this.mine) return; this.mine = false; if (this.usual) render.grade = this.usual; this.usual = null; render.fill = null; render.lens = null; }
  reset() { this.k = this.veil = 0; this.now = null; this.end(); }
}
