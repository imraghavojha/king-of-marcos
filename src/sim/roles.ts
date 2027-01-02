import type { Game } from './index.ts';
import type { TrucePose, BossRole } from './mission.ts';
import type { Vec3, PlayerState } from '../shared/types.ts';
import { dress } from './armour.ts';
import { BOSSES, bossLook, stageForDay, type Boss } from '../shared/look.ts';
import { anim, dist } from './state.ts';
export const poses = ['', 'sit', 'eat', 'guard', 'work', 'talk', 'spectate', 'flee', 'patrol'] as const;
/** By pose: how he looks in it. */
export const idle = [anim.idle, anim.kneel, anim.kneel, anim.brace, anim.operate, anim.idle, anim.cheer, anim.flee, anim.walk];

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
  // Who is in the air or on his back falls to the end and gets up first: kick.ts puts him into the pose then.
  if (a.hp[i] && !a.thrown[i]) {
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
/** The map has no way from a square that is half a door post. Then the nearest player he can see will do, or he stands in the door for ever. */
function seen(g: Game, [x, y, z]: Vec3) {
  let best = Infinity,
    chosen: PlayerState | undefined;
  for (const p of g.s.players) {
    const d = dist(p.position, [x, y, z]);
    if (p.health && d < best && d < 30 && !g.world.covered(x, y + 1, z, p.position[0], p.position[1] + 1, p.position[2])) [best, chosen] = [d, p];
  }
  return chosen;
}
// Flow cells are centred on a metre grid. Just before a corner a
// capsule may need a sideways step to reach the next cell safely.
const tangent = Array.from({ length: 12 }, (_, i) => {
  const a = ((i % 2 ? 1 : -1) * (1 + (i >> 1)) * Math.PI) / 12;
  return [Math.cos(a), Math.sin(a)];
});
/** Two who follow keep this much between them, in metres. Their steps see to it: the engine alone lets them come to 0.46, half in each other. */
const ELBOWS = 0.55;
/** How high on his shoulder somebody is carried. */
const SHOULDER = 0.85;
/** Whoever carried him has left the game or cannot any more: he lies on the floor there, and the next one can lift him. `at`: the feet of whoever carried him. */
export function setDown(g: Game, h: Game['s']['people'][number], [x, y, z]: Vec3) {
  const floor = g.world.groundHeight(x, z, y + 0.41);
  h.position = [x, Number.isFinite(floor) ? floor : y, z];
  h.mode = 'wait';
  delete h.player;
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
        setDown(g, h, p?.carrying === h.id ? p.position : [pos[0], pos[1] - SHOULDER, pos[2]]);
        if (p?.carrying === h.id) delete p.carrying;
      } else {
        pos[0] = p.position[0];
        pos[1] = p.position[1] + SHOULDER;
        pos[2] = p.position[2];
        continue;
      }
    }
    // drag.ts moves him. And whoever has been knocked down lies there (cars.ts).
    if (h.mode === 'wait' || h.mode === 'drag' || h.down) continue;
    const player = p?.health ? p : (nearest(g, pos) ?? seen(g, pos));
    // A closed flow cell at the bottom of a trap can make all players
    // unreachable. A companion can climb first and choose a route above.
    const climbing = s.climbs.get(h.id);
    if (climbing) {
      const { ticks, to } = climbing;
      if (w.blocked(...to, 0.25, 1.6) || Math.abs(w.groundHeight(to[0], to[2], to[1] + 0.15) - to[1]) > 0.18)
        s.climbs.delete(h.id);
      else {
        if (ticks > 7) pos[1] += (to[1] - pos[1]) / (ticks - 7);
        else {
          pos[0] += (to[0] - pos[0]) / ticks;
          pos[2] += (to[2] - pos[2]) / ticks;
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
    // Somebody has the place already: he stays beside him.
    if (hiding && dist(pos, dest) < 1.3 && s.people.some((o) => o !== h && o.health !== 0 && dist(o.position, dest) < 0.5)) continue;
    let dx = dest[0] - pos[0],
      dz = dest[2] - pos[2];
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
    }
    // Past walls, cars and whoever stands there the engine leads him (authority.ts). A floor that is no step away he does not even try.
    const far = Math.hypot(dx, dz), step = Math.min(1, (hiding ? 0.145 : 0.112) / Math.max(0.001, far));
    for (let i = -1; i < tangent.length; i++) {
      const c = i < 0 ? 1 : tangent[i][0],
        sin = i < 0 ? 0 : tangent[i][1],
        x = pos[0] + (dx * c - dz * sin) * step,
        z = pos[2] + (dx * sin + dz * c) * step,
        y = w.groundHeight(x, z, pos[1] + 0.41);
      if (Math.abs(y - pos[1]) >= 0.6) continue;
      if (!hiding && s.people.some((o) => { if (o === h || o.mode !== 'follow') return false; const d = Math.hypot(o.position[0] - x, o.position[2] - z); return d < ELBOWS && Math.abs(o.position[1] - y) < 1.7 && d < Math.hypot(o.position[0] - pos[0], o.position[2] - pos[2]); })) continue;
      [pos[0], pos[1], pos[2]] = [x, y, z];
      break;
    }
  }
}
