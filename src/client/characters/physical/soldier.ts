// Bodies for the nearest soldiers. The army's skeleton shares its first 28 bones with the players', so the same body fits; what he holds and his eyes ride
// along on their bones. While a man is in here the crowd draws him from our matrices (Man.physics), otherwise from his clips on the graphics chip.
import type RAPIER from '@dimforge/rapier3d-compat';
import type { BodyEvent } from '../../../shared/types.ts';
import { BONES as ALL } from '../army/data.ts';
import type { Man } from '../army/march.ts';
import { bone, type Rig } from '../army/rig.ts';
import { smooth } from '../players/maths.ts';
import type { Body, Truth } from './body.ts';
import type { Ground } from './ground.ts';
import { BONES, newPose, apart, still, type Place, type Pose } from './parts.ts';
import { Physics } from './physics.ts';
import { Quaternion, Vector3 } from 'three/webgpu';

const q = new Quaternion(), v = new Vector3();
/** Kilograms and how hard he is to move: mail and plate are heavy, but they do not make him clumsy. */
export function build(m: Man) { const heavy = /knight|manAtArms|pavise|sergeant|boss|duelist/.test(m.outfit.look.unit ?? ''); return { size: m.outfit.look.height, mass: heavy ? 104 : 78 }; }

export class SoldierBody {
  man?: Man; readonly body: Body; readonly want: Pose = newPose(); private readonly from: Pose = newPose(); private back = -1; private readonly gap = new Float32Array(BONES * 4);
  readonly truth: Truth = { acts: true, falls: false, dead: false, aims: 0, x: 0, z: 0, vx: 0, vz: 0 }; readonly matrices = new Float32Array(ALL * 12);
  /** Until when the game says he falls. */ private fell = false; private lx = 0; private lz = 0; private had = false; private fresh = false;
  constructor(body: Body) { this.body = body; }
  take(m: Man) { const { size, mass } = build(m); this.man = m; this.body.end(); this.body.who = m.id + 11; this.body.fit(size, mass); this.back = -1; this.fell = false; this.had = false; this.truth.dead = false; }
  leave() { if (this.man) this.man.physics = false; this.man = undefined; this.body.end(); this.back = -1; }
  /** His clip pose in the world. Call after Man.sample. */
  before(dt: number, rig: Rig, time: number) {
    const m = this.man!; rig.sample(m, time); const { p, q: Q } = this.want; for (let i = 0; i < BONES; i++) { rig.p[i].toArray(p, i * 3); rig.q[i].toArray(Q, i * 4); }
    const t = this.truth, [x, , z] = m.position; if (this.had && dt > 0) { t.vx = (x - this.lx) / dt; t.vz = (z - this.lz) / dt; } this.lx = t.x = x; this.lz = t.z = z; this.had = true; t.dead = !m.alive; t.falls = this.fell || t.dead; t.acts = !t.falls;
    const b = this.body; if (b.state === 'off') { b.watch(this.want, dt); if (this.back >= 0) { this.back += dt; if (this.back > 0.7) this.back = -1; } }
  }
  event(e: BodyEvent) {
    const b = this.body, [x, y, z] = e.push, speed = Math.hypot(x, z), part = (e.part ?? 'torso') as Place;
    if (e.what === 'up') { this.fell = false; b.knee(false); this.rise(); return; } if (e.what === 'kneel') { b.shove(this.want, part, x, 0, z, e.at, 0.4, e.metres); b.knee(true); return; }
    if (e.what === 'fall') { this.fell = true; b.bound = false; b.shove(this.want, part, x, y, z, e.at, 0.5, e.metres); b.lose(); return; }
    // Somebody who already kneels or sits has no balance to keep on two feet. That is not built yet: his clips answer.
    if (e.what !== 'stagger' && e.what !== 'shove' || b.state === 'off' && this.want.p[1] - this.man!.position[1] < 0.7 * this.man!.outfit.look.height) return; b.bound = !this.fell;
    if (e.cause === 'blast') b.blast(this.want, x, y, z, x, Math.min(y, 1.5), z, e.metres); else if (e.cause === 'bullet') b.hurt(this.want, part, x, 0, z, Math.min(1, 0.45 + speed * 0.16), e.at, e.metres); else b.shove(this.want, part, x, 0, z, e.at, 0.5, e.metres);
  }
  /** He dies: whatever he still has in his legs is used up first. */
  die(part: Place, x: number, y: number, z: number, at?: ArrayLike<number>, metres = 0.3) { this.truth.dead = this.truth.falls = true; this.body.bound = false; this.body.hurt(this.want, part, x, y, z, 1, at, metres); this.body.lose(); }
  private rise() { const b = this.body; if (b.state === 'off') return; this.from.p.set(b.out.p); this.from.q.set(b.out.q); b.end(); this.back = 0; this.fresh = true; }
  /** True while there is something to draw. */
  after(rig: Rig) {
    const m = this.man!, b = this.body; let o: Pose; if (b.state !== 'off') o = b.out; else if (this.back >= 0) {
      // Towards the clip in which the game has him getting up. That clip only shows now: at the news he was still in the one before.
      if (this.fresh) { this.fresh = false; apart(this.gap, this.from.q, this.want.q); this.back = 0; }
      const k = 1 - smooth(0, 0.7, this.back), { p, q: Q } = this.want, f = this.from; for (let i = 0; i < 3; i++) p[i] += (f.p[i] - p[i]) * k; for (let i = 0; i < BONES; i++) { still(Q, i * 4, this.gap, k); const a = rig.parents[i]; if (a >= 0) { v.subVectors(rig.rest[i], rig.rest[a]).multiplyScalar(m.outfit.look.height).applyQuaternion(q.fromArray(Q, a * 4)); p[i * 3] = p[a * 3] + v.x; p[i * 3 + 1] = p[a * 3 + 1] + v.y; p[i * 3 + 2] = p[a * 3 + 2] + v.z; } } o = this.want;
    } else return false;
    const h = m.outfit.look.height; for (let i = 0; i < ALL; i++) {
      if (i < BONES) { P1[i].fromArray(o.p, i * 3); Q1[i].fromArray(o.q, i * 4); }
      else { const a = rig.parents[i]; Q1[i].copy(rig.q[a]).invert().multiply(rig.q[i]).premultiply(Q1[a]); P1[i].subVectors(rig.rest[i], rig.rest[a]).multiplyScalar(h).applyQuaternion(Q1[a]).add(P1[a]); }
      bone(this.matrices, i * 12, Q1[i], P1[i], rig.rest[i], h);
    }
    v.fromArray(o.p, 15).toArray(m.head); v.fromArray(o.p, 9).toArray(m.chest); return true;
  }
}
const P1 = Array.from({ length: ALL }, () => new Vector3()), Q1 = Array.from({ length: ALL }, () => new Quaternion());

/** As many as the machine can carry. Somebody new gets the body of whoever needs it least. */
export class SoldierBodies {
  readonly physics: Physics; readonly pool: SoldierBody[]; private readonly byBody = new Map<Body, SoldierBody>(); private readonly pose = (b: Body) => this.byBody.get(b)!.want; private readonly truth = (b: Body) => this.byBody.get(b)!.truth;
  constructor(api: typeof RAPIER, rig: Rig, most: number) { this.physics = new Physics(api); const rest = new Float32Array(BONES * 3); for (let i = 0; i < BONES; i++) rig.rest[i].toArray(rest, i * 3); this.pool = Array.from({ length: most }, () => { const s = new SoldierBody(this.physics.body({ rest, parent: rig.parents }, 1, 80)); this.byBody.set(s.body, s); return s; }); }
  of(m: Man) { for (const s of this.pool) if (s.man === m) return s; return null; }
  take(m: Man) { let best = this.of(m); if (best) return best; let most = 0; for (const s of this.pool) { const cost = !s.man ? 1e9 : s.body.state === 'off' ? 1e8 : s.man.distance - m.distance - (s.man.alive ? 2 : 0); if (cost > most) { most = cost; best = s; } } if (!best) return null; best.leave(); best.take(m); return best; }
  step(dt: number, ground: Ground) { this.physics.step(dt, this.pose, this.truth, ground); }
}
