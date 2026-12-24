// How somebody who understands what to do wins a `play` of a big moment (src/sim/plays.ts), so that the lab gets to the steps behind it.
import { Button as B, type InputFrame, type Vec3 } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';
import { flat } from './players.ts';
import { route } from './route.ts';

export function contender(g: Game, i: number) {
  let way: Vec3[] = [], planned = -99, goal: Vec3 | null = null;
  /** Leaves the frame as it is when there is nothing to win. `look` turns his head, and he walks relative to where it points. */
  return (f: InputFrame, look: (yaw: number) => void): InputFrame => {
    const act = g.s.acts.big, step = g.mission.acts?.find((a) => a.big?.steps.some((x) => x.id === g.runtime.big && x.play))?.big?.steps.find((x) => x.id === g.runtime.big), play = step?.play, p = g.s.players[i], b = g.s.army.view;
    if (!act || !play || play.kind === 'ring' || p.health <= 0) return f;
    const men = (group: string) => { const a = g.s.army, code = a.groups.indexOf(group); return [...Array(b.count).keys()].filter((k) => a.group[k] === code && a.hp[k] > 0); };
    const walk = (to: Vec3, near: number, buttons = 0): InputFrame => {
      if (!goal || flat(goal, to) > 0.5 || g.s.time - planned > 45) { way = route(g.world, p.position, to, Math.max(0.4, near), 20_000).points; planned = g.s.time; goal = to; }
      while (way.length > 1 && flat(p.position, way[0]) < 0.6) way.shift();
      const next = way.length > 1 ? way[0] : to, d = flat(p.position, to);
      if (d < near) return { ...f, moveX: 0, moveY: 0, buttons: buttons & ~B.sprint };
      const yaw = Math.atan2(p.position[0] - next[0], p.position[2] - next[2]), turn = yaw - f.yaw;
      look(yaw);
      return { ...f, moveX: -Math.sin(turn), moveY: Math.cos(turn), buttons };
    };
    if (play.kind === 'chase') return walk(g.point(play.to), 0.8, B.sprint);
    if (play.kind === 'hide') {
      const spot = step!.stand?.[i], at = Array.isArray(spot) ? (spot as Vec3) : g.point(play.place), close = Math.min(99, ...men(play.group).map((k) => Math.hypot(b.x[k] - p.position[0], b.z[k] - p.position[2]))) < 3.4;
      return walk(at, 0.5, B.crouch | (close ? B.use : 0));
    }
    if (play.kind === 'hold') {
      const c = g.world.course!, n = c.piece(play.door), shut = c.def.pieces![n], [x, , z] = shut.blocks[0].at, yaw = ((shut.yaw ?? 0)), at: Vec3 = [shut.at[0] + x * Math.cos(yaw) + z * Math.sin(yaw), shut.at[1], shut.at[2] - x * Math.sin(yaw) + z * Math.cos(yaw)];
      return walk(at, 0.9, B.use);
    }
    if (play.kind === 'carried') return { ...f, buttons: g.s.time % 8 < 3 ? B.use : 0 };
    const friend = g.runtime.person(play.person);
    if (p.carrying === play.person) return walk(g.point(play.to), 1);
    return friend && !g.s.players.some((q) => q.carrying === play.person) && flat(friend.position, p.position) < 30 ? walk([...friend.position] as Vec3, 1, flat(friend.position, p.position) < 1.8 && g.s.time % 12 < 3 ? B.use : 0) : f;
  };
}
