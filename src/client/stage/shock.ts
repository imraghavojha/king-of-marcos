// What people do when somebody dies next to them, something blows up or something heavy comes down.
//
// Runs over the finished notes of a mission, so it holds for every mission and no script has to think of it. Each person starts after 0.3 to 0.9 seconds, in
// a time of their own that follows from their name: the same on every screen, no luck in it. Eyes and head go there, the body turns, and then, by how near and how
// often: down and up again, a step back with a hand before the mouth, both hands on the head, up from the chair. Afterwards they are not as they were: they
// go on looking there or crouch, and only after a while are they back at what they did. The third time says less than the first.
//
// Whoever is asleep, ill, held or holding somebody moves the eyes only. A scene that needs its people still sets `f.nerve = 'eyes'` (or 'still', then nothing
// at all) for as long as it lasts, or `nerve` on a single person. It is asked anew in every picture, so nobody can forget to take it back.
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import { chance, type Pose } from './folk/mind.ts';
import { isPerson } from './folk/roles.ts';
import { clamp, face, type Frame, type Note } from './score.ts';

/** What is asked of the level (src/sim/world.ts). */
export interface Level {
  covered(x: number, y: number, z: number, X: number, Y: number, Z: number): boolean;
  blocked(x: number, y: number, z: number, r: number, h: number): boolean;
  groundHeight(x: number, z: number, maxY?: number): number;
  panelBase(building: number): number | undefined;
  boxes: ArrayLike<{ panel: { center: readonly number[]; kind: string } } | undefined>;
}
/** Metres: how far it reaches. */
const REACH = { blast: 24, death: 13, fall: 16 } as const;
type What = keyof typeof REACH;
interface News { what: What; at: Vec3; weight: number }

type Kind = 'stands' | 'sits' | 'low' | 'walks' | 'shields' | 'eyes' | 'done';
const kinds = (k: Kind, ...p: Pose[]) => p.map((q) => [q, k] as const);
const KIND = new Map<Pose, Kind>([
  ...kinds('stands', 'wait', 'stand', 'cold', 'mouth', 'head', 'film', 'call', 'talk', 'point', 'beckon', 'wave', 'help', 'cough', 'breathless', 'bang', 'listen', 'shawl', 'bag', 'work', 'read', 'hark', 'lines', 'urge', 'pull'),
  ...kinds('sits', 'sit', 'sitShake', 'sitHold', 'write', 'wrap', 'eat'),
  ...kinds('low', 'kerb', 'floor', 'huddle'),
  ...kinds('walks', 'walk', 'run', 'pace', 'glance'),
  ...kinds('shields', 'child'),
  // Both hands are somebody else's, or the body does not obey.
  ...kinds('eyes', 'hug', 'hugged', 'comfort', 'support', 'tend', 'clutch', 'lie', 'shake', 'despair', 'vest', 'start', 'push', 'bread', 'case', 'limp', 'carry'),
]);
/** They want something from somebody: that comes back soon. */
const SIGNS = new Set<Pose>(['wave', 'help', 'beckon', 'point', 'urge', 'talk', 'call', 'bang', 'pull']);

type How = 'duck' | 'back' | 'hold' | 'rise' | 'turn';
interface Fright { at: Vec3; t: number; late: number; force: number; how: How; kind: Kind; pose: Pose; until: number; n: number; /** Which way there is a step, in metres. */ step: [number, number]; quick: boolean }
interface Person { fright: Fright | null; times: number; last: number; was: Vec3; seen: number; speed: number; offset: [number, number]; turned: number }

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (t: number) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export class Shock {
  /** Where whoever is frightened looks, and whether they are walking backwards just now. */
  readonly eyes = new Map<string, { at: Vec3; back: boolean }>();
  private readonly people = new Map<string, Person>();
  private news: SimEvent[] = [];
  private time = -1;
  reset() { this.people.clear(); this.eyes.clear(); this.news = []; this.time = -1; }
  events(events: readonly SimEvent[]) {
    for (const e of events) if (e.type === 'explosion' || e.type === 'soldierDeath' || e.type === 'playerDowned' || e.type === 'heave' || e.type === 'collapse') this.news.push(e);
  }

  /** After the script and before anything is drawn. */
  apply(f: Frame, level?: Level) {
    if (f.t < this.time - 0.5) { const { news } = this; this.reset(); this.news = news; }
    const dt = this.time < 0 ? 0 : Math.max(0, f.t - this.time), news = this.news.flatMap((e) => heard(e, f, level));
    this.time = f.t; this.news = []; this.eyes.clear();
    const hurt = new Set((f.s.people ?? []).filter((p) => p.kind === 'wounded').map((p) => 'person:' + p.id));
    for (const n of f.notes) {
      if (n.model !== 'actor' || !n.role || !isPerson(n.role) || n.carrier !== undefined || (n.fall ?? 0) > 0 || Math.abs(n.pitch ?? 0) + Math.abs(n.roll ?? 0) > 0.35) continue;
      let p = this.people.get(n.key);
      if (!p) this.people.set(n.key, (p = { fright: null, times: 0, last: -99, was: [...n.position], seen: f.t, speed: 0, offset: [0, 0], turned: 0 }));
      const way = flat(p.was, n.position);
      // Not there for a while, or put somewhere else: somebody new.
      if (f.t - p.seen > 1 || way > 3) { p.fright = null; p.offset = [0, 0]; p.turned = p.speed = 0; }
      else if (dt > 0) p.speed += (way / dt - p.speed) * (1 - Math.exp(-6 * dt));
      p.was = [...n.position]; p.seen = f.t;
      const nerve = n.nerve ?? f.nerve;
      if (nerve === 'still') { p.fright = null; continue; }
      for (const x of news) this.strike(f, n, p, x, level);
      this.act(f, n, p, nerve === 'eyes' || hurt.has(n.key), dt);
    }
    if (this.people.size > 400) for (const [key, p] of this.people) if (f.t - p.seen > 60) this.people.delete(key);
  }

  private strike(f: Frame, n: Note, p: Person, { what, at, weight }: News, level?: Level) {
    const d = flat(n.position, at), reach = REACH[what];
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
    p.times = times + 1; p.last = f.t;
    // Turning shows nothing on somebody who looks there already.
    const faces = Math.abs(wrap(face(n.position, at) - n.yaw - p.turned)) < 0.6;
    const step = kind === 'stands' && p.speed < 0.3 ? room(f, n, at, level) : null, up = kind === 'sits' && n.pose === 'sit' && p.speed < 0.05 ? front(f, n, level) : null;
    const how: How = kind === 'sits' ? (up && force > 0.45 && force < 0.95 && own > 0.62 ? 'rise' : force > 0.5 && own < 0.72 ? 'duck' : own * 2 % 1 < 0.6 ? 'hold' : 'back')
      : force > 0.75 || (force > 0.5 && own < 0.4) ? 'duck' : force > 0.3 && step && own < 0.8 ? 'back' : own > 0.5 || faces ? 'hold' : 'turn';
    p.fright = {
      at: [...at], t: f.t, late: 0.3 + (how === 'duck' && kind === 'stands' ? 0.25 : 0.6) * other, force, how, kind, pose: n.pose ?? 'wait', n: times, quick: signs,
      until: signs ? 2.4 + own : 5 + 9 * Math.min(1, force) + 5 * other, step: (how === 'rise' ? up : how === 'back' ? step : null) ?? [0, 0],
    };
  }

  private act(f: Frame, n: Note, p: Person, eyes: boolean, dt: number) {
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
        if (awake && !over) this.eyes.set(n.key, { at: s.at, back: s.how === 'back' && t > 0.1 && t < 0.6 });
        if (!eyes && now !== 'eyes' && now !== 'done' && !n.leftHand && !n.rightHand) {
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
      p.offset[i] += gap * (1 - Math.exp(-(step[0] || step[1] ? 6 : 1.6) * dt));
      if (Math.abs(p.offset[i]) < 0.004 && !step[i]) p.offset[i] = 0;
    }
    if (p.offset[0] || p.offset[1]) n.position = [n.position[0] + p.offset[0], n.position[1], n.position[2] + p.offset[1]];
  }
  private stands(s: Fright, t: number, own: number, base: Pose): Pose {
    // Down and up again is one movement of 1.1 seconds, see `startle` in folk/mind.ts. It has its own small delay, so ours is shorter there.
    if (s.how === 'duck') return t < 1.9 ? 'startle' : s.quick ? base : s.force > 0.7 && own < 0.45 ? 'cower' : own < 0.7 ? 'frozen' : own < 0.88 ? 'mouth' : 'head';
    if (s.how === 'back') return t < 2.6 || !s.quick ? (own < 0.6 ? 'mouth' : 'head') : base;
    if (s.how === 'hold') return own < 0.4 ? 'frozen' : own < 0.75 ? 'mouth' : 'head';
    return s.force > 0.3 || base === 'work' ? 'frozen' : base;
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

/** Is there a place to stand, with nobody and nothing on it, and the floor no higher or lower? */
function free(f: Frame, n: Note, dx: number, dz: number, level?: Level) {
  const [x, y, z] = n.position, X = x + dx, Z = z + dz;
  // Without a level nobody knows about a wall or an edge.
  if (!level || level.blocked(X, y + 0.05, Z, 0.28, 1.6) || Math.abs(level.groundHeight(X, Z, y + 0.4) - level.groundHeight(x, z, y + 0.4)) > 0.12 || level.covered(x, y + 0.9, z, X, y + 0.9, Z)) return false;
  if (f.s.players.some((o) => Math.abs(o.position[1] - y) < 1.4 && Math.hypot(o.position[0] - X, o.position[2] - Z) < 0.8)) return false;
  return !f.notes.some((o) => o !== n && o.model !== 'light' && Math.abs(o.position[1] - y) < 1.4 && Math.hypot(o.position[0] - X, o.position[2] - Z) < 0.55);
}
function room(f: Frame, n: Note, at: Vec3, level?: Level): [number, number] | null {
  const d = Math.max(0.01, flat(n.position, at)), x = (n.position[0] - at[0]) / d, z = (n.position[2] - at[2]) / d;
  for (const a of [0, 0.6, -0.6]) { const dx = 0.52 * (x * Math.cos(a) - z * Math.sin(a)), dz = 0.52 * (z * Math.cos(a) + x * Math.sin(a)); if (free(f, n, dx, dz, level)) return [dx, dz]; }
  return null;
}
/** Up from a seat: the feet are 0.42 m before the hips. */
function front(f: Frame, n: Note, level?: Level): [number, number] | null {
  const dx = -Math.sin(n.yaw) * 0.42, dz = -Math.cos(n.yaw) * 0.42;
  return free(f, n, dx, dz, level) ? [dx, dz] : null;
}
