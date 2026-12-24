import type { Snapshot, SimEvent, Vec3 } from '../shared/types.ts';
// First the simulation as the game loads it. Its files import each other, and starting in the middle fails.
import '../sim/index.ts';
import { enterAct } from '../sim/acts.ts';
import { regionOf, within } from '../sim/population.ts';
import { toWorld } from '../shared/course.ts';
import type { Game, Mission } from '../sim/index.ts';

/**
 * The only file in the lab that knows how missions are built. Everything else reads Snapshot fields.
 * When the mission engine changes from checkpoints to acts, change it here.
 */
export interface Act { id: string; title: string; index: number }

/** Every place a person can start from. Old missions: each objective. New ones: each act. */
export function acts(mission: Mission): Act[] {
  if (mission.acts?.length) return mission.acts.map((a, index) => ({ id: a.id, title: a.goal ?? a.id[0].toUpperCase() + a.id.slice(1), index }));
  return mission.objectives.map((o, index) => ({ id: o.id, title: o.id, index }));
}

/** Which act is running now. */
export const actOf = (s: Snapshot): string => s.objective?.id ?? '';

export function goalOf(s: Snapshot): { id: string; target: Vec3 | null } | null {
  return s.objective && { id: s.objective.id, target: s.objective.target };
}

export const isComplete = (events: readonly SimEvent[]) => events.some((e) => e.type === 'mission' && e.phase === 'complete');
export const isRestore = (events: readonly SimEvent[]) => events.some((e) => e.type === 'mission' && e.phase === 'restore');

// A skipped act leaves its walls, doors and vehicles behind, but not its fights, speeches or flashes.
const LASTING = ['heroSets', 'weaponsLowered', 'throttle', 'moveProp', 'ladder', 'person', 'flood', 'setProp', 'vehicle', 'weather', 'collapse', 'reward', 'director'];

/** Begins an act on a fresh game, with the players at its way in. Call before the first tick. */
export function startAt(g: Game, id: string): void {
  const { mission, s, runtime } = g, index = acts(mission).find((a) => a.id === id)?.index ?? 0;
  if (index <= 0) return;
  // What the opening said and showed belongs to the opening. Its film must not play over a later act.
  g.events.length = 0;
  if (mission.acts?.length) {
    const list = mission.acts, where = (i: number): Vec3 | null => { const { beacon } = list[i], at = typeof beacon === 'function' ? beacon(runtime) : beacon; return at ? g.point(at) : null; };
    s.openingHold = false;
    stand(g, where(index - 1) ?? mission.start);
    enterAct(g, index);
    // The goal of the act before can be the goal of this one too. Whoever starts there would be done at once, so start further back.
    const from = [...list.slice(0, index - 1).map((_, i) => where(i)).reverse(), mission.start, ...list[index].region.map((name) => mission.areas[name].center)];
    for (const at of from) { if (!list[index].done(runtime)) break; if (at) stand(g, at); }
    return;
  }
  for (const o of mission.objectives.slice(0, index)) {
    for (const list of [o.start, o.phases?.flatMap((p) => p.finish ?? []), o.finish])
      runtime.run(list?.filter((a) => LASTING.some((key) => key in a)));
  }
  s.openingHold = false;
  const here = entrance(mission, index);
  if (here) stand(g, here);
  runtime.begin(index);
  s.checkpoint = true;
}

/** Everybody on free ground around a point. The point itself may be a truck. */
function stand(g: Game, [x, y, z]: Vec3) {
  const free: Vec3[] = [];
  for (let n = 0; n < 400 && free.length < g.s.players.length; n++) {
    const r = Math.sqrt(n) * 0.45, at: Vec3 = [x + Math.cos(n * 2.4) * r, y, z + Math.sin(n * 2.4) * r];
    at[1] = g.world.groundHeight(at[0], at[2], y + 0.6);
    if (Math.abs(at[1] - y) < 1.6 && !g.world.blocked(at[0], at[1], at[2], 0.36, 1.75) && free.every((f) => Math.hypot(f[0] - at[0], f[2] - at[2]) > 1)) free.push(at);
  }
  g.s.players.forEach((_, i) => place(g, i, free[i] ?? [x, y, z]));
}

/** Where the act before this one ended, which is where a player would come from. */
function entrance(mission: Mission, index: number): Vec3 | null {
  for (let i = index - 1; i >= 0; i--) {
    const { area } = mission.objectives[i];
    if (area && mission.areas[area]) return mission.areas[area].center;
  }
  return null;
}

/** Puts a player on their feet at a point, on whatever floor is there. */
export function place(g: Game, i: number, at: Vec3, yaw?: number): void {
  const p = g.s.players[i];
  if (!p) return;
  p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]];
  if (!Number.isFinite(p.position[1])) p.position[1] = at[1];
  p.velocity = [0, 0, 0];
  if (yaw !== undefined) p.yaw = yaw;
}

export interface Zone { name: string; at: Vec3; radius: number; points?: readonly (readonly [number, number])[]; now: boolean }
export interface Inside {
  act: string;
  zones: Zone[];
  triggers: { name: string; done: boolean }[];
  director: { enabled: boolean; intensity: number | null; next: number; waves: number };
  /** Pairs of points: where each nearby soldier stands and where he is heading. */
  paths: number[];
  remaining: number;
}

/** What the overlays show. Reads the engine, never changes it. */
export function inside(g: Game): Inside {
  const { mission, s } = g, o = mission.objectives[s.step], a = s.army, b = a.view, paths: number[] = [];
  const me = s.players[0]?.position ?? mission.start;
  for (let i = 0; i < b.count && paths.length < 1200; i++) {
    if (!(a.hp[i] > 0) || b.pose[i] || (b.x[i] - me[0]) ** 2 + (b.z[i] - me[2]) ** 2 > 3600) continue;
    paths.push(b.x[i], b.y[i], b.z[i], b.x[i] + a.vx[i] * 1.5, b.y[i], b.z[i] + a.vz[i] * 1.5);
  }
  const d = s.director, act = mission.acts?.[s.step];
  return {
    act: act?.id ?? o?.id ?? '',
    zones: Object.entries(mission.areas).map(([name, z]) => ({ name, at: z.center, radius: z.radius, points: z.points, now: act ? act.region.includes(name) : name === o?.area })),
    triggers: act ? (act.beats ?? []).map((b) => ({ name: b.id, done: !!s.acts.beats[`${act.id}/${b.id}`] })) : (o?.triggers ?? []).map((t, i) => ({ name: Object.entries(t).filter(([key]) => key !== 'actions').map(([key, v]) => `${key} ${String(v)}`).join(', '), done: !!s.fired[i] })),
    director: { enabled: d.enabled && (!!mission.director || !!act), intensity: act ? g.runtime.intensity : null, next: Math.max(0, (d.next - s.time) / 30), waves: d.waves },
    paths, remaining: g.runtime.remaining(),
  };
}

/** True where waiting is meant: a quiet act, or an opening that waits for the first step. */
export const isQuiet = (g: Game): boolean => g.s.openingHold || !g.s.objective || !!g.mission.acts?.[g.s.step]?.quiet;

/** Rule 4. The later act whose ground this player stands on although an earlier one is still running, or null. */
export function trespass(g: Game, at: Vec3): string | null {
  const { acts: list } = g.mission, { step } = g.s;
  if (!list?.length || !list[step] || within(regionOf(g, step), at)) return null;
  for (let j = list.length - 1; j > step; j--) if (within(regionOf(g, j), at)) return list[j].id;
  return null;
}
/** Places that belong to later acts, for someone who does not wait to be sent there. */
export function placesAhead(g: Game): { act: string; at: Vec3; radius: number; inside(p: Vec3): boolean }[] {
  const { mission } = g;
  if (mission.acts?.length) {
    const first = regionOf(g, 0);
    return mission.acts.slice(1).flatMap((a, i) => {
      const region = regionOf(g, i + 1), area = region.find((r) => !within(first, r.center));
      return area ? [{ act: a.id, at: area.center, radius: area.radius, inside: (p: Vec3) => within(region, p) }] : [];
    });
  }
  return mission.objectives.slice(1).flatMap((o) => {
    const area = o.area ? mission.areas[o.area] : undefined;
    return area ? [{ act: o.id, at: area.center, radius: area.radius, inside: (p: Vec3) => within([area], p) }] : [];
  });
}
export const hasActs = (mission: Mission) => !!mission.acts?.length;

/** The thing that matters in a big moment, as a box: its middle, half its size, and how it is turned (column-major, like a Pose). */
export interface Matter { step: string; middle: Vec3; half: Vec3; r: number[]; /** Only a place to look at, without a size of its own. */ point?: boolean }
type Course = NonNullable<Game['world']['course']>;
function boxOf(course: Course, i: number, tick: number, step: string): Matter {
  const low: Vec3 = [Infinity, Infinity, Infinity], high: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const b of course.def.pieces![i].blocks) {
    const c = Math.abs(Math.cos(b.yaw ?? 0)), s = Math.abs(Math.sin(b.yaw ?? 0)), size: Vec3 = [b.half[0] * c + b.half[2] * s, b.half[1] + Math.abs(Math.sin(b.pitch ?? 0)) * b.half[2], b.half[0] * s + b.half[2] * c];
    for (let k = 0; k < 3; k++) { low[k] = Math.min(low[k], b.at[k] - size[k]); high[k] = Math.max(high[k], b.at[k] + size[k]); }
  }
  return { step, middle: toWorld(course.poseAt(i, tick), low.map((v, k) => (v + high[k]) / 2) as Vec3), half: low.map((v, k) => (high[k] - v) / 2) as Vec3, r: course.poseAt(i, tick).r };
}
/** Where the camera is gently drawn, exactly as core/game.ts works it out. */
export function guideOf(g: Game): { at: Vec3; pull: number; wider: number; back: number } | null {
  const course = g.world.course, gaze = course?.state.gaze;
  return gaze ? { at: gaze.on ? toWorld(course!.poseAt(course!.piece(gaze.on), g.s.time), gaze.at) : gaze.at, pull: gaze.pull ?? 0.5, wider: gaze.wider ?? 0, back: gaze.back ?? 0 } : null;
}
/**
 * docs/SETPIECES.md, "The test". What the author points at with { gaze } is what matters: the whole piece, or a place.
 * As long as nobody points at anything it is every piece that moves, from its first movement to a second after its last.
 */
export function mattersNow(g: Game): Matter[] {
  const course = g.world.course, tick = g.s.time, gaze = course?.state.gaze;
  if (!course) return [];
  if (gaze) {
    const i = gaze.on === undefined ? -1 : course.piece(gaze.on), name = `${gaze.on ?? 'place'} ${gaze.at.map(Math.round).join()}`;
    return i >= 0 && !course.state.gone.includes(i) ? [boxOf(course, i, tick, name)] : [{ step: name, middle: guideOf(g)!.at, half: [2, 2, 2], r: [1, 0, 0, 0, 1, 0, 0, 0, 1], point: true }];
  }
  return (course.def.pieces ?? []).flatMap((piece, i) => {
    const start = course.state.starts[i], age = (tick - start) / 30;
    return !start || age < 0 || age > (piece.keys.at(-1)?.t ?? 0) + 1 || course.state.gone.includes(i) ? [] : [boxOf(course, i, tick, piece.id)];
  });
}
/** Has this mission a big moment that can be watched? */
export const hasMoment = (mission: Mission): boolean => !!mission.course?.pieces?.some((p) => p.keys.length > 0);
