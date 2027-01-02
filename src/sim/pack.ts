import { Button as B, type PlayerState } from '../shared/types.ts';
import { anchor, bundle, fits, freshPack, packed, wearingPack, OPEN, TEND, turn, type Find, type Pack } from '../shared/pockets.ts';
import { isJunk } from '../shared/toss.ts';
import { carries } from '../shared/supplies.ts';
import type { Game } from './index.ts';
import { handling } from './vehicles.ts';
import { firearm } from './players.ts';
import { reachable } from './offers.ts';
import { dist, type Inventory } from './state.ts';

const free = (p: PlayerState) => p.health > 0 && p.vehicle === null && !p.swimming && !p.stunt && !p.carrying &&
  p.dragging === undefined && p.draggedBy === undefined && p.hooked === undefined && !p.floored &&
  !p.arming && p.holding !== 'tray' && !p.reloading && !p.under && !p.netTicks && (p.stance === 'stand' || p.stance === 'crouch');
const openTo = (g: Game, p: PlayerState, q: PlayerState) =>
  q !== p && free(q) && dist(p.position, q.position) <= 2.25 &&
  !g.world.covered(p.position[0], p.position[1] + 1, p.position[2], q.position[0], q.position[1] + 1, q.position[2]);
const still = (k: Inventory) => Math.hypot(k.frame.moveX, k.frame.moveY) < 0.15;

function close(p: PlayerState, k: Inventory) {
  const bag = p.pack;
  if (!bag) return;
  delete bag.opened;
  delete bag.offering;
  delete bag.tending;
  if (!bag.loops.some(Boolean)) delete p.pack;
  k.stowed = k.packKeys ?? 0;
  delete k.packHealth;
}

function ready(g: Game, p: PlayerState, k: Inventory, bag: Pack, item: Find) {
  if (isJunk(item)) {
    const old = p.holding === 'tray' ? undefined : p.holding;
    bag.loops[bag.slot] = null;
    if (old && !fits(bag, bag.slot, old)) {
      bag.loops[bag.slot] = item;
      return false;
    }
    bag.loops[bag.slot] = old ?? null;
    p.holding = item;
    g.events.push({ type: 'pocket', player: p.id, what: item });
  } else if (item === 'dressing') {
    if (p.health < 100) bag.tending = g.s.time;
    return false;
  } else if (item === 'repair') {
    const car = g.s.vehicles.find(v => v.health > 0 && v.health < handling[v.kind].hp &&
      dist(p.position, v.position) < 16 && !g.world.covered(p.position[0], p.position[1]+1,
        p.position[2], v.position[0], v.position[1]+1, v.position[2]));
    if (!car) return false;
    const amount = Math.min(handling[car.kind].hp - car.health, Math.ceil(handling[car.kind].hp / 3));
    car.health += amount;
    bag.loops[bag.slot] = null;
    g.events.push({ type:'supply', player:p.id, reward:'repair', amount });
  } else {
    const j = k.guns.indexOf(item), n = bundle(item);
    if (j < 0 || k.clips[j] < 0 || (j === k.slot ? p.reserve : k.spare[j]) + n > carries(item, g.mission.supplies)) return false;
    if (j === k.slot) p.reserve += n;
    else k.spare[j] += n;
    bag.loops[bag.slot] = null;
  }
  return true;
}

function fill(g: Game, p: PlayerState, k: Inventory, bag: Pack) {
  const slots = bag.loops, slot = bag.slot;
  if (p.holding && p.holding !== 'tray') {
    if (fits(bag, slot, p.holding)) {
      slots[slot] = p.holding;
      delete p.holding;
    }
    return;
  }
  // Only spare finds can be packed. The regular boxes are for everyone.
  const loose = g.s.pickups.findIndex(q => (isJunk(q.reward) || q.reward === 'heal' || q.reward === 'repair') && reachable(g, p, q.position));
  if (loose >= 0) {
    const item = g.s.pickups[loose].reward;
    const find = item === 'heal' ? 'dressing' : item === 'repair' ? 'repair' : isJunk(item) ? item : null;
    if (find && fits(bag, slot, find)) {
      slots[slot] = find;
      g.s.pickups.splice(loose, 1);
    }
    return;
  }
  const gun = p.weapon, n = bundle(gun);
  if (firearm(gun) && p.reserve >= n && fits(bag, slot, gun)) {
    slots[slot] = gun;
    p.reserve -= n;
  }
}

/** Decide on the host before player movement and interaction consume this frame. */
export function packTick(g: Game, i: number) {
  const { s } = g, p = s.players[i], k = s.kit[i], f = k.frame;
  if (!p.pack && !(f.buttons & B.bag) && !k.packKeys && !k.stowed) return false;
  const keys = f.buttons, pressed = keys & ~(k.packKeys ?? 0);
  k.packKeys = keys;
  if (k.stowed) {
    k.stowed &= keys;
    f.buttons &= ~k.stowed;
  }
  const can = wearingPack(g.mission.id, p, s) && !s.weaponsLowered && !s.stroll && free(p) && still(k) && Math.hypot(p.velocity[0], p.velocity[2]) < 1;
  let bag = p.pack;
  if (bag?.opened === undefined) {
    if (!(pressed & B.bag) || p.use === 'help' || !can) return false;
    bag = p.pack ??= freshPack();
    bag.opened = s.time;
    k.packHealth = p.health;
  } else if (!can || pressed & B.bag || p.health < (k.packHealth ?? p.health) || p.use === 'help') {
    close(p, k);
    if (p.use === 'help') k.stowed = (k.stowed ?? 0) & ~B.use;
    f.buttons &= p.use === 'help' ? B.use : 0;
    return false;
  }
  f.buttons = B.crouch;
  f.weaponSlot = k.slot;
  f.moveX = f.moveY = 0;
  delete k.moves;
  if (s.time - bag.opened < OPEN) return true;
  if (bag.tending !== undefined) {
    if (s.time - bag.tending >= TEND) {
      const amount = Math.min(30, 100 - p.health);
      if (amount > 0) {
        p.health += amount;
        bag.loops[bag.slot] = null;
        g.events.push({ type: 'supply', player: p.id, reward: 'heal', amount });
      }
      close(p, k);
    }
    return true;
  }
  if (pressed & B.prevPocket) turn(bag, -1);
  if (pressed & B.nextPocket) turn(bag, 1);
  const item = bag.loops[bag.slot];
  delete bag.offering;
  if (keys & B.use && item) {
    const other = s.players.find(q => openTo(g, p, q));
    if (other) bag.offering = other.id;
    return true;
  }
  if (pressed & (B.fire | B.jump | B.aim | B.reload)) {
    if (!item) fill(g, p, k, bag);
    else if (ready(g, p, k, bag, item) && pressed & (B.aim | B.reload)) close(p, k);
    bag.moved = s.time;
  }
  return true;
}

/** A rescuer can always get through. Only the host changes the two pockets,
 * together, after checking both players at the instant of acceptance. */
export function receive(g: Game, p: PlayerState, apply: boolean): PlayerState | undefined {
  if (!free(p) || p.pack?.opened !== undefined || !wearingPack(g.mission.id, p, g.s)) return;
  for (const giver of g.s.players) {
    const bag = giver.pack;
    if (!bag || bag.opened === undefined || bag.offering !== p.id || !openTo(g, giver, p)) continue;
    const item = bag.loops[bag.slot];
    if (!item) continue;
    const dest = p.pack ?? freshPack();
    const slot = dest.loops.findIndex((_, n) => fits(dest, n, item));
    if (slot < 0) continue;
    if (!isJunk(item) && item !== 'dressing' && item !== 'repair') {
      const k = g.s.kit[g.playerIndex(p.id)], idx = k.guns.indexOf(item);
      if (idx < 0 || k.clips[idx] < 0 || (k.slot === idx ? p.reserve : k.spare[idx]) + packed(dest, item) + bundle(item) > carries(item, g.mission.supplies)) continue;
    }
    if (apply) {
      dest.loops[slot] = item;
      dest.slot = anchor(dest, slot);
      dest.moved = g.s.time;
      p.pack = dest;
      bag.loops[bag.slot] = null;
      bag.moved = g.s.time;
      delete bag.offering;
    }
    return giver;
  }
}

/** A hit can land after the movement step. Do not keep anybody in the pose. */
export function tuck(g: Game, i: number) {
  const p = g.s.players[i], k = g.s.kit[i];
  if (p.pack?.opened !== undefined && (!free(p) || p.health < (k.packHealth ?? p.health))) close(p, k);
}
