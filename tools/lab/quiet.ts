import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { tossArc } from '../../src/shared/toss.ts';
import { Button as B, type InputFrame, type PlayerState, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';
import { alarm, goalOf, stirs } from '../../src/lab/adapter.ts';
import { Body, flat, seeker, type Bot } from './players.ts';
import { route } from './route.ts';

// Somebody who wants to get through unheard, by what can be seen on the screen: where the men stand, which way they look,
// and what lies about. Walks, never runs. Ducks near anybody. Looks round a corner before going on. Keeps out of the ground in front of a
// man, or waits until he looks elsewhere, or throws something to his other side. Behind a man who is in the way: the knife. Shoots only when attacked.

const DEATH = ANIMS.indexOf('death'), DOWN = ANIMS.indexOf('knockdown'), FLEE = ANIMS.indexOf('flee'), BOSS = UNITS.indexOf('boss'), HARMLESS = UNITS.indexOf('surgeon');
const DUCK = 14, /** Metres in front of a man that belong to him, and the cosine of half the angle. */ FRONT = 10, HALF = 0.5;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), bearing = (from: Vec3, to: Vec3) => Math.atan2(from[0] - to[0], from[2] - to[2]);

interface Man { /** In sight, and not only heard through the wall: a pen, a cough, a boot. */ seen: boolean; j: number; id: number; at: Vec3; yaw: number; d: number; awake: boolean; boss: boolean; /** An apron and empty hands: nobody to be afraid of. */ mild: boolean }
/** What he did, for the report. */
export interface Quiet { waits: number; throws: number; knives: number; freezes: number; dares: number; climbs: number }
/** Things a careful person does before going on, in missions where somebody would know. By prop id. */
const ERRANDS: Record<string, string[]> = { '12-quiet-floor': ['cable', 'rope'] };
/** Props with a sign on them that says it will be loud. */
const LOUD = new Set(['breakIn']);

/** How it went: when it became loud, where, and what he was doing at that moment. */
export interface Hush { loud: { at: number; act: string; why: string; place: Vec3; doing: string }[]; seconds: number; finished: boolean; did: Quiet }
/** Listens to one quiet game. Loud is the alarm of the mission, or, where there is none, a man who is up and within 30 m. */
export class Ears {
  readonly out: Hush['loud'] = [];
  private up = false;
  private first = true;
  after(s: Snapshot, events: readonly SimEvent[], act: string, alarms: boolean) {
    const p = s.players[0], v = s.soldiers, add = (why: string) => this.out.push({ at: s.tick / 30, act, why, place: [...p.position], doing: `${p.stance === 'crouch' ? 'ducked' : p.stance}, ${Math.hypot(p.velocity[0], p.velocity[2]).toFixed(1)} m/s` });
    if (alarms) { const why = alarm(events); if (why) add(why); return; }
    if (s.tick % 5) return;
    let who = -1;
    for (let j = 0; j < v.count && who < 0; j++) if (!v.pose?.[j] && v.anim[j] !== DEATH && v.anim[j] !== DOWN && v.anim[j] !== FLEE && !v.engine?.[j] && Math.abs(v.y[j] - p.position[1]) < 8 && Math.hypot(v.x[j] - p.position[0], v.z[j] - p.position[2]) < 30) who = j;
    // Those who were up from the beginning have not been woken by him.
    if (who >= 0 && !this.up && !this.first) add(`a ${UNITS[v.unit[who]]} is up`);
    this.up = who >= 0; this.first = false;
  }
}

export function quiet(g: Game, seed: number): Bot & { readonly did: Quiet; hear(events: readonly SimEvent[]): void } {
  const { world } = g, body = new Body(g.world, seed), did: Quiet = { waits: 0, throws: 0, knives: 0, freezes: 0, dares: 0, climbs: 0 };
  // One in three goes straight for the goal. The others do first what a thorough person does.
  const errands = seed % 3 === 1 ? [] : (ERRANDS[g.mission.id] ?? []).slice(0, seed % 3 === 2 ? 1 : 2), tried = new Map<string, number>();
  let points: Vec3[] = [], at = 0, planned = -999, goal = '', wait = 0, still = 0, look = 0, looked = '', blocked = 0, toss: { yaw: number; pitch: number; from: number } | null = null, stuck = { at: [0, 0, 0] as Vec3, since: 0 }, last = 0, dare = 0, hurt = -999, health = 100, low = 0, lessons = 0, loud = -999, whole = false, half = 0;
  // Once somebody is after him there is nothing left to be quiet for.
  const fighter = seeker(g, seed);

  const facing = (m: Man, p: Vec3) => { const x = p[0] - m.at[0], z = p[2] - m.at[2]; return (-x * Math.sin(m.yaw) - z * Math.cos(m.yaw)) / Math.max(0.1, Math.hypot(x, z)); };
  const open = (m: Man, x: number, y: number, z: number) => !world.covered(m.at[0], m.at[1] + 1.5, m.at[2], x, y + 1.1, z);
  /** Everybody on this storey whom he could know about: in sight, or so near that one hears them breathe. */
  const men = (s: Snapshot, p: Vec3): Man[] => {
    const v = s.soldiers, out: Man[] = [];
    for (let j = 0; j < v.count; j++) {
      if (v.anim[j] === DEATH || v.anim[j] === DOWN || v.anim[j] === FLEE || v.engine?.[j] || v.pose?.[j] === 7 || Math.abs(v.y[j] - p[1]) > 3.4) continue;
      const d = Math.hypot(v.x[j] - p[0], v.z[j] - p[2]);
      const seen = d < 28 && body.sees(p, v.x[j], v.y[j] + 1.5, v.z[j]);
      if (seen || d < DUCK) out.push({ seen, j, id: v.id[j], at: [v.x[j], v.y[j], v.z[j]], yaw: v.yaw[j], d, awake: !v.pose?.[j], boss: v.unit[j] === BOSS, mild: v.unit[j] === HARMLESS });
    }
    return out.sort((a, b) => a.d - b.d);
  };
  /** Half a step from a drop. Whoever creeps along there falls sooner or later. */
  const edges = new Map<string, boolean>(), edge = (x: number, y: number, z: number) => {
    const key = `${Math.round(x * 2)},${Math.round(z * 2)},${Math.round(y * 2)}`, old = edges.get(key);
    if (old !== undefined) return old;
    let is = false;
    for (let k = 0; k < 8 && !is; k++) { const X = x + Math.cos(k * 0.785) * 0.42, Z = z + Math.sin(k * 0.785) * 0.42; is = world.groundHeight(X, Z, y + 0.6) < y - 1.2 && !world.blocked(X, y + 0.1, Z, 0.1, 0.8); }
    edges.set(key, is);
    return is;
  };
  /** A way that nobody looks at. `near`: how much of the ground in front of a man is left to him. */
  const way = (p: Vec3, to: Vec3, list: Man[], front: number, bold = 0) => {
    const known = new Map<string, boolean>(), seen = (x: number, z: number, y: number, rise: number) => {
      // Over a railing or down from a wall: never without a noise.
      if (rise < -1.2 || (bold < 2 && Math.abs(rise) > 0.66) || (!bold && edge(x, y, z))) return true;
      const key = `${Math.round(x * 2)},${Math.round(z * 2)},${Math.round(y)}`, old = known.get(key);
      if (old !== undefined) return old;
      let is = false;
      // Where he stands already he may stand. Nobody can plan out of a place that is forbidden.
      if (Math.hypot(x - p[0], z - p[2]) > 1.2) for (const m of list) {
        if (m.awake || Math.abs(m.at[1] - y) > 2.2) continue;
        const d = Math.hypot(x - m.at[0], z - m.at[2]);
        if (d < (m.boss ? 3.4 : 1.5) || (!m.boss && !m.mild && d < front && facing(m, [x, y, z]) > HALF && open(m, x, y, z))) { is = true; break; }
      }
      known.set(key, is);
      return is;
    };
    return route(world, p, to, 1, 25_000, 1.6, false, seen);
  };
  /** Would it hit somebody on its way? What is thrown meets a man within 0.42 m. Nobody who throws past a man cuts it that fine. */
  const meets = (arc: Float32Array, n: number, list: Man[]) => {
    for (let k = 3; k < n * 3; k += 3) for (const m of list) {
      const x = arc[k - 3], z = arc[k - 1], dx = arc[k] - x, dz = arc[k + 2] - z, u = Math.max(0, Math.min(1, ((m.at[0] - x) * dx + (m.at[2] - z) * dz) / Math.max(1e-6, dx * dx + dz * dz)));
      const y = arc[k - 2] + (arc[k + 1] - arc[k - 2]) * u - m.at[1];
      if (Math.hypot(x + dx * u - m.at[0], z + dz * u - m.at[2]) < 0.8 && y > -0.2 && y < 2.2) return true;
    }
    return false;
  };
  /** Something to throw, so that it lands beyond him, away from the way one wants to go, and past everybody. */
  const aim = (p: PlayerState, m: Man, to: Vec3, list: Man[]): { yaw: number; pitch: number } | null => {
    const good: { score: number; land: Vec3; yaw: number; pitch: number }[] = [];
    const out = new Float32Array(90), base = bearing(p.position, m.at);
    for (let a = -8; a <= 8; a++) for (const pitch of [-0.35, -0.12, 0.1, 0.35]) {
      const yaw = base + a * 0.14, n = tossArc({ ...p, yaw, pitch }, out, (x, y, z) => world.blocked(x, y, z, 0.06, 0.12) || y <= world.groundHeight(x, z, y + 0.2));
      // What hits the man wakes him.
      let through = false; for (let k = 0; k < n * 3; k += 3) if (Math.hypot(out[k] - m.at[0], out[k + 2] - m.at[2]) < 0.9 && out[k + 1] < m.at[1] + 2.2) through = true;
      if (through) continue;
      const land: Vec3 = [out[n * 3 - 3], out[n * 3 - 2], out[n * 3 - 1]], far = flat(land, m.at), me = flat(land, p.position);
      if (Math.abs(land[1] - m.at[1]) > 3 || far > 12.5 || far < 3 || me < 6 || meets(out, n, list)) continue;
      // Best when he has to turn right round, and when he does not walk across the way.
      const turn = 1 - Math.cos(wrap(bearing(m.at, land) - bearing(m.at, p.position))), score = turn * 4 + Math.min(8, flat(land, to)) * 0.4 + (far > 6 ? 1 : 0);
      if (score > 4) good.push({ score, land, yaw, pitch });
    }
    good.sort((a, b) => b.score - a.score);
    // He goes there and looks at the pieces. If he then looks along the way, nothing is won, so rather a corner from which he does not.
    const others = list.filter((o) => o !== m), tried = new Set<string>();
    for (const c of good) {
      const key = `${Math.round(c.land[0])},${Math.round(c.land[2])}`;
      if (tried.has(key)) continue;
      if (tried.size >= 8) break;
      tried.add(key);
      const d = flat(c.land, m.at), k = Math.max(0, d - 1.1) / d, stands: Man = { ...m, at: [m.at[0] + (c.land[0] - m.at[0]) * k, m.at[1], m.at[2] + (c.land[2] - m.at[2]) * k], yaw: bearing(m.at, c.land) };
      if (way(p.position, to, [stands, ...others], FRONT).reached) return c;
    }
    return good[0] ?? null;
  };

  return {
    did,
    /** A sound one would hear: somebody stops, somebody gets up. */
    hear(events) {
      // His own bottle he expects. Anything else means him: he stops, and from then on he goes low, longer each time.
      if (!stirs(events) || last < wait || toss) return;
      if (last > low - 200) lessons++;
      still = Math.max(still, last + 165); low = last + 900 * Math.min(4, lessons); planned = -999;
    },
    play(s, i): InputFrame {
      const p = s.players[i], t = s.tick, f = body.blank(s, i), me = p.position;
      if (t < last) { planned = wait = still = look = low = loud = -999; toss = null; }
      last = t;
      if (!p.health) { f.buttons = B.use; return f; }
      if (p.health < health - 1) hurt = t;
      health = p.health;
      const list = men(s, me), near = list[0], asleep = list.filter((m) => !m.awake), awake = list.filter((m) => m.awake);
      const duck = () => { f.buttons |= B.crouch; };
      if (t < low || (asleep.length && asleep[0].d < DUCK)) duck();

      // ---- Found out ----
      if (awake.length && (t - hurt < 240 || awake[0].d < 9)) {
        loud = t;
      }
      if (t - loud < 150) { toss = null; points = []; planned = -999; still = wait = 0; return fighter.play(s, i); }
      // ---- Throwing: back with the arm, and let go ----
      if (toss) {
        f.yaw = toss.yaw; f.pitch = toss.pitch;
        if (t - toss.from < 14) f.buttons |= B.throwItem;
        else if (t - toss.from > 16) { toss = null; wait = t + 75; planned = -999; }
        return f;
      }
      // ---- Somebody turns to him, or the blind one is close ----
      const eyes = asleep.find((m) => !m.boss && !m.mild && m.d < 9 && facing(m, me) > 0.6 && open(m, ...me)), blind = asleep.find((m) => m.boss && m.d < 4.2);
      if (blind) { duck(); if (t > still) did.freezes++; still = t + 20; return f; }
      if (eyes && t > look) { if (t > still) did.freezes++; still = Math.max(still, t + 30); look = t + 240; }
      if (t < still) {
        duck();
        // Frozen, unless he stands in the open: then one step back out of the picture.
        if (eyes && eyes.d < 9) { const back = cover(me, eyes); if (back) { body.walk(f, s, i, bearing(me, back)); f.buttons &= ~B.sprint; duck(); } }
        return f;
      }

      // ---- Where to ----
      const now = goalOf(s), errand = errands.find((id) => (tried.get(id) ?? 0) < 900 && s.props?.some((q) => q.id === id && q.active && Math.abs(q.position[1] - me[1]) < 2.6 && flat(q.position, me) < 45)), prop = errand ? s.props!.find((q) => q.id === errand)! : null;
      if (errand) tried.set(errand, (tried.get(errand) ?? 0) + 1);
      let to: Vec3 | null = prop ? [prop.position[0], world.groundHeight(prop.position[0], prop.position[2], prop.position[1] + 0.4), prop.position[2]] : now?.target ?? null;
      // Something to throw, close by and on a quiet way, while the hand is empty.
      const find = p.holding ? undefined : (s.pickups ?? []).filter((q) => (q.reward === 'bottle' || q.reward === 'brick') && Math.abs(q.position[1] - me[1]) < 2 && flat(q.position, me) < 16 && (tried.get(q.position.join()) ?? 0) < 600).sort((a, b) => flat(a.position, me) - flat(b.position, me))[0];
      if (find) { to = find.position; tried.set(find.position.join(), (tried.get(find.position.join()) ?? 0) + 1); if (flat(find.position, me) < 1.8 && p.use === 'take') { f.buttons |= body.tap(s, i, 8); return f; } }
      if (!to) return f;
      const key = to.map((v) => Math.round(v / 2)).join();
      if (key !== goal) { goal = key; planned = -999; blocked = 0; dare = 0; }

      // ---- There: work whatever offers itself ----
      if (flat(me, to) < 2.4 && Math.abs(me[1] - to[1]) < 1.9) {
        if (prop && p.use === 'work') { f.yaw = bearing(me, to); f.buttons |= t % 200 < 180 ? B.use : 0; return f; }
        const loud = s.props?.some((q) => LOUD.has(q.id) && q.active && flat(q.position, me) < 2.6);
        if (p.use && p.use !== 'drive' && !loud) f.buttons |= p.use === 'work' ? (t % 200 < 180 ? B.use : 0) : body.tap(s, i, 10);
        if (flat(me, to) < 0.9) return f;
      }
      if (t < wait) { duck(); return f; }

      // ---- Behind somebody who stands in the way: once, from the back ----
      const back = asleep.find((m) => !m.boss && !m.mild && m.d < 5 && facing(m, me) < -0.35 && points.slice(at, at + 12).some((q) => flat(q, m.at) < 2) && !asleep.some((o) => o !== m && flat(o.at, m.at) < 9 && facing(o, m.at) > 0.3));
      if (back && blocked > 0) {
        body.walk(f, s, i, bearing(me, back.at)); f.buttons &= ~B.sprint; f.buttons |= B.crouch;
        if (back.d < 1.7) { f.moveY = 0; f.pitch = -0.1; if (t % 20 < 2) { f.buttons |= B.melee; did.knives += t % 20 ? 0 : 1; } }
        return f;
      }

      // ---- The way ----
      const moved = list.some((m) => !m.awake && !m.mild && points.slice(at, at + 16).some((q) => flat(q, m.at) < (m.boss ? 3.2 : FRONT) && (m.boss || (facing(m, q) > HALF && open(m, ...q)))));
      // Whoever has found a whole way keeps to it, or he would change his mind between two ways for ever.
      if (t - planned > (moved ? 20 : whole ? 900 : 90) || t - stuck.since > 120 || at >= points.length || !points.length) {
        let found = way(me, to, asleep, FRONT);
        // On his knees he is seen half as far. That is a risk, and only for somebody who has waited.
        if (!found.reached && dare > 0) { const low = way(me, to, asleep, 5.2); if (low.reached) { found = low; if (dare === 1) { did.dares++; dare = 2; } } }
        // Along the edge if there is no other way, and over something only if there is none at all.
        for (const bold of [1, 2]) if (!found.reached && (found.exhausted || dare > 0)) { const over = way(me, to, asleep, FRONT, bold); if (over.reached) { found = over; if (bold > 1) did.climbs++; } }
        planned = t; whole = found.reached; stuck.since = t;
        if (whole) half = t;
        if (found.reached) { points = found.points; at = 1; if (dare !== 2) blocked = 0; }
        else {
          points = found.points; at = 1;
          // As far as nobody looks, and there he waits. Then he makes somebody look elsewhere.
          if (found.points.length < 5 || t - half > 300) {
            blocked++;
            const m = asleep.filter((o) => !o.boss && !o.mild).sort((a, b) => flat(a.at, to!) + a.d - flat(b.at, to!) - b.d)[0], arm = blocked >= 2 && p.holding && m && m.d < 26 ? aim(p, m, to, list) : null;
            if (arm) { toss = { yaw: arm.yaw, pitch: arm.pitch, from: t }; did.throws++; blocked = 0; return f; }
            did.waits++; wait = t + 60 + body.rnd() * 60;
            if (blocked > 4) dare = Math.max(dare, 1);
            // Nobody waits for ever. After most of a minute he goes, low, and hopes.
            if (blocked > 9) { const any = route(world, me, to, 1, 25_000); points = any.points; planned = t + 240; blocked = 5; did.dares++; wait = 0; }
          }
        }
      }
      // On a narrow stair every step of the plan counts.
      while (at < points.length && flat(me, points[at]) < (edge(...points[at]) ? 0.24 : 0.45) && Math.abs(me[1] - points[at][1]) < 1.6) at++;
      const next = points[Math.min(at, points.length - 1)];
      if (!next) return f;
      // ---- A corner: stop and look ----
      const ahead = points[Math.min(at + 7, points.length - 1)], turnAt = points[Math.min(at + 2, points.length - 1)], corner = ahead && !body.sees(me, ahead[0], ahead[1] + 1.4, ahead[2]), place = `${Math.round(turnAt[0] / 4)},${Math.round(turnAt[1] / 4)},${Math.round(turnAt[2] / 4)}`;
      if (corner && place !== looked) { looked = place; wait = t + 30 + body.rnd() * 30; f.yaw = bearing(me, ahead); return f; }

      if (flat(me, stuck.at) > 0.7 || t < stuck.since) stuck = { at: [...me], since: t };
      body.walk(f, s, i, bearing(me, next));
      f.buttons &= ~B.sprint;
      if (t < low || (asleep.length && near && near.d < DUCK)) f.buttons |= B.crouch;
      // Up a ledge one has to jump, and that is only a ledge if the legs do not get up it. A stair is none. Everywhere else a jump is a noise.
      if (next[1] > me[1] + 0.45 && t - stuck.since > 20 && t % 10 < 2) { f.buttons |= B.jump; f.buttons &= ~B.crouch; } else if (t - stuck.since < 90) f.buttons &= ~B.jump;
      return f;
    },
  };

  /** A place within three steps that this man does not see. */
  function cover(p: Vec3, m: Man): Vec3 | null {
    for (const r of [0.8, 1.4, 2.2]) for (let k = 0; k < 12; k++) {
      const a = k * 0.524, q: Vec3 = [p[0] + Math.cos(a) * r, 0, p[2] + Math.sin(a) * r];
      q[1] = world.groundHeight(q[0], q[2], p[1] + 0.5);
      if (Math.abs(q[1] - p[1]) < 0.5 && !world.blocked(q[0], q[1], q[2], 0.34, 1.3) && !open(m, ...q)) return q;
    }
    return null;
  }
}
