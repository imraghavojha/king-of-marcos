import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { SoldierView } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { NOW, OPEN, URGENT } from './mixer.ts';

const DEATH = ANIMS.indexOf('death'), HORSE = UNITS.indexOf('cavalry');
type Beat = readonly [phase: number, accent: number];
/** The order in which a horse sets its feet down, as shares of a stride, and how hard. Two that land together are never quite together. */
export const GAITS: Record<'walk' | 'trot' | 'canter' | 'gallop', readonly Beat[]> = {
  walk: [[0, -3], [0.25, -4], [0.5, -2.5], [0.75, -4.5]], trot: [[0, -2], [0.035, -6], [0.5, -2.5], [0.53, -6]],
  canter: [[0, -3], [0.27, -1.5], [0.3, -5], [0.53, 0]], gallop: [[0, -3], [0.17, -2], [0.38, 0], [0.55, -1.5]],
};
export type Gait = keyof typeof GAITS;
/** The two beats of a stride that are still heard far away. */
const CARRIES = Object.fromEntries(Object.entries(GAITS).map(([g, beats]) => [g, beats.map((b) => b[1]).sort((a, b) => b - a)[1]])) as Record<Gait, number>;
export const gaitOf = (speed: number): Gait => (speed < 2.4 ? 'walk' : speed < 5 ? 'trot' : speed < 8.5 ? 'canter' : 'gallop');
/** Strides a second. Horses lengthen the stride and hardly quicken it: 0.9 at a walk, 1.4 at a trot, 1.7 in a canter, 2.2 flat out. */
export const strides = (speed: number) => { const g = gaitOf(speed); return g === 'walk' ? 0.5 + 0.25 * speed : g === 'trot' ? 1.05 + 0.1 * speed : g === 'canter' ? 1.4 + 0.045 * speed : 1.5 + 0.055 * speed; };
/** Whoever comes for you from where you do not look is heard this long before he is there. */
export const HERALD = 3;
const SOFT = new Set(['foot.grass', 'foot.dirt', 'foot.mud', 'foot.snow', 'foot.water', 'foot.carpet', 'foot.gravel']), REACH = 95;

interface Mount { id: number; i: number; x: number; y: number; z: number; ox: number; oz: number; speed: number; closing: number; d: number; phase: number; stride: number; ground: string; look: number; seen: number; fresh: boolean }

/** Seconds until this part of the stride, or -1 when it is not in this frame. */
const due = (at: number, from: number, to: number, f: number) => { const p = at < from ? at + 1 : at; return p < to ? (p - from) / f : -1; };

/** Horses near enough to count their feet. The herd behind them stays the loops of host.ts. */
export class Riders {
  /** Riders with feet of their own right now. */
  count = 0;
  /** 0 to 1: how close the next blow from behind is. The rest of the field makes room for it. */
  danger = 0;
  /** How many of them are on their way to you, within sixty metres. */
  coming = 0;
  private readonly scene: Scene;
  private readonly mounts = new Map<number, Mount>(); private wait = 0; private scan = 0; private readonly near: Mount[] = [];
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.mounts.clear(); this.near.length = 0; this.count = this.danger = this.coming = 0; }

  update(dt: number) {
    const s = this.scene.ctx.snapshot?.soldiers; if (!s || this.scene.film.clear) { this.count = this.danger = 0; return; }
    if ((this.wait -= dt) <= 0) { this.look(s, 0.1 - this.wait); this.wait = 0.1; }
    let danger = 0;
    let rank = 0;
    for (const m of this.near) {
      if (m.i >= s.count || s.id[m.i] !== m.id || s.anim[m.i] === DEATH) continue;
      m.x = s.x[m.i]; m.y = s.y[m.i]; m.z = s.z[m.i];
      danger = Math.max(danger, this.trot(m, dt, rank++));
    }
    this.danger = danger;
  }

  /** Ten times a second: who is near, how fast, and does he come here? */
  private look(s: SoldierView, dt: number) {
    const e = this.scene.mixer.ear, most = this.scene.ctx.tier === 'low' ? 2 : 4; this.scan++; this.near.length = 0;
    for (let i = 0; i < s.count; i++) {
      if (s.unit[i] !== HORSE || s.anim[i] === DEATH) continue;
      const x = s.x[i], z = s.z[i], d = Math.hypot(x - e.x, z - e.z); if (d > REACH) continue;
      const id = s.id[i]; let m = this.mounts.get(id);
      if (!m) this.mounts.set(id, (m = { id, i, x, y: s.y[i], z, ox: x, oz: z, speed: 0, closing: 0, d, phase: (id * 0.37) % 1, stride: 0, ground: 'hoof.road', look: 0, seen: 0, fresh: true }));
      const way = Math.hypot(x - m.ox, z - m.oz);
      // A jump is a new place, not a speed.
      if (m.seen === this.scan - 1 && way < 3) { const k = m.fresh ? 1 : 0.5; m.speed += (way / dt - m.speed) * k; m.closing += ((m.d - d) / dt - m.closing) * k; m.fresh = false; }
      m.i = i; m.ox = x; m.oz = z; m.d = d; m.seen = this.scan;
      if (way >= 3) { m.speed = m.closing = 0; m.fresh = true; }
      if (m.speed < 0.5) continue;
      let at = this.near.length; while (at > 0 && this.near[at - 1].d > d) at--;
      if (at < most) { this.near.splice(at, 0, m); if (this.near.length > most) this.near.pop(); }
    }
    this.count = this.near.length; this.coming = 0; for (const m of this.near) if (m.closing > 2.5 && m.d < 60) this.coming++;
    if (this.scan % 40 === 0) for (const [id, m] of this.mounts) if (m.seen < this.scan - 5) this.mounts.delete(id);
  }

  /** Under this hoof. */
  private under(m: Mount) {
    if (this.scene.mixer.now < m.look) return;
    m.look = this.scene.mixer.now + 0.25;
    const foot = this.scene.ground(m.x, m.y, m.z), stone = foot === 'foot.tile' || foot === 'foot.metal' || ['limestone', 'brick', 'concrete'].includes(this.scene.ctx.level?.world.ground?.surfaceAt?.(m.x, m.z) ?? '');
    m.ground = SOFT.has(foot) ? 'hoof.grass' : foot === 'foot.wood' ? 'hoof.wood' : stone ? 'hoof.stone' : 'hoof.road';
  }

  /** All feet that come down in the frame ahead, each on its own sample. Returns how dangerous he is. */
  private trot(m: Mount, dt: number, rank = 0) {
    const { mixer } = this.scene, e = mixer.ear, dx = m.x - e.x, dz = m.z - e.z, d = Math.hypot(dx, dz) || 1, behind = (dx * e.fx + dz * e.fz) / d < 0.25, left = m.closing > 2.5 ? (d - 1.5) / m.closing : 99;
    // He has to be heard, whatever else is going on, from three seconds before he is there.
    const near = behind ? Math.max(0, Math.min(1, (HERALD + 0.6 - left) / 1.2)) : 0, flags = near > 0 ? URGENT | NOW | OPEN : 0;
    this.under(m);
    // One clear gait. The following riders contribute weight rather than four equally sharp beats each.
    const following = Math.min(rank, 3);
    const f = strides(m.speed), to = m.phase + f * dt, name = gaitOf(m.speed), gait = GAITS[name], hard = Math.min(3, (m.speed - 5) * 0.35) + near * 7 - following * 3.5, y = m.y + 0.1;
    // Far from you and in a fight only the weight of it is left, the two beats that carry.
    const far = near ? 0 : Math.max(0, Math.min(1, (d - 14) / 26 + this.scene.fight.heat * 0.5));
    for (let k = 0; k < gait.length; k++) { if ((far > 0.5 || rank > 0) && gait[k][1] < CARRIES[name]) continue; const t = due(gait[k][0], m.phase, to, f); if (t >= 0) mixer.play(m.ground, m.x, y, m.z, hard + gait[k][1] - 7 * far, flags, 1, t + Math.random() * 0.006); }
    if (d < 16 && rank === 0) {
      const t = due(0.62, m.phase, to, f); if (t >= 0) mixer.play('tack', m.x, m.y + 1.2, m.z, Math.min(2, m.speed * 0.3 - 2) + near * 4, 0, 1, t);
      // In a gallop the breath goes with the stride, one to one. Slower ones are heard to breathe only now and then.
      if (m.speed > 5) { const b = due(0.7, m.phase, to, f); if (b >= 0) mixer.play('horse.breath', m.x, m.y + 1.6, m.z, near * 4, 0, 1, b); }
    }
    m.phase = to % 1;
    return near;
  }

  /** The horse of a player, from body.ts, every 0.05 s. */
  carry(id: number, x: number, y: number, z: number, speed: number, dt: number) {
    let m = this.mounts.get(-1 - id);
    if (!m) this.mounts.set(-1 - id, (m = { id: -1 - id, i: -1, x, y, z, ox: x, oz: z, speed, closing: 0, d: 0, phase: 0, stride: 0, ground: 'hoof.road', look: 0, seen: 0, fresh: true }));
    m.x = x; m.y = y; m.z = z; m.speed = speed; m.closing = 0; m.seen = this.scan;
    this.trot(m, dt);
  }
}
