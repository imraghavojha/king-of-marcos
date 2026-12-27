// The big blow. From a second before something large comes down until two seconds after, he and the thing are both in the picture, and nothing stands before either.
// Where and when comes from shared/blow.ts, so no mission writes anything for it. The lens sets off from where it is, goes round him to a place that sees both, and back.
// It only moves the picture: his keys keep their meaning, and as soon as he moves the mouse, aims or shoots, he has it back.
import { blows, blowsOf, middle, type Blow } from '../../shared/blow.ts';
import { TICK_RATE } from '../../shared/constants.ts';
import { toLocal, toWorld, type Course } from '../../shared/course.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { Pose } from '../../shared/course.ts';
import { direction } from './aim.ts';
import { follow } from './fallen.ts';

/** Seconds before the blow at which the lens sets off, and after it at which it goes back. It has to be there one second before and stay for two. */
export const SETS_OFF = 2.1, STAYS = 2;
/** The same while another one is just striking: that one is to be seen as long as can be. */
const TURNS_TO = 1.7;
/** Missions with a lens of their own in their big moment: what they want to be seen comes before the blow. */
export const OWN: ReadonlySet<string> = new Set(['05-still-water', '07-high-water']);
/** So much of the picture's height he should fill at least, and what it costs a place that shows him smaller. */
const HIGH = 0.22, SMALL = 0.6;
/** Single pieces that are only scenery in their moment, because the mission shows something else just then: '<mission>/<piece>'. */
export const SCENERY: ReadonlySet<string> = new Set(['16-first-day/walk', ...[1, 2, 3, 4].map((n) => `10-epiphany/mast${n}`)]);
/** Seconds after he has left a thing in which it still counts as what carries him: he hops and slides on it while it goes down. */
export const RIDES = 0.25;
/** Force times metres of what is large: a piece of a house, a mast, a tower. A plank, a lamp, a stone or a shutter is not. */
export const LARGE = 1.2;
/** Radians a second the picture turns at most by itself, and the lens goes round him. */
export const TURNS = 5.4, GOES = 4.8;
/** Radians he turns the picture himself until it is all his again. */
export const ENOUGH = 0.7;
/** How far from the middle of the picture he and the thing may be, as angles for a picture 60 degrees high, across and up. */
const ASIDE = 0.6, ABOVE = 0.38, /** His chest no further down than so much of that, or his legs are cut off. */ LOW = 0.86, /** Nor his soles than that. */ SOLES = 0.47;
/** Metres from him the lens tries, nearest first, and never nearer than the last. Radians it stands above him, and to both sides of the line from the thing through him. */
const FAR = [3.4, 5, 7], CLOSE = 1.4, STEEP = [0.12, -0.12, 0.38, 0.68, 1.05], ROUND = [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25, 1.8, -1.8], NOW = [0, 0.35, -0.35];
/** Places looked at in one picture: a search is over after four or five of them. */
const EACH = 16;
/** Lines looked along in one picture for that. Each costs about a hundredth of a millisecond. */
const LINES = 100, FIRST = 5;
/** Steps the lens needs to be somewhere else: a place is chosen for where the thing will be by then, or a second before it strikes, when both have to be seen. */
const SOON = 11;
/** Metres before the lens in which people and small things go away for it. near.ts asks for no more than six. */
const REACH = 5.8;
/** How many places on the thing are asked for. */
const PLACES = 18;
/** What a place is worth more from which both are really seen, and degrees the picture grows wider for that at most. */
const GOOD = 1, WIDER = 16;

const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v)), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), away = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A thing on its way, as the lens sees it. */
export interface Strike { id: number; piece: number; /** Seconds until it strikes, below 0 afterwards. */ secs: number; /** Its middle now. */ at: Vec3; radius: number; /** Places on it, now and where they will be when it strikes. */ now: Vec3[]; soon: Vec3[]; lands: Vec3[]; /** Is this place in it when it strikes? */ within(p: Vec3): boolean; /** The box round it, in its own metres, and how it stands now. */ box?: { low: Vec3; high: Vec3; pose: Pose } }
/** Does piece i ride on another? */
export const rides = (course: Course, i: number, on: number): boolean => { const p = course.def.pieces![i].on; return p !== undefined && (course.piece(p) === on || rides(course, course.piece(p), on)); };
/** Metres it comes down past the floor he stands on, at least: the next length of the mast he runs on sinks by one with his own, and that is a jolt under his feet and nothing to look at. */
export const PAST = 1.8;
/** Does it go down with the piece he stands on, or hardly past it? */
export const along = (course: Course, b: Blow, on: number): boolean => { const from = b.hit - SETS_OFF * TICK_RATE, a = course.poseAt(on, from), p = middle(course, b, from), c = course.poseAt(on, b.hit), q = middle(course, b, b.hit); /* Fixed to his floor, or, far off, where a little tilt of that becomes metres, only moved with it. */ return Math.min(away(toWorld(c, toLocal(a, p)), q), away([p[0] + c.p[0] - a.p[0], p[1] + c.p[1] - a.p[1], p[2] + c.p[2] - a.p[2]], q)) < PAST; };
/** The same for the measure and the lens: large, and it comes down. */
export const large = (b: Blow): boolean => b.kind === 'above' && b.force >= 0.3 && b.force * b.radius >= LARGE;
/** How much it is worth looking at from there: large, strong and near. */
export const worth = (b: Blow, at: ArrayLike<number>, from: ArrayLike<number>): number => b.force * Math.min(1, b.radius / Math.max(2, 0.4 * away(at, from))) * Math.min(1, b.radius / 4 + 0.3);

/** All that strikes soon or has just struck. shared/blow.ts names a piece from the moment it moves; the lens sets off before that, for it has to be there when it begins to go. */
export function coming(course: Course, tick: number): Blow[] {
  const { state } = course, out = blows(course, tick).filter((b) => b.piece < 0);
  for (let i = 0; i < state.starts.length; i++) if (state.starts[i]) { const end = state.ends?.find((e) => e[0] === i)?.[1]; for (const b of blowsOf(course, i)) if (b.hit - tick <= SETS_OFF * TICK_RATE && tick - b.hit <= STAYS * TICK_RATE && !(end !== undefined && end < b.hit)) out.push(b); } return out;
}
/** Finds the one the picture is about. */
export class Strikes {
  /** The mission he plays, for SCENERY. */
  mission = '';
  private last = -1; private stood = -1; private since = 9; private stands = 0; private next = -1; private other = 0; /** Those no place shows, as far as the lens has found out: another one that strikes at the same time comes first. */ poor: ReadonlySet<number> = new Set(); private readonly skins = new Map<string, Vec3[]>(); private readonly boxes = new Map<string, { low: Vec3; high: Vec3 }>(); private of: Course | null = null;
  /** `feet`: where he stands, `tick` the moment that is drawn, it may lie between two. */
  find(course: Course | null | undefined, tick: number, feet: Vec3, dt: number): Strike | null {
    if (!course?.def.pieces) return null; if (course !== this.of) { this.of = course; this.skins.clear(); this.boxes.clear(); this.beside_.clear(); this.last = -1; }
    // What carries him is no thing that falls before his eyes. In a jump it still counts as that for a moment.
    const list = coming(course, tick); if (!list.length) { this.last = -1; return null; } let on = course.under(feet, tick); // Between two pieces, or two moments, the answer goes to and fro: another one carries him once it has for a tenth of a second.
    if (on >= 0 && on !== this.stood && this.since < RIDES) { this.other = on === this.next ? this.other + dt : 0; this.next = on; if (this.other < 0.1) on = this.stood; } else this.next = -1; if (on >= 0) { if (on !== this.stood) this.stands = 0; this.stood = on; this.since = 0; this.stands += dt; } else if ((this.since += dt) > RIDES) this.stands = 0; const under = this.since < RIDES ? this.stood : -1;
    const running = list.some((b) => b.id === this.last && (b.hit - tick) / TICK_RATE < 0); let best: Blow | null = null, most = 0; for (const b of list) {
      const secs = (b.hit - tick) / TICK_RATE; if ((b.piece >= 0 && SCENERY.has(`${this.mission}/${course.def.pieces[b.piece].id}`)) || !large(b) || secs > (running && b.id !== this.last ? TURNS_TO : SETS_OFF) || secs < -STAYS || (under >= 0 && b.piece >= 0 && (b.id !== this.last || this.stands > 0.5) && (b.piece === under || rides(course, under, b.piece) || this.goes(course, b, under)))) continue;
      const at = middle(course, b, tick), d = Math.max(0, Math.hypot(feet[0] - at[0], feet[2] - at[2]) - b.radius); if (d > b.reach || b.radius / Math.max(1, away(at, feet)) < 0.08) continue;
      // The one it has stays while it strikes. After that the next one comes first, for the lens has to be there before it.
      const much = worth(b, at, feet) * (secs < -0.7 ? 0.6 : 1) * (this.poor.has(b.id) ? 0.3 : 1) * (b.id === this.last && secs > -0.7 ? 1.35 : 1); if (much > most) { most = much; best = b; }
    }
    if (!best) { this.last = -1; return null; } const b = best; this.last = b.id; const at = middle(course, b, tick), secs = (b.hit - tick) / TICK_RATE;
    if (b.piece < 0) { const round = (p: Vec3): Vec3[] => [[0, 0, 0], [0.7, 0, 0], [-0.7, 0, 0], [0, 0.7, 0], [0, 0, 0.7], [0, 0, -0.7]].map(([x, y, z]) => [p[0] + x * b.radius, p[1] + y * b.radius, p[2] + z * b.radius]); return { id: b.id, piece: -1, secs, at, radius: b.radius, now: round(at), soon: round(middle(course, b, Math.max(tick + SOON, b.hit - TICK_RATE))), lands: round(b.at), within: (p) => away(p, b.at) < b.radius + 0.4 }; }
    const skin = this.skin(course, b), now = course.poseAt(b.piece, tick), soon = course.poseAt(b.piece, Math.max(tick + SOON, b.hit - TICK_RATE)), hit = course.poseAt(b.piece, Math.max(Math.floor(tick), b.hit)), { blocks } = course.def.pieces![b.piece];
    return { box: { ...this.boxes.get(`${b.id}`)!, pose: now }, id: b.id, piece: b.piece, secs, at, radius: b.radius, now: skin.map((p) => toWorld(now, p)), soon: skin.map((p) => toWorld(soon, p)), lands: skin.map((p) => toWorld(hit, p)), within: (p) => { const q = toLocal(hit, p); return blocks.some((o) => { const x = q[0] - o.at[0], z = q[2] - o.at[2], c = Math.cos(o.yaw ?? 0), s = Math.sin(o.yaw ?? 0); return Math.abs(q[1] - o.at[1]) < o.half[1] + 0.4 && Math.abs(x * c - z * s) < o.half[0] + 0.4 && Math.abs(x * s + z * c) < o.half[2] + 0.4; }); } };
  }
  private readonly beside_ = new Map<string, boolean>();
  private goes(course: Course, b: Blow, on: number): boolean { const key = `${b.id} ${on} ${b.hit}`; let is = this.beside_.get(key); if (is === undefined) { if (this.beside_.size > 200) this.beside_.clear(); this.beside_.set(key, (is = along(course, b, on))); } return is; }
  /** Places on it, near the middle of what comes down, in the metres of its piece. */
  private skin(course: Course, b: Blow): Vec3[] {
    const key = `${b.id}`, had = this.skins.get(key); if (had) return had; const all: Vec3[] = [];
    for (const q of course.def.pieces![b.piece].blocks) { const c = Math.cos(q.yaw ?? 0), s = Math.sin(q.yaw ?? 0), h = q.half; if (!(h[0] + h[1] + h[2] > 0)) continue; for (const [u, v, w] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const x = u * h[0], z = w * h[2], p: Vec3 = [q.at[0] + x * c + z * s, q.at[1] + v * h[1], q.at[2] - x * s + z * c]; if (away(p, b.own) < b.radius + 0.5) all.push(p); } }
    const low: Vec3 = [...b.own], high: Vec3 = [...b.own]; for (const p of all) for (let i = 0; i < 3; i++) { low[i] = Math.min(low[i], p[i]); high[i] = Math.max(high[i], p[i]); } this.boxes.set(key, { low, high });
    const out: Vec3[] = [[...b.own]]; while (out.length < PLACES && all.length) { let far = -1, take = 0; for (const [i, p] of all.entries()) { let d = Infinity; for (const o of out) d = Math.min(d, away(p, o)); if (d > far) { far = d; take = i; } } if (far < 0.4) break; out.push(all.splice(take, 1)[0]); } this.skins.set(key, out); return out;
  }
}

/** What it asks of the world. */
export interface Sees {
  /** Metres along a line until something solid is in the way. */
  ray(from: Vec3, d: Vec3, far: number): number;
  /** Is the line free? What belongs to piece `own` is the thing itself. */
  free(from: Vec3, to: Vec3, own: number): boolean;
  /** Is there room for the lens? */
  room(p: Vec3): boolean;
  /** Height of the ground one sees. */
  ground(p: Vec3): number;
}
/** What he does with his hand: `turned`, what his mouse has turned in this picture. */
export interface His { aims: boolean; shoots: boolean; turned: readonly [number, number] }
interface Place { yaw: number; steep: number; far: number }
/** Him: his feet, and head, chest and hips as they were drawn. */
export interface Him { chest: Vec3; parts: Vec3[]; /** He is on the ground: then only a place not far above him will do, from which all of him is seen. */ lies?: boolean; /** The lowest of him: his soles, or his legs while he lies. */ low?: Vec3 }

export class BlowLens {
  /** 0 the other lens has the picture, 1 this one. */
  much = 0; readonly place: Vec3 = [0, 0, 0]; /** What the picture turns past the hand, and up past it. */ turn = 0; up = 0; /** Degrees the picture is wider. */ wider = 0;
  private on = false; private round = 0; private steep = 0; private far = 3; private readonly v = [{ v: 0 }, { v: 0 }, { v: 0 }, { v: 0 }, { v: 0 }]; private short = 99;
  private to: Place | null = null; private id = -1; private queue: Place[] = []; private lines = 0; private best = -99; private found: Place | null = null; private ends = 0; private hand = [0, 0]; private over = 0; private wish = [0, 0]; private told = -1; private gave = -1; private busy = 0; private calm = false; private asks = 9; private usual = 0; private fine = false; private good = false; /** Those that are seen from no place. */ readonly poor = new Set<number>(); private top = 7;
  reset() { this.on = false; this.much = 0; this.wider = 0; this.to = this.found = null; this.queue = []; this.id = -1; }
  /**
   * `hand`: where he looks. `base`: where the other lens stands and looks. `asked`: what the mission wants to be seen; `first`: before the blow.
   * `fov`: degrees the picture is high.
   */
  update(dt: number, strike: Strike | null, his: His, him: Him, hand: readonly [number, number], base: { at: Readonly<Vec3>; yaw: number; pitch: number }, fov: number, world: Sees, asked: Vec3 | null = null, first = false): void {
    // His mouse wins. What he turns is added to where the picture was going, and whoever turns it far wants to see something else: for this blow he has it back.
    const [my, mp] = his.turned; if (strike && strike.id !== this.told) { this.told = strike.id; this.wish = [0, 0]; } const still = my === 0 && mp === 0; if (still) for (const i of [0, 1]) this.wish[i] *= Math.exp(-0.8 * dt); else { this.wish[0] += my; this.wish[1] += mp; }
    if (Math.hypot(...this.wish) > ENOUGH) this.gave = strike?.id ?? -1; const goes = strike !== null && !his.aims && this.gave !== strike.id; this.busy += (Math.hypot(my, mp) / Math.max(dt, 1e-3) - this.busy) * (1 - Math.exp(-12 * dt));
    if (!goes && !this.on) { this.id = -1; return; }
    // As long as the place he has anyway sees both, or none would, nothing moves. Nor while he shoots: then the picture stays where he points it.
    if (goes && !his.shoots) this.choose(strike, him, hand, base, fov, world, asked, first, dt); const acts = goes && this.to !== null && (this.on || !his.shoots); if (!acts && !this.on) return;
    const { chest } = him, [round, steep, far] = polar(chest, base.at, hand[0]);
    // It takes over exactly where the other one stands.
    if (!this.on) { this.on = true; this.round = round; this.steep = steep; this.far = far; this.short = 99; this.over = 0; this.turn = wrap(base.yaw - hand[0]); this.up = base.pitch - hand[1]; for (const v of this.v) v.v = 0; this.hand = [...hand]; }
    // A scene that turns his hand turns neither the lens nor the picture with it. His mouse turns the picture, at once, and never the lens.
    const by = wrap(hand[0] - this.hand[0]), rise = hand[1] - this.hand[1]; this.hand = [...hand]; this.round = wrap(this.round - by); this.turn = wrap(this.turn - by + my); this.up += mp - rise; this.ends = acts ? 0 : this.ends + dt;
    const to = acts && this.to ? { round: wrap(this.to.yaw - hand[0]), steep: this.to.steep, far: this.to.far } : { round, steep, far }, w = acts ? 8.5 : 7.5, hold = acts && his.shoots && this.calm; this.calm = true;
    // Round him at the side it is on already: over his other shoulder it would go through him. Where a wall stands close on the way it goes over it.
    if (!hold) {
      const was = this.round, next = follow(this.round, this.round + wrap(to.round - this.round), this.v[0], w, dt), seen = Math.abs(wrap(angles(this.place, chest)[0] - hand[0] - this.turn)), most = GOES * dt * (this.much ? clamp((Math.atan(Math.tan(((fov + this.wider) * Math.PI) / 360) * 1.78) + 0.12 - seen) / 0.28, 0.15) : 1); this.round = wrap(was + clamp(next - was, -most, most)); if (Math.abs(next - was) > most) this.v[0].v = (Math.sign(next - was) * most) / Math.max(dt, 1e-4);
      this.steep = follow(this.steep, to.steep, this.v[1], w, dt); this.far = follow(this.far, to.far, this.v[2], w, dt);
    }
    const ahead = hand[0] + this.round + clamp(wrap(to.round - this.round), -0.35, 0.35), room = (steep_: number) => world.ray(chest, way(ahead, steep_), Math.min(this.far, 3) + 0.3) - 0.3; let over = 0;
    if (acts && Math.abs(wrap(to.round - this.round)) > 0.15 && room(this.steep) < CLOSE + 0.3) { let best = room(this.steep) + 0.3; for (const more of [0.45, 0.9]) { if (this.steep + more > 1.3) break; const r = room(this.steep + more); if (r > best) { best = r + 0.3; over = more; } } }
    this.over += (over - this.over) * (1 - Math.exp(-9 * dt));
    const d = way(hand[0] + this.round, Math.min(1.35, this.steep + this.over)), free = world.ray(chest, d, this.far + 0.3) - 0.3; this.short = free < this.far ? Math.min(free, this.short + 4 * dt) : this.short + 4 * dt; const l = Math.max(0.5, Math.min(this.far, this.short));
    for (let i = 0; i < 3; i++) this.place[i] = chest[i] + d[i] * l; const low = world.ground(this.place) + 0.35 - this.place[1]; if (low > 0) this.place[1] += Math.min(low, Math.max(0, world.ray(this.place, [0, 1, 0], low + 0.2) - 0.2));
    // From where it really is.
    let yaw = base.yaw, pitch = base.pitch; if (acts) { [yaw, pitch] = looks(this.place, chest, middleOf(strike!), hand, fov + this.wider, asked, first, him.low); yaw += this.wish[0]; pitch = clamp(pitch + this.wish[1], -1.4, 1.4); }
    else { const k = clamp((away(this.place, base.at) - 0.3) / 1.2); if (k) { const f = direction(base.yaw, base.pitch), [y, p] = looks(this.place, chest, [base.at[0] + f[0] * 14, base.at[1] + f[1] * 14, base.at[2] + f[2] * 14], [base.yaw, base.pitch], fov, null, false); yaw += wrap(y - yaw) * k; pitch += (p - pitch) * k; } }
    const tx = wrap(yaw - hand[0]), ty = pitch - hand[1]; if (!hold) {
      // The faster he turns it himself, the less it is turned for him.
      const he = angles(this.place, chest), off = Math.max(Math.abs(wrap(he[0] - hand[0] - this.turn)) / 0.7, Math.abs(he[1] - hand[1] - this.up) / 0.42), w = 9 + 9 * clamp(Math.max((off - 0.8) / 0.4, acts ? Math.abs(wrap(tx - this.turn)) / 0.8 - 0.4 : 0)); // He himself is never to leave it.
      const x = follow(this.turn, this.turn + wrap(tx - this.turn), this.v[3], w, dt) - this.turn, y = follow(this.up, ty, this.v[4], w, dt) - this.up, fast = Math.hypot(x, y) / Math.max(dt, 1e-4), most = TURNS * clamp(1 - this.busy / 2.5), k = fast > most ? most / fast : 1; this.turn = wrap(this.turn + x * k); this.up += y * k; if (k < 1) { this.v[3].v *= k; this.v[4].v *= k; }
      // The springs are late by a tenth of a second. What he would be out of the picture by is made up at once, within what is left of the pace.
      const now = angles(this.place, chest), wide = ASIDE + 0.12, dx = wrap(now[0] - hand[0] - this.turn), dy = now[1] - hand[1] - this.up, more = dx - clamp(dx, -wide, wide), rise = dy - clamp(dy, -LOW * ABOVE - 0.04, ABOVE + 0.04), need = Math.hypot(more, rise), left = Math.max(0, most * dt - Math.hypot(x, y) * k); if (need > 1e-4) { const s = Math.min(1, left / need); this.turn = wrap(this.turn + more * s); this.up += rise * s; }
    }
    const wide = acts ? widens(this.place, chest, middleOf(strike!)) : 0; this.wider += (wide - this.wider) * (1 - Math.exp(-5 * dt));
    // Back at the other one's place it hands the picture over: what is left between the two in a quarter of a second, or longer if it is much.
    if (acts && Math.abs(wrap(this.turn - tx)) + Math.abs(this.up - ty) + Math.abs(wrap(to.round - this.round)) + Math.abs(to.steep - this.steep) > 0.3) this.calm = false;
    const left = Math.abs(wrap(this.turn - tx)) + Math.abs(this.up - ty); if (acts) this.much = 1; else if ((away(this.place, base.at) < 0.35 && left < 0.08) || this.ends > 1.5 || this.much < 1) { this.much -= dt / Math.max(0.25, left / 3, away(this.place, base.at) / 8); if (this.much <= 0) { this.reset(); return; } }
  }
  /** The lines from the lens to the thing, cut short at a few metres: whoever stands in one of them right before the lens hides it, see near.ts. Each as if somebody stood there and this were his chest. `apart`: the mission has put the lens somewhere itself, and it is the same for that one. */
  before(eye: Readonly<Vec3>, s: Strike | null, apart = false): Vec3[] {
    if (!s || (!this.much && !apart)) return []; const m = middleOf(s), x = m[0] - eye[0], y = m[1] - eye[1], z = m[2] - eye[2], far = Math.hypot(x, y, z); if (far < 1) return []; const l = Math.min(REACH, far - Math.min(s.radius * 0.5, far * 0.5)), side = Math.min(0.3, (s.radius * 0.5) / far);
    return [0, side, -side].map((a) => [eye[0] + ((x * Math.cos(a) + z * Math.sin(a)) / far) * l, eye[1] + (y / far) * l - 1.1, eye[2] + ((z * Math.cos(a) - x * Math.sin(a)) / far) * l]);
  }
  private choose(s: Strike, him: Him, hand: readonly [number, number], base: { at: Readonly<Vec3>; yaw: number; pitch: number }, fov: number, world: Sees, asked: Vec3 | null, first: boolean, dt: number) {
    const { chest } = him; if (s.id !== this.id) { this.id = s.id; this.queue = []; this.found = null; this.asks = 9; }
    if (!this.queue.length) {
      // Asked again five times a second: he runs, and it falls.
      if ((this.asks += dt) < 0.2) return; this.asks = 0; if (!this.on) [this.round, this.steep, this.far] = polar(chest, base.at, hand[0]);
      const b = middleOf(s), now = hand[0] + this.round, line = Math.hypot(b[0] - chest[0], b[2] - chest[2]) > 1 ? Math.atan2(chest[0] - b[0], chest[2] - b[2]) : now; this.found = null;
      this.top = 7 + GOOD + (asked ? (first ? 3 : 0.2) : 0);
      // What it has: the place it is at, or the usual one. It stays there unless another is clearly better.
      const kept = this.to; if (kept) kept.far = Math.max(kept.far, FAR[0]); const usual = this.sees([...base.at], base.yaw, base.pitch, s, him, fov, world, asked, first); this.good = this.fine; this.best = usual + 0.9; this.usual = usual; if (kept) { const v = this.judge(kept, s, him, hand, fov, world, asked, first) - 0.4; if (v > this.best - 1.5) { this.good ||= this.fine; this.found = kept; this.best = Math.max(this.best, v + (this.fine ? 0.9 : 0.65)); } }
      if (this.best > this.top + 0.4) { this.to = this.found; return; }
      for (const steep of STEEP) for (const far of FAR) { for (const r of NOW) this.queue.push({ yaw: now + r, steep, far }); for (const r of ROUND) this.queue.push({ yaw: line + r, steep, far }); }
      // What costs least first: as soon as nothing dearer can be better, the search is over.
      this.queue.sort((a, b) => this.costs(a, hand) - this.costs(b, hand));
    }
    this.lines = 0; for (let i = 0; i < EACH && this.lines < (this.to ? LINES : LINES * 1.5) && this.queue.length; i++) {
      const p = this.queue.shift()!, cost = this.costs(p, hand); if (this.top - cost <= this.best) { this.queue = []; break; }
      const v = this.judge(p, s, him, hand, fov, world, asked, first) - cost; if (v <= this.best) continue; const free = v - this.blocked(p, chest, hand, world); if (free > this.best && (this.fine || free > this.usual + 2)) { this.best = free; this.found = p; this.good = this.fine; }
    }
    if (!this.queue.length) { if (this.good) this.poor.delete(s.id); else this.poor.add(s.id); }
    if (!this.queue.length || (!this.to && this.best > this.top - 1.5)) this.to = this.found;
  }
  private costs(p: Place, hand: readonly [number, number]) { return 0.3 * Math.abs(wrap(p.yaw - hand[0] - this.round)) + 0.45 * Math.max(0, p.steep - 0.3) + 0.5 * Math.max(0, -p.steep) + 0.1 * Math.max(0, p.far - 3.4); }
  /** A wall right beside him on the way there: the picture would have to squeeze past it. */
  private blocked(p: Place, chest: Vec3, hand: readonly [number, number], world: Sees): number { const from = hand[0] + this.round, turn = wrap(p.yaw - from); let bad = 0; for (const k of [0.33, 0.67]) if (Math.abs(turn) > 0.5 && world.ray(chest, way(from + turn * k, Math.max(0.3, this.steep + (p.steep - this.steep) * k)), 1.5) < 1.45) bad += 0.5; return bad; }
  /** What it sees from there: up to 3 for him, 3 for the thing, 1 for how large it is. */
  private judge(p: Place, s: Strike, him: Him, hand: readonly [number, number], fov: number, world: Sees, asked: Vec3 | null, first: boolean): number {
    const { chest, lies } = him; if (lies && (p.steep < 0.3 || p.far > 5)) return -9; const d = way(p.yaw, p.steep), far = Math.min(p.far, world.ray(chest, d, p.far + 0.35) - 0.35); if (far < CLOSE) return -9; const at: Vec3 = [chest[0] + d[0] * far, chest[1] + d[1] * far, chest[2] + d[2] * far];
    at[1] = Math.max(at[1], world.ground(at) + 0.35); if (!world.room(at) || (s.secs > -0.2 && s.within(at))) return -9; p.far = far;
    const wide = widens(at, chest, middleOf(s)); return this.sees(at, ...looks(at, chest, middleOf(s), hand, fov + wide, asked, first, him.low), s, him, fov + 3 + wide, world, asked, first, p !== this.to) - 0.02 * wide;
  }
  private sees(at: Vec3, yaw: number, pitch: number, s: Strike, him: Him, fov: number, world: Sees, asked: Vec3 | null, first: boolean, quick = false): number {
    const eye = frame(at, yaw, pitch, fov), free = (q: Vec3, own: number) => { this.lines++; return world.free(at, q, own); }; let he = 0, n = 0; for (const q of him.parts) { n++; if (eye.in(q) && free(q, -1)) he++; }
    if (!he || (him.lies && he < n) || (quick && he / n <= 0.6)) return -5; let it = 0, tall = 0, least = 1, flat = false;
    for (const set of s.secs > 1 ? [s.soon, s.lands] : s.secs > 0.5 ? [s.now, s.lands] : [s.now, s.soon]) {
      const shown = set.flatMap((q) => { const y = eye.in(q); return y ? [{ q, y: y[1] }] : []; }), mid = shown[0]?.q === set[0] ? 1 : 0, framed = mid || shown.length > set.length / 3, high = shown.reduce((m, o) => Math.max(m, o.y), -9) - shown.reduce((m, o) => Math.min(m, o.y), 9); if (quick && !framed) return -4;
      // The first few are the furthest apart: if hardly half of them are seen, the others need not be asked.
      let clear = 0; for (const [k, { q }] of shown.entries()) { if (free(q, s.piece)) clear++; if (quick && k === FIRST - 1 && clear < FIRST * 0.55) return -4; }
      const share = shown.length ? clear / shown.length : 0, in_ = shown.length / set.length; least = Math.min(least, framed ? share : 0); it += (Math.max(0.9 * mid * clamp(in_ / 0.2), clamp(in_ / 0.45)) * clamp(share / 0.8)) / 2; tall += clamp(high / 2 / 0.25) / 2;
    }
    if (s.box && filled(s.box, at, yaw, pitch, fov) > 0.8) { it *= 0.3; flat = true; }
    const good = he / n > 0.6 && least >= 0.62 && !flat && tall > 0.42 ? GOOD : 0; this.fine = good > 0;
    // Seen from far off or from right above he is small: a place that shows him a fifth of the picture high is worth more.
    const from = him.low, high = from ? Math.max(...him.parts.map((q) => apart(at, from, q))) / ((fov * Math.PI) / 180) : 1, small = SMALL * clamp((HIGH - high) / 0.08);
    return good + 3 * (he / n) + 3 * it + tall - small + (asked && eye.in(asked) ? (first ? 3 : 0.2) : 0);
  }
}
/** Degrees the picture has to be wider from there to hold both. */
function widens(at: Readonly<Vec3>, chest: Readonly<Vec3>, thing: Readonly<Vec3>): number { const a = angles(at, chest), b = angles(at, thing); return clamp(Math.max(Math.abs(wrap(a[0] - b[0])) - 1.8 * ASIDE, Math.abs(a[1] - b[1]) - (0.8 + LOW) * ABOVE) / 0.4) * WIDER; }
/** What the picture turns to: the middle of all that is there now, and of where it comes down as long as it is in the air. */
function middleOf(s: Strike): Vec3 { const k = clamp(s.secs / 1.2) * 0.4, m: Vec3 = [0, 0, 0]; if (s.radius > 6) { for (let i = 0; i < 3; i++) m[i] = s.now[0][i] * (1 - k) + s.lands[0][i] * k; return m; } for (let j = 0; j < s.now.length; j++) for (let i = 0; i < 3; i++) m[i] += (s.now[j][i] * (1 - k) + s.lands[j][i] * k) / s.now.length; return m; }
/** The angle between two places as seen from a third. */
function apart(at: Readonly<Vec3>, a: Readonly<Vec3>, b: Readonly<Vec3>): number { const p = [a[0] - at[0], a[1] - at[1], a[2] - at[2]], q = [b[0] - at[0], b[1] - at[1], b[2] - at[2]], l = Math.hypot(...p) * Math.hypot(...q); return l > 1e-6 ? Math.acos(clamp((p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / l, -1, 1)) : 0; }
const way = (yaw: number, steep: number): Vec3 => [Math.sin(yaw) * Math.cos(steep), Math.sin(steep), Math.cos(yaw) * Math.cos(steep)];
function polar(from: Readonly<Vec3>, at: Readonly<Vec3>, hand: number): [round: number, steep: number, far: number] { const x = at[0] - from[0], y = at[1] - from[1], z = at[2] - from[2], flat = Math.hypot(x, z); return [wrap(Math.atan2(x, z) - hand), Math.atan2(y, Math.max(0.01, flat)), Math.max(0.3, Math.hypot(flat, y))]; }
function angles(from: Readonly<Vec3>, to: Readonly<Vec3>): [number, number] { const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2]; return [Math.atan2(-x, -z), Math.atan2(y, Math.hypot(x, z))]; }
/** Where the picture looks from there: he is in it first, then the thing, and otherwise as near to his hand as can be, halfway to the middle of the two. */
function looks(at: Readonly<Vec3>, chest: Readonly<Vec3>, thing: Readonly<Vec3>, hand: readonly [number, number], fov: number, asked: Vec3 | null, first: boolean, low?: Vec3): [yaw: number, pitch: number] {
  const [y0, p0] = angles(at, chest), k = Math.tan((fov * Math.PI) / 360) / 0.577, H = ASIDE * k, V = ABOVE * k, order = asked ? (first ? [asked, thing] : [thing, asked]) : [thing]; let a = -H, b = H, c = -V, d = LOW * V, mx = 0, my = 0;
  for (const [i, q] of order.entries()) { const [y, p] = angles(at, q), s = wrap(y - y0), t = p - p0, lo = s - H, hi = s + H, lo_ = t - V, hi_ = t + V; if (lo > b) a = b; else if (hi < a) b = a; else { a = Math.max(a, lo); b = Math.min(b, hi); } if (lo_ > d) c = d; else if (hi_ < c) d = c; else { c = Math.max(c, lo_); d = Math.min(d, hi_); } if (!i) { mx = s / 2; my = t / 2; } }
  // And all of him down to his soles, as far as what comes down leaves room for that: cut off at the hips he is small and slips out of the picture.
  if (low) d = Math.max(c, Math.min(d, angles(at, low)[1] - p0 + SOLES * k));
  const x = 0.45 * wrap(hand[0] - y0) + 0.55 * mx, y = 0.3 * (hand[1] - p0) + 0.7 * my; return [y0 + clamp(x, a, b), clamp(p0 + clamp(y, c, d), -1.35, 1.35)];
}
/** How much of the picture one side of its box fills, 0 to 1: from right before it, a thing is only a wall. */
function filled(box: NonNullable<Strike['box']>, at: Readonly<Vec3>, yaw: number, pitch: number, fov: number): number {
  const from = toLocal(box.pose, at as Vec3), f = direction(yaw, pitch), r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], tan = Math.tan((fov * Math.PI) / 360), sides = [0, 0, 0, 0, 0, 0];
  if (from.every((v, i) => v >= box.low[i] && v <= box.high[i])) return 0;
  for (let i = -3; i <= 3; i++) for (let k = -2; k <= 2; k++) {
    const x = (i / 3.5) * tan * 1.78, y = (k / 2.5) * tan, to = toLocal(box.pose, [at[0] + f[0] + r[0] * x + u[0] * y, at[1] + f[1] + r[1] * x + u[1] * y, at[2] + f[2] + r[2] * x + u[2] * y]); let near = 0, far = Infinity, side = -1;
    for (let j = 0; j < 3; j++) { const d = to[j] - from[j]; if (Math.abs(d) < 1e-9) { if (from[j] < box.low[j] || from[j] > box.high[j]) far = -1; continue; } const a = (box.low[j] - from[j]) / d, b = (box.high[j] - from[j]) / d; if (Math.min(a, b) > near) { near = Math.min(a, b); side = j * 2 + (d > 0 ? 0 : 1); } far = Math.min(far, Math.max(a, b)); }
    if (side >= 0 && far >= near) sides[side]++;
  } return Math.max(...sides) / 35;
}
/** Where a place is in the picture, or null outside of it. */
function frame(at: Readonly<Vec3>, yaw: number, pitch: number, fov: number) {
  const f = direction(yaw, pitch), r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], tan = Math.tan((fov * Math.PI) / 360);
  return { in: (p: Readonly<Vec3>): [number, number] | null => { const x = p[0] - at[0], y = p[1] - at[1], z = p[2] - at[2], deep = x * f[0] + y * f[1] + z * f[2]; if (deep < 0.2) return null; const X = (x * r[0] + z * r[2]) / deep / tan / 1.78, Y = (x * u[0] + y * u[1] + z * u[2]) / deep / tan; return Math.abs(X) < 0.92 && Math.abs(Y) < 0.92 ? [X, Y] : null; } };
}
