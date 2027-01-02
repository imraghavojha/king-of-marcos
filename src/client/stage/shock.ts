// What people do when somebody dies next to them, something blows up or something heavy comes down.
//
// Runs over the finished notes of a mission, so it holds for every mission and no script has to think of it. Each person starts after 0.3 to 0.9 seconds, in
// a time of their own that follows from their name: the same on every screen, no luck in it. Eyes and head go there, the body turns, and then, by how near and how
// often: down and up again, a step back with a hand before the mouth, both hands on the head, up from the seat. Some take hold of
// whoever stands next to them and pull them down too. Afterwards they are not as they were: they go on looking there or crouch, and only after a while are they
// back at what they did. Whoever has a free way to a corner that hides them goes there; if a soldier crosses it they stop, show their hands and go on once he has
// passed. The third time says less than the first.
//
// Whoever is asleep, ill, held or holding somebody moves the eyes only. A scene that needs its people still sets `f.nerve = 'eyes'` (or 'still', then nothing
// at all) for as long as it lasts, or `nerve` on a single person. It is asked anew in every picture, so nobody can forget to take it back.
import { beside as edgeDistance, blows, grave, type Blow } from '../../shared/blow.ts';
import { ANIMS } from '../../shared/constants.ts';
import type { Course } from '../../shared/course.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import { chance, startledFor, type Pose } from './folk/mind.ts';
import { isPerson } from './folk/roles.ts';
import { clamp, face, type Frame, type Note } from './score.ts';

/** What is asked of the level (src/sim/world.ts). */
export interface Level {
  covered(x: number, y: number, z: number, X: number, Y: number, Z: number): boolean;
  blocked(x: number, y: number, z: number, r: number, h: number): boolean;
  groundHeight(x: number, z: number, maxY?: number): number;
  panelBase(building: number): number | undefined;
  boxes: ArrayLike<{ panel: { center: readonly number[]; kind: string } } | undefined>;
  course?: Course | null;
}
/** Metres: how far it reaches. */
const REACH = { blast: 24, death: 13, fall: 16 } as const;
type What = keyof typeof REACH;
interface News { what: What; at: Vec3; weight: number; /** It is still on its way, and so many metres across from its middle: they look up at it, and only who stands under it steps aside. The blow itself comes on top of that. */ warns?: number; blow?: Blow }

type Kind = 'stands' | 'sits' | 'low' | 'walks' | 'shields' | 'eyes' | 'done';
const kinds = (k: Kind, ...p: Pose[]) => p.map((q) => [q, k] as const);
const KIND = new Map<Pose, Kind>([
  ...kinds('stands', 'wait', 'stand', 'cold', 'mouth', 'head', 'film', 'call', 'talk', 'point', 'beckon', 'wave', 'help', 'cough', 'breathless', 'bang', 'listen', 'shawl', 'bag', 'work', 'read', 'hark', 'lines', 'urge', 'pull'),
  ...kinds('sits', 'sit', 'sitShake', 'sitHold', 'write', 'wrap', 'eat'),
  ...kinds('low', 'kerb', 'floor', 'huddle'),
  ...kinds('walks', 'walk', 'run', 'pace', 'glance'),
  ...kinds('shields', 'child'),
  // Both hands are somebody else's, or the body does not obey.
  ...kinds('eyes', 'hug', 'hugged', 'comfort', 'support', 'tend', 'clutch', 'lie', 'shake', 'despair', 'vest', 'start', 'push', 'bread', 'case', 'limp', 'carry', 'bears'),
]);
/** They want something from somebody: that comes back soon. */
const SIGNS = new Set<Pose>(['wave', 'help', 'beckon', 'point', 'urge', 'talk', 'call', 'bang', 'pull']);

type How = 'duck' | 'back' | 'hold' | 'rise' | 'turn';
/** Off to a place that hides them: points about half a metre apart, and how far along they are. */
interface Leave { way: Vec3[]; long: number; gone: number; pace: number; /** Where the mission had them, and in what pose. */ from: Vec3; base: Pose; since: number; home: boolean; yaw: number; /** Somebody crosses the way: who, where, when he was last too close, and whether he is armed. */ stop: { id: string; at: Vec3; t: number; armed: boolean } | null }
/** Whoever carries a weapon or is leaving too, and how fast they go, in metres a second. */
interface Man { id: string; at: Vec3; v: [number, number]; /** So near nobody walks past him. */ near: number; armed: boolean }
interface Fright { at: Vec3; t: number; late: number; force: number; how: How; kind: Kind; pose: Pose; until: number; n: number; /** Which way there is a step, in metres. */ step: [number, number]; quick: boolean; /** Whom they pull down with them. */ pulls?: string; /** One of two who are down together. */ pair?: boolean; /** Has looked for a way out. */ asked?: boolean; search?: Generator<void, Vec3[] | null> }
interface Person { fright: Fright | null; times: number; last: number; was: Vec3; seen: number; speed: number; offset: [number, number]; turned: number; leave: Leave | null }

const DEAD = ANIMS.indexOf('death');
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export class Shock {
  /** Where whoever is frightened looks, and whether they are walking backwards just now. */
  readonly eyes = new Map<string, { at: Vec3; back: boolean; hand?: string }>();
  private readonly people = new Map<string, Person>();
  private news: SimEvent[] = [];
  private time = -1;
  /** Only one at a time looks for a way, a few squares in every picture. */
  private seeker = { key: '', t: -9 };
  private men = new Map<string, Man>();
  /** Of which blows they have been warned, by id and tick. */
  private warned = new Set<string>();
  reset() { this.warned.clear(); this.people.clear(); this.eyes.clear(); this.men.clear(); this.news = []; this.time = -1; }
  events(events: readonly SimEvent[]) {
    for (const e of events) if (e.type === 'explosion' || e.type === 'soldierDeath' || e.type === 'playerDowned' || e.type === 'heave' || e.type === 'collapse') this.news.push(e);
  }

  /** After the script and before anything is drawn. */
  apply(f: Frame, level?: Level) {
    if (f.t < this.time - 0.5) { const { news } = this; this.reset(); this.news = news; }
    const dt = this.time < 0 ? 0 : Math.max(0, f.t - this.time), news = [...this.news.flatMap((e) => heard(e, f, level)), ...this.coming(level)];
    this.time = f.t; this.news = []; this.eyes.clear();
    const struck: { n: Note; p: Person }[] = [];
    const hurt = new Set((f.s.people ?? []).filter((p) => p.kind === 'wounded').map((p) => 'person:' + p.id));
    const todo: (() => void)[] = [];
    for (const n of f.notes) {
      if (n.model !== 'actor' || !n.role || !isPerson(n.role) || n.carrier !== undefined || (n.fall ?? 0) > 0 || Math.abs(n.pitch ?? 0) + Math.abs(n.roll ?? 0) > 0.35) continue;
      let p = this.people.get(n.key);
      if (!p) this.people.set(n.key, (p = { fright: null, times: 0, last: -99, was: [...n.position], seen: f.t, speed: 0, offset: [0, 0], turned: 0, leave: null }));
      const way = flat(p.was, n.position);
      // Not there for a while, or put somewhere else: somebody new.
      if (f.t - p.seen > 1 || way > 3) { p.fright = p.leave = null; p.offset = [0, 0]; p.turned = p.speed = 0; }
      else if (dt > 0) p.speed += (way / dt - p.speed) * (1 - Math.exp(-6 * dt));
      p.was = [...n.position]; p.seen = f.t;
      const nerve = n.nerve ?? f.nerve;
      if (nerve === 'still') { p.fright = null; continue; }
      const eyes = nerve === 'eyes' || hurt.has(n.key), before = p.fright;
      for (const x of news) {
        if (x.blow && level && !eyes && this.escape(f, n, p, x.blow, level)) break;
        this.strike(f, n, p, x, level);
      }
      if (p.fright && p.fright !== before && !eyes) struck.push({ n, p });
      todo.push(() => this.act(f, n, p!, eyes, dt, level));
    }
    // Who pulls whom has to be known before anybody moves.
    if (struck.length > 1) this.couples(f, struck, level);
    this.watch(f, dt);
    for (const go of todo) go();
    if (this.people.size > 400) for (const [key, p] of this.people) if (f.t - p.seen > 60) this.people.delete(key);
  }

  /** What comes down in the next two seconds, once each: nobody has to tell them, the pieces say it themselves (shared/blow.ts). */
  private coming(level?: Level): News[] {
    const c = level?.course, out: News[] = [];
    for (const b of c ? blows(c, Math.floor(c.now)) : []) {
      const key = b.id + '/' + b.hit;
      if (c!.now >= b.hit || !grave(b) || this.warned.has(key)) continue;
      this.warned.add(key);
      out.push({ what: 'fall', at: b.at, weight: 0.25 + 0.15 * b.force, warns: b.radius, blow: b });
    }
    return out;
  }
  // Use the same checked walking path and crowd avoidance as going to
  // cover. Only free extras may leave. A rescue target has a simulation root.
  private escape(f: Frame, n: Note, p: Person, b: Blow, level: Level) {
    const base = n.pose ?? 'wait', [x, y, z] = n.position;
    if (p.leave || p.speed > 0.3 || KIND.get(base) !== 'stands' || n.leftHand || n.rightHand ||
        n.key.startsWith('person:') || Math.abs(y - b.at[1]) > 2.6 || level.course?.under(n.position, level.course.now) === b.piece) return false;
    const out: [number, number] = [0, 0];
    if (edgeDistance(b, x, z, out) > 0.25) return false;
    const angle = Math.atan2(out[1], out[0]), delay = 0.11 + chance(n.key) * 0.23;
    for (const turn of [0, 0.65, -0.65, 1.3, -1.3, Math.PI]) {
      const way: Vec3[] = [[x, y, z]], dx = Math.cos(angle + turn), dz = Math.sin(angle + turn);
      for (let i = 1; i <= 13; i++) {
        const long = i * 0.36, X = x + long * dx, Z = z + long * dz;
        if (!this.free(f, n, long * dx, long * dz, level)) break;
        way.push([X, y, Z]);
        if (edgeDistance(b, X, Z) < 0.88) continue;
        p.leave = { way, long, gone: 0, pace: 0, from: [...n.position], base, home: false, since: f.t + delay, yaw: n.yaw + p.turned, stop: null };
        p.fright = null;
        return true;
      }
    }
    return false;
  }
  private strike(f: Frame, n: Note, p: Person, { what, at, weight, warns }: News, level?: Level) {
    const d = flat(n.position, at), reach = REACH[what];
    // Already on the way to a corner, or in it.
    if (p.leave) return;
    if (d > reach || d < 0.2 || Math.abs(n.position[1] - at[1]) > (what === 'blast' ? 9 : 5.5)) return;
    // A bang goes through walls. Everything else has to be seen; what has come down does not hide itself.
    if (what !== 'blast' && level) {
      const free = what === 'fall' ? Math.min(1.5, d - 0.2) / d : 0, x = at[0] + (n.position[0] - at[0]) * free, z = at[2] + (n.position[2] - at[2]) * free;
      if (level.covered(x, at[1] + 1.2, z, n.position[0], n.position[1] + 1.55, n.position[2])) return;
    }
    // Forgotten bit by bit: once more afraid after forty seconds.
    const times = Math.max(0, p.times - Math.floor((f.t - p.last) / 40)), force = weight * (1.15 - d / reach) * [1, 0.8, 0.6][Math.min(2, times)], old = p.fright;
    if (old && f.t - old.t < 2.6 && force < old.force * 1.4) return;
    const kind = KIND.get(n.pose ?? 'wait') ?? 'done', own = chance(n.key + '/' + times), other = chance(times + '\\' + n.key), signs = SIGNS.has(n.pose ?? 'wait');
    // A warning does not use up their nerve.
    if (warns === undefined) { p.times = times + 1; p.last = f.t; }
    // Turning shows nothing on somebody who looks there already.
    const faces = Math.abs(wrap(face(n.position, at) - n.yaw - p.turned)) < 0.6;
    const step = kind === 'stands' && p.speed < 0.3 && (warns === undefined || d < warns + 1) ? this.room(f, n, at, level) : null, up = kind === 'sits' && n.pose === 'sit' && p.speed < 0.05 ? this.front(f, n, level) : null;
    const how: How = kind === 'sits' ? (up && force > 0.45 && force < 0.95 && own > 0.62 ? 'rise' : force > 0.5 && own < 0.72 ? 'duck' : own * 2 % 1 < 0.6 ? 'hold' : 'back')
      : force > 0.75 || (force > 0.5 && own < 0.4) ? 'duck' : force > 0.3 && step && own < 0.8 ? 'back' : own > 0.5 || faces ? 'hold' : 'turn';
    p.fright = {
      at: [...at], t: f.t, late: 0.3 + (how === 'duck' && kind === 'stands' ? 0.25 : 0.6) * other, force, how, kind, pose: n.pose ?? 'wait', n: times, quick: signs, ...(warns !== undefined && { asked: true }),
      until: signs ? 2.4 + own : 5 + 9 * Math.min(1, force) + 5 * other, step: (how === 'rise' ? up : how === 'back' ? step : null) ?? [0, 0],
    };
  }

  private act(f: Frame, n: Note, p: Person, eyes: boolean, dt: number, level?: Level) {
    if (p.leave) { this.walk(f, n, p, dt); return; }
    const s = p.fright, base = n.pose ?? 'wait', t = s ? f.t - s.t - s.late : -1;
    let turn = 0, step: [number, number] = [0, 0];
    if (s && t >= 0) {
      // Whoever is on the way with a bag, a child or a wave of the arm keeps the script's direction, or they would run sideways.
      const calm = KIND.get(base) ?? 'done', now = p.speed > 0.6 && (calm === 'stands' || calm === 'shields') ? (base === 'wait' ? 'walks' : 'eyes') : calm, own = chance(n.key + '?');
      // The script has something new for them to do. What has just begun is still finished.
      if (base !== s.pose && t > 1.4 && s.until > t + 0.8) s.until = t + 0.8;
      if (t > s.until + 1.2) p.fright = null;
      else {
        const awake = base !== 'asleep' && base !== 'afloat' && base !== 'swim', over = t > s.until;
        if (awake && !over) this.eyes.set(n.key, { at: s.at, back: s.how === 'back' && t > 0.1 && t < 0.6, ...(s.pulls && t > 0.05 && t < 3 && { hand: s.pulls }) });
        // Whoever pushes a car that rolls has the best cover there is before them: down behind it, arms over the head, and on.
        if (!eyes && !over && base === 'push' && p.speed > 0.3 && s.force > 0.2 && t < 1.2 + 0.8 * own) n.pose = 'startle';
        if (!eyes && now !== 'eyes' && now !== 'done' && !n.leftHand && !n.rightHand) {
          if (now === 'stands' && !over && !s.asked && level && base === s.pose && t > 3 + 3 * own && this.leaves(f, n, p, s, level)) { this.walk(f, n, p, dt); return; }
          const there = face(n.position, s.at) + (own - 0.5) * 0.5;
          if (now === 'stands') {
            turn = over ? 0 : 1;
            step = over ? step : s.step;
            if (!over) n.pose = this.stands(s, t, own, base);
          } else if (now === 'sits') {
            step = over ? step : s.step;
            if (!over) n.pose = s.how === 'rise' && s.kind === 'sits' ? (t < 0.25 ? 'sitDuck' : own < 0.5 ? 'frozen' : own < 0.8 ? 'mouth' : 'head')
              : s.how === 'duck' && t < 1.5 + own ? 'sitDuck' : s.how === 'back' || own > 0.55 ? 'sitHead' : 'sitMouth';
          } else if (now === 'low') {
            if (!over) n.pose = base === 'floor' ? 'floorHug' : 'huddle';
          } else if (now === 'shields') {
            // The child on the arm comes away from it. They look back over the shoulder.
            turn = over ? 0 : -1;
          } else if (now === 'walks') {
            // The way belongs to the script. They go it with the head over the shoulder.
            if (!over && t < 3.5 + 4 * Math.min(1, s.force)) n.pose = 'flee';
          }
          if (turn) {
            const want = wrap((turn > 0 ? there : there + Math.PI) - n.yaw);
            p.turned += wrap(want - p.turned) * (1 - Math.exp(-9 * dt));
          }
        }
      }
    }
    if (!turn && p.turned) { p.turned *= Math.exp(-3 * dt); if (Math.abs(p.turned) < 0.01) p.turned = 0; }
    n.yaw += p.turned;
    // At the pace of a hurried step, and back again slowly.
    for (const i of [0, 1] as const) {
      const gap = step[i] - p.offset[i];
      p.offset[i] += clampTo(gap * (1 - Math.exp(-(step[0] || step[1] ? 6 : 1.6) * dt)), 3 * dt);
      if (Math.abs(p.offset[i]) < 0.004 && !step[i]) p.offset[i] = 0;
    }
    if (p.offset[0] || p.offset[1]) n.position = [n.position[0] + p.offset[0], n.position[1], n.position[2] + p.offset[1]];
  }

  /** Whoever goes down first takes hold of who stands next to them. */
  private couples(f: Frame, struck: { n: Note; p: Person }[], level?: Level) {
    const taken = new Set<Note>(), ready = ({ n, p }: { n: Note; p: Person }) => !taken.has(n) && p.fright!.kind === 'stands' && !p.fright!.quick && p.speed < 0.3 && !n.leftHand && !n.rightHand;
    for (const a of struck) {
      const s = a.p.fright!;
      if (s.how !== 'duck' || s.force < 0.5 || !ready(a) || chance(n1(a.n.key, s.n)) > 0.5) continue;
      let b: (typeof struck)[number] | null = null, far = 1.35;
      for (const o of struck) {
        const d = o === a ? 9 : flat(o.n.position, a.n.position);
        // Not somebody behind their back: the arm has to get there while they look at it.
        if (d >= far || d < 0.45 || !ready(o) || Math.abs(o.n.position[1] - a.n.position[1]) > 0.15 || Math.abs(wrap(face(a.n.position, o.n.position) - face(a.n.position, s.at))) > 2) continue;
        [far, b] = [d, o];
      }
      if (!b || level?.covered(a.n.position[0], a.n.position[1] + 1, a.n.position[2], b.n.position[0], b.n.position[1] + 1, b.n.position[2])) continue;
      const gap = Math.max(0, far - 0.62), dx = ((b.n.position[0] - a.n.position[0]) / far) * gap, dz = ((b.n.position[2] - a.n.position[2]) / far) * gap, o = b.p.fright!;
      if (gap > 0.05 && !this.free(f, a.n, dx, dz, level, b.n)) continue;
      taken.add(a.n).add(b.n);
      s.step = [dx, dz]; s.pulls = b.n.key; s.pair = o.pair = true; s.late = Math.min(s.late, 0.42);
      o.how = 'duck'; o.step = [0, 0]; o.force = Math.max(o.force, 0.71); o.late = s.late + 0.28;
    }
  }

  /** Is there a corner near by that hides them, and a way there that leads past nobody who fights? Then they go. */
  private leaves(f: Frame, n: Note, p: Person, s: Fright, level: Level) {
    if (!s.search) {
      if (s.quick || s.pair || p.speed > 0.05 || s.force < 0.4 || n.key.startsWith('person:') || chance(n1(n.key, s.n) + '>') > 0.6) { s.asked = true; return false; }
      if (this.seeker.key !== n.key && f.t - this.seeker.t < 0.3 && f.t >= this.seeker.t) return false;
      s.search = this.corner(f, n, [n.position[0] + p.offset[0], n.position[1], n.position[2] + p.offset[1]], s.at, level);
    }
    this.seeker = { key: n.key, t: f.t };
    const found = s.search.next();
    if (!found.done) return false;
    s.asked = true; this.seeker.t = -9;
    const way = found.value;
    if (!way) return false;
    let long = 0;
    for (let i = 1; i < way.length; i++) long += Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]);
    p.leave = { way, long, gone: 0, pace: 0, from: [...n.position], base: s.pose, home: false, since: f.t, yaw: n.yaw + p.turned, stop: null };
    p.fright = null;
    n.pose = s.pose;
    return true;
  }
  /** Squares of 0.6 metres, the nearest first, until one is out of sight. */
  private *corner(f: Frame, n: Note, from: Vec3, at: Vec3, level: Level): Generator<void, Vec3[] | null> {
    const a = f.s.soldiers, men: Vec3[] = [], dead: Vec3[] = [], d0 = flat(from, at), S = 0.6, key = (i: number, j: number) => (i + 64) * 128 + j + 64;
    for (let i = 0; i < (a?.count ?? 0); i++) if (Math.abs(a.y[i] - from[1]) < 4 && Math.hypot(a.x[i] - from[0], a.z[i] - from[2]) < 30) (a.anim[i] === DEAD ? dead : men).push([a.x[i], a.y[i], a.z[i]]);
    const players = f.s.players.filter((q) => flat(q.position, from) < 30), lines = players.flatMap((q) => men.slice(0, 12).map((m) => [q.position, m] as const));
    const fight = (x: number, y: number, z: number) => men.some((m) => Math.hypot(m[0] - x, m[2] - z) < 4.5) || players.some((q) => Math.abs(q.position[1] - y) < 2 && Math.hypot(q.position[0] - x, q.position[2] - z) < 0.9)
      || lines.some(([q, m]) => beside(q, m, x, z) < 1.4),
      others = f.notes.filter((o) => o !== n && o.model !== 'light' && flat(o.position, from) < 18).map((o) => this.spot(o)),
      shut = (x: number, y: number, z: number, now: number) => Math.hypot(x - at[0], z - at[2]) < Math.min(now, 8) - 0.05 || fight(x, y, z) || others.some((o) => Math.abs(o[1] - y) < 1.4 && Math.hypot(o[0] - x, o[2] - z) < 0.6)
        // Not over the dead, and nobody crouches among them.
        || dead.some((m) => Math.hypot(m[0] - x, m[2] - z) < 0.9);
    if (fight(from[0], from[1], from[2])) return null;
    const line: { i: number; j: number; y: number; back: number; long: number }[] = [{ i: 0, j: 0, y: from[1], back: -1, long: 0 }], seen = new Set([key(0, 0)]);
    for (let q = 0; q < line.length && q < 700; q++) {
      if (q % 24 === 23) yield;
      const c = line[q], x = from[0] + c.i * S, z = from[2] + c.j * S;
      if (c.long > 3 && Math.hypot(x - at[0], z - at[2]) > d0 + 1 && level.covered(at[0], at[1] + 1.3, at[2], x, c.y + 0.8, z) && !men.some((m) => Math.hypot(m[0] - x, m[2] - z) < 8)) {
        const out: Vec3[] = [];
        for (let k = q; k >= 0; k = line[k].back) out.unshift([from[0] + line[k].i * S, line[k].y, from[2] + line[k].j * S]);
        return straight(out, level, (X, Y, Z) => shut(X, Y, Z, Math.min(d0, 4)));
      }
      const now = Math.hypot(x - at[0], z - at[2]);
      for (const [u, v] of AROUND) {
        const i = c.i + u, j = c.j + v, X = from[0] + i * S, Z = from[2] + j * S;
        if (Math.abs(i) > 26 || Math.abs(j) > 26 || seen.has(key(i, j))) continue;
        seen.add(key(i, j));
        const y = stand(level, x, c.y, z, X, Z);
        if (y === null || shut(X, y, Z, now)) continue;
        line.push({ i, j, y, back: q, long: c.long + S * Math.hypot(u, v) });
      }
    }
    return null;
  }
  private walk(f: Frame, n: Note, p: Person, dt: number) {
    const l = p.leave!, own = chance(n.key + '>'), called = (n.pose ?? 'wait') !== l.base || flat(n.position, l.from) > 0.3;
    if (f.t < l.since && !l.stop && !l.gone) return;
    // The minute behind the corner does not run while somebody keeps them from getting there: they never turn back into the crowd because of him.
    if (l.stop) l.since += dt;
    // Back when the mission wants something else of them, or after a good minute.
    if (!l.home && (called || f.t - l.since > 60 + 40 * own)) l.home = true;
    const hurry = !l.home || called, want = (l.home ? (called ? 3 : 1.3) : 2.9 + own * 0.8), left = l.home ? l.gone : l.long - l.gone, man = left > 0.01 ? this.crosses(n.key, l, want, left) : null;
    if (man) l.stop = { id: man.id, at: [man.at[0], man.at[1] + 1, man.at[2]], t: f.t, armed: man.armed };
    else if (l.stop && (left <= 0.01 || f.t - l.stop.t > (l.stop.armed ? 0.4 + 0.5 * own : 0.15))) l.stop = null;
    // Legs need a moment to get going and to stop.
    l.pace = l.stop ? Math.max(0, l.pace - 9 * dt) : l.pace + clampTo(Math.min(want, 0.5 + left * 2.5) - l.pace, 5 * dt);
    const goes = left > 0.01;
    l.gone = goes ? Math.max(0, Math.min(l.long, l.gone + (l.home ? -1 : 1) * l.pace * dt)) : l.gone;
    const [at, way] = along(l.way, l.gone);
    if (l.stop?.armed) { this.eyes.set(n.key, { at: l.stop.at, back: false }); l.yaw += wrap(face(at, l.stop.at) - l.yaw) * (1 - Math.exp(-6 * dt)); }
    else if (goes) l.yaw += wrap((l.home ? way + Math.PI : way) - l.yaw) * (1 - Math.exp(-9 * dt));
    else if (!l.home) l.yaw += wrap(way + Math.PI - l.yaw) * (1 - Math.exp(-4 * dt));
    p.offset = [at[0] - n.position[0], at[2] - n.position[2]]; p.turned = wrap(l.yaw - n.yaw);
    if (l.home && !goes) { p.leave = null; this.set(n, p, at[1]); return; }
    // Rooted, with both hands half up. For one of their own they only wait.
    n.pose = l.stop ? (l.stop.armed ? 'frozen' : 'wait') : goes ? (hurry ? 'flee' : 'walk') : own < 0.5 ? 'cower' : 'huddle';
    this.set(n, p, at[1]);
  }
  /** Where everybody armed or on the way is and how fast they go, as long as somebody is on the way. */
  private watch(f: Frame, dt: number) {
    const was = this.men;
    this.men = new Map();
    let any = false;
    for (const p of this.people.values()) if (p.leave && p.seen === f.t) any = true;
    if (!any) return;
    const see = (id: string, x: number, y: number, z: number, near: number, armed = true) => {
      const o = was.get(id), v: [number, number] = o ? [...o.v] : [0, 0], k = 1 - Math.exp(-10 * dt);
      // Whoever is suddenly somewhere else has not run there.
      if (o && dt > 0) [x - o.at[0], z - o.at[2]].forEach((way, i) => (v[i] += (clampTo(way / dt, 9) - v[i]) * k));
      this.men.set(id, { id, at: [x, y, z], v, near, armed });
    }, a = f.s.soldiers;
    for (let i = 0; i < (a?.count ?? 0); i++) if (a.anim[i] !== DEAD) see('s' + (a.id?.[i] ?? i), a.x[i], a.y[i], a.z[i], 2);
    f.s.players.forEach((q, i) => see('p' + (q.id ?? i), q.position[0], q.position[1], q.position[2], 1));
    for (const [key, p] of this.people) if (p.leave && p.seen === f.t) see(key, p.was[0] + p.offset[0], p.was[1], p.was[2] + p.offset[1], 0.55, false);
  }
  /** Who would come too close within the next second and a bit if they went on. */
  private crosses(key: string, l: Leave, pace: number, left: number): Man | null {
    const [at, yaw] = along(l.way, l.gone), side = l.home ? 1 : -1, ahead = [Math.sin(yaw) * side, Math.cos(yaw) * side];
    for (const m of this.men.values()) {
      if (!m.armed) {
        // Two who go the same way: the one behind waits. Two who cross: always the same of them, so that they do not both stand there.
        const v = m.v[0] * ahead[0] + m.v[1] * ahead[1], fast = Math.hypot(...m.v);
        if (m.id === key || fast < 0.3 || (v > 0.5 * fast ? (m.at[0] - at[0]) * ahead[0] + (m.at[2] - at[2]) * ahead[1] <= 0 : m.id > key)) continue;
      }
      const now = flat(m.at, at);
      if (now > 16 || Math.abs(m.at[1] - at[1]) > 1.8) continue;
      // Where the mission has them, somebody may stand nearer: that is its own affair, and they come home all the same.
      const near = Math.min(m.near, l.home ? Math.max(0.8, flat(m.at, l.from) - 0.1) : 9), held = l.stop?.id === m.id;
      if (held && now < near * 0.8) return m;
      for (let t = 0.15; t < 1.3; t += 0.15) {
        const [to] = along(l.way, l.gone + (l.home ? -1 : 1) * Math.min(left, pace * t)), d = Math.hypot(m.at[0] + m.v[0] * t - to[0], m.at[2] + m.v[1] * t - to[2]);
        if (d < near + (held ? 0.3 : 0) && d < now - 0.05) return m;
      }
    }
    return null;
  }
  private set(n: Note, p: Person, y: number) { n.position = [n.position[0] + p.offset[0], y, n.position[2] + p.offset[1]]; n.yaw += p.turned; }

  /** Where somebody or something is by now, or will be after the step they are about to take. */
  private spot(o: Note): Vec3 {
    const p = o.model === 'actor' ? this.people.get(o.key) : undefined;
    if (!p) return o.position;
    if (p.leave) return p.leave.way[p.leave.home ? 0 : p.leave.way.length - 1];
    const s = p.fright?.step, by = s && (s[0] || s[1]) ? s : p.offset;
    return [o.position[0] + by[0], o.position[1], o.position[2] + by[1]];
  }
  private stands(s: Fright, t: number, own: number, base: Pose): Pose {
    // Startle already contains the duck and rise. Sending them to
    // cower afterwards made them drop a second time and stay down.
    if (s.how === 'duck') {
      if (t < startledFor(own)) return 'startle';
      return s.quick ? base : own < 0.7 ? 'frozen' : own < 0.88 ? 'mouth' : 'head';
    }
    if (s.how === 'back') return t < 2.6 || !s.quick ? (own < 0.6 ? 'mouth' : 'head') : base;
    if (s.how === 'hold') return own < 0.4 ? 'frozen' : own < 0.75 ? 'mouth' : 'head';
    return s.force > 0.3 || base === 'work' ? 'frozen' : base;
  }

  /** Is there a place to stand, with nobody and nothing on it, and the floor no higher or lower? */
  private free(f: Frame, n: Note, dx: number, dz: number, level?: Level, but?: Note) {
    const [x, y, z] = n.position, X = x + dx, Z = z + dz;
    // Without a level nobody knows about a wall or an edge.
    if (!level || level.blocked(X, y + 0.05, Z, 0.28, 1.6) || Math.abs(level.groundHeight(X, Z, y + 0.4) - level.groundHeight(x, z, y + 0.4)) > 0.12 || level.covered(x, y + 0.9, z, X, y + 0.9, Z)) return false;
    if (f.s.players.some((o) => Math.abs(o.position[1] - y) < 1.4 && Math.hypot(o.position[0] - X, o.position[2] - Z) < 0.8)) return false;
    return !f.notes.some((o) => { if (o === n || o === but || o.model === 'light' || Math.abs(o.position[1] - y) > 1.4 || Math.abs(o.position[0] - X) > 2) return false; const at = this.spot(o); return Math.hypot(at[0] - X, at[2] - Z) < 0.55; });
  }
  private room(f: Frame, n: Note, at: Vec3, level?: Level): [number, number] | null {
    const d = Math.max(0.01, flat(n.position, at)), x = (n.position[0] - at[0]) / d, z = (n.position[2] - at[2]) / d;
    for (const a of [0, 0.6, -0.6]) { const dx = 0.52 * (x * Math.cos(a) - z * Math.sin(a)), dz = 0.52 * (z * Math.cos(a) + x * Math.sin(a)); if (this.free(f, n, dx, dz, level)) return [dx, dz]; }
    return null;
  }
  /** Up from a seat: the feet are 0.42 m before the hips. Nobody gets up from a loose chair, it is in their way: whoever sits on one in the missions is sent
   * off by their own scene at the first shot, fishes, or is carried in it because she cannot walk. */
  private front(f: Frame, n: Note, level?: Level): [number, number] | null {
    const dx = -Math.sin(n.yaw) * 0.42, dz = -Math.cos(n.yaw) * 0.42;
    return this.free(f, n, dx, dz, level) ? [dx, dz] : null;
  }
}

function heard(e: SimEvent, f: Frame, level?: Level): News[] {
  // Fireworks are what people came for.
  if (e.type === 'explosion') return e.kind === 'firework' ? [] : [{ what: 'blast', at: e.position, weight: 1 }];
  if (e.type === 'soldierDeath') return [{ what: 'death', at: e.position, weight: 0.85 }];
  if (e.type === 'playerDowned') { const p = f.s.players.find((q) => q.id === e.player); return p ? [{ what: 'death', at: [...p.position], weight: 0.9 }] : []; }
  if (e.type === 'heave') return (e.what === 'hit' || e.what === 'break') && e.energy >= 0.3 ? [{ what: 'fall', at: e.position, weight: Math.min(1, 0.7 + e.energy * 0.3) }] : [];
  if (e.type !== 'collapse' || !level) return [];
  const base = level.panelBase(e.building), at: Vec3 = [0, Infinity, 0];
  let n = 0;
  if (base !== undefined) for (const id of e.panels) {
    const b = level.boxes[base + id]?.panel;
    if (!b || b.kind === 'window') continue;
    n++; at[0] += b.center[0]; at[1] = Math.min(at[1], b.center[1]); at[2] += b.center[2];
  }
  // Where it comes down, not where it hung.
  return n ? [{ what: 'fall', at: [at[0] / n, level.groundHeight(at[0] / n, at[2] / n, at[1]), at[2] / n], weight: 0.9 }] : [];
}

const n1 = (key: string, times: number) => key + '&' + times;
const clampTo = (v: number, most: number) => Math.max(-most, Math.min(most, v));
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** The height of the floor there if somebody can walk over from here, else null. */
function stand(level: Level, x: number, y: number, z: number, X: number, Z: number) {
  const Y = level.groundHeight(X, Z, y + 0.5);
  // Between two free squares there may still be the corner of a house.
  if (Math.hypot(X - x, Z - z) > 0.45 && level.blocked((x + X) / 2, Math.max(y, Y) + 0.36, (z + Z) / 2, 0.3, 1.3)) return null;
  return !Number.isFinite(Y) || Math.abs(Y - y) > 0.34 || level.blocked(X, Y + 0.36, Z, 0.3, 1.3) || level.covered(x, y + 0.9, z, X, Y + 0.9, Z) ? null : Y;
}
/** Metres from the line between two who fight. */
function beside(a: Vec3, b: Vec3, x: number, z: number) {
  const dx = b[0] - a[0], dz = b[2] - a[2], k = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(a[0] + dx * k - x, a[2] + dz * k - z);
}
/** Nobody walks in squares: corners that can be cut are cut. The points keep half a metre between them, so that the feet stay on the ground. */
function straight(way: Vec3[], level: Level, shut: (x: number, y: number, z: number) => boolean) {
  const out = [way[0]];
  for (let i = 0; i < way.length - 1; ) {
    let far = i + 1, best: Vec3[] = [way[i + 1]];
    for (let j = Math.min(way.length - 1, i + 10); j > i + 1; j--) {
      const n = Math.ceil(flat(way[i], way[j]) / 0.4), try_: Vec3[] = [];
      let at = way[i];
      for (let k = 1; k <= n; k++) {
        const x = way[i][0] + ((way[j][0] - way[i][0]) * k) / n, z = way[i][2] + ((way[j][2] - way[i][2]) * k) / n, y = stand(level, at[0], at[1], at[2], x, z);
        if (y === null || shut(x, y, z)) break;
        try_.push((at = [x, y, z]));
      }
      if (try_.length === n) { far = j; best = try_; break; }
    }
    out.push(...best); i = far;
  }
  return out;
}
/** The place so many metres along a way, and which way it goes there. */
function along(way: Vec3[], metres: number): [Vec3, number] {
  for (let i = 1; ; i++) {
    const a = way[i - 1], b = way[i], l = flat(a, b) || 1e-6;
    if (metres <= l || i === way.length - 1) { const k = Math.min(1, metres / l); return [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], face(a, b)]; }
    metres -= l;
  }
}
