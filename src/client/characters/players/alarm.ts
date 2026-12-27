import type { Vec3 } from '../../../shared/types.ts';

/** What frightens a body from outside, for motion/peril.ts. */
export interface Alarm { /** 0 to 1: how hot it is where he stands. */ heat: number; fire: Vec3; /** 0 to 1: how much the ground shakes here. */ quake: number; /** What comes down or burns behind him, in the world. */ chase: Vec3 | null }
interface Fire { position: { x: number; y: number; z: number }; fire: number; candela: number; alive?: boolean }
interface Heaves { def: { pieces?: readonly unknown[] }; state: { gaze?: { on?: string }; gone: readonly number[] }; moving(i: number, tick?: number): boolean; piece(id: string): number; poseAt(i: number, tick: number): { r: ArrayLike<number>; p: ArrayLike<number> } }

/** Metres from the edge of the flames: from here on he feels it, and here nobody keeps his arm down. */
export const FEELS = 5, BURNS = 1.1;
/** Smaller than this it is a torch or a candle. */
const LEAST = 0.3;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
export function heatOf(fires: readonly Fire[], at: readonly number[], out: Alarm) {
  out.heat = 0; for (const f of fires) {
    if (f.fire < LEAST || f.candela <= 0 || f.alive === false) continue;
    const x = f.position.x - at[0], z = f.position.z - at[2], up = Math.max(0, Math.abs(f.position.y - at[1] - 1.2) - f.fire), far = Math.hypot(x, z, up) - f.fire * 0.7, hot = clamp((FEELS - far) / (FEELS - BURNS)) * clamp(0.45 + f.fire * 0.4);
    if (hot > out.heat) { out.heat = hot; out.fire[0] = f.position.x; out.fire[1] = f.position.y; out.fire[2] = f.position.z; }
  }
}
/** The big pieces that move: how much of it he feels in his feet, and the nearest of them as something that comes after him. */
export function heavesOf(course: Heaves | null | undefined, clock: number, at: readonly number[], out: Alarm, middle: (i: number, tick: number) => Vec3, /** What he rides on himself neither shakes him nor comes after him. */ own: (i: number) => boolean = () => false) {
  out.quake = 0; out.chase = null; const pieces = course?.def.pieces; if (!course || !pieces) return; let near = 45, on = course.state.gaze?.on; const tick = Math.floor(clock);
  for (let i = 0; i < pieces.length; i++) {
    if (course.state.gone.includes(i) || !course.moving(i, tick) || own(i)) continue;
    const a = course.poseAt(i, clock - 1), b = course.poseAt(i, clock); let r = 0, p = 0; for (let k = 0; k < 9; k++) r += (b.r[k] - a.r[k]) ** 2; for (let k = 0; k < 3; k++) p += (b.p[k] - a.p[k]) ** 2;
    const c = middle(i, clock), far = Math.hypot(c[0] - at[0], c[1] - at[1], c[2] - at[2]), much = (Math.sqrt(r) * 14 + Math.sqrt(p)) / (1 + far / 16); if (much < 0.01) continue;
    out.quake = Math.max(out.quake, clamp(much * 1.6)); const mine = on !== undefined && course.piece(on) === i ? far * 0.4 : far; if (mine < near) { near = mine; out.chase = c; }
  }
}
