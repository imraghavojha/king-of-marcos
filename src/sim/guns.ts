import { packed } from '../shared/pockets.ts';
import { WEAPONS } from '../shared/constants.ts';
import type { PlayerState, WeaponId } from '../shared/types.ts';
import { WEAPON_STATS } from '../shared/weapons.ts';
import { carries, comesWith, type Supplies } from '../shared/supplies.ts';
import type { Game } from './index.ts';
import { equip, firearm } from './players.ts';
import { reachable } from './offers.ts';
import type { Inventory, State } from './state.ts';

// Whose gun is whose. Who goes down drops the one in his hand (hurt() in combat.ts), and the pickup remembers him.
// Until he has it back, its slot stays his, with clips -1. Nobody loses a gun for good: he takes it up again as he
// gets up, he goes back for it, or the next restart returns it.

/** The nearest gun of his own on the ground that he misses and can reach from here. -1: none. `rises`: the one he has just dropped lies beside him, and he has it as long as he gets up near where he fell. */
export function ownGun(g: Game, p: PlayerState, k: Inventory, rises?: { gun: WeaponId; beside: [number, number] }) {
  let best = -1,
    near = Infinity;
  g.s.pickups.forEach((q, i) => {
    const [x, y, z] = q.position, by = q.reward === rises?.gun ? rises.beside : undefined;
    if (q.owner !== p.id || !(k.clips[k.guns.indexOf(q.reward as WeaponId)] < 0) || !reachable(g, p, by ? [x + by[0], y, z + by[1]] : q.position)) return;
    const d = Math.hypot(...q.position.map((v, n) => v - p.position[n]));
    if (d < near) {
      near = d;
      best = i;
    }
  });
  return best;
}
/** Only pickups add slots to the player's wheel. Keep the unannounced loan at the end. */
function addGun(k: Inventory, id: WeaponId, plan?: Supplies) {
  const at = k.lent ? k.guns.indexOf('pistol') : k.guns.length;
  k.guns.splice(at, 0, id);
  k.clips.splice(at, 0, WEAPON_STATS[id].magazine);
  k.spare.splice(at, 0, comesWith(id, plan));
  if (k.slot >= at) k.slot++;
  if (k.lastFirearm >= at) k.lastFirearm++;
  if (k.fell !== undefined && k.fell >= at) k.fell++;
  if (k.swap && k.swap.from >= at) k.swap.from++;
  if (k.swap && k.swap.to >= at) k.swap.to++;
}
/** Ticks until he can use what he has just pulled out. */
const DRAW = 9;
/** Another gun into his hands, at once and for everybody to see. His own machine hears of it and asks for that slot from then on. */
export function swapGun(g: Game, p: PlayerState, k: Inventory, to: number) {
  if (to < 0 || to === k.slot || !(k.clips[to] >= 0)) return false;
  k.swap = { from: k.frame.weaponSlot, to };
  equip(p, k, to);
  k.cooldown = Math.max(k.cooldown, DRAW);
  g.events.push({ type: 'swap', player: p.id, weapon: k.guns[to] });
  return true;
}
/** The slot he gets: the one he asks for, unless the host has just given him another and he does not know it yet. */
export function slotOf(k: Inventory, asks: number) {
  const { swap } = k;
  if (!swap) return asks;
  if (asks === swap.to) swap.known = true;
  else if (swap.known || asks !== swap.from) {
    delete k.swap;
    return asks;
  }
  return swap.to;
}
/** What he reaches for with an empty gun in his hands: the fullest of the others, else the pole, else the knife. -1: nothing. */
export function nextGun(k: Inventory) {
  let best = -1, most = 0;
  k.guns.forEach((id, i) => {
    if (i === k.slot || !(k.clips[i] >= 0)) return;
    const worth = firearm(id) ? (k.clips[i] + k.spare[i]) / WEAPON_STATS[id].magazine : id === 'poleaxe' ? 2e-3 : id === 'knife' ? 1e-3 : 0;
    if (worth > most) [best, most] = [i, worth];
  });
  return best;
}
/** He had only a blade left, and now there are rounds for the gun he put away for it. */
export function backToGun(g: Game, p: PlayerState, k: Inventory) {
  const i = k.lastFirearm;
  if (k.swap && (p.weapon === 'knife' || p.weapon === 'poleaxe') && i >= 0 && k.clips[i] >= 0 && k.clips[i] + k.spare[i] > 0) swapGun(g, p, k, i);
}
/** A replacement is always useful, including a permanent pistol in place
 * of a loan. A spare magazine is only useful if there is room for it. */
export function usefulGun(g: Game, p: PlayerState, k: Inventory, id: WeaponId) {
  const plan = g.mission.supplies;
  if (!plan || plan === 'full' || !firearm(id) || (id === 'pistol' && k.lent)) return true;
  const slot = k.guns.indexOf(id);
  return slot < 0 || k.clips[slot] < 0 || (k.slot === slot ? p.reserve : k.spare[slot]) < carries(id, plan) - packed(p.pack, id);
}
/** He takes gun number `i` from the ground. */
export function takeGun(g: Game, p: PlayerState, k: Inventory, i: number) {
  const { pickups } = g.s,
    r = pickups[i].reward as WeaponId,
    n = WEAPON_STATS[r].magazine;
  if (!k.guns.includes(r)) {
    addGun(k, r, g.mission.supplies);
  } else if (k.clips[k.guns.indexOf(r)] < 0) k.clips[k.guns.indexOf(r)] = n;
  else {
    if (!usefulGun(g, p, k, r)) return;
    const plan = g.mission.supplies, slot = k.guns.indexOf(r);
    const cap = plan && plan !== 'full' && firearm(r) ? carries(r, plan) - packed(p.pack, r) : Infinity;
    if (slot === k.slot) p.reserve = Math.min(cap, p.reserve + n);
    else k.spare[slot] = Math.min(cap, k.spare[slot] + n);
  }
  if (r === 'pistol') delete k.lent;
  g.events.push({ type: 'pickup', player: p.id, weapon: r });
  pickups.splice(i, 1);
  // He has one like it again. If this was another man's, his own now belongs to whoever finds it.
  for (const q of pickups) if (q.owner === p.id && q.reward === r) delete q.owner;
}
/** At the end of every tick, whoever has got him up: he himself, a friend, the mission or a restart. */
export function risen(g: Game) {
  g.s.players.forEach((p, i) => {
    const k = g.s.kit[i],
      { fell, beside } = k;
    if (fell === undefined || p.health <= 0) return;
    delete k.fell;
    delete k.beside;
    if (p.vehicle !== null) return;
    const rises = beside && { gun: k.guns[fell], beside };
    for (let n = ownGun(g, p, k, rises); n >= 0; n = ownGun(g, p, k, rises)) takeGun(g, p, k, n);
    equip(p, k, fell);
  });
}
/** Somebody has left. What he dropped is anybody's. */
export function disown(s: State, id: number) {
  for (const q of s.pickups) if (q.owner === id) delete q.owner;
  if (s.looted) s.looted = Object.fromEntries(Object.entries(s.looted).filter(([, owner]) => owner !== id));
}
/** His gun leaves the ground, or the sack of whoever took it from there. */
function claim(s: State, owner: number, id: WeaponId) {
  const n = s.pickups.findIndex((q) => q.owner === owner && q.reward === id);
  if (n >= 0) return void s.pickups.splice(n, 1);
  const a = s.army,
    sack = WEAPONS.indexOf(id) + 1;
  for (let i = 0; i < a.view.count; i++) {
    if (a.loot[i] !== sack || s.looted?.[a.view.id[i]] !== owner) continue;
    a.loot[i] = 0;
    delete s.looted[a.view.id[i]];
    return;
  }
}
/**
 * After a restart, `s` being what was saved and `before` what has just been given up. Everybody has the guns he had at the save,
 * also the ones he was already missing then, and those he has come by since. Each has a full magazine.
 * Who had no gun at all at the save begins without one again, and where the mission gives no sidearm nobody drops
 * anything: there it stays with what was saved.
 */
export function giveBack(g: Game, before: State) {
  const { s } = g;
  s.players.forEach((p, i) => {
    const k = s.kit[i];
    if (!k.guns.length) return;
    k.guns.forEach((id, j) => {
      if (!firearm(id)) return;
      const full = WEAPON_STATS[id].magazine;
      if (k.clips[j] < 0) claim(s, p.id, id);
      if ((j === k.slot ? p.ammo : k.clips[j]) >= full) return;
      k.clips[j] = full;
      if (k.half) delete k.half[id];
      if (j !== k.slot) return;
      p.ammo = full;
      p.reloading = false;
      k.reload = k.stage = 0;
    });
    const had = before.kit[before.players.findIndex((q) => q.id === p.id)];
    if (!had || g.mission.sidearm === false) return;
    // In the order in which he found them: his own machine counts the slots the same way.
    for (const id of had.guns) {
      if (!firearm(id) || k.guns.includes(id) || (id === 'pistol' && had.lent)) continue;
      addGun(k, id, g.mission.supplies);
      // It lies again where he found it, and it is the same gun. What was dropped since on that very spot is not.
      const n = s.pickups.findIndex(
        (q) =>
          q.reward === id &&
          (q.owner === undefined || q.owner === p.id) &&
          !before.pickups.some((o) => o.reward === id && o.owner === q.owner && o.position.every((v, a) => v === q.position[a])),
      );
      if (n >= 0) s.pickups.splice(n, 1);
    }
  });
}
