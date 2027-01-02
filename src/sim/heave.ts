import type { Game } from './index.ts';
import { Button as B, type PlayerState, type Vec3 } from '../shared/types.ts';
import { HANG, hands, OFF, start as onLine, stepBack, type StuntKind } from '../shared/stunts.ts';
import { anim as A, counter, LIMIT } from './state.ts';
import { Course, toLocal, toWorld, type Piece } from '../shared/course.ts';
import { hurt, wound } from './combat.ts';
import { strike } from '../shared/movement.ts';
import { joltNow } from '../shared/footing.ts';
import { contact, contactPlayer, reel, slips } from './body.ts';
import { letGo } from './drag.ts';
import { gustTick } from './gust.ts';
import { LOOSE, RIDES } from './rest.ts';
import { fallsOn, fallsOnArmy, fallsOnCars } from './falls-on.ts';

// The host's side of moving ground: soldiers, people and things ride and slide on it, somebody gives somebody
// a hand, and whoever falls too far is dead. Players themselves move in shared/movement.ts.

/** Ticks between the order and the first movement, so that every machine knows before it happens. */
export const LEAD = 12;
/** Metres behind a lip at which whoever comes to help runs along it, past the end of what lies there. */
const AROUND = 2.4;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** How far a door stands open, 0 to 1. */
export function openPiece(g: Game, id: string, share: number) {
  const c = g.world.course!, i = c.piece(id), to = Math.round(share * 100) / 100, was = c.state.opens?.find(([n]) => n === i)?.[1] ?? 0, tells = !!g.land && swung(was) !== swung(to);
  c.state.opens = [...(c.state.opens ?? []).filter(([n]) => n !== i), [i, to]];
  // Not in every tick of a door somebody pushes at, or everybody near it would think again thirty times a second.
  if (!tells) return;
  g.world.revision++;
  markSwung(g, i);
}
/** The map looks at all the ground a leaf can stand on: where it was and where it is now. */
export function markSwung(g: Game, i: number) {
  const c = g.world.course!, { p: [x, , z] } = c.pose(i, g.s.time), r = c.span(i) + 0.5;
  g.world.stale.push([x - r, z - r, x + r, z + r]);
}
/** Shut, ajar, wide enough for a man, open. */
const swung = (share: number) => (share < 0.1 ? 0 : share < 0.45 ? 1 : share < 0.9 ? 2 : 3);
export function startPiece(g: Game, id: string, seconds = 0, then = false) {
  const c = g.world.course!, i = c.piece(id), at = g.s.time + Math.max(LEAD, Math.round(seconds * 30)), { starts, thens } = c.state;
  if (then && !c.def.pieces![i].then) throw new Error(id + ' has nothing to do then');
  // The second part of a piece that never began is its first.
  if (!starts[i]) starts[i] = at;
  if (then && !thens[i]) thens[i] = Math.max(at, starts[i]);
}
/**
 * It happened long ago: two minutes, and that may lie before the first tick of the game. Nothing of it is seen or heard any more, and what broke is gone.
 * Started like any other, a later act that begins by its name alone showed it once more, with everything it does to whoever stands there.
 */
export function pieceDone(g: Game, id: string) {
  const c = g.world.course!, i = c.piece(id), { state } = c;
  state.starts[i] = g.s.time - 120 * 30 || -1;
  if (c.def.pieces![i].cues?.some((cue) => cue.what === 'break') && !state.gone.includes(i)) state.gone.push(i);
  shifted(g, i);
}
/** The way is open where it stood, or closed where it lies. Whoever has planned a way through there thinks again. */
function shifted(g: Game, i: number) {
  g.world.revision++;
  if (g.world.land) markShifted(g, i);
}
/** When the map takes in a piece on its way: as it starts, and when it has arrived. In between it keeps what it saw last. */
function looks(c: Course, i: number): number[] {
  const { keys, then } = c.def.pieces![i], start = c.state.starts[i], second = c.state.thens[i], end = (from: number, all?: { t: number }[]) => from + Math.ceil((all?.length ? all[all.length - 1].t : 0) * 30);
  return start ? [start + 1, end(start, keys), ...(second ? [end(second, then?.keys)] : [])] : [];
}
/** The tick of its last look at a piece that is still on its way, and undefined for one that stands. A map built again after a checkpoint has to see it where
 * the map before did, and not where it hangs just now: the ship of 8 comes down for 3.6 seconds and rolls for a minute, and the soldiers went another way. */
export function lastLook(c: Course, i: number, now: number): number | undefined {
  const all = looks(c, i);
  return all.some((t) => t > now) && !c.state.gone.includes(i) ? all.filter((t) => t <= now).sort((a, b) => b - a)[0] : undefined;
}
/** Revisit both footprints, including when the map is rebuilt after loading a checkpoint. */
export function markShifted(g: Game, i: number, now = g.s.time) {
  const c = g.world.course!;
  for (const at of [c.state.starts[i], now]) {
    const [x, z, X, Z] = c.bounds(i, at);
    g.world.stale.push([x - 0.5, z - 0.5, X + 0.5, Z + 0.5]);
  }
}
/** The vehicle a piece has taken goes wherever the piece goes. */
function hold(g: Game, i: number) {
  const c = g.world.course!, def = c.def.pieces![i], v = g.s.vehicles.find((o) => o.tag === def.vehicle);
  if (!v || g.s.time < c.state.starts[i]) return;
  if (v.held === undefined) {
    c.state.held = [...c.state.held.filter((h) => h[0] !== i), [i, ...v.position, v.yaw]];
    v.held = i;
    v.speed = 0;
    const line = c.def.lines?.findIndex((l) => l.id === def.aboard) ?? -1;
    [...v.occupants].forEach((id, n) => {
      const p = g.s.players[g.playerIndex(id)];
      if (!p) return;
      p.vehicle = null;
      p.velocity = [0, 0, 0];
      p.stance = 'mantle';
      if (line >= 0) onLine(p, c, c.def.lines![line].kind as 'climb', line, 0.05 + n * 0.75, c.line(line).out);
    });
    v.occupants = [];
  }
  const { r, p } = c.pose(i, g.s.time), was = v.position;
  v.velocity = p.map((n, k) => (n - was[k]) * 30) as Vec3;
  v.position = [...p];
  v.rotation = attitude(r);
  const yaw = Math.atan2(r[6], r[8]), turn = Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw)), ahead = -(v.velocity[0] * r[6] + v.velocity[1] * r[7] + v.velocity[2] * r[8]);
  // Its wheels roll as far as it goes, and the front ones stand the way it turns. Without that it was a model on a string.
  if (Math.abs(ahead) < 60) {
    v.wheelSpin += ahead / 30 / 0.35;
    v.steer += (Math.max(-1, Math.min(1, Math.abs(ahead) > 1.5 ? (-turn * 30 * 3.3) / ahead / 0.55 : 0)) - v.steer) * 0.3;
  }
  v.yaw = yaw;
  if (c.state.gone.includes(i)) v.position[1] = -900;
}
/** A turned frame as a quaternion. */
function attitude(r: number[]): [number, number, number, number] {
  const [a, b, c, d, e, f, g, h, i] = r, q: [number, number, number, number] = [
    Math.sqrt(Math.max(0, 1 + a - e - i)) / 2 * Math.sign(f - h || 1), Math.sqrt(Math.max(0, 1 - a + e - i)) / 2 * Math.sign(g - c || 1), Math.sqrt(Math.max(0, 1 - a - e + i)) / 2 * Math.sign(b - d || 1), Math.sqrt(Math.max(0, 1 + a + e + i)) / 2,
  ];
  const l = Math.hypot(...q);
  return q.map((n) => n / l) as [number, number, number, number];
}
/** First thing in a tick. What a piece takes from its building leaves it now, for everybody at once. */
export function beginPieces(g: Game) {
  const c = g.world.course;
  if (!c) return;
  c.now = g.s.time;
  c.def.pieces?.forEach((def, i) => {
    const start = c.state.starts[i];
    if (start && !c.state.gone.includes(i) && looks(c, i).includes(g.s.time)) shifted(g, i);
    if (def.vehicle !== undefined && start) hold(g, i);
    if (!def.from || def.from.keepFloor || start !== g.s.time) return;
    g.world.take(i);
    const ids = new Set(c.taken[i]);
    // Something that was about to fall anyway falls with the piece.
    for (const fall of g.s.falls) if (fall.building === def.from.building) fall.panels = fall.panels.filter((p) => !ids.has(p));
    g.s.falls = g.s.falls.filter((f) => f.panels.length);
  });
}
/** A piece goes, with the same notice as a start gives. One without blocks, a truck that was taken, carries nobody and goes at once. */
export function removePiece(g: Game, id: string, seconds = 0) {
  const c = g.world.course!, i = c.piece(id), ticks = Math.round(seconds * 30);
  if (!c.state.gone.includes(i)) goes(g, i, g.s.time + (c.def.pieces![i].blocks.length ? Math.max(LEAD, ticks) : ticks));
}
function goes(g: Game, i: number, at: number) {
  const { state } = g.world.course!;
  if (state.ends?.some((e) => e[0] === i && e[1] <= at)) return;
  state.ends = [...(state.ends ?? []).filter((e) => e[0] !== i), [i, at]];
  if (at <= g.s.time) leaves(g);
}
/** Whatever has had its last tick. */
function leaves(g: Game) {
  const { state } = g.world.course!;
  for (const [i, at] of state.ends ?? [])
    if (at <= g.s.time && !state.gone.includes(i)) {
      state.gone.push(i);
      shifted(g, i);
    }
}
export function openCourse(g: Game, id: string, open: boolean) {
  const { state, def } = g.world.course!;
  if (![...(def.edges ?? []), ...(def.lines ?? [])].some((e) => e.id === id)) throw new Error('No such edge or line: ' + id);
  state.shut = state.shut.filter((s) => s !== id);
  if (!open) state.shut.push(id);
}
/** Carries off everybody, or those near a place. */
export function sweepOff(g: Game, id: string, near?: Vec3, radius = 8) {
  const c = g.world.course!, on = c.def.lines?.findIndex((l) => l.id === id) ?? -1;
  if (on < 0) throw new Error('No such line: ' + id);
  const { state } = c, now = g.s.time;
  state.sweeps = [...state.sweeps.filter((w) => w.at > now - 60), { on, at: now + LEAD, radius, ...(near && { near }) }];
}
/** Strikes whoever is there. Told ahead, so that everybody's own machine throws him in the same tick; with `now` in the next tick, for what has met him already and cannot wait. */
export function hurlAt(g: Game, what: Vec3 | string, near: Vec3 | undefined, { radius = 3, fades, stands, still, player, now: meets, lasts, in: wait = 0 }: { now?: true; radius?: number; fades?: true; stands?: true; still?: number; player?: number; lasts?: number; in?: number }) {
  const c = g.world.course ?? (g.world.course = new Course({})), now = g.s.time, at = now + (meets ? 1 : Math.max(LEAD, Math.round(wait * 30)));
  c.state.throws = [...(c.state.throws ?? []).filter((h) => (h.until ?? h.at) > now - 60), {
    at, radius: near ? radius : 1e6, ...(near && { near }), ...(fades && { fades }), ...(stands && { stands }), ...(stands && lasts && { reelTicks: Math.round(lasts * 30) }), ...(still && { still: Math.round(still * 30) }), ...(player !== undefined && { player }), ...(typeof what === 'string' ? { piece: c.piece(what), until: at + Math.round((lasts ?? 1) * 30) } : { push: [...what] as Vec3 }),
  }];
}
export function runs(g: Game, id: string, { do: does, in: wait = 0, lasts, speed = 1 }: { do: 'start' | 'stop'; in?: number; lasts?: number; speed?: number }) {
  const c = g.world.course, on = c?.def.streams?.findIndex((s) => s.id === id) ?? -1, now = g.s.time, at = now + Math.max(LEAD, Math.round(wait * 30));
  if (!c || on < 0) throw new Error('No such stream: ' + id);
  const all = (c.state.streams ?? []).filter((s) => !s[2] || s[2] > now - 60);
  c.state.streams = does === 'stop' ? all.map((s) => (s[0] === on ? [on, s[1], s[2] ? Math.min(s[2], at + 15) : at + 15, s[3]] : s)) : [...all.filter((s) => s[0] !== on), [on, at, lasts ? at + Math.round(lasts * 30) : 0, Math.round(speed * 100)]];
}
/** Both hands empty: nobody hangs from a wall with somebody across his shoulders. */
function free(g: Game, p: PlayerState) {
  if (p.carrying) g.runtime.act({ person: p.carrying, mode: 'drop' });
  letGo(g, p);
  delete p.arming;
}
/** After his own step. Tells everybody what has begun. */
export function stuntChanged(g: Game, p: PlayerState, before: StuntKind | undefined) {
  const now = p.stunt?.kind;
  if (now === before) return;
  if (now && now !== 'skid') free(g, p);
  if (now) g.events.push({ type: 'stunt', player: p.id, kind: now, position: [...p.position] });
}

function lip(g: Game, on: number, u: number, off = 0, depth = 0): Vec3 {
  const e = g.world.course!.edge(on);
  return [e.a[0] + e.tx * u + e.ox * off, e.a[1] + e.ty * u - depth, e.a[2] + e.tz * u + e.oz * off];
}
/** Where along the edge there is room to get up, as near as possible to where he hangs. Null: nowhere. */
function room(g: Game, on: number, u: number): number | null {
  const { length } = g.world.course!.edge(on), rim = Math.min(0.25, length / 2);
  for (let d = 0; d <= length; d += 0.25)
    for (const k of d ? [u + d, u - d] : [u])
      if (k >= rim && k <= length - rim && g.world.course!.free(on, k) && !g.world.blocked(...lip(g, on, k, -0.5, -0.02), 0.31, 1.29)) return k;
  return null;
}
/** Room behind somebody who holds a friend, in tenths of a metre: ground at about that height, and nothing in the way. */
function behind(g: Game, on: number, u: number): number {
  let free = 0;
  for (let n = 1; n <= 11; n++) {
    const at = lip(g, on, u, -0.35 - n / 10), y = g.world.groundHeight(at[0], at[2], at[1] + 0.45);
    if (Math.abs(y - at[1]) > 0.45 || g.world.blocked(at[0], y + 0.02, at[2], 0.31, 1.29)) break;
    free = n;
  }
  return free;
}
/** Somebody who hangs within reach of this player's hand, a friend or a person of the story. */
export function hanging(g: Game, p: PlayerState): { on: number; u: number; who: PlayerState | string } | null {
  const c = g.world.course;
  if (!c || !p.health || p.vehicle !== null || p.stunt || p.stance === 'air') return null;
  const reach = (on: number, u: number) => { const at = lip(g, on, u); return flat(at, p.position) < 1.9 && Math.abs(at[1] - p.position[1]) < 0.9; };
  for (const q of g.s.players) if (q !== p && q.stunt?.kind === 'hang' && q.stunt.t > 6 && reach(q.stunt.on, q.stunt.u)) return { on: q.stunt.on, u: q.stunt.u, who: q };
  for (const h of g.s.people) {
    if (!h.hang || h.grip !== undefined) continue;
    const on = c.def.edges!.findIndex((e) => e.id === h.hang), u = c.edge(on).length / 2;
    if (reach(on, u) && !g.s.players.some((q) => q.stunt?.kind === 'grip' && q.stunt.on === on)) return { on, u, who: h.id };
  }
  return null;
}
function handTick(g: Game) {
  const { s } = g, c = g.world.course!;
  s.players.forEach((p, i) => {
    const s0 = p.stunt;
    // Holding use beside somebody who hangs.
    if (!s0 && s.kit[i].frame.buttons & B.use) {
      const found = hanging(g, p);
      if (!found) return;
      const { on, u, who } = found, e = c.edge(on);
      p.stunt = { kind: 'grip', on, u, t: 0, n: 0, face: Math.atan2(-e.ox, -e.oz), ...(typeof who !== 'string' && { with: who.id }) };
      p.velocity = [0, 0, 0];
      if (typeof who !== 'string') who.stunt = { kind: 'held', on, u, t: 0, n: 0, face: Math.atan2(e.ox, e.oz), with: p.id };
      free(g, p);
      g.events.push({ type: 'stunt', player: p.id, kind: 'grip', position: [...p.position] });
      counter(s, 'hand/player');
      return;
    }
    if (!s0) return;
    const def = c.def.edges?.[s0.on];
    if (s0.kind === 'hang' && def?.hand && s0.t > 6) {
      const h = g.runtime.person(def.hand), goal = (def.clear ? c.freeNear(s0.on, s0.u) : room(g, s0.on, s0.u)) ?? s0.u, near = lip(g, s0.on, goal, -0.4), side = h ? Math.abs((h.position[0] - near[0]) * c.edge(s0.on).tx + (h.position[2] - near[2]) * c.edge(s0.on).tz) : 0;
      // Round whatever lies over the edge, not through it.
      const at = side > 0.8 ? lip(g, s0.on, goal, -AROUND) : near;
      if (!h || h.hang || h.mode === 'carry' || h.mode === 'drag' || h.health === 0 || Math.hypot(...h.position.map((v, n) => v - at[n])) > 25) return;
      delete s.errands[h.id];
      const d = Math.hypot(...h.position.map((v, n) => v - at[n]));
      // Where nobody could get up, a hand would hold him for ever.
      if (d <= 0.3 && (at !== near || room(g, s0.on, s0.u) === null)) return;
      if (d <= 0.3 && Math.abs(goal - s0.u) > 0.01) {
        // Whoever hangs under a desk goes along the edge, hand over hand, to where he is waited for. Where the place is shown he does that himself.
        if (!def.clear) p.stunt = { ...s0, u: s0.u + Math.max(-0.035, Math.min(0.035, goal - s0.u)) };
        return;
      }
      // He comes running, however he can.
      if (d > 0.3) h.position = h.position.map((v, n) => v + ((at[n] - v) / d) * Math.min(d, 0.27)) as Vec3;
      else {
        h.grip = p.id;
        p.stunt = { ...s0, kind: 'held', t: 0 };
        g.events.push({ type: 'stunt', player: p.id, kind: 'held', position: [...p.position] });
        g.runtime.act({ signal: 'hand/' + def.id });
        counter(s, 'hand/person');
      }
    } else if (s0.kind === 'held') {
      const q = s0.with === undefined ? undefined : s.players[g.playerIndex(s0.with)], h = s.people.find((v) => v.grip === p.id);
      if (q ? q.stunt?.kind !== 'grip' || q.stunt.with !== p.id : !h) p.stunt = { ...s0, kind: 'hang', t: 8, with: undefined };
      else if (s0.t >= 26) {
        const free = room(g, s0.on, s0.u), way = free === null ? 0 : free - s0.u;
        // A desk stands above him: hand in hand along the edge to where there is room. If there is none any more, he hangs by himself again.
        if (free === null) {
          p.stunt = { ...s0, kind: 'hang', t: 8, with: undefined };
          if (h) delete h.grip;
          if (q) delete q.stunt;
        } else if (Math.abs(way) < 0.01) {
          p.stunt = { ...s0, kind: 'lift', t: 0, n: hands.LIFT };
          if (q?.stunt) q.stunt = { ...q.stunt, t: 0, n: behind(g, s0.on, s0.u) };
        }
        else {
          const u = s0.u + Math.max(-0.035, Math.min(0.035, way));
          p.stunt = { ...s0, u };
          if (q?.stunt) q.stunt = { ...q.stunt, u };
        }
      }
      // On his way to his own place at an edge that all of them share: the other goes along.
      else if (q?.stunt && def?.apart && q.stunt.u !== s0.u) q.stunt = { ...q.stunt, u: s0.u };
    } else if (s0.kind === 'grip') {
      const q = s0.with === undefined ? undefined : s.players[g.playerIndex(s0.with)];
      if (s0.with !== undefined) {
        if (!q?.stunt || q.stunt.with !== p.id) delete p.stunt;
        return;
      }
      const h = s.people.find((v) => v.hang === def?.id);
      if (!h) delete p.stunt;
      else if (s0.t >= 40) {
        up(g, h, s0.on, s0.u);
        delete p.stunt;
      }
    }
  });
  for (const h of s.people) {
    if (h.grip !== undefined) {
      const p = s.players[g.playerIndex(h.grip)];
      if (p?.stunt?.kind !== 'held' && p?.stunt?.kind !== 'lift') {
        delete h.grip;
        // He makes room, if he could not step back.
        const e = p && c.def.edges && flat(h.position, p.position) < 0.6 ? nearestEdge(g, p.position) : null;
        if (e) h.position = [h.position[0] + e.tx * 1.5 - e.ox * 0.9, h.position[1], h.position[2] + e.tz * 1.5 - e.oz * 0.9];
      }
      else {
        const { kind, on, u, t } = p.stunt, back = kind === 'lift' ? stepBack(behind(g, on, u), t) : 0, at = lip(g, on, u, -0.4 - back), y = back ? g.world.groundHeight(at[0], at[2], at[1] + 0.45) : at[1];
        h.position = [at[0], Math.abs(y - at[1]) < 0.45 ? y : at[1], at[2]];
      }
    }
    if (h.hang) {
      const on = c.def.edges!.findIndex((e) => e.id === h.hang), u = c.edge(on).length / 2, key = 'hang/' + h.id;
      h.position = lip(g, on, u, OFF, HANG);
      s.counters[key] = (s.counters[key] ?? 0) + 1;
      // Nobody came. He is stronger than he looks.
      if (s.counters[key] > 900 && !s.players.some((p) => p.stunt?.kind === 'grip' && p.stunt.on === on)) up(g, h, on, u);
    }
  }
}
function nearestEdge(g: Game, at: Vec3) {
  const c = g.world.course!;
  let best = 3,
    found: ReturnType<typeof c.edge> | null = null;
  c.def.edges!.forEach((_, i) => {
    const e = c.edge(i),
      u = Math.max(0, Math.min(e.length, (at[0] - e.a[0]) * e.tx + (at[2] - e.a[2]) * e.tz)),
      d = Math.hypot(e.a[0] + e.tx * u - at[0], e.a[1] + e.ty * u - at[1], e.a[2] + e.tz * u - at[2]);
    if (d < best) [best, found] = [d, e];
  });
  return found as ReturnType<typeof c.edge> | null;
}
function up(g: Game, h: Game['s']['people'][number], on: number, u: number) {
  g.runtime.act({ signal: 'hand/' + h.hang });
  delete h.hang;
  delete g.s.counters['hang/' + h.id];
  h.position = lip(g, on, u, -0.7);
}

/** The piece that all of it hangs on: of the bed and the boards of a truck, the truck. */
function rootOf(pieces: readonly Piece[], i: number) {
  for (let n = 0; n < 8 && pieces[i]?.on; n++) {
    const next = pieces.findIndex((q) => q.id === pieces[i].on);
    if (next < 0) break;
    i = next;
  }
  return i;
}
/** Before the army thinks: whoever stands on a piece goes with it, and slides once it tips. */
export function heaveTick(g: Game) {
  const c = g.world.course;
  if (!c) return;
  const { s } = g, a = s.army, b = a.view, now = (c.now = s.time), pieces = c.def.pieces ?? [];
  handTick(g);
  if (c.def.pit !== undefined)
    for (const p of s.players)
      if (p.position[1] < c.def.pit && p.stance !== 'dead') {
        if (p.health > 0) hurt(g, p, 1000, [p.position[0], p.position[1] + 5, p.position[2]]);
        // Nobody can reach him there.
        p.stance = 'dead';
      }
  cues(g);
  // Whoever is dead and lay on a piece in the last tick may have to fall in this one. See rest.ts.
  for (let i = 0; i < b.count; i++) a.aboard[i] = a.hp[i] > 0 || a.aboard[i] < RIDES ? 0 : LOOSE;
  if (!pieces.length) return;
  gustTick(g);
  for (const p of s.players) {
    c.now = p.clock ?? now;
    const on = c.under(p.position, c.now), root = on < 0 ? -1 : rootOf(pieces, on);
    fallsOn(g, p, c, (i) => root >= 0 && rootOf(pieces, i) === root, on);
    c.now = now;
  }
  fallsOnArmy(g, c, (i) => rootOf(pieces, i));
  fallsOnCars(g, c);
  if (now % 4 === 0)
    for (const p of s.players) {
      if (p.health <= 0 || p.vehicle !== null || (p.stunt && p.stunt.kind !== 'skid')) continue;
      // His place belongs to the tick of his last step, which on a bad line is a few before this one or after it. So does the ground around him.
      c.now = p.clock ?? now;
      if (c.overlap(...p.position, 0.31, 1.29) > 0.12 && c.moving(c.found) && !pieces[c.found]?.gentle) {
        // What belongs to the thing he stands on goes where he goes, and crushes nobody: the boards of a truck lean on him in a bend, that is all.
        const by = rootOf(pieces, c.found), on = c.under(p.position, c.now);
        if (on < 0 || rootOf(pieces, on) !== by) hurt(g, p, 30, [...p.position]);
      }
      c.now = now;
    }
  const spot: Vec3 = [0, 0, 0];
  let on = -1;
  const slidesAt = 0.3;
  /** Moves a point with its piece. The share of footing lost there, or -1 if it stands on none. */
  const ride = (at: Vec3, standing = false) => {
    const i = (on = c.under(at, now - 1));
    if (i < 0) return -1;
    if (!c.age(i)) return 0;
    c.carry(i, at);
    if (c.top(at[0], at[2], at[1] + 0.4) === -Infinity) return 0;
    const [nx, ny, nz] = c.normal, slip = Math.max(0, Math.min(1, (Math.hypot(nx, nz) - 0.2) / 0.22));
    if (slip) {
      // Being carried with the deck and sliding across it are separate.
      // Keep the carry, but don't slide a standing man through its side
      // boards while the tower waits at an angle for the crew.
      const x = at[0] + nx * ny * slip * 0.42, z = at[2] + nz * ny * slip * 0.42;
      const floor = c.top(x, z, at[1] + 0.4), y = floor > at[1] - 0.6 ? floor : at[1];
      if (standing && slip < slidesAt && c.overlap(x, y, z, 0.28, 1.66) > 0.03) return 0;
      at[0] = x;
      at[1] = y;
      at[2] = z;
    }
    return slip;
  };
  for (let i = 0; i < b.count; i++) {
    if (b.engine[i]) continue;
    if (!(a.hp[i] > 0)) {
      fallen(g, i, spot, ride);
      continue;
    }
    spot[0] = b.x[i];
    spot[1] = b.y[i];
    spot[2] = b.z[i];
    const slip = ride(spot, true);
    if (slip < 0) {
      if (c.def.pit !== undefined && b.y[i] < c.def.pit) wound(g, i, 1e4, [0, -4, 0], 'fall');
      continue;
    }
    // One in three finds something to hold on to, as long as it is not too steep. Some have a pillar to cling to.
    const holds = clings(c, on, spot, now) ?? (b.look[i] % 3 === 0 && slip < 0.95);
    // One goes after another, between 15 and 18 degrees, not all at a command.
    const slides = slip >= slidesAt + (b.look[i] % 11) * 0.02;
    if (holds && slides) {
      spot[0] = b.x[i];
      spot[1] = b.y[i];
      spot[2] = b.z[i];
      c.carry(on, spot);
    }
    a.aboard[i] = on + 1;
    // Whoever runs for his life goes on with his step, unless the floor itself takes him along.
    if (slides || b.pose[i] !== 7 || a.herd[i]) a.coast[i] = 0;
    b.x[i] = keptX[i] = spot[0];
    b.y[i] = spot[1];
    b.z[i] = keptZ[i] = spot[2];
    if (!slides) {
      if (!clings(c, on, spot, now)) sways(g, i, on, spot);
      continue;
    }
    if (holds) {
      // He has a hand free all the same. See clinging() in slabs.ts.
      a.cling[i] = 4;
      continue;
    }
    if (!a.stun[i]) counter(s, 'heave/slid');
    slips(g, i, [c.normal[0] * c.normal[1] * slip * 12.6, 0, c.normal[2] * c.normal[1] * slip * 12.6]);
    a.stun[i] = Math.max(a.stun[i], 8);
    a.wind[i] = 0;
    // Without his pose his group no longer moves him, and as long as he is passive nothing else does. Whoever is passive without one stays so: his author wants it.
    if (b.pose[i] && !a.boss[i]) a.passive[i] = 0;
    b.pose[i] = 0;
    b.anim[i] = A.knockdown;
  }
  for (const p of s.players) swaying(g, p);
  for (const h of s.people) if (!h.hang && h.grip === undefined && h.mode !== 'carry' && h.mode !== 'drag') ride(h.position);
  for (const thing of [...s.pickups, ...s.tanks]) {
    if ('on' in thing && thing.on !== undefined) continue;
    spot[0] = thing.position[0];
    spot[1] = thing.position[1];
    spot[2] = thing.position[2];
    if (ride(spot) >= 0) thing.position = [...spot];
  }
  loose(g);
}
/** The way down on the ground asked about last, and the push of a man who has to catch himself on it. Null: it is as good as level. From 6 degrees on, long before he slides. */
function downhill(c: Course): Vec3 | null {
  const [x, , z] = c.normal, d = Math.hypot(x, z), speed = 0.3 + 2.6 * d;
  if (d < 0.1) return null;
  return [(x / d) * speed, 0, (z / d) * speed];
}
/** A jolt throws them the other way. On a slope they sway before they slide, one now and one then. */
function sways(g: Game, i: number, on: number, at: Vec3) {
  const c = g.world.course!, a = g.s.army, b = a.view, now = g.s.time, jolt = joltNow(c, on, at, now);
  // Once it lies still they have got used to it.
  if (!jolt && (!c.moving(on, now) || a.stun[i] || a.wind[i] || (now + b.look[i] * 7) % (32 + (b.look[i] % 19)))) return;
  if (!jolt) c.top(at[0], at[2], at[1] + 0.4);
  const way = jolt ? ([-jolt[0], 0, -jolt[2]] as Vec3) : downhill(c);
  if (!way) return;
  const [x, , z] = way, speed = Math.hypot(x, z), k = Math.min(1, 3 / speed), push: Vec3 = [x * k, 0, z * k];
  // Whoever sits, climbs or is no ordinary man keeps his place. It is only seen.
  const free = !b.pose[i] && !a.boss[i] && !a.climb[i] && !a.special[i] && !a.thrown[i];
  if (free) {
    const far = 0.35 + reel(speed * k, 8), stays = g.world.groundHeight(at[0] + (x / speed) * far, at[2] + (z / speed) * far, at[1] + 0.41) < at[1] - 0.6;
    a.stun[i] = Math.max(a.stun[i], 8);
    a.wind[i] = 0;
    // Nobody is swayed over the brink.
    a.vx[i] = stays ? 0 : push[0];
    a.vz[i] = stays ? 0 : push[2];
  }
  contact(g, i, { what: 'stagger', cause: 'floor', push, ticks: free ? Math.min(31, a.stun[i]) : 0, metres: free ? reel(Math.hypot(a.vx[i], a.vz[i]), a.stun[i]) : 0 });
  counter(g.s, 'heave/sways');
}
/** Players keep their feet and their aim. Only their bodies are told. */
function swaying(g: Game, p: PlayerState) {
  if (p.health <= 0 || p.vehicle !== null || p.stunt || p.floored || p.stance === 'air') return;
  const c = g.world.course!, now = p.clock ?? g.s.time, on = c.under(p.position, now);
  if (on < 0 || !c.age(on, now)) return;
  const jolt = joltNow(c, on, p.position, now), way = !jolt && (now + p.id * 11) % 38 === 0 && c.moving(on, now) ? downhill(c) : null;
  if (jolt) contactPlayer(g, p, { what: 'shove', part: 'torso', cause: 'floor', push: [-jolt[0], 0, -jolt[2]] });
  // From about 24 degrees on he slides, and that is another matter.
  else if (way && Math.hypot(way[0], way[2]) < 1.35) contactPlayer(g, p, { what: 'shove', part: 'legL', cause: 'floor', push: way });
}
/** The dead lie on it and slide with it. When it is gone they fall: rest.ts. */
function fallen(g: Game, i: number, spot: Vec3, ride: (at: Vec3) => number) {
  const a = g.s.army,
    b = a.view;
  if (b.y[i] < -800) return;
  spot[0] = b.x[i];
  spot[1] = b.y[i];
  spot[2] = b.z[i];
  if (ride(spot) < 0) return;
  a.aboard[i] = RIDES;
  a.vy[i] = 0;
  b.x[i] = spot[0];
  b.y[i] = spot[1];
  b.z[i] = spot[2];
}
/** Is there a place to cling to here? True as long as the grip lasts, false once it is gone. */
function clings(c: Course, i: number, at: Vec3, now: number) {
  const { cling } = c.def.pieces![i];
  if (!cling) return undefined;
  const [x, , z] = toLocal(c.pose(i, now), at),
    place = cling.find((p) => Math.hypot(p.at[0] - x, p.at[2] - z) < 1.1);
  return place && c.age(i, now) < place.until;
}
const keptX = new Float32Array(LIMIT),
  keptZ = new Float32Array(LIMIT);
/** After the army has moved: nobody walks off a slab in the air. He stands at its edge and fights from there. */
export function stayAboard(g: Game) {
  const c = g.world.course;
  if (!c) return;
  const a = g.s.army,
    b = a.view;
  for (let i = 0; i < b.count; i++) {
    if (!a.aboard[i] || a.stun[i] || a.thrown[i] || !(a.hp[i] > 0) || (b.x[i] === keptX[i] && b.z[i] === keptZ[i])) continue;
    // In the middle of a running step what counts is where it ends: over a gap one steps.
    const left = b.pose[i] === 7 && !a.herd[i] ? a.coast[i] : 0,
      y = b.y[i] + a.glideY[i] * left;
    if (g.world.groundHeight(b.x[i] + a.glideX[i] * left, b.z[i] + a.glideZ[i] * left, y + 0.41) > y - 1.2) continue;
    b.x[i] = keptX[i];
    b.z[i] = keptZ[i];
    b.y[i] = Math.max(b.y[i], c.top(keptX[i], keptZ[i], b.y[i] + 0.8));
    a.vy[i] = 0;
  }
}
/** What the pieces do to eyes, ears and knees at this tick. */
function cues(g: Game) {
  const c = g.world.course!,
    { s } = g,
    a = s.army,
    b = a.view;
  c.def.pieces?.forEach((def, i) => {
    const start = c.state.starts[i],
      second = c.state.thens[i];
    if (!start || c.state.gone.includes(i)) return;
    // Whatever the first part had still in store is off once the second begins.
    for (const cue of [...(second && s.time >= second ? [] : (def.cues ?? [])), ...(second ? (def.then?.cues ?? []) : [])]) {
      const late = !!def.then?.cues?.includes(cue), at = (late ? second : start) + Math.round(cue.t * 30);
      // Who stands on it hears of it before it breaks. Unless it goes over to something else first.
      if (cue.what === 'break' && s.time >= at - LEAD && s.time <= at && (late || !second || second > at)) goes(g, i, at);
      if (s.time !== at) continue;
      const position = toWorld(c.pose(i), cue.at ?? [0, 0, 0]),
        energy = cue.energy ?? 0.5;
      g.events.push({ type: 'heave', piece: def.id, what: cue.what, position, energy, seed: g.random(), ...(cue.dust !== undefined && { dust: cue.dust }) });
      s.noise = Math.max(s.noise, 120 * energy);
      if (cue.what === 'creak' || energy < 0.3) continue;
      // It goes through everybody's knees.
      for (let k = 0; k < b.count; k++)
        if (a.hp[k] > 0 && a.aboard[k] === i + 1 && !b.engine[k]) {
          a.wind[k] = 0;
          a.stun[k] = Math.max(a.stun[k], 8 + (b.look[k] % 9));
        }
    }
  });
  leaves(g);
}
/** A desk on its way down takes the legs from under people. */
function loose(g: Game) {
  const c = g.world.course!, { s } = g, a = s.army, b = a.view;
  c.def.pieces!.forEach((def, i) => {
    if (!def.loose?.length || !c.age(i)) return;
    const pose = c.pose(i), { r, p: o } = pose;
    c.loose(i).forEach((l, k) => {
      const speed = Math.hypot(l.vx, l.vz);
      if (l.off || speed < 1.5) return;
      const [x, y, z] = l.at, { half } = def.loose![k], size = Math.max(half[0], half[2]) + 0.3;
      const at: Vec3 = [r[0] * x + r[3] * y + r[6] * z + o[0], r[1] * x + r[4] * y + r[7] * z + o[1], r[2] * x + r[5] * y + r[8] * z + o[2]];
      const push: Vec3 = [r[0] * l.vx + r[6] * l.vz, 1.5, r[2] * l.vx + r[8] * l.vz];
      for (const p of s.players) {
        const key = `struck/${p.id}/${i}/${k}`;
        if (p.health <= 0 || (p.stunt && p.stunt.kind !== 'skid') || flat(p.position, at) > size || Math.abs(p.position[1] - at[1]) > 1 || s.counters[key]) continue;
        // Each thing hits a man once.
        s.counters[key] = 1;
        hurt(g, p, Math.min(14, 3 + speed * 1.5), at);
        strike(p, push[0], push[2], 2);
        g.events.push({ type: 'impact', position: at, normal: [0, 1, 0], surface: 'wood', energy: 40, seed: g.random() });
      }
      for (let n = 0; n < b.count; n++)
        if (a.hp[n] > 0 && Math.hypot(b.x[n] - at[0], b.z[n] - at[2]) < size && Math.abs(b.y[n] - at[1]) < 1 && a.stun[n] < 5) {
          a.stun[n] = 20;
          b.anim[n] = A.knockdown;
          wound(g, n, speed * 4, push, 'crush');
        }
    });
  });
}
