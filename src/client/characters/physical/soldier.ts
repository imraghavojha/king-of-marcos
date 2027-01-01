// Bodies for the nearest soldiers. The army's skeleton shares its first 28 bones with the players', so the same body fits; what he holds and his eyes ride
// along on their bones. While a man is in here the crowd draws him from our matrices (Man.physics), otherwise from his clips on the graphics chip.
import type RAPIER from '@dimforge/rapier3d-compat';
import { ANIMS } from '../../../shared/constants.ts';
import type { BodyEvent } from '../../../shared/types.ts';
import { BONES as ALL } from '../army/data.ts';
import type { Man } from '../army/march.ts';
import { Cloth } from '../army/cloth.ts';
import { Dropped } from '../army/dropped.ts';
import { bone, type Rig } from '../army/rig.ts';
import { smooth } from '../players/maths.ts';
import type { Body, Truth } from './body.ts';
import { GetUp } from './getup.ts';
import type { Ground } from './ground.ts';
import { struggle } from './player.ts';
import { BONES, newPose, apart, still, type Place, type Pose } from './parts.ts';
import { Physics } from './physics.ts';
import { Quaternion, Vector3 } from 'three/webgpu';

const q = new Quaternion(), v = new Vector3();
/** Kilograms and how hard he is to move: mail and plate are heavy, but they do not make him clumsy. */
export function build(m: Man) { const heavy = /knight|manAtArms|pavise|sergeant|boss|duelist/.test(m.outfit.look.unit ?? ''); return { size: m.outfit.look.height, mass: heavy ? 104 : 78, heavy }; }
/** The game has him getting up, or striking. Seconds one in three stays on one knee, and how much slower somebody in mail or plate is. */
/** Share of a push that the chest takes when a runner brushes past his shoulder; his hips hold against the rest. */ const BRUSHED = 0.85;
const RISES = ANIMS.indexOf('getUp'), STRIKES = ANIMS.map((a) => /^(attackHigh|attackLow|thrust|shoot|throw|shove|grab)$/.test(a)), DAZED = 0.95, HEAVY = 0.78;

const HELD = 30, SHIELD = 31;
/** Something that has left his hand. Turn toward the floor under its
 * current position while it falls, then stop sampling when it sleeps. */
export class Loose {
  on = false; readonly p = new Vector3(); readonly q = new Quaternion();
  private readonly v = new Vector3(); private readonly spin = new Vector3();
  private readonly bed = new Dropped();
  private known = false; private still = false; private board = false;
  private kind = ''; private size = 1; private yaw = 0;
  follow(p: Vector3, r: Quaternion, dt: number) { if (this.known && dt > 0) this.v.lerp(v.subVectors(p, this.p).multiplyScalar(1 / dt), 0.4); else this.v.set(0, 0, 0); this.known = true; this.p.copy(p); this.q.copy(r); }
  go(yaw: number, board: boolean, chance: number, kind: string, size: number) {
    this.on = true; this.known = this.still = false;
    this.kind = kind; this.size = size; this.yaw = yaw; this.board = board; this.bed.x = Infinity;
    this.v.clampLength(0, 4); this.v.y += 0.4;
    this.spin.set(chance - 0.5, chance * 3 % 1 - 0.5, chance * 7 % 1 - 0.5).normalize();
  }
  /** How hard it hits the ground now, or 0. */
  step(dt: number, ground: Ground, final = false) {
    if (this.still) return 0;
    const { p, v, bed } = this, w = ground.bare ?? ground;
    v.y -= 9.81 * dt;
    const max = p.y + 0.3;
    p.addScaledVector(v, dt);
    const floor = w.floor(p.x, p.z, max);
    if (p.y > floor + 0.65 && !final) {
      this.q.premultiply(q.setFromAxisAngle(this.spin, dt * 2.5));
      return 0;
    }
    if (final || bed.moved(p.x, floor, p.z)) bed.fit(w, p.x, floor, p.z, this.yaw, this.board, this.kind, this.size);
    this.q.slerp(bed.rotation, 1 - Math.exp(-dt * 11));
    let hit = 0;
    if (p.y <= floor + bed.height + bed.lift || final) {
      if (v.y < -0.9) hit = -v.y;
      v.y *= -0.25;
      const k = Math.exp(-dt * 9); v.x *= k; v.z *= k;
      if (final || (v.length() < 0.12 && this.q.angleTo(bed.rotation) < 0.02)) {
        if (!final) bed.fit(w, p.x, floor, p.z, this.yaw, this.board, this.kind, this.size);
        this.still = true; this.q.copy(bed.rotation);
      }
      p.y = floor + bed.height + bed.lift;
    }
    return hit;
  }
}

export class SoldierBody {
  man?: Man; readonly body: Body; readonly physics: Physics; private readonly pose = () => this.want; private readonly own = () => this.truth; readonly want: Pose = newPose(); private readonly from: Pose = newPose(); private back = -1; private readonly gap = new Float32Array(BONES * 4);
  readonly truth: Truth = { acts: true, falls: false, dead: false, aims: 0, x: 0, z: 0, vx: 0, vz: 0 }; readonly matrices = new Float32Array(ALL * 12);
  /** Until when the game says he falls. */ private fell = false; private lx = 0; private lz = 0; private had = false; private fresh = false;
  /** Dead for certain, whatever the snapshot still says, and for how long. */ gone = false; late = 0; x = 0; y = 0; z = 0;
  /** What he hears hit the ground in this frame: kind (0 he, 1 weapon, 2 shield), place, speed. */ readonly heard: number[] = [];
  /** Eyes, weapon, shield and whatever else rides on his bones: how each sits on its parent. */ private readonly rides = Array.from({ length: ALL - BONES }, () => new Quaternion()); private readonly kit = [new Loose(), new Loose()]; private thud = false;
  /** Getting up by his hands and knees like a player (getup.ts), out of however he lies. When he is his own master again is the game's affair; this only shows it. */
  readonly up: GetUp; private ground: Ground | null = null; private dt = 1 / 60;
  /** Skirt and cloak, and how little still holds them: he stands, or he is thrown, falls and lies. */ private readonly cloth = new Cloth(); private loose = 0;
  constructor(api: typeof RAPIER, rest: Float32Array, parent: number[]) { this.physics = new Physics(api); this.body = this.physics.body({ rest, parent }, 1, 80); this.up = new GetUp({ rest, parent }); }
  /** The floor for his cloth: without other people. */ private readonly floor = (x: number, z: number, max: number) => (this.ground!.bare ?? this.ground!).floor(x, z, max);
  step(dt: number, ground: Ground) { this.ground = ground; this.physics.step(dt, this.pose, this.own, ground); }
  take(m: Man) { const { size, mass } = build(m); this.man = m; this.cloth.forget(); this.loose = 0; this.body.end(); this.body.who = m.id + 11; this.body.fit(size, mass); this.up.fit(size); this.up.time = -1; this.back = -1; this.fell = false; this.had = false; this.truth.dead = false; this.gone = this.thud = false; this.late = 0; this.heard.length = 0; for (const k of this.kit) k.on = false; }
  leave() { if (this.man) this.man.physics = false; this.man = undefined; if (!this.physics.broken) this.body.end(); this.back = this.up.time = -1; }
  /** Something is under way with him. */
  get busy() { return this.body.state !== 'off' || this.back >= 0 || this.up.time >= 0; }
  /** Dead and at rest. */
  get lies() { return this.gone && (this.body.frozen || (this.body.state === 'down' && this.body.down > 6)); }
  /** Where his clips have him, with the speed he goes at. For somebody who had no body until now. */
  first(rig: Rig, time: number) {
    const m = this.man!, { p } = this.want; this.read(rig, time); for (let n = 2; n >= 0; n--) { for (let i = 0; i < BONES; i++) { p[i * 3] -= m.vx * n / 60; p[i * 3 + 2] -= m.vz * n / 60; } this.body.watch(this.want, 1 / 60); for (let i = 0; i < BONES; i++) { p[i * 3] += m.vx * n / 60; p[i * 3 + 2] += m.vz * n / 60; } }
    [this.lx, , this.lz] = m.position; this.had = true; this.truth.x = this.lx; this.truth.y = m.position[1]; this.truth.z = this.lz; this.truth.vx = m.vx; this.truth.vz = m.vz; [this.x, this.y, this.z] = m.position;
  }
  private read(rig: Rig, time: number) { rig.sample(this.man!, time); const { p, q: Q } = this.want; for (let i = 0; i < BONES; i++) { rig.p[i].toArray(p, i * 3); rig.q[i].toArray(Q, i * 4); } for (let i = BONES; i < ALL; i++) this.rides[i - BONES].copy(rig.q[rig.parents[i]]).invert().multiply(rig.q[i]); }
  /** His clip pose in the world. Call after Man.sample. A dead man has no more clips: his muscles keep the last thing they knew. */
  before(dt: number, rig: Rig, time: number) {
    const m = this.man!; if (this.gone) { this.late += dt; return; } this.read(rig, time); [this.x, this.y, this.z] = m.position;
    // A stagger can lean beyond the deck or beside a stair. Keep the same foot
    // reference as the player so stand() does not pick the floor below his chest.
    this.truth.y = m.position[1];
    const t = this.truth, [x, , z] = m.position; if (this.had && dt > 0) { t.vx = (x - this.lx) / dt; t.vz = (z - this.lz) / dt; } this.lx = t.x = x; this.lz = t.z = z; this.had = true; t.dead = !m.alive; t.falls = this.fell || t.dead; t.acts = !t.falls;
    const b = this.body; this.dt = dt; if (this.fell && !t.dead && m.anim === RISES && b.state === 'down') this.rise(); if (this.up.time >= 0) { this.up.urgent = STRIKES[m.anim]; return; }
    if (b.state === 'off') { b.watch(this.want, dt); if (this.back >= 0) { this.back += dt; if (this.back > 0.7) this.back = -1; } }
  }
  event(e: BodyEvent) {
    const b = this.body, [x, y, z] = e.push, speed = Math.hypot(x, z), part = (e.part ?? 'torso') as Place;
    if (e.what === 'up') { this.fell = false; b.knee(false); this.rise(); return; } if (e.what === 'kneel') { const k = Math.min(1, 1.2 / (speed || 1)); b.shove(this.want, part, x * k, 0, z * k, e.at, 0.4, e.metres); b.knee(true); return; }
    if (this.up.time >= 0) { if (e.what !== 'fall') return; this.again(); }
    if (e.what === 'fall') { this.fell = true; b.bound = false; b.shove(this.want, part, x, y, z, e.at, 0.5, e.metres); b.lose(struggle(e.ticks || 20, e.push), e.metres || 0.4); return; }
    // Somebody who already kneels or sits has no balance to keep on two feet. That is not built yet: his clips answer.
    if (e.what !== 'stagger' && e.what !== 'shove' || b.state === 'off' && this.want.p[1] - this.man!.position[1] < 0.7 * this.man!.outfit.look.height) return; b.bound = !this.fell;
    if (e.cause === 'blast') b.blast(this.want, x, y, z, x, Math.min(y, 1.5), z, e.metres); else if (e.cause === 'bullet') b.hurt(this.want, part, x, 0, z, Math.min(1, 0.45 + speed * 0.16), e.at, e.metres); else b.shove(this.want, part, x, 0, z, e.at, e.cause === 'body' && e.at ? BRUSHED : 0.5, e.metres); // whoever is run past takes it with the shoulder, not with the hips
  }
  /** Somebody comes down in front of him: a step back and a hand up. */
  startle(x: number, z: number) { const b = this.body; if (this.up.time >= 0 || b.state === 'down') return; b.bound = true; b.shove(this.want, 'torso', x * 1.7, 0, z * 1.7, undefined, 0.5, 0.35); b.guards(0.7); }
  /** He dies: whatever he still has in his legs is used up first, for so many seconds. Somebody thrown has nothing left to do it with. */
  die(part: Place, x: number, y: number, z: number, at?: ArrayLike<number>, seconds = 1.2, metres = 0.5, thrown = false) {
    const b = this.body, t = this.truth; t.dead = t.falls = true; t.acts = b.bound = false; this.gone = true; this.fell = true; this.back = -1; if (this.up.time >= 0) this.again(); if (thrown) b.shove(this.want, part, x, y, z, at, 0.5, metres); else b.hurt(this.want, part, x, y, z, 1, at, metres);
    if (part === 'head' && !thrown) { b.drops(); return; } b.lose(seconds, metres); if (thrown) b.fall();
  }
  private rise() {
    const b = this.body, m = this.man!; if (b.state === 'off') return; this.from.p.set(b.out.p); this.from.q.set(b.out.q); const lay = b.state === 'down', h = m.outfit.look.height; b.end(); if (!lay && this.from.p[1] - m.position[1] > 0.55 * h) { this.back = 0; this.fresh = true; return; }
    const { up } = this, [x, y, z] = m.position, { heavy } = build(m); up.begin(this.from, this.want, x, y, z, m.yaw, m.outfit.heldAt >= 0 && !m.aside, this.ground); up.leisure = heavy ? HEAVY : 1; up.dazed = m.id % 3 === 0 ? DAZED * (0.8 + 0.4 * m.offset) : 0;
  }
  /** Struck down again on his way up: from where he is. */
  private again() { this.up.time = -1; this.want.p.set(this.up.out.p); this.want.q.set(this.up.out.q); this.body.watch(this.want, this.dt); }
  /** True while there is something to draw. */
  after(rig: Rig, dt = 1 / 60, ground?: Ground, wind: ArrayLike<number> = CALM) {
    const m = this.man!, b = this.body; let o: Pose; if (b.state !== 'off') o = b.out; else if (this.up.time >= 0) { const [x, y, z] = m.position, t = this.truth; this.up.step(dt, this.want, x, y, z, m.yaw, t.vx, t.vz, 0); o = this.up.out; b.watch(o, dt); } else if (this.back >= 0) {
      // Towards the clip in which the game has him getting up. That clip only shows now: at the news he was still in the one before.
      if (this.fresh) { this.fresh = false; apart(this.gap, this.from.q, this.want.q); this.back = 0; }
      const k = 1 - smooth(0, 0.7, this.back), { p, q: Q } = this.want, f = this.from; for (let i = 0; i < 3; i++) p[i] += (f.p[i] - p[i]) * k; for (let i = 0; i < BONES; i++) { still(Q, i * 4, this.gap, k); const a = rig.parents[i]; if (a >= 0) { v.subVectors(rig.rest[i], rig.rest[a]).multiplyScalar(m.outfit.look.height).applyQuaternion(q.fromArray(Q, a * 4)); p[i * 3] = p[a * 3] + v.x; p[i * 3 + 1] = p[a * 3 + 1] + v.y; p[i * 3 + 2] = p[a * 3 + 2] + v.z; } } o = this.want;
    } else return false;
    const h = m.outfit.look.height; for (let i = 0; i < ALL; i++) {
      if (i < BONES) { P1[i].fromArray(o.p, i * 3); Q1[i].fromArray(o.q, i * 4); }
      else { const a = rig.parents[i]; Q1[i].copy(this.rides[i - BONES]).premultiply(Q1[a]); P1[i].subVectors(rig.rest[i], rig.rest[a]).multiplyScalar(h).applyQuaternion(Q1[a]).add(P1[a]); }
      if (i === HELD || i === SHIELD) this.drop(i, dt, ground);
    }
    { const free = b.state === 'down' || b.losing || this.gone ? 1 : 0; this.loose += (free - this.loose) * (1 - Math.exp(-dt * 9)); this.cloth.step(rig.rest, rig.parents, P1, Q1, h, dt, this.loose, wind, ground && this.floor); }
    for (let i = 0; i < ALL; i++) bone(this.matrices, i * 12, Q1[i], P1[i], rig.rest[i], h);
    if (!this.thud && b.state === 'down' && b.landing) { this.thud = true; this.heard.push(0, o.p[0], o.p[1], o.p[2], 2.6); }
    v.fromArray(o.p, 15).toArray(m.head); v.fromArray(o.p, 9).toArray(m.chest); return true;
  }
  /** A dying hand opens before he is down; the shield goes with the arm until he hits the ground. */
  private drop(i: number, dt: number, ground?: Ground) {
    const k = this.kit[i - HELD], b = this.body, m = this.man!, has = (i === HELD ? m.outfit.heldAt : m.outfit.shieldAt) >= 0 && !m.aside; if (!has) return;
    if (!k.on) { if (!this.gone || !ground || !(b.state === 'down' ? i === HELD || b.landing : i === HELD && b.lostBy > 0.35 + 0.6 * m.offset)) { k.follow(P1[i], Q1[i], dt); return; } k.go(m.yaw + m.offset * 2, i === SHIELD, m.offset, i === SHIELD ? m.outfit.look.shield : m.outfit.look.held, m.outfit.look.height); }
    const hit = k.step(dt, ground!, this.lies); if (hit > 0.5) this.heard.push(i === HELD ? 1 : 2, k.p.x, k.p.y, k.p.z, hit); P1[i].copy(k.p); Q1[i].copy(k.q);
  }
}
/** No wind. */ const CALM = [0, 0, 0];
const P1 = Array.from({ length: ALL }, () => new Vector3()), Q1 = Array.from({ length: ALL }, () => new Quaternion());

/** As many as the machine can carry. Somebody new gets the body of whoever needs it least. */
export class SoldierBodies {
  readonly pool: SoldierBody[] = []; private readonly api: typeof RAPIER; private readonly rest = new Float32Array(BONES * 3); private readonly parents: number[];
  constructor(api: typeof RAPIER, rig: Rig, most: number) { this.api = api; this.parents = rig.parents; for (let i = 0; i < BONES; i++) rig.rest[i].toArray(this.rest, i * 3); this.most = most; }
  private readonly most: number;
  /** One more in each picture until all are there: twelve at once would be felt. */
  grow() { if (this.pool.length < this.most) this.pool.push(this.another()); }
  /** Run the first live joint solve behind the title. This private world is
   * discarded so its contacts and sleeping state cannot reach a soldier. */
  rehearse() {
    const probe = this.another();
    const ground: Ground = { floor: () => 0, grip: () => 0.95, near: () => 0 };
    try {
      probe.want.p.set(this.rest);
      for (let i = 0; i < 3; i++) probe.body.watch(probe.want, 1 / 60);
      probe.die('torso', 0.7, 0.15, -1.2);
      for (let i = 0; i < 6; i++) probe.step(1 / 60, ground);
      return !probe.physics.broken && probe.body.out.p.every(Number.isFinite);
    } finally {
      probe.physics.world.free();
    }
  }
  private another() { return new SoldierBody(this.api, this.rest, this.parents); }
  /** Instead of one that has gone wrong. */
  again(s: SoldierBody) { s.leave(); this.pool[this.pool.indexOf(s)] = this.another(); }
  of(m: Man) { for (const s of this.pool) if (s.man === m) return s; return null; }
  take(m: Man) { let best = this.of(m); if (best) return best; let most = 0; for (const s of this.pool) { const cost = !s.man ? 1e9 : !s.busy ? 1e8 : s.man.alive && !s.body.losing && s.body.state === 'up' && s.man.distance > 10 ? s.man.distance - 2 * m.distance : 0; if (cost > most) { most = cost; best = s; } } if (!best) return null; best.leave(); best.take(m); return best; }
}
