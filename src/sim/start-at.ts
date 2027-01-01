import type { Vec3 } from '../shared/types.ts';
import { standingRoom } from './standing-room.ts';
import { exit } from './vehicles.ts';
import { continuations } from './continuations.ts';
import { enterAct } from './acts.ts';
import type { Checkpoint, Game } from './index.ts';
import type { Mission } from './mission.ts';

// A skipped act leaves its walls, doors and vehicles behind, but not its fights, speeches or flashes.
const LASTING = ['heroSets', 'weaponsLowered', 'throttle', 'moveProp', 'ladder', 'person', 'flood', 'setProp', 'vehicle', 'weather', 'collapse', 'reward', 'director'];

/** Begins an act on a fresh game, with the players at its way in. Call before the first tick. */
export function startAt(g: Game, id: string): void {
  const { mission, s, runtime } = g, index = (mission.acts?.length ? mission.acts : mission.objectives).findIndex((a) => a.id === id);
  if (index <= 0) return;
  // What the opening said and showed belongs to the opening. Its film must not play over a later act.
  g.events.length = 0;
  if (mission.acts?.length) {
    const list = mission.acts, act = list[index], previous = list[index - 1];
    s.openingHold = false;
    // The constructor already ran the opening's arrival. Carry forward the
    // lasting parts of later arrivals before applying each act's final state.
    // A callback can ask both the step and the objective which act it is in.
    for (let i = 0; i < index; i++) {
      const skipped = list[i];
      if (i) {
        s.step = i;
        s.objective = { id: skipped.id, act: i, goal: skipped.goal, target: null, progress: 0, startTick: s.time };
        runtime.run(skipped.arrive?.filter(a => LASTING.some(key => key in a)));
      }
      // A required scene may put the player's first weapon in the room.
      // Leave its pickups in place without replaying the action or dialogue.
      if (skipped.big && !skipped.big.pass) for (const step of skipped.big.steps)
        if (!step.onlyDrawn) runtime.run(step.actions?.filter(a => 'reward' in a));
      runtime.run(skipped.settle);
    }
    // A moving goal may depend on a person, vehicle or prop just settled.
    // An explicit entry needs no consultation of any old goal.
    const at = act.resumeAt ?? (typeof previous.beacon === 'function' ? previous.beacon(runtime) : previous.beacon);
    stand(g, at ? g.point(at) : mission.start);
    // Preserve physical changes (e.g. walls), but no past film or decision
    // is a new event on this timeline. The target arrives exactly once.
    for (let i = g.events.length - 1; i >= 0; i--)
      if (g.events[i].type === 'mission' || g.events[i].type === 'line') g.events.splice(i, 1);
    enterAct(g, index, true);
    // Settling skipped acts can change floors or put a vehicle on the
    // entrance. Check again in the world the players will actually see.
    const places: Vec3[] = [];
    for (const p of s.players) {
      if (p.vehicle !== null || p.stunt) continue;
      const safe = standingRoom(g, p.position, places);
      if (safe) p.position = safe;
      places.push(p.position);
    }
    // The goal of the act before can be the goal of this one too. Whoever starts there would be done at once, so start further back.
    const from = list.slice(0, index - 1).reverse().flatMap(a =>
      a.beacon && typeof a.beacon !== 'function' ? [g.point(a.beacon)] : []);
    for (const at of [...from, mission.start, ...act.region.map(name => mission.areas[name].center)]) {
      if (!act.done(runtime)) break;
      stand(g, at);
    }
    const target = s.objective?.target;
    if (target) for (const p of s.players) {
      const dx = p.position[0]-target[0], dz = p.position[2]-target[2];
      if (Math.hypot(dx,dz) > 3 && p.vehicle === null && !p.stunt) p.yaw = Math.atan2(dx,dz);
    }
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
function stand(g: Game, at: Vec3) {
  const free: Vec3[] = [];
  for (const p of g.s.players) {
    const near = standingRoom(g, at, free, 9);
    const fallback = near ? -1 : g.land?.near(at, 24) ?? -1;
    const point = near ?? (fallback >= 0 ? standingRoom(g, g.land.point(fallback), free) : undefined);
    if (!point) continue;
    if (p.vehicle !== null) exit(g, p);
    delete p.deck;
    p.position = point;
    p.velocity = [0,0,0];
    free.push(point);
  }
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

/** The act a checkpoint was saved in. Its name outlives a new version of the game, the rest of a checkpoint does not. */
export const actOf = (mission: Mission, step: number): string | undefined => (mission.acts ?? mission.objectives)[step]?.id;

/** A state that fits only by its length fails in its first step, so that is taken here, where it can still be left alone. Throws if it does. */
export function resumeWhole(game: Game, point: Checkpoint) {
  const { forgiving } = game;
  game.forgiving = false;
  try {
    game.resumeFrom(point);
    game.tick();
    game.resumeFrom(point);
  } finally { game.forgiving = forgiving; }
}

/** A tester may request any act. A save may use only a checked entrance
 * at or before the requested act. The opening is always a fresh game. */
export function safeAct(mission: Mission, id: string): string | undefined {
  const acts = mission.acts ?? mission.objectives;
  const index = acts.findIndex(a => a.id === id);
  if (index < 0) return;
  const safe = continuations[mission.id];
  // A custom scenario can use the same world with an unrelated set of acts.
  if (!safe || !acts.some(a => safe.includes(a.id))) return id;
  for (let i = index; i > 0; i--) if (safe.includes(acts[i].id)) return acts[i].id;
  return acts[0].id;
}

export function startSavedAct(game: Game, id: string) {
  const destination = safeAct(game.mission, id);
  if (!destination || game.runtime.id === destination) return;
  // Do not accept a partially reconstructed scene after a script error.
  const { forgiving } = game;
  game.forgiving = false;
  try {
    startAt(game, destination);
    // Leave or retry before the first tick must also point to this act.
    const arrival = game.events.slice();
    game.resumeFrom(game.copy());
    game.events.push(...arrival);
  } finally { game.forgiving = forgiving; }
}

/** Restore an intact checkpoint exactly. A failed restore can leave a
 * half-loaded game, so reconstruct on a fresh one. */
export async function goOn(game: Game, make: () => Promise<Game>, saved: { point?: Checkpoint; retry?: Checkpoint; act?: string }): Promise<{ game: Game; whole: boolean }> {
  if (saved.point) try {
    if (saved.retry) {
      // Validate the retry first. Restore the exact exit state without
      // promoting a fall, drive or fight to the player's retry point.
      resumeWhole(game, saved.retry);
      game.restore(saved.point);
      game.tick();
      // A trial tick may itself have saved a new checkpoint.
      game.resumeFrom(saved.retry);
      game.restore(saved.point);
    } else resumeWhole(game, saved.point);
    return { game, whole: true };
  } catch (error) {
    console.error('This checkpoint cannot be used, looking for a safe entrance:', error);
    game = await make();
  }
  if (saved.act) try { startSavedAct(game, saved.act); } catch (error) {
    console.error(`The act ${saved.act} cannot begin by itself, the mission does:`, error);
    game = await make();
  }
  return { game, whole: false };
}
