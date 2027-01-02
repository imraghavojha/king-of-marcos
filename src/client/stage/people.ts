import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { Snapshot, Vec3 } from '../../shared/types.ts';
import { clamp, ease, smooth, wrap } from '../characters/players/maths.ts';
import { BONES, FACE } from './folk/data.ts';
import { surroundings, type Surroundings } from '../characters/motion/reaction.ts';
import { Body, type Wish } from './folk/body.ts';
import { FRIGHT, Mind, around, doing, listener, type Pose } from './folk/mind.ts';
import { Casting, hash, isPerson, ROLES, roles } from './folk/roles.ts';
import { Troupe, type Seen } from './folk/troupe.ts';
import type { Frame, Note } from './score.ts';
import { inHand } from './gestures.ts';
import { Transfer, drape } from './folk/transfer.ts';
import { Room } from './folk/room.ts';
import { Seats, seated } from './folk/seat.ts';
import { SET_ID } from '../../shared/stage-set.ts';
import { forget } from './meet.ts';
import { hands, helping, pull } from './hand.ts';

export type { Pose } from './folk/mind.ts';
export { isPerson, roles };

/**
 * Everybody who is neither a player nor a soldier. A mission says who, where and roughly what: `f.actor(id, role, place, pose, yaw)`.
 * Who plays a role, what they do while they 'wait', where they look and how they start at a shot is decided here. See README.md, "People".
 */
let troupe: Troupe | null = null,
  opened: (ctx: ClientContext) => void = () => {},
  opening = new Promise<ClientContext>((done) => (opened = done));
const casting = new Casting(),
  all = new Map<Actor, Seen>();
let field: Surroundings | undefined;
let clock = 0,
  step = 1 / 60;

/** company.ts has the client's context first and passes it on. */
export function open(ctx: ClientContext) {
  opened(ctx);
}
/** Loads everybody. Resolves when they can go on stage. `bare`: a context without a graphics chip, for tests; bodies and movement only. */
export async function wardrobe(bare?: ClientContext) {
  const ctx = bare ?? (await opening);
  if (!bare) opening = new Promise((done) => (opened = done));
  troupe?.dispose();
  all.clear();
  casting.reset();
  const next = new Troupe(ctx);
  await next.load(!!bare);
  // The scene places its objects right before it is drawn. That is when everybody has been put where they belong for this frame.
  const place = next.group.updateMatrixWorld.bind(next.group);
  next.group.updateMatrixWorld = (force) => {
    settle();
    place(force);
  };
  troupe = next;
}

const CLING: Wish = { clip: 'cling', arms: null, look: null, mood: [0, 0, 0, 0, 0, 0], talk: false, fade: 0.4, still: false },
  CHEST = 9;
/** Between somebody on hands and knees and who pulls them up, as tools/characters/people/panic.py has it. */
const APART = 1,
  /** Since when somebody has been helping somebody else up. */
  hauling = new Map<string, number>();
/** Hands that meet. Places in metres from between the feet: right, up, backwards. Both sides mean the same point in the world. */
const HOLD = {
    /** Pulls somebody along who comes 0.7 m behind and 0.25 m to the right. */
    lead: { reach: { R: [0.17, 0.98, 0.32] }, lean: 0.12 },
    led: { reach: { L: [-0.08, 0.98, -0.38] }, lean: 0.3 },
    /** Holds on to the arm of somebody 0.4 m ahead with both hands. */
    clutch: { reach: { L: [-0.05, 1.16, -0.33], R: [0.05, 1.04, -0.31] }, lean: 0.14 },
    /** Somebody on the back: bent under them, and a hand under each of their thighs. The one up there lies against the shoulders. 0.24 m behind and 0.1 m up. */
    bears: { reach: { L: [-0.28, 0.94, -0.06], R: [0.28, 0.94, -0.06] }, lean: 0.3 },
    borne: { lean: 0.2 },
  } as const,
  /** A child at the right hand. */
  CHILD = { right: 0.36, back: 0.1, adult: { reach: { R: [0.2, 0.78, 0.02] }, lean: 0.05 }, wish: { clip: 'walk', arms: null, look: null, mood: [0, 0, 0, 0.6, 0.2, 0], talk: false, fade: 0.35, still: false, reach: { L: [-0.16, 0.78, -0.08] } } as Wish },
  /** Keys of those who pull somebody along. The others with the pose 'lead' have a child at their hand. */
  led = new Set<string>();
const matrix = new T.Matrix4(),
  turn = new T.Quaternion(),
  upright = new T.Euler(0, 0, 0, 'YXZ'),
  one = new T.Vector3(1, 1, 1),
  shown = new T.Vector3();

/** Nothing in these has to do with what is in front of them. */
const FREE = new Set<Pose>(['wait', 'stand', 'talk']);
/** Somebody's place on the stage. Has no triangles of its own: folk/troupe.ts draws all of them together. */
class Actor extends T.Object3D {
  private body: Body | null = null;
  private mind: Mind | null = null;
  private readonly role: string;
  private pose: Pose = 'wait';
  private talk = false;
  /** When he last said something, on the stage's clock. */
  private spoke = -99;
  /** To whom, and what that was when he began: he does not turn to somebody else in the middle of it. */
  private to: Vec3 | null = null;
  private kind: 'player' | 'person' | null = null;
  private carried = false;
  private transfer?: Transfer;
  private landing?: Vec3;
  private falling = 0;
  private fall = 0;
  private asked = false;
  private readonly at: Vec3 = [0, 0, 0];
  private readonly aside: Vec3 = [0, 0, 0];
  private yaw = 0;
  private speed = 0;
  private fresh = true;
  private rest = 0;
  private far = 0;
  private bones: T.Skeleton | null = null;
  /** The child on somebody's arm. */
  private kid: Seen | null = null;
  constructor(role: string) {
    super();
    this.role = role;
    this.castShadow = true;
  }
  private get key() {
    return this.name.replace(/^stage\//, '');
  }
  private ready() {
    if (this.body || !troupe) return !!this.body;
    const id = troupe.folk.has(this.role) ? this.role : casting.pick(this.key, this.role, troupe.folk, keys());
    const folk = id ? troupe.folk.get(id) : undefined;
    if (!folk) return false;
    const seed = hash(this.key + folk.who.id) % 1000003;
    this.body = new Body(troupe.motion, folk.who, seed);
    this.mind = new Mind(folk.who, seed);
    all.set(this, { body: this.body, folk, world: new T.Matrix4(), rows: new Float32Array(BONES * 12), frame: -9, origin: -1, shade: true, grime: grime(this.key, this.role, seed), floor: null, seed: (seed % 997) / 997 });
    return true;
  }
  say(pose: Pose, talk: boolean, carried: boolean, fall: number) {
    this.pose = pose;
    this.talk = talk;
    if (this.carried !== carried && this.body && !this.fresh) {
      this.transfer = new Transfer(this.body, all.get(this)!.world, carried, this.falling);
      // The drop mark is between the rescuer's feet. On the open roof,
      // let him set the man on the same side that took his weight.
      this.landing = undefined;
      if (!carried && this.key === 'person:wallHurt') {
        const x = this.at[0] - this.position.x, z = this.at[2] - this.position.z, d = Math.hypot(x, z);
        if (d > 0.04 && d < 0.85) this.landing = [0.83 * x / d, 0, 0.83 * z / d];
      }
    }
    this.carried = carried;
    this.fall = fall;
    this.asked = true;
    this.bones = null;
    this.ready();
  }

  /** Once a frame, after the mission has placed this object: moves the body there and works its pose out. */
  settle(dt: number) {
    const seen = all.get(this),
      { body, mind } = this;
    if (!seen || !body || !mind || !this.asked) return;
    const { x, y, z } = this.position,
      far = (this.far = troupe!.distance(this.matrixWorld)),
      // He rides in something that is tilted, and is drawn as it lies: a bus on a bank.
      leans = riding.has(this.key),
      tipped = !leans && Math.abs(this.rotation.x) + Math.abs(this.rotation.z) > 0.35,
      still = tipped || this.fall > 0,
      attached = this.carried || tipped || leans || this.pose.startsWith('sit') || this.pose === 'start' || this.pose === 'borne';
    seen.shade = this.castShadow;
    let dx = x - this.at[0],
      dz = z - this.at[2];
    const gap = Math.hypot(dx, dz);
    this.falling = this.carried && !this.fresh && dt > 0.001 ? (this.at[1] - y) / dt : 0;
    if (this.fresh || gap > 1.6 || attached) {
      this.at[0] = x;
      this.at[1] = y;
      this.at[2] = z;
      if (this.fresh) this.yaw = this.rotation.y;
      dx = dz = 0;
      if (this.fresh || attached) this.speed = 0;
      this.fresh = false;
    } else {
      // Missions move people 30 times a second. In between they walk on.
      const k = 1 - Math.exp(-14 * dt),
        mx = dx * k,
        mz = dz * k;
      this.at[0] += mx;
      this.at[1] = ease(this.at[1], y, 14, dt);
      this.at[2] += mz;
      this.speed = ease(this.speed, dt > 0 ? Math.hypot(mx, mz) / dt : 0, 9, dt);
    }
    if (this.landing && this.transfer) {
      this.aside[0] = this.landing[0];
      this.aside[2] = this.landing[2];
    } else for (const k of [0, 2]) this.aside[k] = ease(this.aside[k], 0, 1.4, dt);
    // A body turns with its feet, not like a compass needle. Who drags a case along walks backwards, with the face to it.
    let toward = this.rotation.y + (this.pose === 'case' && this.speed > 0.15 ? Math.PI : 0);
    if (this.talk) {
      if (clock - this.spoke > 0.3 || clock < this.spoke) this.kind = null;
      this.spoke = clock;
    }
    const to = clock - this.spoke < 2.5 && clock >= this.spoke ? listener(this.key, this.at, toward, this.kind) : null;
    if (to) this.kind ??= to.kind;
    this.to = to?.at ?? null;
    // Whoever stands there and has the one he speaks to behind him turns round to say it, and stays like that for a moment. Half way: the head does the rest.
    if (to && FREE.has(this.pose) && this.speed < 0.3 && !attached && !still) {
      const face = Math.atan2(this.at[0] - to.at[0], this.at[2] - to.at[2]), side = wrap(face - toward);
      if (Math.abs(side) > 0.9) toward = face - Math.sign(side) * 0.5;
    }
    const want = wrap(toward - this.yaw),
      fast = attached ? 1e9 : this.speed > 0.4 ? 7 : 3.2;
    this.yaw = wrap(this.yaw + clamp(want * (1 - Math.exp(-9 * dt)), -fast * dt, fast * dt));
    shown.set(this.at[0] + this.aside[0], this.at[1], this.at[2] + this.aside[2]);
    if (tipped || leans || this.carried) matrix.copy(this.matrixWorld);
    else matrix.compose(shown, turn.setFromEuler(upright.set(0, this.yaw, 0, 'YXZ')), one);
    seen.world.copy(matrix);
    // Nothing of him is drawn below his floor, so that no shoe sinks into it. Whoever reaches over an edge has an arm down there: it was pressed flat onto
    // the slab and seemed to run through the concrete.
    seen.floor = tipped || leans || this.carried || this.pose === 'start' || helping(this.key) ? null : shown.y;
    this.hold(seen, dt);
    // Far away a pose every second or fourth frame is enough.
    this.rest += dt;
    if (this.bones) this.read();
    else if (far < 26 || helping(this.key) || this.rest > (far < 55 ? 0.03 : 0.06)) {
      this.think(this.rest);
      this.rest = 0;
    }
    this.asked = false;
    if (this.transfer) {
      if (this.transfer.step(body, seen.world, dt, y)) this.transfer = undefined;
      else seen.floor = null;
    }
    if (inHand.bearers.size && inHand.bearers.has(this.key)) inHand.serve(this.key, body, seen.world, troupe!.motion.clips);
  }
  private think(dt: number) {
    const body = this.body!,
      leans = riding.has(this.key),
      still = (!leans && Math.abs(this.rotation.x) + Math.abs(this.rotation.z) > 0.35) || this.fall > 0,
      here: Vec3 = [this.at[0] + this.aside[0], this.at[1], this.at[2] + this.aside[2]];
    body.react(still || this.carried || this.pose === 'lie' || this.pose === 'afloat' || this.pose === 'swim' ? undefined : field,
      here, this.yaw, Math.min(dt, 0.1));
    const blocked = (this.pose === 'flee' || this.pose === 'run') && body.bracing && this.speed < 0.22;
    const wish = this.mind!.think(blocked ? 'huddle' : this.pose, here, this.yaw, this.speed, this.talk, this.key, troupe!.motion, still || this.carried, this.to);
    const under = seated(this.pose) ? seats.of(this.key) : null;
    wish.seat = under?.high ?? null;
    wish.under = ground && !still && !leans && !this.carried && !LOOSE.has(this.pose) && this.far < 16 ? this.over(here) : null;
    if (under && wish.clip === 'chair' && under.way !== 'chair') wish.clip = under.way;
    if (inHand.bearers.size && inHand.bearers.has(this.key)) wish.arms = inHand.arms(troupe!.motion.clips, this.key);
    if (this.pose in HOLD) Object.assign(wish, HOLD[this.pose as keyof typeof HOLD]);
    if (this.pose === 'haul' || this.pose === 'hauled') {
      // One hand in the other, however tall the two are, from the grip until the one stands.
      const t = (clock - this.mind!.began) / FRIGHT.haul;
      if (t > 0.12 && t < 0.86) wish.reach = { R: [this.pose === 'haul' ? 0.05 : -0.05, 0.62 + 0.4 * clamp((t - 0.2) / 0.58, 0, 1), -APART / 2] };
    }
    if (this.pose === 'lead' && !led.has(this.key)) Object.assign(wish, CHILD.adult);
    const mate = around.struck.get(this.key)?.hand;
    if (mate) wish.reach = this.grasp(mate, here);
    const asked = gripping.get(this.key);
    if (asked && !mate) wish.reach = this.holdsOn(asked);
    body.update(Math.min(dt, 0.1), wish, this.pose === 'case' || around.struck.get(this.key)?.back ? -this.speed : this.speed, here, this.yaw);
    if (helping(this.key)) pull(this.key, body, troupe!.motion, all.get(this)!.world, this.speed, dt);
    if (this.carried) drape(body, clock);
    else if (this.fall) tumble(body, this.fall);
  }

  /** The ground round him against what is under the middle of him, as far as somebody can step up. His own floor may be another one than this: a road out of a survey. */
  private over(here: Vec3) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), world = ground!, top = (x: number, z: number) => world.groundHeight(here[0] + x * c + z * s, here[2] - x * s + z * c, here[1] + STEP, false, undefined, SET_ID), own = top(0, 0);
    return (x: number, z: number) => { const up = top(x, z) - own; return up < STEP ? up : 0; };
  }

  /** What his scene puts into his hands, seen from where he is drawn. */
  private holdsOn(at: Grip): Wish['reach'] {
    const inverse = nowhere.copy(all.get(this)!.world).invert(), local = (p?: Vec3) => p && (shownAt.fromArray(p).applyMatrix4(inverse).toArray() as [number, number, number]);
    return { L: local(at.L), R: local(at.R), turn: at.turn };
  }

  /** Where the nearer shoulder of somebody is, for the hand on that side. */
  private grasp(key: string, here: Vec3): Wish['reach'] {
    for (const a of all.keys()) {
      if (a.key !== key || !a.body) continue;
      const s = Math.sin(a.yaw), c = Math.cos(a.yaw), S = Math.sin(this.yaw), C = Math.cos(this.yaw);
      let best: [number, number, number] | null = null, far = 1.3;
      for (const i of SHOULDERS) {
        const [x, y, z] = [0, 1, 2].map((k) => a.body!.p[i * 3 + k] * a.body!.tall),
          dx = a.at[0] + a.aside[0] + x * c + z * s - here[0], dy = a.at[1] + y + 0.04 - here[1], dz = a.at[2] + a.aside[2] - x * s + z * c - here[2], d = Math.hypot(dx, dz);
        if (d < far) [far, best] = [d, [dx * C - dz * S, dy, dx * S + dz * C]];
      }
      return best && { [best[0] > 0 ? 'R' : 'L']: best };
    }
    return null;
  }

  /** With the pose 'child' a child clings to the chest and goes along with it. With 'lead', and nobody to pull, it runs along at the hand. */
  private hold(seen: Seen, dt: number) {
    const small = troupe!.folk.get('child'),
      beside = this.pose === 'lead' && !led.has(this.key);
    if ((this.pose !== 'child' && !beside) || !small || seen.folk === small) {
      this.kid = null;
      return;
    }
    const seed = hash(this.key + '/child') % 1000003;
    this.kid ??= { body: new Body(troupe!.motion, small.who, seed), folk: small, world: new T.Matrix4(), rows: new Float32Array(BONES * 12), frame: -9, origin: -1, shade: true, grime: seen.grime, floor: null, seed: 0.5 };
    const { body } = this.kid,
      p = seen.body.p,
      k = seen.body.tall;
    if (beside) {
      const { wish } = CHILD;
      wish.clip = this.speed < 0.25 ? 'restL' : this.speed < 1.5 ? 'walk' : 'trot';
      body.update(dt, wish, this.speed, this.at, this.yaw);
      this.kid.floor = seen.floor;
      this.kid.world.copy(seen.world).multiply(matrix.makeTranslation(CHILD.right, 0, CHILD.back));
      return;
    }
    this.kid.floor = null;
    CLING.mood[FACE.worry] = 0.6;
    body.update(dt, CLING, 0, this.at, this.yaw + Math.PI);
    // Their hips at the height of the belt, a hand's breadth in front of the chest, a little to the left.
    shown.set(p[CHEST] * k - 0.05, (p[CHEST + 1] - 0.14) * k - 0.948 * body.tall, p[CHEST + 2] * k - 0.235);
    this.kid.world.copy(seen.world).multiply(matrix.compose(shown, turn.setFromEuler(upright.set(0, Math.PI, 0, 'YXZ')), one));
  }
  get company() {
    return this.kid;
  }

  startle(amount: number) {
    this.body?.startle(amount);
  }

  /** How big somebody on stage is, 1 for the size the clips are made in: for a cup that has to get to a mouth. */
  static size(key: string): number {
    for (const a of all.keys()) if (a.key === key && a.body) return a.body.tall;
    return 1;
  }

  /** Bone objects exist only for whoever has a hand held to something, see reach.ts. */
  get skeleton() {
    if (!this.bones) {
      const { parent } = troupe?.motion ?? { parent: [] },
        list = parent.map(() => new T.Bone());
      if (this.body) {
        this.think(this.rest || step);
        this.rest = 0;
        const b = this.body,
          k = b.tall;
        list.forEach((bone, i) => {
          const p = parent[i];
          bone.quaternion.fromArray(b.local, i * 4);
          if (p < 0) bone.position.fromArray(b.p, 0).multiplyScalar(k);
          else {
            bone.position.set(b.p[i * 3] - b.p[p * 3], b.p[i * 3 + 1] - b.p[p * 3 + 1], b.p[i * 3 + 2] - b.p[p * 3 + 2]).multiplyScalar(k);
            bone.position.applyQuaternion(turn.fromArray(b.q, p * 4).invert());
            list[p].add(bone);
          }
        });
        this.clear();
        this.add(list[0]);
        this.updateMatrixWorld(true);
      }
      this.bones = new T.Skeleton(list, list.map(() => new T.Matrix4()));
      const drop = this.bones.dispose.bind(this.bones);
      this.bones.dispose = () => {
        drop();
        this.leave();
      };
    }
    return this.bones;
  }
  private read() {
    const b = this.body!;
    for (const i of [7, 8, 9, 14, 15, 16]) this.bones!.bones[i].quaternion.toArray(b.local, i * 4);
    b.again();
    this.clear();
  }
  leave() {
    all.delete(this);
    doing.delete(this.key);
    this.body = this.mind = null;
  }
}

function* keys() {
  for (const a of all.keys()) yield a.name.replace(/^stage\//, '');
}
let last = 0;
/** Moves everybody and hands them to the drawing. Runs once per frame however often the scene is asked. */
function settle() {
  if (!troupe || clock === last) return;
  const dt = step;
  last = clock;
  for (const a of all.keys()) {
    if (!a.parent) a.leave();
    else a.settle(dt);
  }
  troupe.flush(everybody());
}
function* everybody() {
  for (const [a, seen] of all) {
    yield seen;
    if (a.company) yield a.company;
  }
}

/** How clean somebody is: dirt, soot, blood. Whoever lies there or was in a cell has seen worse. */
function grime(key: string, role: string, seed: number): [number, number, number] {
  const own = (seed % 101) / 101,
    held = role === 'prisoner' || role.startsWith('held');
  return [held ? 0.42 + 0.2 * own : 0.1 + 0.16 * own, 0.05 + 0.3 * soot * (0.4 + own), /patient|wounded|hurt|ana\b|face\d/.test(key) ? 0.3 : 0];
}
/** 0 to 1: how much of this mission has burned so far. Set by gather(). */
let soot = 0;

/** Falling: arms fly out, knees give way. */
function tumble(b: Body, fall: number) {
  const bend = Math.sin(fall * Math.PI),
    q = new T.Quaternion(),
    t = new T.Quaternion(),
    add = (i: number, x: number, y: number, z: number) => q.fromArray(b.local, i * 4).multiply(t.setFromEuler(new T.Euler(x, y, z))).toArray(b.local, i * 4);
  for (const s of [1, -1]) {
    add(s > 0 ? 7 : 14, 0, 0, s * (0.41 * fall + 0.7 * bend));
    add(s > 0 ? 20 : 24, 0.54 * bend, 0, 0);
    add(s > 0 ? 21 : 25, -1.13 * bend, 0, 0);
  }
  add(3, -0.37 * bend, 0, 0);
  add(5, 0, 0.38 * fall, 0);
  b.again();
}

/** What index.ts asks for when a new key comes on stage. */
export function performer(role: string) {
  const actor = new Actor(role);
  return {
    // For index.ts it is a figure with bones, as it always was.
    mesh: actor as unknown as T.SkinnedMesh,
    animate(pose: Pose, _time: number, talk: boolean, carried = false, fall = 0) {
      actor.say(pose, talk, carried, fall);
    },
  };
}

export const sizeOf = Actor.size;

/** Everybody has room of his own, see folk/room.ts. */
const room = new Room(), seats = new Seats();
/** Shots and explosions of the last moment. */
const bangs: { at: Vec3; loud: number; time: number }[] = [];
export function heard(at: Vec3, loud: number) {
  bangs.push({ at, loud, time: clock });
  for (const [a] of all) {
    const d = Math.hypot(a.position.x - at[0], a.position.z - at[2]),
      hit = loud * Math.max(0, 1 - d / (30 + 70 * loud));
    if (hit > 0.08) a.startle(Math.min(1, hit * 1.3));
  }
}

interface Grip { L?: Vec3; R?: Vec3; turn: [number, number] }
let ground: NonNullable<ClientContext['level']>['world'] | null = null;
/** Who holds what, this picture, in the world. */
const gripping = new Map<string, Grip>();
/** Who rides in something that tilts: they are drawn as it lies. */
const riding = new Set<string>();
const nowhere = new T.Matrix4(), shownAt = new T.Vector3();
/** The upper arms, left and right: see TWISTS in folk/body.ts. */
const SHOULDERS = [7, 14];
const speeds = new Map<number, { at: Vec3; vx: number; vz: number }>();
/** Before the stage is drawn: what there is to see for everybody, and who holds on to whom. */
export function gather(f: Frame, ctx: ClientContext, dt: number) {
  hands.scene = ctx.scene;
  hands.course = ctx.level?.world.course ?? null;
  ground = ctx.level?.world ?? null;
  field = surroundings(ctx);
  step = Math.min(dt, 0.1);
  clock += Math.max(step, 1e-5);
  around.time = clock;
  forget(f.t);
  const { sights, people, players } = around;
  sights.length = people.length = players.length = 0;
  while (bangs.length && clock - bangs[0].time > 1.2) bangs.shift();
  const loudest = bangs.reduce<(typeof bangs)[number] | null>((a, b) => (!a || b.loud > a.loud ? b : a), null);
  if (loudest) sights.push({ at: loudest.at, pull: 1, fear: loudest.loud * 0.8, kind: 'bang' });
  for (const p of f.s.players) {
    const own = ctx.local?.state.id === p.id ? ctx.local.position : p.position,
      was = speeds.get(p.id) ?? { at: [...own] as Vec3, vx: 0, vz: 0 };
    // While time stands still nobody has a speed. Dividing by it would leave everybody without a place for good.
    if (step > 1e-4) {
      was.vx = ease(was.vx, (own[0] - was.at[0]) / step, 10, step);
      was.vz = ease(was.vz, (own[2] - was.at[2]) / step, 10, step);
    }
    was.at = [own[0], own[1], own[2]];
    speeds.set(p.id, was);
    players.push({ at: was.at, head: 1.6, vx: was.vx, vz: was.vz });
  }
  pairs(f.notes);
  room.place(f, ctx, step, players);
  sitDown(f, ctx);
  gripping.clear(); riding.clear();
  for (const n of f.notes) {
    if (n.tips) riding.add(n.key);
    if (n.model === 'actor' && (n.leftHand || n.rightHand)) gripping.set(n.key, { L: n.leftHand, R: n.rightHand, turn: [n.leftTurn ?? 0, n.rightTurn ?? 0] });
    if (n.model === 'blaze' && sights.length < 24) sights.push({ at: [n.position[0], n.position[1] + 2 + (n.size ?? 1) * 0.6, n.position[2]], pull: Math.min(1, 0.45 + (n.size ?? 1) / 9), fear: 0.2, kind: 'fire' });
    else if (n.model === 'actor' && n.role && isPerson(n.role)) people.push({ key: n.key, at: n.position, yaw: n.yaw });
  }
  if (sights.some((s) => s.kind === 'fire')) soot = Math.min(1, soot + step / 40);
  soldiers(f.s, ctx);
  inHand.update(ctx, f.s.soldiers, step, f.s.people);
}
/** In these nobody stands on anything, or hangs on something while he gets there. */
const LOOSE = new Set<string>(['lie', 'start', 'swim', 'afloat', 'vest', 'vault', 'hauled', 'trip', 'felled', 'rises', 'asleep']);
/** As high as a step one takes without a thought: a stage in the stage, a kerb, a sill. */
const STEP = 0.28;
/** Everybody who sits gets to what is under him, or to the floor if nothing is. Whoever stands, stands on what is there and not up to the ankle in it. */
function sitDown(f: Frame, ctx: ClientContext) {
  const world = ctx.level?.world;
  if (!world) return;
  const stage = ctx.scene.getObjectByName('Stage'), eye = ctx.camera.position;
  for (const n of f.notes) {
    if (n.model !== 'actor' || !n.role || !(isPerson(n.role) || troupe?.folk.has(n.role))) continue;
    if (!seated(n.pose ?? 'wait') || n.carrier !== undefined || n.dismount !== undefined || n.fall || n.pitch || n.roll) {
      seats.forget(n.key);
      if (LOOSE.has(n.pose ?? '') || seated(n.pose ?? 'wait') || n.carrier !== undefined || n.dismount !== undefined || n.fall || n.pitch || n.roll || n.ground || (n.position[0] - eye.x) ** 2 + (n.position[2] - eye.z) ** 2 > 30 ** 2) continue;
      const top = world.groundHeight(n.position[0], n.position[2], n.position[1] + STEP, false, undefined, SET_ID);
      if (top > n.position[1] + 0.02) n.position = [n.position[0], top, n.position[2]];
      continue;
    }
    if ((n.position[0] - eye.x) ** 2 + (n.position[2] - eye.z) ** 2 > 60 ** 2) continue;
    const [x, y, z] = n.position, at: Vec3 = n.ground ? [x, world.thingFloor(x, y, z), z] : [x, y, z];
    n.position = seats.place(n.key, world, stage, f.s.vehicles, at, n.yaw, sizeOf(n.key), clock);
    if (seats.of(n.key)) n.ground = false;
  }
}
/** The nearest few soldiers to the camera on their feet. Nobody can watch a whole host. */
function soldiers(s: Snapshot, ctx: ClientContext) {
  const a = s.soldiers,
    { x, z } = ctx.camera.position,
    near: [number, number][] = [];
  for (let i = 0; i < a.count; i++) {
    const d = (a.x[i] - x) ** 2 + (a.z[i] - z) ** 2;
    if (d < 70 ** 2) near.push([d, i]);
  }
  near.sort((p, q) => p[0] - q[0]);
  for (const [, i] of near.slice(0, 8)) around.sights.push({ at: [a.x[i], a.y[i] + 1.5, a.z[i]], pull: 0.9, fear: 0.9, kind: 'soldier' });
}
/** Two who ask for 'hug' near each other hold on to each other. Whoever tends somebody kneels at the side of the one who lies there. */
function pairs(notes: Note[]) {
  // One pulls the other: who is pulled comes behind, wherever the mission has them, and goes the same way.
  led.clear();
  const behind = notes.filter((n) => n.model === 'actor' && n.pose === 'led');
  for (const a of notes) {
    if (a.model !== 'actor' || (a.pose !== 'lead' && a.pose !== 'clutch')) continue;
    if (a.pose === 'clutch') {
      // Stands turned to whoever is nearest, an arm's length away.
      let near: Note | null = null, far = 2.6;
      for (const b of notes) { const d = b === a || b.model !== 'actor' || !b.role || !isPerson(b.role) ? 9 : Math.hypot(b.position[0] - a.position[0], b.position[2] - a.position[2]); if (d < far) [far, near] = [d, b]; }
      if (!near) continue;
      const d = Math.max(far, 0.01), ux = (a.position[0] - near.position[0]) / d, uz = (a.position[2] - near.position[2]) / d;
      a.position = [near.position[0] + ux * 0.46, a.position[1], near.position[2] + uz * 0.46];
      a.yaw = Math.atan2(ux, uz);
      continue;
    }
    let at = -1, far = 2.6;
    behind.forEach((b, i) => { const d = Math.hypot(b.position[0] - a.position[0], b.position[2] - a.position[2]); if (d < far) [far, at] = [d, i]; });
    if (at < 0) continue;
    const [b] = behind.splice(at, 1), s = Math.sin(a.yaw), c = Math.cos(a.yaw);
    led.add(a.key);
    b.position = [a.position[0] + s * 0.7 + c * 0.25, a.position[1], a.position[2] + c * 0.7 - s * 0.25];
    b.yaw = a.yaw;
  }
  // Whoever lies there stays, and turns to the one who came back. That one stops an arm's length away.
  const fallen = notes.filter((n) => n.model === 'actor' && n.pose === 'hauled');
  for (const a of notes) {
    if (a.model !== 'actor') continue;
    if (a.pose !== 'haul') {
      hauling.delete(a.key);
      continue;
    }
    if (!hauling.has(a.key)) hauling.set(a.key, clock);
    const t = clock - hauling.get(a.key)!;
    let at = -1, far = 2.6;
    fallen.forEach((b, i) => { const d = Math.hypot(b.position[0] - a.position[0], b.position[2] - a.position[2]); if (d < far) [far, at] = [d, i]; });
    if (at < 0) continue;
    const [b] = fallen.splice(at, 1), d = Math.max(far, 0.01), s = far > 0.05 ? (a.position[0] - b.position[0]) / d : -Math.sin(b.yaw), c = far > 0.05 ? (a.position[2] - b.position[2]) / d : -Math.cos(b.yaw), k = smooth(0, 0.35, t);
    a.position = [a.position[0] + (b.position[0] + s * APART - a.position[0]) * k, b.position[1], a.position[2] + (b.position[2] + c * APART - a.position[2]) * k];
    a.yaw = Math.atan2(s, c);
    b.yaw = Math.atan2(-s, -c);
  }
  const alone = notes.filter((n) => n.model === 'actor' && n.pose === 'hug');
  while (alone.length > 1) {
    const a = alone.shift()!,
      near = alone.reduce((m, n, i) => (Math.hypot(n.position[0] - a.position[0], n.position[2] - a.position[2]) < Math.hypot(alone[m].position[0] - a.position[0], alone[m].position[2] - a.position[2]) ? i : m), 0),
      b = alone[near],
      dx = b.position[0] - a.position[0],
      dz = b.position[2] - a.position[2],
      d = Math.hypot(dx, dz);
    if (d > 2.6) continue;
    alone.splice(near, 1);
    const ux = d > 0.05 ? dx / d : 0,
      uz = d > 0.05 ? dz / d : 1,
      mx = (a.position[0] + b.position[0]) / 2,
      mz = (a.position[2] + b.position[2]) / 2;
    a.position = [mx - ux * 0.17, a.position[1], mz - uz * 0.17];
    b.position = [mx + ux * 0.17, a.position[1], mz + uz * 0.17];
    b.pose = 'hugged';
    a.yaw = Math.atan2(-ux, -uz);
    b.yaw = Math.atan2(ux, uz);
  }
}

/** Where somebody stands turned to who has nothing to do: to the fire, else to whoever is near, never squarely and never all alike. */
export function facing(key: string, at: Vec3): number {
  const h = hash(key),
    own = ((h % 1000) / 1000 - 0.5) * 2;
  let to: Vec3 | null = null,
    best = 0;
  for (const s of around.sights) {
    if (s.kind !== 'fire') continue;
    const k = s.pull / (1 + Math.hypot(s.at[0] - at[0], s.at[2] - at[2]) / 40);
    if (k > best) [best, to] = [k, s.at];
  }
  if (!to) {
    let near = 5;
    for (const o of around.people) {
      const d = Math.hypot(o.at[0] - at[0], o.at[2] - at[2]);
      if (o.key !== key && d > 0.3 && d < near) [near, to] = [d, o.at];
    }
  }
  return to ? Math.atan2(at[0] - to[0], at[2] - to[2]) + own * 0.8 : own * Math.PI;
}

/** Forgets who plays whom, for a new run of the mission. */
export function strike() {
  room.reset();
  seats.reset();
  field = undefined;
  forget();
  inHand.reset();
  soot = 0;
  bangs.length = 0;
  speeds.clear();
  hauling.clear();
  doing.clear();
  casting.reset();
}
/** Everybody on stage with their body and their shape, for tests and measurements. */
export const onStage = () => [...all].map(([a, seen]) => Object.assign(seen, { key: a.name.replace(/^stage\//, '') }));
/** How many are drawn and with how many triangles, for tests and the frame budget. */
export const count = () => ({ people: all.size, drawn: troupe?.drawn ?? 0, triangles: troupe?.triangles ?? 0, cast: troupe ? [...troupe.folk.keys()] : [] });
export { ROLES };
