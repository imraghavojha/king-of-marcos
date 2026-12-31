import type { Vec3 } from '../shared/types.ts';
import { standingRoom } from './standing-room.ts';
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
    const list = mission.acts, where = (i: number): Vec3 | null => { const { beacon } = list[i], at = typeof beacon === 'function' ? beacon(runtime) : beacon; return at ? g.point(at) : null; };
    s.openingHold = false;
    const entry = list[index].resumeAt ?? where(index - 1) ?? mission.start;
    stand(g, entry);
    enterAct(g, index);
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
    const from = [...list.slice(0, index - 1).map((_, i) => where(i)).reverse(), mission.start, ...list[index].region.map((name) => mission.areas[name].center)];
    for (const at of from) { if (!list[index].done(runtime)) break; if (at) stand(g, at); }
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

/**
 * Goes on from a checkpoint. One of another version, or one that cannot be read, still says which act it was: then a fresh game begins there,
 * and nobody loses more than the act he was in. `make` builds that game, because a restore that failed halfway leaves nothing one could play.
 */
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
    console.error('This checkpoint cannot be used, its act begins again:', error);
    game = await make();
  }
  if (saved.act) try { startAt(game, saved.act); } catch (error) {
    console.error(`The act ${saved.act} cannot begin by itself, the mission does:`, error);
    game = await make();
  }
  return { game, whole: false };
}
