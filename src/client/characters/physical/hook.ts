// Puts the bodies into the game, in two steps (ON_FEET, FALLING). One line in players/index.ts between the animator and the hands' things; the engine is only loaded when it is
// wanted. Until it is there, and for everybody who sits, climbs, swims or hangs on a rope, the animator supplies the pose. EdgeCatch runs independently.
import { EdgeCatch } from './edge.ts';
import { Quaternion, Vector3, type Object3D } from 'three/webgpu';
import { RISE } from '../../../shared/bodies.ts';
import { ANIMS } from '../../../shared/constants.ts';
import { handling, vehicleHeight } from '../../../shared/vehicle.ts';
import { Button, type PlayerState, type SimEvent } from '../../../shared/types.ts';
import type { ClientContext } from '../../core/context.ts';
import { breaks, cleans } from '../broken.ts';
import { surface } from '../../core/surface.ts';
import { footing, newFooting } from '../../../shared/footing.ts';
import type { Animator, Shown } from '../players/animator.ts';
import { B, BONES } from '../players/data.ts';
import { HOLDS } from '../players/holds.ts';
import { Flight } from './flight.ts';
import { apart } from './body.ts';
import { clamp, qblend, qeuler, qinvmul, qmul, rotate, wrap } from '../players/maths.ts';
import { press } from '../players/hands.ts';
import { Pose, type Rig } from '../players/skeleton.ts';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Ground, Thing } from './ground.ts';
import type { Place } from './parts.ts';
import { Recovery } from './recovery.ts';
import { Physics } from './physics.ts';
import { PlayerBody, struggle, type State } from './player.ts';

type Told = Extract<SimEvent, { type: 'body' }>;
let api: typeof RAPIER | null = null, asked: Promise<void> | undefined;
/** The machine code of the engine is only made when it is first used: the first body anybody saw cost 30 ms, two pictures. So two boxes on a joint fall on a floor and on a wall while the game is still loading. */
function rehearse(R: typeof RAPIER) {
  const w = new R.World({ x: 0, y: -9.81, z: 0 }), n = 4, floor = w.createCollider(R.ColliderDesc.heightfield(n, n, new Float32Array((n + 1) ** 2), { x: 4, y: 1, z: 4 })); void floor;
  w.integrationParameters.numSolverIterations = 4; w.createCollider(R.ColliderDesc.cuboid(0.1, 1, 1).setTranslation(0.45, 0.5, 0), w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()));
  const parts = [0.3, 0.75, 1.2].map((y, i) => { const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0.05 * i, y, 0).setLinvel(2, -2, 0.3).setCcdEnabled(!i)); w.createCollider(i === 1 ? R.ColliderDesc.capsule(0.12, 0.08) : i ? R.ColliderDesc.ball(0.1) : R.ColliderDesc.cuboid(0.12, 0.12, 0.1), b); return b; });
  for (let i = 0; i < 2; i++) { const j = w.createImpulseJoint(R.JointData.spherical({ x: 0, y: 0.22, z: 0 }, { x: 0, y: -0.22, z: 0 }), parts[i], parts[i + 1], true), raw = (w.impulseJoints as unknown as { raw: { jointConfigureMotorPosition(h: number, a: number, p: number, s: number, d: number): void; jointSetLimits(h: number, a: number, lo: number, hi: number): void } }).raw; for (let a = 3; a < 6; a++) { raw.jointSetLimits(j.handle, a, -0.5, 0.5); raw.jointConfigureMotorPosition(j.handle, a, 0.2, 40, 4); } }
  w.timestep = 1 / 60; for (let i = 0; i < 40; i++) w.step(); w.free();
}
/** The engine once it is there; the first call sends for it. */
export function engine(): typeof RAPIER | null {
  asked ??= import('@dimforge/rapier3d-compat').then(async (m) => {
    await m.default.init();
    rehearse(m.default);
    api = m.default;
  }).catch((e) => console.warn('No physical bodies:', e));
  return api;
}

/** During loading only. Live frames keep using the non-blocking engine(). */
export async function readyEngine() {
  engine();
  await asked;
  return api;
}
/** THE SWITCH, in two steps, the same on every setting. (a) On his feet: pushes, walls, stumbles, people, stairs. (b) Off them: thrown by a car, a rider or a blast, dying, lying, getting up. Not without (a).
 * With (b) off he falls and gets up by the recordings, as before. For tests: ?body=0 nothing, ?body=1 only (a), ?body=2 both. */
export const ON_FEET = true;
export const FALLING = true;
export const wanted = (ctx: ClientContext) => { const b = ctx.params.get('body'); return b === null ? ON_FEET : b === '1' || b === '2'; };
export const falling = (ctx: ClientContext) => { const b = ctx.params.get('body'); return b === null ? ON_FEET && FALLING : b === '2'; };
/** Without (b): he is off his feet, and the recordings have him. */
const recorded = (ctx: ClientContext, p: PlayerState) => !falling(ctx) && ((p.floored ?? 0) > 0 || p.stance === 'downed' || p.stance === 'dead' || p.stance === 'dive');

/** What of the game a body can feel. One for everybody; `me` is whoever is being asked for. */
export class GameGround implements Ground {
  /** Thrown off his feet: a place to hold on to is nothing he can stay hanging on. */ offFeet = false;
  ctx!: ClientContext; me = -1; soldier = -1; who = 0; private readonly far = new Float32Array(16);
  floor(x: number, z: number, max: number) { const w = this.ctx.world, y = w.floorBelow?.(x, z, max) ?? w.groundHeight(x, z); return Number.isFinite(y) ? y : w.groundHeight(x, z); }
  grip() { const e = this.ctx.environment; return clamp(0.95 - (e.wetness ?? 0) * 0.3 - (e.snow ?? 0) * 0.45, 0.2, 1); }
  /** Floors that tip, slide and stop: shared/footing.ts. Everybody is asked at the moment that is being drawn. */
  private readonly under = newFooting(); private readonly at: [number, number, number] = [0, 0, 0];
  private foot(x: number, y: number, z: number, reach: number) { const c = this.ctx.level?.world.course, now = this.ctx.local?.state.clock; if (!c || now === undefined || !Number.isFinite(x + y + z)) return false; this.at[0] = x; this.at[1] = y; this.at[2] = z; return footing(c, this.at, now - 1 + this.ctx.alpha, this.under, reach); }
  braced(x: number, y: number, z: number) { return this.foot(x, y, z, 0) && !!this.ctx.level?.world.course?.def.pieces?.[this.under.piece]?.braceAt; }
  drift(x: number, y: number, z: number, out: Float32Array) { if (!this.foot(x, y, z, 0)) return false; const { v } = this.under; for (let i = 0; i < 3; i++) out[i] = v[i]; return true; }
  near(x: number, y: number, z: number, r: number, out: Thing[]) {
    const { ctx, far } = this, w = ctx.level?.world; let n = 0; y = this.floor(x, z, y); // asked at his weight, answered from his feet
    // The nearest ones win; `out` is short.
    const room = (d: number) => { if (n < out.length) { far[n] = d; return n++; } let worst = 0; for (let i = 1; i < n; i++) if (far[i] > far[worst]) worst = i; if (far[worst] <= d) return -1; far[worst] = d; return worst; };
    const put = (kind: Thing['kind'], X: number, Y: number, Z: number, hx: number, hy: number, hz: number, yaw: number, vx: number, vz: number, horse = false) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), dx = x - X, dz = z - Z, u = Math.abs(dx * c - dz * s) - hx, v = Math.abs(dx * s + dz * c) - hz, d = Math.hypot(Math.max(0, u), Math.max(0, v)); if (d > r || Y - hy > y + 2 || Y + hy < y + 0.3) return;
      const i = room(d); if (i < 0) return; const t = out[i]; t.kind = kind; t.x = X; t.y = Y; t.z = Z; t.hx = hx; t.hy = hy; t.hz = hz; t.yaw = yaw; t.vx = vx; t.vz = vz; t.horse = horse;
    };
    if (w) for (const i of w.around(x, z, r)) { const b = w.boxes[i], p = b.panel; if (b.rail) { if (w.active(i) && b.maxY > y + 0.3 && b.minY < y + 1.9) this.slope(b, x, z, put); continue; } if (!(w.hp[i] > 0) || b.cp < 0.98 || p.kind === 'roof' || p.kind === 'floor' || b.maxY < y + 0.3 || b.minY > y + 1.9) continue; const door = p.opening; if (door && this.through(b, x, z, door)) continue; if (Math.abs(b.sp) > 0.01) { this.slope(b, x, z, put, y); continue; } const top = p.center[1] + p.half[1]; put(top < y + 1.25 ? 'rail' : 'wall', p.center[0], p.center[1], p.center[2], p.half[0], p.half[1], p.half[2], Math.atan2(b.s, b.c), 0, 0); }
    { const course = w?.course, now = ctx.local?.state.clock; if (course && now !== undefined) course.around(x, y, z, r, now - 1 + ctx.alpha, (X, Y, Z, hx, hy, hz, yaw) => put(Y + hy < y + 1.25 ? 'rail' : 'wall', X, Y, Z, hx, hy, hz, yaw, 0, 0)); }
    if (!this.offFeet && this.foot(x, y, z, r) && this.under.hold) { const { at, n } = this.under.hold, { v } = this.under; put('rail', at[0], at[1], at[2], 0.05, 0.35, 0.05, Math.atan2(n[0], n[2]), v[0], v[2]); }
    for (const v of ctx.snapshot?.vehicles ?? []) { const h = handling[v.kind]; if (Math.abs(v.position[0] - x) + Math.abs(v.position[2] - z) > r + 8) continue; const [qx, qy, qz, qw] = v.rotation, tall = (vehicleHeight[v.kind] || 1) / 2; put('car', v.position[0], v.position[1] + tall, v.position[2], h.width, tall, h.length, Math.atan2(2 * (qx * qz + qw * qy), 1 - 2 * (qx * qx + qy * qy)), v.velocity[0], v.velocity[2]); }
    for (const p of ctx.snapshot?.players ?? []) if (p.id !== this.me && p.stance === 'stand') put('man', p.position[0], p.position[1] + 0.85, p.position[2], 0.22, 0.85, 0.22, 0, p.velocity[0], p.velocity[2]);
    const m = ctx.snapshot?.soldiers; if (m) for (let i = 0; i < m.count; i++) if (m.id[i] !== this.soldier && !LIES[m.anim[i]] && Math.abs(m.x[i] - x) < r + 1.5 && Math.abs(m.z[i] - z) < r + 1.5) { if (m.flags?.[i] & 8) put('wall', m.x[i] - Math.sin(m.yaw[i]) * 0.1, m.y[i] + 1.1, m.z[i] - Math.cos(m.yaw[i]) * 0.1, FLANK, 0.45, 1.15, m.yaw[i], 0, 0, true); else put('man', m.x[i], m.y[i] + 0.85, m.z[i], 0.22, 0.85, 0.22, 0, 0, 0); }
    return n;
  }
  /** A stair rail slopes and these boxes stand upright: the piece of it beside him, as high as it is there. The same for a ramp: level, at the height of its middle, the 34 metres of the one in the garage of mission 11 hung before the chest of whoever rode up it, and folded him over. */
  private slope(b: { panel: { center: readonly number[]; half: readonly number[] }; c: number; s: number; cp: number; sp: number }, x: number, z: number, put: (kind: Thing['kind'], X: number, Y: number, Z: number, hx: number, hy: number, hz: number, yaw: number, vx: number, vz: number) => void, feet = Infinity) {
    const [X, Y, Z] = b.panel.center, [w, h, l] = b.panel.half, long = l * b.cp, part = Math.min(0.3, long), at = clamp((x - X) * b.s + (z - Z) * b.c, part - long, long - part), high = Y - (at * b.sp) / b.cp;
    put(high + h / b.cp < feet + 1.25 ? 'rail' : 'wall', X + at * b.s, high, Z + at * b.c, w, h / b.cp, part, Math.atan2(b.s, b.c), 0, 0);
  }
  /** Nobody leans on the air in a doorway. */
  private through(b: { panel: { center: readonly number[] }; c: number; s: number }, x: number, z: number, hole: readonly number[]) { const u = (x - b.panel.center[0]) * b.c - (z - b.panel.center[2]) * b.s; return u > hole[0] && u < hole[2]; }
}
/** What takes him along and lays him down. */ const LAID = new Set(['swept', 'carried', 'borne']);
/** What he does with his whole body and by himself. */ const MOVES = new Set<PlayerState['stance']>(['air', 'slide', 'dive', 'downed']);
/** Half the width of a horse, metres. */ const FLANK = 0.31;
/** Whoever is dead or on the ground is nobody to lean on or to run into. */
const LIES = ANIMS.map((a) => a === 'death' || a === 'knockdown');
/** What one sees of the ground: whoever lies in the churned field of the stadium lies on the mud that is drawn, not up to 13 cm inside of it. */
class DrawnGround extends GameGround { override floor(x: number, z: number, max: number) { return Math.max(super.floor(x, z, max), surface(null, x, z, max)); } }
const drawn = new DrawnGround(), turned = new Float32Array(4), aside = new Float32Array(3);
const ground = new GameGround(), KEPT = [B.handL, B.handR];
const v = new Float32Array(3), q = new Float32Array(4), Y = new Float32Array(4), gunP = new Float32Array(3), gunQ = new Float32Array(4);

/** Every number of a pose is one. */
const whole = (p: { local: ArrayLike<number>; root: ArrayLike<number> }) => { let n = 0; for (let i = 0; i < p.local.length; i++) n += p.local[i]; return Number.isFinite(n + p.root[0] + p.root[1] + p.root[2]); };

export class Hook {
  private physics: Physics | null = null; body: PlayerBody | null = null; private readonly told: Told[] = []; private awake = false; private late = 0;
  private readonly state: State = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, floored: false, ticks: 0, dead: false, aims: 0 };
  /** Both hands as seen from the gun, and the gun as seen from the right hand. */
  private readonly gripP = [new Float32Array(3), new Float32Array(3)]; private readonly gripQ = [new Float32Array(4), new Float32Array(4)]; private readonly relP = new Float32Array(3); private readonly relQ = new Float32Array(4);
  private readonly rig: Rig; private readonly id: number;
  constructor(id: number, rig: Rig) { this.id = id; this.rig = rig; }

  private readonly flight = new Flight();
  private jumped = false;
  private readonly recovery = new Recovery();
  private firing = 0;
  event(e: SimEvent) {
    if (e.type === 'shot' && e.shooter === this.id) this.firing = 0.3;
    if (e.type === 'playerHurt' && e.player === this.id && this.body && this.body.rising >= 0) this.body.up.hit();
    if (e.type === 'playerRevived' && e.player === this.id) this.alone = e.by === null; if (e.type === 'body' && e.player && e.who === this.id) { this.told.push(e); if (this.told.length > 6) this.told.shift(); } }
  /** Who draws him now, before the animator: with his weight on his feet the recordings, knocked down this body. The game and its rulers (tools/characters) both ask here. */
  before(ctx: ClientContext, a: Animator, s: Shown) { s.rising = !!this.body && this.body.rising >= 0; s.recovering = this.falls || s.rising; a.thrown = this.takes(ctx, s); }
  /** And after it. */
  draws(dt: number, ctx: ClientContext, a: Animator, s: Shown, mount: Object3D, frame?: Object3D) { if (a.mover?.active) this.remember(a, s, frame, dt, ctx, mount); else this.update(dt, ctx, a, s, mount, frame); }
  /** Knocked off his feet and alive. The animator's recorded falls are only for while the engine is not there. */
  private takes(ctx: ClientContext, s: Shown) { const p = s.state; return !!api && !!p.floored && p.health > 0 && p.deck === undefined && !p.play && !ctx.film?.active && wanted(ctx) && falling(ctx) && this.fit(p, s); }
  /** Has him let go: another mission, a checkpoint, a car door. */
  rest(a?: Animator, dropping = false) { if (!a) this.edge.clear(); if (!dropping) this.flight.clear(); if (a) a.holds = null; this.activeFall = false; this.heldHelp = 0; this.recovery.clear(); this.firing = 0; this.told.length = 0; this.sinks = 0; this.dies = false; if (this.body) this.body.stood = false; if (this.awake && this.body) { this.body.body.end(); this.body.rising = this.body.turning = -1; } this.awake = false; }

  /** Is he being thrown, does he lie, or is he getting up? For the lens. */ get falls(): boolean { const b = this.body; return !!b && this.awake && (b.body.losing || b.body.state === 'down' || b.turning >= 0 || (b.rising >= 0 && b.up.gone < 0.5)); }

  /** What was last drawn, and how much of it is left when something else takes him over in the middle: a car seat, a ladder, a scene. */
  private readonly local0 = new Float32Array(BONES * 4); private readonly root0 = new Float32Array(3); /** Where he looked then: what takes him over may turn him. */ private yaw0 = 0; private fade = 0; private fadeFor = 0.22;
  /** How the game had him last; whether he died while we looked; and seconds he may still go down after his health is gone, before he crawls. */
  private stance: PlayerState['stance'] | '' = ''; private dies = false; private sinks = 0;
  /** He has helped himself up; nobody was there. */ private alone = false;
  private readonly edge = new EdgeCatch();
  private remember(a: Animator, s: Shown, frame: Object3D | undefined, dt: number, ctx: ClientContext, mount: Object3D) {
    a.edgeGrip = false;
    this.stance = s.state.stance; this.keeps(dt, ctx, a, s);
    if (s.state.stance !== 'air' || !frame) { this.edge.clear(); return; }
    // Between a skid and a catch the ordinary airborne pose is still in
    // charge. Let the trailing arm reach without starting a full fall.
    if (s.state.motion?.rode !== undefined && ctx.level?.world.course?.def.edges?.some(e => e.holds)) {
      if (this.edge.step(dt, ctx, this.rig, a, s, frame) && !s.state.unarmed) this.attach(a, s, mount, frame);
    } else this.edge.remember(a.pose, frame);
  }
  /** How he was drawn is where a throw takes him from, with the speed of every joint: from a stride, a slide or a dive, and not from the first picture of a clip. */
  private keeps(dt: number, ctx: ClientContext, a: Animator, s: Shown) {
    const p = s.state; if (dt <= 0 || ctx.film?.active || !falling(ctx) || !engine() || !whole(a.pose)) return;
    if (s.seat || (p.stunt && !LAID.has(p.stunt.kind)) || p.swimming || p.vehicle !== null || p.hooked !== undefined || p.draggedBy !== undefined || p.dragging !== undefined || p.stance === 'dead') return;
    if (!this.body) this.makes(); this.body!.saw(dt, a.pose, s.position, a.yaw);
  }
  private makes() { this.physics = new Physics(api!); this.body = new PlayerBody(this.physics, this.rig, new Pose(), 1, 80, true); this.body.body.who = this.id + 1; }
  private activeFall = false;
  /** Where the game had him in the last picture. What he lies on may move, so his own speed is not all of it. */ private readonly lay = [0, 0, 0];
  private slides = false;
  private heldHelp = 0;
  private leave(dt: number, a: Animator) { if (this.fade <= 0) return; this.fade -= dt / this.fadeFor; if (this.fade <= 0) return; { const by = wrap(this.yaw0 - a.yaw); this.yaw0 = a.yaw; if (by) { qeuler(turned, 0, by, 0, 0); rotate(aside, 0, turned, 0, this.root0[0] + this.rig.rest[0], 0, this.root0[2] + this.rig.rest[2]); this.root0[0] = aside[0] - this.rig.rest[0]; this.root0[2] = aside[2] - this.rig.rest[2]; qmul(this.local0, 0, turned, 0, this.local0, 0); } } const k = this.fade * this.fade * (3 - 2 * this.fade), { local, root } = a.pose; for (let i = 0; i < BONES; i++) qblend(local, i * 4, local, i * 4, this.local0, i * 4, k); for (let i = 0; i < 3; i++) root[i] += (this.root0[i] - root[i]) * k; this.rig.solve(a.pose);
    // Half way from his back to his hands and knees he would be standing in the ground.
    if (this.slides) return; /* down a slope, and in the air over one, his feet are lower than he is, and in no ground */ let low = 0.04; const { p } = a.pose; for (let i = 0; i < 28; i++) low = Math.min(low, p[i * 3 + 1]); if (low < 0.04) { root[1] += (0.04 - low) * Math.min(1, this.fade * 6); this.rig.solve(a.pose); } }

  /** After the animator, before anything is hung on the hands. Changes his pose and the gun's mount. */
  update(dt: number, ctx: ClientContext, a: Animator, s: Shown, mount: Object3D, frame?: Object3D) {
    this.firing = Math.max(0, this.firing - dt);
    a.flesh = this.awake && !!this.body?.busy; // then the body keeps its own balance and the legs do not correct it, see mass.ts
    this.play(dt, ctx, a, s, mount); if (this.body && dt > 0 && falling(ctx)) this.bed(dt, ctx, a, s, mount);
    const p = s.state;
    const catching = this.edge.step(dt, ctx, this.rig, a, s, frame);
    a.edgeGrip = catching && p.stunt?.kind === 'hang';
    if (!ctx.film?.active && !p.unarmed && (catching || this.body?.busy || this.flight.active || this.recovery.active ||
        this.fade > 0 || s.recovering || p.floored || p.stunt?.kind === 'skid')) this.attach(a, s, mount, frame);
    this.seen.set(a.pose.local);
  }
  /** The animated skeleton no longer carries him. Use the last pose, including
   * floor contact, and the actual drawing frame as he steps back onto a deck. */
  private attach(a: Animator, s: Shown, mount: Object3D, frame?: Object3D) {
    const { weapon } = s.state;
    if (frame) frame.quaternion.toArray(Y);
    else { Y[0] = Y[2] = 0; Y[1] = Math.sin(a.yaw / 2); Y[3] = Math.cos(a.yaw / 2); }
    if (!a.armed) {
      a.sling(HOLDS[weapon], gunP, gunQ);
      qmul(q, 0, Y, 0, gunQ, 0);
      mount.quaternion.fromArray(q);
    } else {
      // Keep the direction of fire and the existing grip. When his wrist
      // has left the animated grip, bring that socket to the drawn wrist.
      for (let k = 0; k < 3; k++) gunP[k] = a.pose.p[B.handR * 3 + k];
    }
    rotate(v, 0, Y, 0, gunP[0], gunP[1], gunP[2]);
    const at = this.attachment.fromArray(v);
    if (frame) at.add(frame.position);
    else { at.x += s.position[0]; at.y += s.position[1]; at.z += s.position[2]; }
    if (a.armed) {
      at.sub(this.wrist.fromArray(this.rig.grips[weapon].main.R.p).applyQuaternion(mount.quaternion));
      if (at.distanceToSquared(mount.position) <= 0.04 ** 2) return;
    }
    mount.position.copy(at);
  }
  private readonly attachment = new Vector3();
  private readonly wrist = new Vector3();
  /** Every joint as it was drawn last. */ private readonly seen = new Float32Array(BONES * 4);
  /** Who has just been thrown lets go of the gun no faster than any other joint of his turns. */
  private slows(a: Animator, mount: Object3D) {
    const most = this.body!.body.bounds(), { pose } = a; if (!most) return; let any = false; for (const b of ARMS) { const t = apart(pose.local, b * 4, this.seen, b * 4); if (t > most) { qblend(pose.local, b * 4, this.seen, b * 4, pose.local, b * 4, most / t); any = true; } }
    if (any) { this.rig.solve(pose); this.grip(a, mount, 0, false); }
  }
  /** However he lies, crawls or gets up, and whoever has him: the floor is asked where his parts are, not where the game has his feet. */
  private bed(dt: number, ctx: ClientContext, a: Animator, s: Shown, mount: Object3D) {
    // Until impact the physical solver owns collisions. The lying pass would push him sideways off nearby walls.
    const me = this.body!, p = s.state, st = this.state, held = !!s.seat || p.vehicle !== null || !!p.stunt || p.swimming || p.hooked !== undefined || !!ctx.film?.active, lies = !held && !this.flight.airborne && (p.stance === 'downed' || p.stance === 'dead' || (p.floored ?? 0) > 0 || me.body.state === 'down' || me.rising >= 0 || me.turning >= 0);
    if (held) { me.rests.clear(); return; } if (!lies && !me.rests.on) return;
    drawn.ctx = ctx; drawn.me = this.id; const [x, y, z] = s.position; st.x = x; st.y = y; st.z = z; const aims = Math.max(s.zoom, p.aiming ? 1 : 0), armed = a.armed; if (armed) this.keep(a, mount);
    if (me.bed(dt, a.pose, x, y, z, a.yaw, drawn, lies, armed && aims > 0.5) && armed) this.grip(a, mount, aims > 0.5 ? 1 : 0, false); // the other hand lies where the ground is, and does not go back to the gun through it
  }
  // A free fall has no physical impulse yet. Save the animated weapon grip in world space,
  // then let the falling pose (including the gun) be the one the impact solver inherits.
  private drop(dt: number, ctx: ClientContext, a: Animator, s: Shown, mount: Object3D, air: boolean) {
    ground.ctx = ctx; ground.me = this.id; ground.offFeet = true;
    const st = this.state;
    [st.x, st.y, st.z] = s.position;
    if (a.armed) this.keep(a, mount);
    this.flight.step(dt, this.rig, a.pose, s, a.yaw, ground, this.seen, air);
    if (a.armed) this.carry(a, mount);
  }
  private peak = -Infinity;
  private play(dt: number, ctx: ClientContext, a: Animator, s: Shown, mount: Object3D) {
    // The simulator owns knockdowns. A body that merely touched a box used to
    // lose balance here, even when the simulator still let its owner walk.
    const state = s.state, air = state.stance === 'air';
    this.peak = air ? Math.max(this.peak, s.position[1]) : s.position[1];
    const longDrop = air && this.peak - s.position[1] > 3.5;
    // The explicit body=1/2 lab modes still exercise the old standing solver
    // in isolation. Live characters only enter it for a throw or a long fall.
    // Off the knee after helping himself he is the animator's when all of him
    // is: let go half way he stopped dead in that picture. Whoever gets up to
    // run is not held for that, or he would be off 0.3 s later.
    // Whoever dies before our eyes is a body from then on. The recorded death
    // begins on his feet: he leapt up from the floor he bled on to fall again.
    const dies = state.stance === 'dead' && (this.dies || !!this.stance && this.stance !== 'dead') && !!engine() && this.fits(state, s);
    if (ctx.params.get('body') === null && !state.floored && !longDrop && !dies && !this.falls && !this.body?.up.unfolds && !this.flight.active) {
      if (!asked) engine(); // warm the module so the first throw gets its event
      if (this.awake && this.body?.busy) { this.fade = 1; this.fadeFor = 0.18; }
      this.stance = state.stance;
      this.rest(a); this.leave(dt, a); this.keeps(dt, ctx, a, s);
      return;
    }
    if (!wanted(ctx) || !engine() || dt <= 0) { this.told.length = 0; return; }
    if (!whole(a.pose) || !Number.isFinite(a.yaw + mount.position.x + mount.position.y + mount.position.z + mount.quaternion.x + mount.quaternion.w)) { const lost = !Number.isFinite(a.yaw), where = cleans(a); if (lost) a.yaw = s.yaw; this.mend(a); mount.position.copy(this.gunAt); mount.quaternion.copy(this.gunTurn); breaks(`player ${s.state.character}`, `came to his physical body without a pose, no number: ${where.slice(0, 12).join(', ')}`); } else { this.gunAt.copy(mount.position); this.gunTurn.copy(mount.quaternion); }
    if (recorded(ctx, s.state)) { this.stance = s.state.stance; if (this.awake && this.body?.busy) { this.fade = 1; this.fadeFor = 0.22; } this.rest(a); this.leave(dt, a); return; }
    const p = s.state, was = this.stance; this.slides = p.stunt?.kind === 'skid' || p.stance === 'air'; this.stance = p.stance; if (p.stance !== was) { if (was && p.stance === 'dead') this.dies = true; else if (p.stance !== 'dead') this.dies = false; this.sinks = was && was !== 'dead' && p.stance === 'downed' ? 2.4 : 0; }
    // Out of strength he goes down like anybody else; the moment he crawls or aims he is his own man again.
    // The way there is one movement: down, on to his belly, and on.
    if (this.sinks > 0 && this.body) {
      const me = this.body, b = me.body, asks = !p.floored && (p.aiming || Math.hypot(p.velocity[0], p.velocity[2]) > 0.35 || !!((p.motion?.buttons ?? 0) & Button.fire)); /* as long as he is thrown his speed is not his own */ this.sinks -= dt;
      // Badly hurt he stays as he fell and stirs a little. Nobody turns him over but his player.
      if (!asks) { if (b.state === 'down' || (this.heldHelp > 0 && me.rising >= 0)) this.sinks = Math.max(this.sinks, 0.5); else if (b.state === 'up' && this.sinks < 0.5) b.fall(); }
      if (asks && this.sinks < 1.2 && b.state === 'up') b.fall();
      if (asks && b.state === 'down' && b.grounded > 0.12 || this.sinks <= 0) { this.sinks = 0; if (b.state !== 'off') me.crawl(0.7); }
    } else this.sinks = 0;
    if (was === 'downed' && (p.stance === 'crouch' || p.stance === 'stand')) {
      // Only one rise. The animator just started its own getUp clip, but
      // he is already on his knee. Blend to his standing gait underneath.
      if (this.heldHelp > 0 && (this.body?.rising ?? -1) >= 0) a.reset();
      else if (this.alone) this.body?.raise(true);
      this.alone = false;
    }
    if (p.aiming || Math.hypot(p.velocity[0], p.velocity[2]) > 0.35) this.body?.hurry(0.7);
    // A deliberate jump may outlive its leap timer on a long descent.
    this.jumped = p.stance === 'air' && (was === 'air' && this.jumped || !!p.motion?.leap || p.motion?.action === 'gap');
    if (!this.fit(p, s) || ctx.film?.active) {
      const drop = p.stance === 'air' && !this.jumped && !s.seat && !p.stunt && !p.swimming && p.vehicle === null
        && p.hooked === undefined && p.draggedBy === undefined && p.dragging === undefined && !ctx.film?.active && falling(ctx);
      if (this.awake && this.body?.busy) { this.fade = 1; this.fadeFor = p.stance === 'downed' && !p.aiming ? 0.55 : 0.22; }
      this.rest(a, drop); this.leave(dt, a);
      if (drop) this.drop(dt, ctx, a, s, mount, true);
      // In a jump, a slide, a dive or a roll the clips have him. How he looked there is remembered: what throws him then takes him from there, and not from the first picture of a clip.
      if (this.body && !ctx.film?.active && !s.seat && (!p.stunt || LAID.has(p.stunt.kind)) && !p.swimming && p.vehicle === null && p.hooked === undefined && p.draggedBy === undefined && p.dragging === undefined && MOVES.has(p.stance)) this.body.saw(dt, a.pose, s.position, a.yaw);
      return; }
    if (!this.body) this.makes();
    const me = this.body!, st = this.state, [vx, , vz] = p.velocity; ground.ctx = ctx; ground.me = this.id; ground.offFeet = (p.floored ?? 0) > 0;
    const dy = s.position[1] - this.lay[1];
    st.x = s.position[0]; st.y = s.position[1]; st.z = s.position[2]; st.vx = vx; st.vz = vz; st.yaw = a.yaw; { const n = p.floored ?? 0; if (n !== st.ticks) st.rises = n > 0 && n <= RISE.moves && n < (st.ticks ?? 0); st.ticks = n; if (n && this.awake) { st.vy = p.velocity[1]; st.vx = (st.x - this.lay[0]) / dt; st.vz = (st.z - this.lay[2]) / dt; } } for (let i = 0; i < 3; i++) this.lay[i] = s.position[i]; st.floored = st.ticks > 0 || this.sinks > 0; st.dead = p.stance === 'dead'; st.spent = this.sinks > 0; st.aims = Math.max(s.zoom, p.aiming ? 1 : 0); st.armed = !!a.armed; if (!this.awake) this.late = (!was && st.floored && this.sinks <= 0) || (st.dead && !this.dies) ? 1 : 0; this.awake = true;
    const buttons = p.motion?.buttons ?? 0;
    // A tap during flight counts, even when the game suppresses his wish
    // to move. A thrown body's velocity alone says nothing about intent.
    const hit = this.told.some(e => e.what === 'fall');
    // A moving floor can launch him into free flight. An impact already has its own
    // take-off, fold and landing, even when it gives him vertical speed.
    if (hit) for (const event of this.told) if (event.what === 'fall') this.flight.launch(event.cause === 'floor');
    if (hit || !st.ticks || p.health <= 0) this.activeFall = false;
    if (st.ticks && p.health > 0 && (buttons || p.aiming)) this.activeFall = true;
    st.brace = this.activeFall && !hit;
    // Only a downed solo player with a rescue left gets this prompt.
    const helping = st.spent && p.stance === 'downed' && p.use === 'help' && (buttons & Button.use);
    // He gathers himself as long as the key is held, whenever he begins with
    // it: lying still for those two seconds he looked as if it did nothing.
    this.heldHelp = helping && !hit ? this.heldHelp + dt : 0;
    st.help = this.heldHelp;
    st.pressing = !!(buttons & (Button.fire | Button.aim | Button.sprint | Button.melee));
    if (st.armed && !st.floored && !st.dead && (me.rising >= 0 || me.body.state === 'down' || me.body.losing)
      && (this.firing > 0 || ((p.motion?.buttons ?? 0) & Button.fire))) st.aims = 1;
    if (st.floored || st.dead || p.stance !== 'stand') this.recovery.clear();
    else {
      const pushes = me.rising >= 0 && me.up.carried && Math.hypot(vx, vz) > 0.7;
      if (a.armed && (pushes || this.recovery.active)) this.keep(a, mount);
      if (this.recovery.step(dt, this.rig, a.pose, a.going.down, pushes, p.health < 60 || me.up.sore, st.aims)) {
        // The gun follows the bent back. Aiming takes priority over the lean.
        if (a.armed) this.carry(a, mount);
      }
    }
    // He has no body yet when somebody joins and finds him already lying there: then the animator has him, until he gets up.
    if ((st.floored || st.dead) && !me.busy && !this.told.length) { this.late += dt; if (this.late < 0.1) { me.before(dt, a.pose, st, ground); if (this.sinks > 0 && me.stood) { me.body.shove(me.want, 'torso', st.vx * 0.4 - Math.sin(st.yaw) * 0.3, 0, st.vz * 0.4 - Math.cos(st.yaw) * 0.3, undefined, 0.5, 0.2); me.body.lose(0.8, 0.4); }
      // Laid down by a script, without a blow: he lets himself fall, and does not hang in his own joints.
      else if (st.ticks && me.stood && !st.dead && me.want.p[1] > st.y + 0.62) { me.body.shove(me.want, 'torso', 0, 0, 0, undefined, 0.5, 0.2); me.body.lose(0.4, 0.4, true, true); }
      else this.drops(); } else return; } else if (!st.floored) this.late = 0;
    if (this.flight.active && !st.floored && !st.dead) this.drop(dt, ctx, a, s, mount, false);
    const rose = me.rising >= 0;
    // Only the simulator knows how far the support went since the last
    // picture. Its displacement can span more ticks than the capped dt.
    const course = ctx.level?.world.course, clock = p.clock ?? course?.now ?? 0;
    // Only the falling mast and the bridge under the star carry him
    // through a knockdown. A passing vehicle must not catch a loose body.
    const mission = ctx.level?.mission?.id;
    // A planted foot can also pull him below the tipping scoreboard.
    // Stop that while he stands, before the slide inherits this pose.
    const board = mission === '06-home-court' && me.body.state === 'up' && !this.flight.active;
    const floor = me.busy && (mission === '10-epiphany' || board) && course ? course.under(p.position, clock) : -1;
    const support = floor >= 0 ? course?.def.pieces?.[floor]?.id : undefined;
    const aboard = (board ? support === 'board' : support === 'bridge' || /^mast\d*$/.test(support ?? '')) && course!.moving(floor, clock);
    if (aboard && !p.velocity[1] && st.ticks && me.body.state === 'down' && dy) me.body.carryBy(0, dy, 0);
    if (a.floorWent) me.body.goesWith(a.floorWent(st.x, st.y, st.z)[1], a.floorWent);
    me.before(dt, a.pose, st, ground);
    // Thrown again while he was getting up: from how he was just then, and in this picture.
    if (rose && st.ticks && !me.busy && !this.told.length) { me.body.shove(me.want, 'torso', 0, 0, 0, undefined, 0.5, 0.2); me.body.lose(0.4, 0.4, true, true); me.body.topples(); }
    if ((st.floored || st.dead) && !me.stood && !me.busy) this.drops();
    for (const e of this.told) if (e.what !== 'fall' || falling(ctx)) this.tell(e, st); this.told.length = 0;
    if (!me.busy) { a.holds = null; this.aim = st.aims; this.leave(dt, a); return; }
    // Up the way he lies. Where his view is he turns once he stands on his feet, unless he has to be there at once.
    if (me.rising < 0 || buttons || p.aiming || Math.hypot(p.velocity[0], p.velocity[2]) > 0.35) a.holds = null; else if (!rose && Math.abs(me.up.turns) > 0.9) a.holds = me.up.faces;
    if (me.rising >= 0) a.gotUp();
    const armed = a.armed; if (armed) this.keep(a, mount); this.physics!.step(dt, this.pose, this.truth, ground);
    if (aboard && !this.physics!.broken && me.body.state !== 'off') {
      // On an edge a planted foot can pull the pelvis below the moving
      // surface. Settle the whole body before the slide inherits that pose.
      const [x, y, z] = me.body.out.p, dx = x - st.x, dz = z - st.z;
      // His hip may be raised while rolling onto his side, but once he
      // lies still a descending support must not lift him back into a sit.
      const settled = me.body.state === 'down' && st.ticks && !p.velocity[1] ? clamp((me.body.down - 0.95) / 0.25) : 0;
      const k = Math.max(0, 1 - (0.145 - 0.07 * settled) / Math.hypot(dx, dz));
      const up = clamp(y - st.y, me.body.state === 'up' ? 0.45 : 0.1, me.body.state === 'down' && st.ticks && !p.velocity[1] ? clamp(1 - (me.body.down - 0.22) * 2, 0.32 - 0.12 * settled, 1) : 1) - (y - st.y);
      if (k || up) me.body.carryBy(-dx * k, up, -dz * k);
    }
    if (!this.sound()) return; me.after(a.pose);
    if (aboard && me.body.state === 'off') {
      // He can already be getting up. His planted hands still remember the
      // previous floor when more than one tick arrived in this picture.
      const { p, root } = a.pose, d = Math.hypot(p[0], p[2]);
      if (d > 0.145) { root[0] -= p[0] * (1 - 0.145 / d); root[2] -= p[2] * (1 - 0.145 / d); }
      root[1] += clamp(p[1], 0.1, 1) - p[1];
      this.rig.solve(a.pose);
    }
    this.flight.step(dt, this.rig, a.pose, s, a.yaw, ground, this.seen); if (!whole(a.pose)) { this.mend(a); this.lose('a limb is nowhere'); return; } const aims = me.rising >= 0 ? st.aims * me.up.sights : st.aims; this.aim += (aims - this.aim) * (1 - Math.exp(-dt * 22)); if (Math.abs(aims - this.aim) < 0.02) this.aim = aims; if (armed) { this.grip(a, mount, this.aim); this.slows(a, mount); }
    // Fingers of a palm that lies on something. The one that holds the gun keeps holding it.
    for (let i = armed ? 0 : 1; i >= 0; i--) { const h = me.body.hands[i], k = me.rising >= 0 ? me.up.palms[i] : me.body.state === 'off' ? 0 : h.palm * clamp(h.on) / 0.9 * (armed ? 1 - this.aim : 1); if (k > 0.02) { const wall = me.rising < 0 && h.on_ === 'wall'; press(this.rig, a.pose, i ? 'R' : 'L', wall ? 0 : k, wall ? k : 0); }; }
    this.local0.set(a.pose.local); this.root0.set(a.pose.root); this.yaw0 = a.yaw; this.fade = 0;
    if (!me.busy) a.adopt(a.pose); // his own steps go on from here
  }
  private readonly pose = () => this.body!.want; private readonly truth = () => this.body!.truth;
  /** A body that has gone wrong is thrown away and the animation goes on: nobody may vanish because of it. */
  private sound() {
    const b = this.body!.body, p = b.out.p, st = this.state; const broken = this.physics!.broken; if (b.state === 'off' && !broken) return true; const far = Math.hypot(p[0] - st.x, p[1] - st.y - 0.6, p[2] - st.z); if (far < 4 && !broken) return true; // a NaN is not less than anything
    this.lose(`${far.toFixed(1)} m`); return false;
  }
  /** What was drawn last, for a pose with something in it that is no number. The animator goes on from his own pose, so he would never be seen again. */
  private readonly gunAt = new Vector3(); private readonly gunTurn = new Quaternion();
  private mend(a: Animator) { if (whole({ local: this.local0, root: this.root0 }) && this.local0[3] !== 0) { a.pose.local.set(this.local0); a.pose.root.set(this.root0); } else { a.pose.local.fill(0); for (let i = 3; i < BONES * 4; i += 4) a.pose.local[i] = 1; a.pose.root[0] = 0; a.pose.root[1] = 0.95; a.pose.root[2] = 0; } this.rig.solve(a.pose); }
  private lose(why: string) {
    breaks(`player ${this.id}`, `his physical body was lost and is made again (${why})`); this.lost++; if (!this.physics!.broken) this.physics!.world.free(); this.physics = null; this.body = null; this.awake = false; this.fade = 0; this.dies = false; this.sinks = 0;
  }
  lost = 0; /** How far the gun is on its way from his hand to where the game aims it. */ private aim = 0;
  /** Down from where he already sits, kneels or lies. Whoever dies there had hardly anything left. */
  private drops() { this.body!.floor(); if (this.state.dead) this.body!.body.life = 0.3; }
  /** Whether his weight is on his own feet, or on the floor. The game calls it a dive for a moment longer than it keeps him down. */
  private fits(p: PlayerState, s: Shown) { return !s.seat && !p.stunt && !p.swimming && p.hooked === undefined && p.draggedBy === undefined && p.dragging === undefined && p.vehicle === null; }
  private fit(p: PlayerState, s: Shown) { return this.fits(p, s) && (p.stance === 'stand' || p.stance === 'crouch' || (p.floored ?? 0) > 0 || (p.stance === 'dive' && !!this.body && (this.body.body.state === 'down' || this.body.rising >= 0)) || (p.stance === 'downed' && (this.sinks > 0 || (this.body?.turning ?? -1) >= 0)) || (p.stance === 'dead' && this.dies)); }
  private tell(e: Told, st: State) {
    const me = this.body!, b = me.body, [x, y, z] = e.push, part = (e.part ?? 'torso') as Place, falls = e.what === 'fall' || st.floored || st.dead; if (me.rising >= 0 || (b.state === 'down' && e.what !== 'fall')) return; b.bound = !falls; if (!falls && b.state === 'off' && me.rolls) return; /* whoever rolls over his shoulder feels no push of a hand */ if (e.cause === 'body') me.touched(); const catches = !falls && e.what === 'stagger' && e.cause !== 'bullet' && e.ticks > 0;
    if (e.what === 'fall' && e.cause === 'vehicle') b.rams(x, z); // before the push: steel takes hold sooner than air
    if (e.cause === 'blast' && e.at) { const dx = st.x - e.at[0], dz = st.z - e.at[2], d = Math.hypot(dx, dz) || 1, speed = Math.max(0.5, Math.hypot(x, z)), firm = st.aims > 0.5 ? Math.min(1, 1.6 / speed) : 1; // whoever aims keeps both hands on the gun
      if (firm < 1) b.shove(me.want, 'torso', x * firm, 0, z * firm, undefined, 0.5, e.metres); else b.blast(me.want, e.at[0], e.at[1], e.at[2], x || (dx / d) * speed, y, z || (dz / d) * speed, e.metres); }
    else if (e.cause === 'bullet') b.hurt(me.want, part, x, 0, z, clamp(0.4 + Math.hypot(x, z) * 0.16), e.at, e.metres); else if (e.what === 'stagger' || e.what === 'shove' || e.what === 'fall') b.shove(me.want, part, x, e.what === 'fall' ? y : 0, z, e.at, 0.5, e.metres);
    if (e.what === 'fall') b.braced = e.cause === 'floor' && ground.braced(st.x, st.y, st.z);
    if (catches) b.catches(e.ticks / 30);
    if (falls) b.lose(st.dead ? 1.35 : struggle(st.ticks || e.ticks || (this.sinks > 0 ? 32 : 24), e.push), st.dead ? 1.1 : e.metres, (st.ticks! > 0 && !st.dead) || !(e.cause === 'blast' && e.push[1] < STAGGERS), st.ticks! > 0 && !st.dead), b.topples();
  }
  private carry(a: Animator, mount: Object3D) {
    const h = B.handR, { pose } = a, st = this.state;
    rotate(v, 0, pose.q, h * 4, this.relP[0], this.relP[1], this.relP[2]);
    for (let i = 0; i < 3; i++) gunP[i] = pose.p[h * 3 + i] + v[i];
    qmul(gunQ, 0, pose.q, h * 4, this.relQ, 0);
    Y[0] = Y[2] = 0; Y[1] = Math.sin(a.yaw / 2); Y[3] = Math.cos(a.yaw / 2);
    rotate(v, 0, Y, 0, gunP[0], gunP[1], gunP[2]);
    mount.position.set(st.x + v[0], st.y + v[1], st.z + v[2]);
    qmul(q, 0, Y, 0, gunQ, 0); mount.quaternion.fromArray(q);
  }
  private readonly shoulder = new Float32Array(3);
  private keep(a: Animator, mount: Object3D) {
    for (let k = 0; k < 3; k++) this.shoulder[k] = a.pose.p[B.upperarmR * 3 + k];
    this.local(a, mount); for (let i = 0; i < 2; i++) { const h = KEPT[i], { p, q: Q } = a.pose; qinvmul(this.gripQ[i], 0, gunQ, 0, Q, h * 4); qinvmul(q, 0, gunQ, 0, ONE, 0); rotate(this.gripP[i], 0, q, 0, p[h * 3] - gunP[0], p[h * 3 + 1] - gunP[1], p[h * 3 + 2] - gunP[2]); }
    const h = B.handR; qinvmul(this.relQ, 0, a.pose.q, h * 4, gunQ, 0); qinvmul(q, 0, a.pose.q, h * 4, ONE, 0); rotate(this.relP, 0, q, 0, gunP[0] - a.pose.p[h * 3], gunP[1] - a.pose.p[h * 3 + 1], gunP[2] - a.pose.p[h * 3 + 2]);
  }
  /** The mount in his own frame. */
  private local(a: Animator, mount: Object3D) { const st = this.state; Y[0] = Y[2] = 0; Y[1] = -Math.sin(a.yaw / 2); Y[3] = Math.cos(a.yaw / 2); rotate(gunP, 0, Y, 0, mount.position.x - st.x, mount.position.y - st.y, mount.position.z - st.z); mount.quaternion.toArray(q); qmul(gunQ, 0, Y, 0, q, 0); }
  /** While he aims the gun stays exactly where the game has it and his arms go back to it. Otherwise it goes with his right hand, and the left one comes along as long as it has nothing better to do. */
  private grip(a: Animator, mount: Object3D, aims: number, both = true) {
    const pose = a.pose, b = this.body!.body, st = this.state, h = B.handR, up = b.state !== 'down';
    // Keep the sight line, but carry the mount down with the kneeling shoulder.
    const kneeling = this.body!.rising >= 0 && aims > 0;
    if (kneeling) for (let k = 0; k < 3; k++) gunP[k] += pose.p[B.upperarmR * 3 + k] - this.shoulder[k];
    if (aims < 1 || kneeling) { rotate(v, 0, pose.q, h * 4, this.relP[0], this.relP[1], this.relP[2]); for (let i = 0; i < 3; i++) gunP[i] = pose.p[h * 3 + i] + v[i] + (gunP[i] - pose.p[h * 3 + i] - v[i]) * aims; qmul(q, 0, pose.q, h * 4, this.relQ, 0); qblend(gunQ, 0, q, 0, gunQ, 0, aims); Y[1] = Math.sin(a.yaw / 2); Y[3] = Math.cos(a.yaw / 2); rotate(v, 0, Y, 0, gunP[0], gunP[1], gunP[2]); mount.position.set(st.x + v[0], st.y + v[1], st.z + v[2]); qmul(q, 0, Y, 0, gunQ, 0); mount.quaternion.fromArray(q); }
    if (both || aims > 0.01) for (let i = aims > 0.01 ? 1 : 0; i >= 0; i--) { const hand = b.hands[i], on = !up ? 0 : this.body!.turning >= 0 ? clamp(this.body!.turnDone * 1.6 - 0.6) : this.body!.rising >= 0 ? (i ? aims : Math.max(aims, 1 - this.body!.up.busy)) : Math.max(aims, 1 - clamp(hand.on)); if (on > 0.02) this.reach(a, i, on); }
  }
  private reach(a: Animator, i: number, on: number) {
    const { pose } = a, { rig } = this, h = KEPT[i], fore = i ? B.forearmR : B.forearmL, up = i ? B.upperarmR : B.upperarmL, p = pose.p; rotate(v, 0, gunQ, 0, this.gripP[i][0], this.gripP[i][1], this.gripP[i][2]); const x = p[h * 3] + (gunP[0] + v[0] - p[h * 3]) * on, y = p[h * 3 + 1] + (gunP[1] + v[1] - p[h * 3 + 1]) * on, z = p[h * 3 + 2] + (gunP[2] + v[2] - p[h * 3 + 2]) * on;
    // Nobody lets go of a gun because his trunk was pushed back: when the arm is nearly straight the shoulder comes after the hand.
    { const clav = up - 1, S = i ? 'R' : 'L', full = rig.length[`upper${S}`] + rig.length[`fore${S}`], dx = x - p[up * 3], dy = y - p[up * 3 + 1], dz = z - p[up * 3 + 2], d = Math.hypot(dx, dy, dz) || 1, more = Math.min(0.075, d - full * 0.955); if (more > 0) { const cx = p[up * 3] - p[clav * 3], cy = p[up * 3 + 1] - p[clav * 3 + 1], cz = p[up * 3 + 2] - p[clav * 3 + 2], c = Math.hypot(cx, cy, cz) || 1; let nx = cx + dx / d * more, ny = cy + dy / d * more, nz = cz + dz / d * more; const n = c / Math.hypot(nx, ny, nz); nx *= n; ny *= n; nz *= n; q[0] = cy * nz - cz * ny; q[1] = cz * nx - cx * nz; q[2] = cx * ny - cy * nx; q[3] = c * c + cx * nx + cy * ny + cz * nz; const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; for (let k = 0; k < 4; k++) q[k] /= l; qmul(q, 0, q, 0, pose.q, clav * 4); rig.place(pose, clav, q, 0); rig.solve(pose, clav, up + 1); } }
    rig.reach(pose, up, fore, h, 'arm', i ? 'R' : 'L', x, y, z, p[fore * 3] - (p[up * 3] + p[h * 3]) / 2, p[fore * 3 + 1] - (p[up * 3 + 1] + p[h * 3 + 1]) / 2 - 0.02, p[fore * 3 + 2] - (p[up * 3 + 2] + p[h * 3 + 2]) / 2);
    qmul(q, 0, gunQ, 0, this.gripQ[i], 0); qblend(q, 0, pose.q, h * 4, q, 0, on); rig.place(pose, h, q, 0); rig.solve(pose, h);
  }
}
const ONE = Float32Array.of(0, 0, 0, 1), ARMS = [B.upperarmL - 1, B.upperarmL, B.forearmL, B.upperarmR - 1, B.upperarmR, B.forearmR];
/** A blast that lifts him less than so many metres a second takes his balance and not his feet: he reels, and folds. */ const STAGGERS = 2.2;
