import type { Game } from './index.ts';
import type { TrucePose, BossRole } from './mission.ts';
import type { Vec3, PlayerState } from '../shared/types.ts';
import { dress } from './armour.ts';
import { BOSSES, bossLook, stageForDay, type Boss } from '../shared/look.ts';
import { anim, dist } from './state.ts';
export const poses = ['', 'sit', 'eat', 'guard', 'work', 'talk', 'spectate', 'flee', 'patrol'] as const;
const idle = [anim.idle, anim.kneel, anim.kneel, anim.brace, anim.operate, anim.idle, anim.cheer, anim.flee, anim.walk];

export function pose(g: Game, i: number, value: TrucePose | 'join') {
  const a = g.s.army,
    b = a.view;
  const code = value === 'join' ? 0 : poses.indexOf(value);
  a.paths.delete(i);
  b.pose[i] = code;
  a.passive[i] = code ? 1 : 0;
  a.progress[i] = a.attempt[i] = a.detour[i] = a.sentry[i] = 0;
  a.wind[i] = a.special[i] = a.climb[i] = a.panic[i] = 0;
  a.rail[i] = 0;
  a.hold[i] = a.holdTicks[i] = a.flinch[i] = a.startle[i] = a.roused[i] = 0;
  if (value === 'join') a.calm[i] = 0;
  if (a.hp[i]) {
    b.anim[i] = idle[code];
    b.phase[i] = 0;
  }
}
// The extra file retires after forcing a solo rescue. Also clear it on
// retries if a checkpoint was saved with some of that file still active.
export function withdrawReserves(g: Game) {
  const a = g.s.army,
    group = a.groups.indexOf('sim/reserve');
  if (group >= 0) for (let i = 0; i < a.view.count; i++) if (a.hp[i] && a.group[i] === group) pose(g, i, 'flee');
}

export function bossIndex(g: Game, id: Boss) {
  return g.s.army.boss.indexOf(BOSSES.indexOf(id) + 1, 0);
}
export function changeRole(g: Game, i: number, role: BossRole, at?: Vec3 | string) {
  const a = g.s.army,
    b = a.view;
  if (i < 0 || !a.hp[i]) return;
  a.orders[i] = 0;
  if (BOSSES[a.boss[i] - 1] === 'champion') {
    b.look[i] = bossLook(stageForDay(g.mission.day ?? 0), 'champion', role === 'foot');
    // On foot he has taken the great helm off.
    dress(g, i);
  }
  if (role === 'mounted') b.flags[i] |= 8;
  else b.flags[i] &= ~8;
  if (at !== undefined) {
    const p = g.point(at);
    b.x[i] = p[0];
    b.y[i] = p[1];
    b.z[i] = p[2];
  }
  a.wind[i] = a.special[i] = 0;
  b.anim[i] = role === 'mounted' ? anim.mounted : anim.idle;
}
export function nearest(g: Game, at: Vec3) {
  let best = Infinity,
    chosen: PlayerState | undefined;
  for (let k = 0; k < g.s.players.length; k++) {
    const p = g.s.players[k];
    if (!p.health) continue;
    const cost = g.crowd.routeCost(g.world, k, p.position, ...at);
    if (cost < best) {
      best = cost;
      chosen = p;
    }
  }
  return chosen;
}
/** Who is close by on the same floor, whether a way leads there or not. For somebody shut in, who would otherwise know nobody and never try. */
function beside(g: Game, [x, y, z]: Vec3) {
  let best = 15, chosen: PlayerState | undefined;
  for (const p of g.s.players) {
    const d = Math.hypot(p.position[0] - x, p.position[2] - z);
    if (p.health && d < best && Math.abs(p.position[1] - y) < 1.5) [best, chosen] = [d, p];
  }
  return chosen;
}
// Flow cells are centred on a metre grid. Just before a corner a
// capsule may need a sideways step to reach the next cell safely.
const tangent = Array.from({ length: 12 }, (_, i) => {
  const a = ((i % 2 ? 1 : -1) * (1 + (i >> 1)) * Math.PI) / 12;
  return [Math.cos(a), Math.sin(a)];
});
/** He walks up what is lower than this, and sees nothing higher as ground. Others take a step of 0.65 m, and the ways are made for them. */
const LIFTS = 0.4, STEPS = 0.65, CLIMBS = 1.1, DROPS = 0.2;
/**
 * The top of a border in front of him that he cannot walk up, or the ground below one he stands on. `shut`: no way leads to where he wants
 * to go. Then he climbs as high as his chest, also a little to the side. Otherwise only what his way leads over.
 */
function border(w: Game['world'], [x, y, z]: Vec3, dx: number, dz: number, shut: boolean): Vec3 | undefined {
  const far = Math.hypot(dx, dz);
  if (far < 0.1) return;
  for (const turn of shut ? [0, 0.5, -0.5] : [0]) {
    const u = (dx * Math.cos(turn) - dz * Math.sin(turn)) / far, v = (dx * Math.sin(turn) + dz * Math.cos(turn)) / far;
    for (const d of [0.45, 0.65, 0.85]) {
      const X = x + u * d, Z = z + v * d, Y = w.groundHeight(X, Z, y + (shut ? CLIMBS : STEPS) + 0.02), by = Y - y;
      if (by > LIFTS ? w.blocked(x, Y, z, 0.25, 1.6) : by > -DROPS || by < -CLIMBS || w.blocked(X, y, Z, 0.25, 1.6)) continue;
      if (!w.blocked(X, Y, Z, 0.25, 1.6)) return [X, Y, Z];
    }
  }
}
export function peopleTick(g: Game) {
  const s = g.s,
    w = g.world;
  for (const h of s.people) {
    const pos = h.position,
      p = h.player === undefined ? undefined : s.players[g.playerIndex(h.player)];
    if (h.mode === 'carry' || h.mode === 'wait') s.climbs.delete(h.id);
    if (h.mode === 'carry') {
      if (!p?.health || p.carrying !== h.id) {
        h.mode = 'wait';
        if (p) delete p.carrying;
        delete h.player;
      } else {
        pos[0] = p.position[0];
        pos[1] = p.position[1] + 0.85;
        pos[2] = p.position[2];
        continue;
      }
    }
    // drag.ts moves him.
    if (h.mode === 'wait' || h.mode === 'drag') continue;
    const player = p?.health ? p : (nearest(g, pos) ?? (h.mode === 'follow' ? beside(g, pos) : undefined));
    // A closed flow cell at the bottom of a trap can make all players
    // unreachable. A companion can climb first and choose a route above.
    const climbing = s.climbs.get(h.id);
    if (climbing) {
      const { ticks, to } = climbing;
      if (w.blocked(...to, 0.25, 1.6) || Math.abs(w.groundHeight(to[0], to[2], to[1] + 0.15) - to[1]) > 0.18)
        s.climbs.delete(h.id);
      else {
        // Up and then forward. Down it is the other way round.
        const down = to[1] < pos[1] - 0.01, first = ticks > 7, left = first ? ticks - 7 : ticks;
        if (first !== down) pos[1] += (to[1] - pos[1]) / left;
        else {
          pos[0] += (to[0] - pos[0]) / left;
          pos[2] += (to[2] - pos[2]) / left;
        }
        if (!--climbing.ticks) s.climbs.delete(h.id);
        continue;
      }
    }
    const hiding = h.mode === 'hide' || (s.noise > 20 && !!h.hideAt);
    const dest = hiding ? h.hideAt : player?.position;
    const lip = w.climbExit(...pos, dest ? dest[0] - pos[0] : 0, dest ? dest[2] - pos[2] : 0);
    if (lip) {
      s.climbs.set(h.id, { to: [...lip], ticks: 18 });
      continue;
    }
    if (!dest || dist(pos, dest) < (hiding ? 0.15 : 2.56)) continue;
    let dx = dest[0] - pos[0],
      dz = dest[2] - pos[2],
      shut = false;
    if (
      (w.boxes.length || w.lot || s.vehicles.length) &&
      (Math.abs(dest[1] - pos[1]) > 0.75 ||
        w.covered(pos[0], pos[1] + 1, pos[2], dest[0], dest[1] + 1, dest[2]) ||
        w.covered(pos[0], pos[1] + 0.41, pos[2], dest[0], dest[1] + 0.41, dest[2]))
    ) {
      const f = hiding ? g.crowd.refuge : g.crowd.flows[g.playerIndex(player!.id)];
      f.update(w, ...dest);
      const j = f.next(pos[0], pos[2], w, pos[1]);
      if (j >= 0) {
        dx = f.tx(j) - pos[0];
        dz = f.tz(j) - pos[2];
      }
      // Where he stands no way begins. The square he is told then is the nearest one that has one, perhaps behind the border.
      shut = j < 0 || f.distance(...pos) < 0;
    }
    const step = Math.min(1, (hiding ? 0.145 : 0.112) / Math.max(0.001, Math.hypot(dx, dz)));
    for (let i = -1; i < tangent.length; i++) {
      const c = i < 0 ? 1 : tangent[i][0],
        sin = i < 0 ? 0 : tangent[i][1];
      const x = pos[0] + (dx * c - dz * sin) * step,
        z = pos[2] + (dx * sin + dz * c) * step,
        y = w.groundHeight(x, z, pos[1] + 0.4);
      if (Math.abs(y - pos[1]) >= 0.6 || w.blocked(x, y, z, 0.25, 1.6)) {
        const over = i < 0 && border(w, pos, dx, dz, shut);
        if (!over) continue;
        s.climbs.set(h.id, { to: over, ticks: 18 });
        break;
      }
      pos[0] = x;
      pos[1] = y;
      pos[2] = z;
      break;
    }
  }
}
