import type { PlayerState } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { BARE, FLAT } from './mixer.ts';

/** Below this he is rested, and nobody hears him breathe. */
export const REST = 0.2;
/** Breaths a second, in and out together: 15 a minute when it is just audible, 50 with nothing left. */
export const pace = (effort: number) => 0.22 + 0.62 * effort;
export const effortOf = (effort: number) => (effort < 0.45 ? 'light' : effort < 0.74 ? 'mid' : 'hard');

/** One's own breath, one at a time: what has been done decides how deep, how fast and how loud, and rest ends it. */
export class Lungs {
  /** 0 rested, 1 spent. */
  effort = 0;
  /** From under.ts: he has come up, and this much is missing. */
  pant = 0;
  private readonly scene: Scene; private at = 0; private out = false; private health = 100;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.effort = this.pant = this.at = 0; this.out = false; this.health = 100; }

  /** A hard landing knocks the air out. Use the same lungs as running and swimming. */
  land(speed: number) {
    this.effort = Math.max(this.effort, Math.min(0.64, 0.49 + (speed - 8) * 0.03));
    this.at = Math.max(this.at, this.scene.mixer.now + 0.26);
  }

  update(dt: number, p: PlayerState) {
    const { mixer, tells } = this.scene, speed = Math.hypot(p.velocity[0], p.velocity[2]), riding = p.vehicle !== null, low = p.stance === 'crouch', boss = tells.lungs(dt, speed, low, riding);
    if (p.health < this.health - 4) this.effort = Math.min(1, this.effort + 0.12 + (this.health - p.health) / 160);
    this.health = p.health;
    const work = riding ? 0 : p.stunt ? 0.1 : speed > 4.4 ? 0.085 : speed > 3 ? 0.02 : 0;
    this.effort = Math.max(0, Math.min(1, this.effort + (work || -(speed < 0.6 ? (low ? 0.1 : 0.07) : 0.04)) * dt));
    this.pant = Math.max(0, this.pant - dt * 0.14);
    // Pain is not effort, but it takes the breath as well, for as long as it is bad and then a little less.
    const hurt = p.health < 34 ? 0.24 + (34 - p.health) / 110 : 0, e = Math.max(this.effort, this.pant, hurt, boss !== null && boss > -Infinity ? 0.5 + (boss + 5) / 25 : 0);
    // He holds it: under water, or because somebody listens.
    if (p.under || boss === -Infinity || p.health <= 0 || e < REST) { this.at = Math.max(this.at, mixer.now + 0.2); this.out = false; return; }
    if (mixer.now < this.at) return;
    const kind = effortOf(e), whole = 1 / pace(e), r = Math.random(), db = (boss ?? -99) > -Infinity && boss !== null ? Math.max(boss, 0) + 3 : -8 + 8 * Math.min(1, (e - REST) / 0.55);
    // Never a clock: short ones, long ones, and now and then one that waits because he swallows or listens.
    const quiet = boss === null && (this.scene.cues.speaks || mixer.now < this.scene.friends.until) ? 8 : 0;
    mixer.play(`breath.${this.out ? 'out' : 'in'}.${kind}`, 0, 0, 0, db - r * 3 - quiet, FLAT | BARE, 0.95 + Math.random() * 0.1);
    this.at = mixer.now + whole * (this.out ? 0.56 : 0.44) * (0.82 + Math.random() * 0.4) + (this.out && Math.random() < 0.14 ? 0.35 + Math.random() * 0.4 : 0);
    this.out = !this.out;
  }
}
