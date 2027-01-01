// How high he sits. One pose served every seat, with its hips 40 cm over the ground and its feet 8 cm in it: on a low crate he sat in the
// air, on a high bench he was sunk in it to the belt. Now his hips come to what he sits on, his soles to the floor before it, and the
// knees are where both leave them.
import { clamp } from '../players/maths.ts';

interface Floors { floorBelow?(x: number, z: number, max: number): number; groundHeight?(x: number, z: number): number }
interface Sitter { position: ArrayLike<number>; yaw: number; outfit: { look: { height: number } } }

/** Of a man of height 1, metres: hip joints over the seat, a seat nobody has built, thigh, shin, and the ankle over its sole. */
export const OVER = .085, SEAT = .4, THIGH = .4265, SHIN = .4425, ANKLE = .072;
/** In the open and with nothing to sit on: on the ground, his knees drawn up. A camp in the street sat on air. */
export const GROUND = .1;
/** What the pelvis leans back, radians (compute.ts, rig.ts). */
export const LEANS = -.065;
/** In the skeleton his knees are so far before his hips already, radians. */
export const KNEES = .082;
/** Lowest and highest seat, and how far before him his feet are. */
const LOW = .15, HIGH = .75, FEET = .42, STEP = .35;

/** The place of one seated man: asked again only when he is somewhere else. */
export class Seated {
  /** The seat and the floor under his feet against his own ground, metres of a man of height 1. */
  seat = SEAT; foot = 0;
  private x = NaN; private y = 0; private z = 0; private yaw = 0; private lid?: number;

  /**
   * `camps`: he is one who sits down where he is. A spectator has a place, also when nobody has told the world of it.
   * `lid`: the height of the box the stage has put under him, and the world does not know of it. Two repairs had met here: one sat him on the
   * ground because there was nothing, the other gave him a box for the same reason, and he sat in it to the belt.
   */
  fit(world: Floors | undefined, m: Sitter, camps = false, lid?: number) {
    const [x, y, z] = [m.position[0], m.position[1], m.position[2]], { yaw } = m, h = m.outfit.look.height;
    if (!world?.floorBelow || Math.abs(x - this.x) + Math.abs(y - this.y) + Math.abs(z - this.z) < .02 && Math.abs(yaw - this.yaw) < .03 && lid === this.lid) return;
    this.lid = lid; this.x = x; this.y = y; this.z = z; this.yaw = yaw;
    const s = Math.sin(yaw), c = Math.cos(yaw), over = (by: number, most: number) => world.floorBelow!(x - s * by, z - c * by, y + most) - y;
    let seat = Infinity;
    // Some sit at the front edge of it.
    if (lid !== undefined && lid - y > LOW && lid - y < HIGH) seat = lid - y;
    else for (const by of [0, -.12]) { const top = over(by, HIGH + .05); if (top > LOW && top < HIGH) seat = Math.min(seat, top); }
    const floor = over(FEET * h, STEP);
    this.foot = floor > -STEP && floor < STEP ? floor / h : 0;
    // Under a roof it is a chair the world does not know of, and over a hole a cart.
    const open = camps && seat === Infinity && Math.abs(over(0, .1)) < .1 && !!world.groundHeight && world.groundHeight(x, z) < y + 1.8;
    this.seat = seat < Infinity ? seat / h : open ? GROUND + Math.max(0, this.foot) : SEAT + this.foot;
  }
}

/** Seat number, seat height and floor in one word for the shader. */
export const seatWord = (seat: number, at?: Seated) => (seat | Math.round(clamp((at?.seat ?? SEAT) / 1.2) * 4095) << 8 | Math.round(clamp((at?.foot ?? 0) + .5) * 4095) << 20) >>> 0;
/** How far the hips bend, radians, and the knees back by as much. */
export const thighs = (seat: number, foot: number) => Math.acos(clamp((seat + OVER - foot - ANKLE - SHIN) / THIGH, -.85, .97)) - KNEES;
