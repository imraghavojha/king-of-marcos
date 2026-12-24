import { ANIMS } from '../../shared/constants.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { OPEN, URGENT } from './mixer.ts';

/**
 * Mission 12: what is loud enough to walk under. The host counts the seconds in which somebody snores and nobody hears a foot
 * (content/missions/12-quiet-floor/life.ts, `snores`), and says nothing about it. So the same clock is read here, and what one
 * hears is exactly what covers one: three breaths in eight seconds, and five seconds in which one hears everything.
 */
export const SNORES = { at: [-393.9, 17.4, 47.5] as Vec3, round: 13, long: 8, breath: 8 / 3, covered: 90, wakes: 25 };
const DEATH = ANIMS.indexOf('death');
/** Which breath of which round it is at this second, or -1. Under a blanket he never stops. */
export function breathAt(seconds: number, covered: boolean) {
  const { round, long, breath } = SNORES, t = seconds % round;
  return covered ? Math.floor(seconds / breath) : t < long - 0.05 ? Math.floor(seconds / round) * 8 + Math.floor((t + 1e-6) / breath) : -1;
}
export class Cover {
  private readonly scene: Scene;
  private last = -1; private blanket = -1e9; private awake = -1e9; private alarm = false;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.last = -1; this.blanket = this.awake = -1e9; this.alarm = false; }
  signal(name: string) {
    const t = (this.scene.ctx.snapshot?.tick ?? 0) / 30;
    if (name === 'life/sleeper/covered' || name === 'life/sleeper/father') this.blanket = t;
    else if (name === 'life/sleeper/wakes') { this.awake = t; this.blanket = -1e9; this.scene.mixer.cut('sig.snore.sleeper', 0.15); }
    else if (name === 'alkek/bell' || name === 'alkek/horn' || name === 'alkek/door' || name === 'alkek/dark') { this.alarm = true; this.scene.mixer.cut('sig.snore.sleeper', 0.15); }
    else if (name === 'alkek/candles' || name === 'alkek/still') this.alarm = false;
  }
  update() {
    const { scene } = this, { ctx, mixer } = scene, [x, y, z] = SNORES.at;
    if (!scene.mission.startsWith('12') || !ctx.snapshot || mixer.distance(x, y, z) > 40) return;
    const t = ctx.snapshot.tick / 30, n = this.alarm || t - this.awake < SNORES.wakes || !this.sleeps() ? -1 : breathAt(t, t - this.blanket < SNORES.covered);
    if (n === this.last) return;
    // Whoever comes up the stair in the middle of a breath does not hear half of one.
    const fresh = this.last !== -1 || n === -1 || this.begun(t); this.last = n;
    if (n >= 0 && fresh) mixer.play('sig.snore.sleeper', x, y + 0.5, z, 0, OPEN | URGENT);
  }
  private begun(t: number) { const { round, breath } = SNORES; return (t - this.blanket < SNORES.covered ? t % breath : (t % round) % breath) < 0.5; }
  /** Somebody sits there and is alive. */
  private sleeps() {
    const s = this.scene.ctx.snapshot?.soldiers; if (!s) return false;
    for (let i = 0; i < s.count; i++) if (Math.abs(s.x[i] - SNORES.at[0]) < 0.9 && Math.abs(s.z[i] - SNORES.at[2]) < 0.9 && Math.abs(s.y[i] - SNORES.at[1]) < 1.2 && s.anim[i] !== DEATH) return true;
    return false;
  }
}
