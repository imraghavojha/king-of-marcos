import type { Vec3 } from '../../../shared/types.ts';
import { borne } from '../../core/borne.ts';
import type { Using } from '../../core/uses.ts';
import type { Shown } from './animator.ts';
import { B } from './data.ts';
import { clamp, ease } from './maths.ts';
import type { Pose } from './skeleton.ts';
import type { World } from '../../../sim/world.ts';

/** From his chest to the middle of it, how far over his hips it rides, how wide his hands are apart, and where his palms lie below its middle. Metres. */
const AHEAD = 0.4, OVER = 0.1, WIDE = 0.235, UNDER = 0.01;
/** Before a wall he draws it in to his belly: so near, and half its depth and a finger's breadth of room. */
const NEAR = 0.28, DEEP = 0.23;
/**
 * Something level in both hands (`holding: 'tray'`). It goes where his trunk goes and not where he looks, and his arms take the steps out of it, as with a full bowl.
 * The hands are led there like to everything he uses (motion/player.ts), and the stage draws it where this says (core/borne.ts).
 */
export class Tray {
  private readonly left: Vec3 = [0, 0, 0]; private readonly right: Vec3 = [0, 0, 0]; private readonly round: Vec3 = [0, 0, -1];
  private readonly using: Using = { at: [this.left, this.right], round: this.round, under: true }; private high = NaN; private tip = 0; private was = 0; private ahead = AHEAD;
  /** After his trunk is where it is in this picture and before his arms. `yaw`: of the drawn body. */
  step(dt: number, s: Shown, pose: Pose, yaw: number, world: World | null) {
    if (s.state.holding !== 'tray') { if (s.uses === this.using) s.uses = null; if (!Number.isNaN(this.high)) { this.high = NaN; this.ahead = AHEAD; borne.delete(s.state.id); } return; }
    const { p } = pose, want = p[1] + OVER, [x, y, z] = s.position, c = Math.cos(yaw), n = Math.sin(yaw); this.high = Number.isNaN(this.high) ? want : ease(this.high, want, 7, dt); this.high = clamp(this.high, want - 0.08, want + 0.08);
    // It leans a little against what his speed does.
    const v = -(s.state.velocity[0] * n + s.state.velocity[2] * c), jerk = dt > 0 ? clamp((v - this.was) / dt, -12, 12) : 0; this.was = v; this.tip = ease(this.tip, jerk * 0.008, 8, dt);
    const X = p[B.chest * 3] * 0.5, back = p[B.chest * 3 + 2]; let room = AHEAD;
    if (world) for (const side of [-WIDE, 0, WIDE]) if (world.ray(x + (X + side) * c + back * n, y + this.high, z - (X + side) * n + back * c, -n, 0, -c, AHEAD + DEEP) >= 0) room = Math.min(room, world.distance - DEEP);
    this.ahead = ease(this.ahead, Math.max(NEAR, room), 14, dt);
    const Z = back - this.ahead, at = (out: Vec3, side: number) => { const u = X + side; out[0] = x + u * c + Z * n; out[1] = y + this.high - UNDER; out[2] = z - u * n + Z * c; };
    at(this.left, -WIDE); at(this.right, WIDE); /* Palms up, fingers ahead, thumbs out. Along his look the two hands would want opposite ends of it and one of them turns over. */ this.round[0] = c; this.round[1] = 0; this.round[2] = -n; s.uses = this.using;
    let b = borne.get(s.state.id); if (!b) borne.set(s.state.id, (b = { position: [0, 0, 0], yaw: 0, pitch: 0, roll: 0 })); at(b.position, 0); b.position[1] += UNDER; b.yaw = yaw; b.pitch = this.tip;
  }
}
