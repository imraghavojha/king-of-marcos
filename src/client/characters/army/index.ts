import { ANIMS } from '../../../shared/constants.ts';
import { fault } from '../../core/held.ts';
import { kingVeil, satDown } from './king.ts';
import { supportOnCab } from './board.ts';
import { prepareWater } from './land.ts';
import { clothFloor, Incline, RESTING } from './incline.ts';
import { Stairs } from './stairs.ts';
import { DeathMotion, shock, type Strike } from './impact.ts';
export { onFallContact, type FallSound } from './land.ts';
import { Mounts, stadiumLoose, stadiumLook, stagedHorses } from './mounts.ts';
export { stageHorse, type StagedHorse } from './mounts.ts';
import { Beast, prepareBeasts } from './beasts.ts';
import { dialogue, type Dialogue } from './speech.ts';
import { Contact } from './contact.ts';
import { Clearing, NEAR } from './clear.ts';
import { CLEAR, COMMAND_WORDS } from './compute.ts';
import { Breath } from './details.ts';
import { Support } from './support.ts';
import { TextureCrowd } from './webgl.ts';
import { backup } from './standin.ts';
import { Falls } from './falls.ts';
import { ArmyBodies } from '../physical/army.ts';
import { Ranks } from './ranks.ts';
import { Drill } from './drill.ts';
import * as T from 'three/webgpu';
import type { ClientContext, ClientModule } from '../../core/context.ts';
import { isLean } from '../../lean/wanted.ts';
import { lookOf } from '../../../shared/look.ts';
import type { SoldierView } from '../../../shared/types.ts';
import { bone } from './rig.ts';
import { BONES, loadArmy } from './data.ts';
import { bits, Crowd } from './crowd.ts';
import { dressUp, PartFlag } from './outfit.ts';
import { FIRST_LIFE, Man, pose, seatOf, type SoldierPose } from './march.ts';
import { MORE, armed, gestured, type Hands } from '../../stage/gestures.ts';
import { boxed, lid } from '../../stage/seats.ts';
import { AGAIN, arm, casts, CHARGE, Gone, HALF, HORSE, INSIDE, over, stands, struck, TAKES, touches, WITHIN } from '../../core/near.ts';

export const CrowdPose = {
  snapshot: 0,
  sit: 1,
  eat: 2,
  guard: 3,
  work: 4,
  talk: 5,
  spectate: 6,
  flee: 7,
  kneel: 8,
  cheer: 9,
  sleep: 10,
  // Scenes with empty hands, in the order of LIFE in march.ts.
  cook: 11,
  nap: 12,
  pray: 13,
  chat: 14,
  load: 15,
  groom: 16,
  dice: 17,
  write: 18,
  mend: 19,
  stare: 20,
  haul: 21,
  dazed: 22,
  phone: 23,
  slide: 24,
  cling: 25,
  ...MORE,
} as const;
export function stageSoldier(ctx: ClientContext, id: number, pose: keyof typeof CrowdPose) {
  active.get(ctx)?.stage(id, CrowdPose[pose]);
}

/** Men who give up. They speak to the one with the gun. */
const PLEADING = new Set<number>([MORE.letGo, MORE.beg, MORE.handsUp]);
const active = new WeakMap<ClientContext, Army>();
export function soldierPose(ctx: ClientContext, id: number): SoldierPose | undefined {
  const army = active.get(ctx),
    m = army?.men[id];
  return m && m.seen === army?.frame ? m : undefined;
}

/** What he is doing when he strikes at somebody. */
const STRIKES = new Set(['attackHigh', 'attackLow', 'thrust'].map((a) => ANIMS.indexOf(a as (typeof ANIMS)[number])));
/** Metres from the joints of somebody who lies there to his skin. */
const FLESH = 0.16;
/** Whoever is on his way out of the picture for the lens, or gone, and how far (`veil`). What he holds goes with him, see stage/aside.ts. */
export const leaving = (ctx: ClientContext): readonly Pick<Man, 'position' | 'veil'>[] => active.get(ctx)?.leaving ?? [];

/** How his bones stand in this frame, for what he holds. Only until the next call. See stage/gestures.ts. */
export function soldierHands(ctx: ClientContext, id: number): Hands | undefined {
  return active.get(ctx)?.hands(id);
}

export class Army implements ClientModule {
  private boardRows = new Float32Array(BONES * 12);
  private boardCommands = new Uint32Array(COMMAND_WORDS);
  name = 'army';
  mounts?: Mounts;
  private readonly main: boolean;
  hands(id: number): Hands | undefined {
    const man = this.men[id];
    if (man?.drawn !== this.frame || !man.alive || this.crowd === undefined) return undefined;
    this.falls.rig.sample(man, this.time);
    return { man, rig: this.falls.rig };
  }
  constructor(main = false) {
    this.main = main;
  }
  men: (Man | undefined)[] = new Array(65536);
  readonly leaving: Man[] = [];
  frame = 0;
  private time = 0;
  private previous = new Int32Array(65536).fill(-1);
  private first = new Int32Array(512);
  private point = new T.Vector3();
  private rotation = new T.Quaternion();
  private matrix = new T.Matrix4();
  private frustum = new T.Frustum();
  private sphere = new T.Sphere(new T.Vector3(), 2);
  private crowd?: Crowd;
  private gl?: TextureCrowd;
  private falls!: Falls;
  private readonly stairs = new Stairs();
  /** Bodies with muscles for the nearest, with ?body=2. See characters/physical/army.ts. */
  bodies?: ArmyBodies;

  private cold = true;
  private speech!: Dialogue;
  private contact = new Contact();
  private readonly clearing = new Clearing();
  private overrides = new Uint8Array(65536);
  stage(id: number, pose: number) {
    this.overrides[id] = pose;
  }

  private support!: Support;
  private breath!: Breath;
  private limit = 0;
  drill?: Drill;
  private ranks!: Ranks;
  private bands = [12, 24, 40, 55].map((far) => ({ far, end: 0 }));
  async init(ctx: ClientContext, rosterSize = 3000) {
    active.set(ctx, this);
    if (this.main) prepareWater(ctx);
    this.speech = dialogue(ctx);
    this.support = new Support(ctx);
    this.breath = new Breath(ctx);
    // As many as the lean renderer has rows for: on the hill of mission 16 one sees 1250 men, in the stadium 900. tests/render/lean-all.test.ts counts them.
    this.limit = isLean(ctx) ? 1500 : ctx.tier === 'low' ? 600 : ctx.tier === 'medium' ? 1500 : 3000;
    if (ctx.params.has('only') && !ctx.params.has('play') && ctx.params.has('army')) this.drill = new Drill(ctx, this.limit);
    // The quality budget limits animated meshes. The independent stadium cast
    // has more members than the combat roster, each needing a possible outline.
    this.ranks = new Ranks(Math.max(this.limit, rosterSize), ctx.world);
    ctx.scene.add(this.ranks.mesh);
    const data = ctx.params.has('armyStandin')
      ? null
      : await loadArmy(ctx.assets, ctx.tier === 'low', isLean(ctx)).catch((error) => {
          console.warn('Unable to load the army pack, using spare models.', error);
          return null;
        });
    this.support.pack = data;
    const motion = data ?? backup();
    prepareBeasts(motion);
    if (!data || !('device' in ctx.renderer.backend)) {
      this.gl = isLean(ctx) ? ((await (await import('../../lean/module.ts')).crowd(ctx, motion)) as unknown as TextureCrowd) : new TextureCrowd(ctx, motion);
      this.support.expect(ctx);
      if (this.main) this.mounts = new Mounts(motion, undefined, this.gl, this.support);
      return;
    }
    this.crowd = new Crowd(ctx.renderer, data, ctx.tier, !!this.drill && ctx.params.has('armyProfile'));
    ctx.scene.add(this.crowd.group);
    this.falls = new Falls(this.crowd);
    if (ArmyBodies.wanted(ctx)) this.bodies = new ArmyBodies(ctx, this.crowd, this.falls, (id) => this.men[id]);
    if (this.main) this.mounts = new Mounts(data, this.crowd, undefined, this.support);
    if (this.main && ctx.tier === 'high') await this.bodies?.prepare();
  }
  reset() {
    this.mounts?.reset();
    const c = this.crowd;
    if (c) {
      for (let i = 0; i < c.outfits.length; i++) c.release(i);
      c.group.visible = false;
    }
    this.speech.reset();
    this.breath.flush();
    this.support.reset();
    this.gl?.flush();
    this.bodies?.reset();
    this.falls?.reset();
    this.stairs.reset();
    this.ranks.flush();
    this.men.fill(undefined);
    this.previous.fill(-1);
    this.overrides.fill(0);

    this.frame = this.time = 0;
  }
  /** Everyone who hears it stops leaning on his spear. */
  private alarm(at: readonly number[], reach: number, ctx: ClientContext) {
    const v = ctx.snapshot?.soldiers;
    if (!v) return;
    for (let i = 0; i < v.count; i++) {
      const dx = v.x[i] - at[0],
        dz = v.z[i] - at[2];
      if (dx * dx + dz * dz > reach * reach) continue;
      const m = this.men[v.id[i]];
      if (m) m.unease = 1;
    }
  }
  events(events: Parameters<NonNullable<ClientModule['events']>>[0], ctx: ClientContext) {
    const c = this.crowd;
    let shot: Extract<(typeof events)[number], { type: 'shot' }> | undefined,
      blast: Extract<(typeof events)[number], { type: 'explosion' }> | undefined,
      hit: Strike | undefined;
    for (const e of events) {
      if (e.type === 'explosion') {
        blast = e;
        hit = undefined;
        this.alarm(e.position, 70, ctx);
        shock(this.men, e);
      }
      if (e.type === 'shot') {
        shot = e;
        hit = undefined;
        const v = ctx.snapshot?.soldiers;
        if (!v) continue;
        if (e.weapon !== 'knife' && e.weapon !== 'poleaxe') this.alarm(e.origin, 55, ctx);
        for (let i = 0; i < v.count; i++) {
          const m = this.men[v.id[i]];
          if (!m?.alive || m.distance > 35) continue;
          const x = m.head[0] - e.origin[0],
            y = m.head[1] - e.origin[1],
            z = m.head[2] - e.origin[2];
          const d = x * e.direction[0] + y * e.direction[1] + z * e.direction[2];
          if (d > 0 && x * x + y * y + z * z - d * d < 2.75 && m.seen === this.frame) {
            m.duck = 0.35 + 0.34 * m.offset;
            m.freeze = m.speed < 1 && m.offset < 0.36 ? 0.44 : 0;
            m.flinch = 0.65;
            m.push = -0.35;
            m.side = x * e.direction[2] - z * e.direction[0] > 0.01 ? 0.17 : -0.17;
          }
        }
      }
      if (e.type === 'body' && !e.player) this.bodies?.event(e, this.men[e.who], this.time, this.frame);
      if (e.type === 'kick' || e.type === 'tumble') this.bodies?.thrown(e, this.men[e.soldier], this.time, this.frame);
      if (e.type !== 'soldierHit' && e.type !== 'soldierDeath') continue;
      const m = this.men[e.soldier];
      if (!m) continue;
      const cs = Math.cos(m.yaw),
        sn = Math.sin(m.yaw),
        [x, , z] = e.impulse;
      const lateral = x * cs - z * sn,
        back = x * sn + z * cs,
        d = Math.max(Math.sqrt(x * x + z * z), 0.001);
      if (e.type === 'soldierDeath') {
        this.alarm(e.position, 12, ctx);
        if (m.unit === 10 || (m.physics && !m.alive) || m.frozen || m.dying) continue;
        const impact = new DeathMotion(m, e, ctx, hit?.soldier === m.id ? hit : undefined, shot, blast);
        m.dying = impact;
        // Never take a man out of an active body, a vehicle impact or
        // a blast for a slide. The remaining overflow uses the clip root.
        if (!m.physics && !impact.blast && !impact.mounted && !impact.sever && e.cause !== 'vehicle')
          impact.descent = this.stairs.spill(ctx.level?.world, m.position, m.offset);
        if (!impact.descent) this.bodies?.die(m, impact, e, hit?.soldier === m.id ? hit : undefined, ctx, this.time, this.frame);
        m.fall = impact.clip;
        m.outfit.dress[60] = 0;
        if (c && m.slot >= 0) {
          c.redress(m.slot, 60, 61);
          if (!impact.descent && m.drawn === this.frame) this.falls.queue(m);
        }
        continue;
      }
      hit = e;
      const stop = (e.armor === 'deflect' ? 0.165 : 0.082) * Math.min(1.5, d * 0.28);
      m.staggerX = Math.max(-0.25, Math.min(0.25, m.staggerX + (x * stop) / d));
      m.staggerZ = Math.max(-0.25, Math.min(0.25, m.staggerZ + (z * stop) / d));
      m.side = (0.38 * lateral) / d;
      m.push = (0.38 * back) / d;
      m.flinch = 1;
      const offset = (e.position[0] - m.position[0]) * cs - (e.position[2] - m.position[2]) * sn;
      m.recoil.kick(e.part, d, offset, back);
      m.duck = m.freeze = 0;
      m.reaction = e.part === 'leg' ? 'hit_leg' : Math.abs(lateral) < 0.35 * d ? 'hit_front' : lateral > 0 ? 'hit_left' : 'hit_right';
      if (!c) continue;
      const outfit = m.outfit,
        dress = outfit.dress;
      if (e.armor !== 'none' && e.part === 'torso') {
        const zLocal = (e.position[0] - m.position[0]) * sn + (e.position[2] - m.position[2]) * cs;
        dress[59] =
          Math.round(Math.max(0, Math.min(1, offset + 0.5)) * 1023) |
          (Math.round(Math.max(0, Math.min(1, (e.position[1] - m.position[1]) * 0.5)) * 1023) << 10) |
          (zLocal > 0 ? 1 << 20 : 0) |
          (1 << 21);
      }
      if (e.part === 'head' && e.armor !== 'deflect' && d > 1.5 && outfit.helmet >= 0) {
        if (!(dress[outfit.helmet] & PartFlag.hidden) && this.falls.drop(m, c, this.time, e.impulse))
          for (let i = 0; i < outfit.parts.length; i++) if (outfit.flags[i] & PartFlag.helmet) dress[i] |= PartFlag.hidden;
      }
      if (e.armor !== 'deflect') {
        const w = m.wounds++ % 3,
          o = 47 + w * 4;
        // Locate the contact on the animated limb, then invert its rigid bind.
        const rig = this.falls.rig;
        rig.sample(m, this.time);
        const joint = e.part === 'head' ? 5 : e.part === 'arm' ? (offset < 0 ? 7 : 14) : e.part === 'leg' ? (offset < 0 ? 20 : 24) : 3;
        this.point
          .fromArray(e.position)
          .sub(rig.p[joint])
          .applyQuaternion(this.rotation.copy(rig.q[joint]).invert())
          .multiplyScalar(1 / outfit.look.height)
          .add(rig.rest[joint]);
        dress[o] = bits(Math.max(-0.54, Math.min(0.54, this.point.x)));
        dress[o + 1] = bits(this.point.y);
        dress[o + 2] = bits(Math.max(-0.16, Math.min(0.13, this.point.z)));
        dress[o + 3] = bits(e.part === 'head' ? 0.17 : 0.21);
        dress[62] |= 1 << w;
      }
      if (m.slot >= 0) c.redress(m.slot);
    }
  }
  /** 0 whole, 1 gone. Whole as long as he does not touch the lens, wherever he stands: the men who strike the player have to be seen, and the lens makes room for that (core/camera.ts). */
  private readonly gone = new Gone<object>();
  private between(m: Man, ctx: ClientContext, dt: number) {
    const me = ctx.local, eye = ctx.camera.position;
    if (!m.alive) {
      // His body may rest on a ledge well above the place where he died. Use the drawn joints.
      // Even a cut straight into the hood must clear it on the first picture.
      const distance = ([x, y, z]: readonly number[]) => Math.hypot(x - eye.x, y - eye.y, z - eye.z);
      return Math.min(distance(m.head), distance(m.chest), distance(m.knees[0]), distance(m.knees[1])) - FLESH < (m.veil ? AGAIN : WITHIN) ? 1 : 0;
    }
    if (!me || ctx.film?.active) return 0;
    const at: [number, number, number] = [eye.x, eye.y, eye.z], rides = m.unit !== 10 && !!(m.flags & 8 || m.outfit.look.mount), { far, hides } = stands(at, me.atHim ? [me.position] : [], m.position, m.yaw, m.unit === 10 ? 'dog' : rides ? 'rider' : 'man', false, this.gone.dense);
    // He drives: the lens goes past people as fast as the car, so they go sooner, and only for the lens itself.
    if (me.state.vehicle !== null) { const { velocity: v } = me.state; return this.gone.ask(m, far - TAKES * Math.hypot(v[0] - m.vx, v[2] - m.vz), dt); }
    // The horse that is about to run into him stays whole until the two are apart: the lens goes aside for it. The one that hit him, and one he lies beside: never gone, half clear at most.
    if (rides) { const hips = me.down?.hips ?? [0, 1, 0], near = Math.hypot(m.position[0] - me.position[0] - hips[0], m.position[2] - me.position[2] - hips[2]) - 0.8, it = !!me.hit && !me.hit.car && me.hit.id === m.id; if ((it && me.hit!.whole) || touches(m.position, m.yaw, HORSE, [m.vx, 0, m.vz], me.position, me.state.velocity, arm(m.anim)) < CHARGE) return this.gone.ask(m, it && me.hit!.met && over(at, m.position, m.yaw, m.vx - me.state.velocity[0], m.vz - me.state.velocity[2]) ? 0 : 9, dt, HALF); if (it || struck(me.down?.falls, near)) return this.gone.ask(m, far < INSIDE ? 0 : 9, dt, HALF); }
    // On foot the lens does not move for people: whoever stands before him is seen through, see VEIL.
    return this.gone.ask(m, this.gone.soon(m, far, dt), dt, 1, hides, STRIKES.has(m.anim));
  }

  /** Every voice that was started since the last frame gets the mouth it came out of, and whoever stands by looks at him. */
  private voices(now: number, v: SoldierView) {
    for (const voice of this.speech.heard) {
      const [x, y, z] = voice.at;
      let who: Man | undefined,
        best = 1.2;
      for (let i = 0; i < v.count; i++) {
        const d = Math.hypot(v.x[i] - x, v.z[i] - z);
        if (d >= best || Math.abs(v.y[i] + 1.4 - y) > 1.3) continue;
        const m = this.men[v.id[i]];
        if (m?.alive && m.unit !== 10 && m.distance < 16 && !m.outfit.look.boss) (who = m), (best = d);
      }
      if (!who) continue;
      this.speech.says(who.id, voice, now);
      if (PLEADING.has(who.staging) || who.unease > 0.3) continue;
      // At peace he says it to somebody: the nearest one within three metres.
      let friend: Man | undefined;
      best = 3;
      for (let i = 0; i < v.count; i++) {
        const m = this.men[v.id[i]];
        if (!m?.alive || m === who || m.unit === 10 || Math.abs(m.position[1] - who.position[1]) > 1.5) continue;
        const d = Math.hypot(m.position[0] - who.position[0], m.position[2] - who.position[2]);
        if (d < best) (friend = m), (best = d);
      }
      if (friend) this.face(who, friend, voice.wait + voice.seconds + 1.5);
    }
    this.speech.heard.length = 0;
  }
  private quarrel(m: Man, other: number, v: SoldierView) {
    let friend: Man | undefined,
      best = 3;
    for (let i = 0; i < v.count; i++) {
      const q = this.men[v.id[i]];
      if (!q?.alive || q === m || q.staging !== other) continue;
      const d = Math.hypot(q.position[0] - m.position[0], q.position[2] - m.position[2]);
      if (d < best) (friend = q), (best = d);
    }
    if (friend) this.face(m, friend, 2);
    else (m.mate = undefined), (m.turned = this.time + 1);
  }
  /** The two look at each other for so many seconds. */
  private face(a: Man, b: Man, seconds: number) {
    a.mate = b;
    b.mate = a;
    a.turned = b.turned = this.time + seconds;
  }

  update(dt: number, ctx: ClientContext) {
    this.support.reset();
    this.drill?.advance(dt);
    const c = this.crowd,
      v = this.drill?.view ?? ctx.snapshot?.soldiers;
    const data = c?.data ?? this.gl!.data;
    const garage = this.main && ctx.level?.mission.id === '11-last-mile' && ctx.snapshot?.objective?.id === 'garage';
    const stadium = this.main && ctx.level?.mission.id === '04-new-year';
    const crack = this.main && ctx.level?.mission.id === '16-first-day' ? ctx.level.mission.areas.crack.center : undefined;
    const vehicles = this.drill?.mounts ?? ctx.snapshot?.vehicles;
    const truck = garage ? vehicles?.find(car => car.held !== undefined && car.kind === 'pickup') : undefined;
    const hasVehicles = !!this.mounts && !!vehicles && (vehicles.length > 0 || this.mounts.byId.size > 0 || stagedHorses(ctx) > 0);
    // All three draw lists begin with zero indices. Submit their pipelines
    // behind the title even when the first squad arrives later.
    if (c) c.group.visible = this.cold || !!v?.count || hasVehicles;
    this.cold = false;
    if (!v || (!v.count && !hasVehicles)) {
      this.frame++; this.leaving.length = 0;
      this.support.finish(ctx, this.time);
      this.breath.flush();
      this.gl?.flush();
      this.ranks.flush();
      return;
    }
    const prev = this.drill?.view ?? ctx.previous?.soldiers ?? v,
      t = ctx.alpha,
      cam = ctx.camera,
      eye = cam.position;
    if (c) this.falls.launch(c, this.time);
    this.frame++; this.leaving.length = 0;
    const now = performance.now() * 0.001;
    this.time += dt;
    cam.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(
      this.matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      cam.coordinateSystem,
      cam.reversedDepth
    );
    this.first.fill(-1);
    this.contact.begin(eye.x, eye.z);
    const clear = ctx.tier !== 'low';
    // Draw order is nearest first. Keep his place a little longer at the edge of a crowd,
    // so two men passing at the same distance do not trade corrections on every frame.
    if (clear) this.clearing.begin();
    // The stadium supplies one view for both samples. Every seat is already at its own index.
    if (v !== prev) for (let i = 0; i < prev.count; i++) this.previous[prev.id[i]] = i;
    let closeCount = 0,
      priority = 0;
    for (let i = 0; i < v.count; i++) try {
      const id = v.id[i],
        j = v === prev ? i : this.previous[id];
      const seed = stadium ? stadiumLook(v, i) : v.look[i];
      let m = this.men[id];
      if (!m || m.seed !== seed || m.unit !== v.unit[i]) {
        if (m?.beast && m.beast.slot >= 0) c?.release(m.beast.slot);
        if (m && m.slot >= 0) c?.release(m.slot);
        const previous = m;
        this.men[id] = m = new Man(data, dressUp(data, lookOf(v.unit[i], seed)), id, v.unit[i], seed);
        const thrown = stadium && m.outfit.look.boss === 'champion' || this.main && ctx.level?.mission.id === '15-open-gym';
        if (thrown && previous?.drawn === this.frame - 1 && previous.outfit.look.mount &&
            !m.outfit.look.mount && v.anim[i] === 12) m.thrownFrom(previous);
      }
      const fresh = m.seen !== this.frame - 1;
      if (j >= 0 && j < prev.count && prev.id[j] === id) m.sample(v, i, prev, j, t, dt, fresh);
      else m.sample(v, i, v, i, 1, dt, true);
      // Reconstruct a completed slide only before his first picture.
      // Turning the camera away and back must never move an existing body.
      if (!m.alive && m.seen < 0 && !m.dying && m.phase >= 0.99 && m.unit !== 10 && !(m.flags & 8)) {
        m.landing = this.stairs.spill(ctx.level?.world, m.position, m.offset)?.foot;
        if (m.landing) {
          const [x, y, z] = m.landing;
          m.head = [x, y + 0.18, z]; m.chest = [x, y + 0.15, z];
          m.last = [x, y, z]; m.position = [x, y, z];
        }
      }
      // Only a garage jumper can carry his landing through the guard and the cut.
      m.boarding = !!garage && m.alive && m.outfit.look.unit === 'manAtArms' &&
        (m.anim === 16 && m.phase > 0 || m.boarding && !fresh && (m.anim === 14 || m.anim === 3 || m.anim === 5));
      m.truck = m.boarding ? truck?.id : undefined;
      if (m.boarding) supportOnCab(m, dt);
      if (m.flags & 8 && m.unit !== 10) m.hooves(ctx.world, dt, fresh || ((this.frame + id) & 3) === 0 && m.distance < 60);
      m.seen = this.frame;
      if (c && !m.alive) this.falls.ride(m, ctx, dt);
      if (m.ride?.gone) continue;
      if (crack && !m.alive && m.outfit.look.boss === 'king' && kingVeil(m.position, crack, false, ctx.snapshot?.told)) continue;
      if (!m.alive && satDown(m.outfit.look.boss, ctx.snapshot?.told)) continue;
      if (m.dying && !m.alive) {
        if (m.physics || (m.frozen && !m.dying.sleeping)) {
          m.position[0] = m.chest[0];
          m.position[1] = m.chest[1] - 0.15;
          m.position[2] = m.chest[2];
        } else m.dying.animate(m, dt, ctx);
      }
      const p = m.position,
        x = p[0] - eye.x,
        y = p[1] + 1 - eye.y,
        z = p[2] - eye.z;
      m.distance = Math.sqrt(x * x + y * y + z * z);
      this.sphere.center.set(p[0], p[1] + 1, p[2]);
      this.sphere.radius = v.engine?.[i] ? 12 : m.flags & 8 ? 3.5 : 2.5;
      if (m.distance > 510 || (m.distance > 12 && !this.frustum.intersectsSphere(this.sphere))) continue;
      if (m.distance < 16) closeCount++;
      if (m.alive && m.unit >= 16 && m.unit <= 29 && m.distance < 123) priority++;
      m.box = lid(id, v.x[i], v.z[i]);
      m.staging = this.overrides[id] || (boxed(id, v.x[i], v.z[i]) && (v.pose?.[i] === 1 || v.pose?.[i] === 2) ? 0 : gestured(v, i)) || seatOf(v.pose?.[i] ?? 0);
      if (m.distance < 19 && (!m.staging || m.staging === 7) && !v.engine?.[i] && m.unit !== 10 && !(m.flags & 8)) this.contact.add(m);
      else m.shiftX = m.shiftZ = m.squeeze = 0;
      if (clear && m.alive && m.unit !== 10 && m.distance < NEAR + 3) this.clearing.add(m);
      const k = m.distance | 0;
      m.next = this.first[k];
      this.first[k] = i;
    } catch (error) { fault('soldier', error); }
    this.contact.finish(dt);
    if (c) this.voices(now, v);
    else this.speech.heard.length = 0;
    if (c) {
      c.begin();
      this.falls.update(dt, ctx, c);
    }
    this.gone.next();
    if (hasVehicles) this.mounts!.update(ctx, dt, this.frame, vehicles, this.gone);
    const dense = ctx.tier === 'low' && closeCount > 42;
    let count = 0,
      band = 0,
      // Men drawn so far at the three finer levels.
      fine = 0,
      rich = 0,
      some = 0;
    for (let k = 0; k < this.first.length; k++) {
      if (c && band < this.bands.length && k === this.bands[band].far) {
        const b = this.bands[band++];
        b.end = c.shadow.written;
        c.bands.push(b);
      }
      for (let i = this.first[k], at = -1; (at = i) !== -1; ) try {
        const m = this.men[v.id[i]]!,
          outfit = m.outfit,
          seat = m.staging,
          mask = v.shield?.[i] ?? 15;
        if (count >= this.limit) {
          this.ranks.add(m);
          i = m.next;
          continue;
        }
        if (stadium && this.mounts && stadiumLoose(v, i)) {
          this.mounts.escaped(ctx, m, dt, this.frame);
          i = m.next;
          count++;
          continue;
        }
        const engine = v.engine?.[i] ?? 0;
        if (m.physics && m.alive && !m.dying && (engine || m.flags & 8 || (seat && seat !== 3 && seat !== 7))) this.bodies?.leave(m);
        i = m.next;
        // Keep a distant specialist visible even if nearer passive ranks fill this tier.
        if (m.alive && m.unit >= 16 && m.unit <= 29 && m.distance < 123) priority--;
        else if (count + priority >= this.limit && k >= 12) { this.ranks.add(m); continue; }
        m.seatX = m.alive ? m.shiftX : 0;
        m.seatY = 0;
        m.seatZ = m.alive ? m.shiftZ : 0;
        // Whoever touches the lens goes, and nobody else.
        // One share for all of him: his horse goes with him, what he holds, and the shadow (it lay on the boot of a car, and nobody stood there).
        m.veil = m.distance < 6 ? this.between(m, ctx, dt) : 0;
        if (crack && m.alive && outfit.look.boss === 'king') m.veil = Math.max(m.veil, kingVeil(m.position, crack, true, ctx.snapshot?.told));
        if (m.veil) this.leaving.push(m);
        if (engine || m.unit === 10 || m.flags & 8 || outfit.look.mount) {
          const dog = m.unit === 10;
          let animated = false;
          if (c && !engine && c.data.part.has(dog ? 'dog_body' : 'horse_body')) {
            m.beast ??= new Beast(c, m, dog);
            m.beast.stands = ctx.tier !== 'low' && ctx.params?.get('hooves') !== '0';
            animated = m.beast.draw(c, m, dog, this.frame, dt, ctx.world);
          }
          if (!animated) this.support.add(ctx, m, engine);
          if (m.unit === 10) {
            m.head[1] = m.position[1] + 0.66;
            m.chest[1] = m.position[1] + 0.44;
            count++;
            continue;
          }
          if (!m.beast?.riding && m.alive && (m.flags & 8 || outfit.look.mount)) m.seatY = 1.61 - 0.948 * outfit.look.height;
        }
        const fresh = m.drawn !== this.frame - 1;
        const far = this.gl?.reach ? this.gl.reach : m.unit >= 16 && m.unit <= 29 ? 123 : (ctx.tier === 'low' ? 36 : ctx.tier === 'medium' ? 45 : 54) + m.offset * 12;
        if (m.distance >= far) {
          this.ranks.add(m);
          count++;
          continue;
        }
        // A commander, a soldier who has a line of the mission, or one whose own voice was just heard.
        m.speech = !m.alive ? 0 : outfit.look.boss ? this.speech.sample(outfit.look.boss, m.id, now) : m.distance < 30 ? this.speech.sample('', m.id, now) || ((m.distance < 16 && this.speech.spoken(m.id, now)) || 0) : 0;
        // Two who quarrel (src/sim/pastime.ts, duo.ts) have eyes for nobody else.
        if ((seat === MORE.argue || seat === MORE.answer) && m.distance < 16 && m.turned < this.time + 0.3) this.quarrel(m, seat === MORE.argue ? MORE.answer : MORE.argue, v);
        if (!c) {
          if (this.gl!.available(m)) {
            if (outfit.look.unit === 'manAtArms' || outfit.look.unit === 'porter') m.shield = mask;
            this.gl!.add(m, ctx, dt, this.time, fresh, seat);
            m.drawn = this.frame;
          } else this.ranks.add(m);
          count++;
          continue;
        }
        if (m.slot < 0) m.slot = c.alloc(outfit);
        if (m.slot < 0) { this.ranks.add(m); count++; continue; }
        const near = count < c.budget.near || (!!outfit.look.boss && k < 14);

        // Detail by how tall he stands in the picture, in pixels of a 1080 line screen, so a rifle sight asks for more and a crowd at the
        // lens cannot eat everything. Whoever has a level keeps it a little longer, or he would flicker on the border.
        const tall = (cam.projectionMatrix.elements[5] * 972 * outfit.look.height) / Math.max(0.3, m.distance),
          keep = (l: number) => (m.level <= l && !fresh ? 0.92 : 1);
        let level = near && fine < 6 && tall > 560 * keep(0) ? 0 : near && rich < 36 && tall > 215 * keep(1) ? 1 : some < 260 && tall > 105 * keep(2) ? 2 : 3;
        if (dense) {
          // Keep detailed faces in the front row, with a dead band at both edges.
          const d = m.distance,
            keep = m.level === 1 ? 0.5 : 0;
          level =
            d < 2.45 && count < 1 ? 0 : d < 4.85 + keep && count < 6 ? 1 : d < 7.4 + (m.level === 2 ? 0.5 : 0) && count < 30 ? 2 : 3;
        }
        for (; level < 3; level++) {
          const into = level >= 2 ? c.rear : c.solid;
          if (into.written + outfit.solid[level] <= into.capacity * 0.78) break;
        }
        if (level === 0) fine++;
        else if (level === 1) rich++;
        else if (level === 2) some++;
        const thinned = m.veil,
          veiled = thinned > 0.03;
        if (fresh || !m.alive || veiled) m.transition = 1;
        else if (level !== m.level) {
          m.previousLevel = m.level;
          m.transition = 0;
        }
        m.transition = Math.min(1, m.transition + dt * 6);
        const distant = m.alive && m.distance > far - 3;
        // Opaque front-to-back drawing lets early depth rejection skip most of the rear ranks.
        // Fading meshes and damaged shields join the cutout pass.
        const cutout = distant || veiled || m.transition < 1 || (outfit.shieldAt >= 0 && (m.shield !== 15 || (mask !== 15 && mask !== 0)));
        const list = cutout ? c.cards : level >= 2 ? c.rear : c.solid;
        const tag = m.slot | (cutout ? 32768 : 0);
        if (!list.add(tag, level, outfit.solid[level])) {
          if (!cutout || !c.solid.add(m.slot, level, outfit.solid[level])) {
            this.ranks.add(m);
            count++;
            continue;
          }
          m.transition = 1;
        }
        if (level <= 1) c.cards.add(m.slot, level, outfit.cards[level]);
        m.fade = veiled ? thinned : 0;
        if (distant) {
          m.fade = (m.distance - far + 3) / 3;
          this.ranks.add(m, m.fade);
        } else if (m.alive && m.transition < 1 && list.add(tag | 4096, m.previousLevel, outfit.solid[m.previousLevel])) {
          m.fade = 1 - m.transition;
          if (m.previousLevel <= 1) c.cards.add(m.slot | 4096, m.previousLevel, outfit.cards[m.previousLevel]);
        }
        if (k < 55 && (!dense || count < 48) && casts(m.veil)) c.shadow.add(m.slot, 3, outfit.solid[3]);
        if (outfit.look.held === 'falcon' && outfit.heldAt >= 0) {
          let flying = false;
          const birds = ctx.snapshot?.birds;
          if (birds) for (const bird of birds) if (bird.soldier === m.id) flying = true;
          const word = outfit.dress[outfit.heldAt];
          if (flying !== !!(word & PartFlag.hidden)) {
            outfit.dress[outfit.heldAt] = word ^ PartFlag.hidden;
            c.redress(m.slot, outfit.heldAt, outfit.heldAt + 1);
          }
        }
        // Whoever stirs a pot has laid his weapon aside.
        // Or it was shot out of his hand, or he has thrown it down (snapshot.maimed, src/sim/BODY.md: 4 his weapon, 32 he has given up).
        const what = m.alive && ctx.snapshot?.maimed?.length ? ctx.snapshot.maimed.find((o) => o.id === m!.id)?.what ?? 0 : 0, life = seat >= FIRST_LIFE && !armed(seat);
        const aside = m.alive ? (what & 36) > 0 || life : m.aside;
        // Whoever has lost only his weapon still has his shield on the other arm. Without it he stood behind a shield nobody saw.
        const keeps = m.alive ? (what & 36) === 4 && !life : m.keeps;
        // A camera obstruction never changes what he carries.
        if (aside !== m.aside || keeps !== m.keeps) {
          m.aside = aside;
          m.keeps = keeps;
          for (const k of [outfit.heldAt, outfit.shieldAt]) {
            if (k < 0) continue;
            outfit.dress[k] = (aside && !(keeps && k === outfit.shieldAt) ? outfit.dress[k] | PartFlag.hidden : outfit.dress[k] & ~PartFlag.hidden) >>> 0;
            c.redress(m.slot, k, k + 1);
          }
        }
        if ((outfit.dress[43] & RESTING) && (!m.frozen || m.ride?.moving)) {
          if (clothFloor(outfit.dress, outfit.parts.length)) c.redress(m.slot, 43, 44);
        }
        if (m.physics || (!m.alive && m.frozen)) {
          if (m.frozen && !m.ride?.moving && !(outfit.dress[43] & RESTING)) {
            const [x, y, z] = m.chest;
            const bed = new Incline();
            bed.read(ctx.world, x, ctx.world.floorBelow?.(x, z, y + 0.12) ?? m.position[1], z);
            if (clothFloor(outfit.dress, outfit.parts.length, bed)) c.redress(m.slot, 29, 44);
          }
          // No pose command writes the fade for a sleeping or physical body.
          const mask = Math.round(m.veil * 255);
          if (outfit.dress[60] !== mask) { outfit.dress[60] = mask; c.redress(m.slot, 60, 61); }
          // A living man with a body: his clips go on, only nobody draws them.
          if (m.alive && this.bodies) pose(this.bodies.spare, m, 0, ctx, dt, this.time, fresh, near, seat);
          m.drawn = this.frame;
          m.level = level;
          count++;
          continue;
        }
        if (m.boarding) {
          // Use the same palette as WebGL, wound placement and the physical handoff.
          pose({ data, commands: this.boardCommands }, m, 0, ctx, dt, this.time, fresh, near, seat, false);
          const rig = this.falls.rig;
          rig.sample(m, this.time);
          for (let i = 0; i < BONES; i++) bone(this.boardRows, i * 12, rig.q[i], rig.p[i], rig.rest[i], outfit.look.height);
          c.setBones(m.slot, this.boardRows, fresh);
          rig.p[5].toArray(m.head);
          rig.p[3].toArray(m.chest);
          if (!m.alive) { rig.p[21].toArray(m.knees[0]); rig.p[25].toArray(m.knees[1]); }
          m.drawn = this.frame;
          m.level = level;
          count++;
          continue;
        }
        const o = c.command();
        if (o < 0) continue;
        if (
          outfit.shieldAt >= 0 &&
          m.shield !== mask &&
          (mask || m.shield !== 15 || outfit.look.unit === 'manAtArms' || outfit.look.unit === 'porter')
        ) {
          m.shield = mask;
          outfit.dress[61] = 15 ^ mask;
          c.redress(m.slot, 61, 62);
        }
        if (m.flags & 4 && !(outfit.dress[62] & 0xff00)) {
          outfit.dress[62] |= 0xc000;
          c.redress(m.slot, 62, 63);
        }
        const settling = !m.alive && m.dying && m.distance < 24 && m.dying.age > 0.6 && !m.dying.splash;
        if (settling) this.falls.support(m, dt);
        pose(c, m, o, ctx, dt, this.time, fresh, near, seat, clear && m.distance <= (m.tread?.planted ? NEAR + 2 : NEAR));
        if (clear && near && m.alive && m.distance <= NEAR) this.clearing.write(c.commands, o + 35, o + CLEAR, m, ctx, dt, fresh, near);
        else if (clear && near && m.alive) this.clearing.floor(c.commands, o + 35, o + CLEAR, m);
        else c.commands[o + 35] = 0xffffffff; // No wall or contact solve on Low, even if a slot was reused.
        if (m.frozen && m.bed && !m.ride?.moving && clothFloor(outfit.dress, outfit.parts.length, m.bed)) c.redress(m.slot, 29, 44);
        if (settling && m.frozen) this.falls.rest(m);
        if (near && k < 12) {
          const rig = this.falls.rig;
          rig.sample(m, this.time);
          rig.p[5].toArray(m.head);
          rig.p[3].toArray(m.chest);
          if (!m.alive) { rig.p[21].toArray(m.knees[0]); rig.p[25].toArray(m.knees[1]); }
          this.breath.add(ctx, m, this.time);
        }
        m.drawn = this.frame;
        m.level = level;
        count++;
      } catch (error) {
        // One who cannot be drawn costs nobody else his place in the picture.
        if (i === at) i = this.men[v.id[at]]?.next ?? -1;
        fault('soldier', error);
      }
    }
    this.bodies?.update(dt, ctx, this.time, this.frame);
    this.breath.flush();
    this.support.finish(ctx, this.time);
    this.ranks.flush();
    if (!c) {
      this.gl!.flush();
      return;
    }
    if (band < this.bands.length) {
      this.bands[band].end = c.shadow.written;
      c.bands.push(this.bands[band]);
    }
    c.flush(dt, this.time, ctx.environment.wind, eye);
  }
}
