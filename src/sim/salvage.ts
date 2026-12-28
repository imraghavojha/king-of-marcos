import { packed } from '../shared/pockets.ts';
import { carries, handful } from '../shared/supplies.ts';
import type { PlayerState, UnitId, Vec3 } from '../shared/types.ts';
import { WEAPON_STATS } from '../shared/weapons.ts';
import { rounds } from './ease.ts';
import { counts, loaded, NONE } from './fallen.ts';
import { firearm } from './players.ts';
import type { Game } from './index.ts';

// Whoever has nothing finds something: on a man who falls while he runs low, on one who already lies there and whom he
// walks over, and in the bag of a friend beside him who has more. On every level, hard too. What lies on the way is in ease.ts.

/** Whose weapon somebody with nothing can use himself: a bow once in every act, a pole once in a mission. It lies there, and he takes it with the use key. */
const BOWS = new Set<UnitId>(['crossbowman', 'longbowman']), POLES = new Set<UnitId>(['spearman', 'manAtArms', 'knight']);
/** Ticks between two men who drop some, for somebody who is empty and for somebody who runs low; between two whom one player searches, and two gifts of a friend. */
const DROP = 180, DROP_LOW = 450, SEARCH = 120, LEND = 300;
/** Metres: how near a falling man has to be, how near one lies whom he searches in passing, and how near a friend is. */
const FALLS = 25, BODY = 1.5, FRIEND = 5;

const free = (p: PlayerState) => p.health > 0 && !p.unarmed && p.vehicle === null;
/** The gun they are for: the one in his hand, the last one he shot with, or the biggest. -1: he has none, or enough. */
function wants(g: Game, i: number, most: number) {
  const p = g.s.players[i], k = g.s.kit[i], { left, full, slot } = rounds(g, i);
  if (!free(p) || !full) return -1;
  const gun = firearm(p.weapon) ? k.slot : k.lastFirearm !== undefined && k.lastFirearm >= 0 && k.clips[k.lastFirearm] >= 0 ? k.lastFirearm : slot;
  return left <= most * WEAPON_STATS[k.guns[gun]].magazine ? gun : -1;
}
/** Into the reserve of that gun, no more than he can carry. */
function hand(g: Game, i: number, gun: number, n: number) {
  const p = g.s.players[i], k = g.s.kit[i], weapon = k.guns[gun], has = gun === k.slot ? p.reserve : k.spare[gun],
    amount = Math.min(n, carries(weapon, g.mission.supplies) - has - packed(p.pack, weapon));
  if (amount <= 0) return;
  if (gun === k.slot) p.reserve += amount;
  else k.spare[gun] += amount;
  g.events.push({ type: 'supply', player: p.id, reward: 'ammo', amount, weapon });
}

/** One man who falls near somebody low drops what he had on him, shared by the whole party. */
function drops(g: Game) {
  const { s } = g, last = s.counters['salvage/last'] ?? -DROP_LOW;
  if (s.time < last + DROP) return;
  for (const e of g.events) {
    if (e.type !== 'soldierDeath' || NONE.has(e.unit) || (e.cause !== 'bullet' && e.cause !== 'melee' && e.cause !== 'blast')) continue;
    const [x, y, z] = e.position;
    let gun = -1, who = -1;
    s.players.forEach((p, i) => {
      if (gun >= 0 || Math.abs(p.position[1] - y) >= 3 || Math.hypot(p.position[0] - x, p.position[2] - z) > FALLS) return;
      gun = wants(g, i, s.time < last + DROP_LOW ? 0 : 0.5);
      who = i;
    });
    if (gun < 0) continue;
    if (s.pickups.some((q) => q.reward === 'ammo' && Math.abs(q.position[1] - y) < 2 && Math.hypot(q.position[0] - x, q.position[2] - z) < 4)) continue;
    // Beside his shoulder, then by his feet if the wall is in the way.
    for (const offset of [0.65, -0.65, 0]) {
      const X = x + Math.cos(e.yaw) * offset, Z = z - Math.sin(e.yaw) * offset;
      const Y = g.world.groundHeight(X, Z, y + 0.35);
      if (Math.abs(Y - y) > 0.5 || g.world.blocked(X, Y + 0.03, Z, 0.33, 1.75) ||
          g.world.covered(x, y + 0.7, z, X, Y + 0.16, Z)) continue;
      const position: Vec3 = [X, Y, Z];
      s.counters['salvage/last'] = s.time;
      const arm = BOWS.has(e.unit) ? 'crossbow' : POLES.has(e.unit) ? 'poleaxe' : null, once = arm === 'crossbow' ? `salvage/bow/${s.step}/${g.runtime.id}` : 'salvage/pole';
      if (arm && !rounds(g, who).left && !s.counters[once] && !s.kit[who].guns.includes(arm) && !s.pickups.some((q) => q.reward === arm)) {
        s.counters[once] = 1;
        s.pickups.push({ reward: arm, position });
        return;
      }
      s.pickups.push({ reward: 'ammo', position, loose: handful(s.kit[who].guns[gun], g.mission.supplies) });
      const a = s.army, n = a.view.id.indexOf(e.soldier);
      if (n >= 0) a.searched[n] = a.fallen[n];
      return;
    }
  }
}
/** Somebody empty walks over a man who lies there. */
function search(g: Game, i: number) {
  const { s } = g, key = `salvage/search/${s.players[i].id}`, gun = wants(g, i, 0);
  if (gun < 0 || s.time < (s.counters[key] ?? 0)) return;
  const a = s.army, v = a.view, [x, y, z] = s.players[i].position;
  for (let n = 0; n < v.count; n++) {
    if (!loaded(g, n) || Math.abs(v.y[n] - y) > 0.8 || Math.hypot(v.x[n] - x, v.z[n] - z) > BODY) continue;
    a.searched[n] = a.fallen[n];
    s.counters[key] = s.time + SEARCH;
    return hand(g, i, gun, handful(s.kit[i].guns[gun], g.mission.supplies));
  }
}
/** A friend beside somebody empty gives him what he can spare, in magazines, whatever the two guns are. He keeps one himself. */
function lend(g: Game, i: number) {
  const { s } = g, p = s.players[i], key = `salvage/lend/${p.id}`, gun = wants(g, i, 0);
  if (gun < 0 || s.time < (s.counters[key] ?? 0)) return;
  let best = -1, most = 0, at = -1;
  s.players.forEach((q, j) => {
    if (j === i || !free(q) || Math.abs(q.position[1] - p.position[1]) > 1.5 || Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) > FRIEND) return;
    const k = s.kit[j];
    k.guns.forEach((w, n) => {
      if (!firearm(w) || k.clips[n] < 0) return;
      const spare = n === k.slot ? q.reserve : k.spare[n], half = Math.ceil(WEAPON_STATS[w].magazine / 2), rest = rounds(g, j).left - half;
      if (spare < half || rest < WEAPON_STATS[w].magazine || spare / WEAPON_STATS[w].magazine <= most) return;
      if (g.world.covered(p.position[0], p.position[1] + 1, p.position[2], q.position[0], q.position[1] + 1, q.position[2])) return;
      [best, most, at] = [j, spare / WEAPON_STATS[w].magazine, n];
    });
  });
  if (best < 0) return;
  const k = s.kit[best], half = Math.ceil(WEAPON_STATS[k.guns[at]].magazine / 2);
  if (at === k.slot) s.players[best].reserve -= half;
  else k.spare[at] -= half;
  s.counters[key] = s.time + LEND;
  hand(g, i, gun, handful(s.kit[i].guns[gun], g.mission.supplies));
}

export function salvage(g: Game) {
  if (!counts(g)) return;
  drops(g);
  for (let i = 0; i < g.s.players.length; i++) if (g.s.time % 5 === i % 5) {
    search(g, i);
    if (g.s.players.length > 1) lend(g, i);
  }
}
