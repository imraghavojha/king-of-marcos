import type { Game } from './index.ts';
import type { TrucePose, BossRole } from './mission.ts';
import type { Vec3, PlayerState } from '../shared/types.ts';
import { BOSSES, type Boss } from '../shared/look.ts';
import { anim, dist } from './state.ts';
export const poses = ['', 'sit', 'eat', 'guard', 'work', 'talk', 'spectate', 'flee'] as const;
const idle = [anim.idle, anim.kneel, anim.kneel, anim.brace, anim.operate, anim.idle, anim.cheer, anim.flee];

export function pose(g: Game, i: number, value: TrucePose | 'join') {
  const a = g.s.army,
    b = a.view;
  const code = value === 'join' ? 0 : poses.indexOf(value);
  a.paths.delete(i);
  b.pose[i] = code;
  a.passive[i] = code ? 1 : 0;
  a.progress[i] = a.attempt[i] = a.detour[i] = a.sentry[i] = 0;
  a.wind[i] = a.special[i] = a.climb[i] = a.panic[i] = 0;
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
export function peopleTick(g: Game) {
  const s = g.s,
    w = g.world;
  for (const h of s.people) {
    const pos = h.position,
      p = h.player === undefined ? undefined : s.players[g.playerIndex(h.player)];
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
    if (h.mode === 'wait') continue;
    const player = p?.health ? p : nearest(g, pos);
    const hiding = h.mode === 'hide' || (s.noise > 20 && !!h.hideAt);
    const dest = hiding ? h.hideAt : player?.position;
    if (!dest || dist(pos, dest) < (hiding ? 0.15 : 2.56)) continue;
    let dx = dest[0] - pos[0],
      dz = dest[2] - pos[2];
    if (
      w.boxes.length &&
      (Math.abs(dest[1] - pos[1]) > 0.75 || w.covered(pos[0], pos[1] + 1, pos[2], dest[0], dest[1] + 1, dest[2]))
    ) {
      const f = hiding ? g.crowd.refuge : g.crowd.flows[g.playerIndex(player!.id)];
      f.update(w, ...dest);
      const j = f.next(pos[0], pos[2], w, pos[1]);
      if (j >= 0) {
        dx = f.tx(j) - pos[0];
        dz = f.tz(j) - pos[2];
      }
    }
    const step = Math.min(1, (hiding ? 0.145 : 0.112) / Math.max(0.001, Math.hypot(dx, dz)));
    const x = pos[0] + dx * step,
      z = pos[2] + dz * step,
      y = w.groundHeight(x, z, pos[1] + 0.4);
    if (Math.abs(y - pos[1]) < 0.6 && !w.blocked(x, y, z, 0.25, 1.6)) {
      pos[0] = x;
      pos[1] = y;
      pos[2] = z;
    }
  }
}
