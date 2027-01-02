import { Button as B, type PlayerState, type UseAction, type Vec3, type WeaponId } from '../shared/types.ts';
import { canUseWeaponInSeat, seatEye } from '../shared/boards.ts';
import { noHand, oneHand, sway } from '../shared/stunts.ts';
import { stuntChanged } from './heave.ts';
import { climbOut } from './wedged.ts';
import { stepWithReaction } from '../shared/backstep.ts';
import { inOtherHands, eyeHeight, newMotion } from '../shared/movement.ts';
import { WEAPON_STATS } from '../shared/weapons.ts';
import { rounds } from './ease.ts';
import { carries, comesWith, grenades, inBox, type Supplies } from '../shared/supplies.ts';
import { receive } from './pack.ts';
import { packed } from '../shared/pockets.ts';
import { blade, rage, isGun } from './specialists.ts';
import { launch, melee, shoot, shotFrom } from './combat.ts';
import { haul } from './drag.ts';
import { arrives, canRevive, grasp, grips, offer, reachable, type Offer, waits } from './offers.ts';
import { guardOf } from './pressure.ts';
import { tend } from './burden.ts';
import { pocket, tossing } from './toss.ts';
import { jamming } from './truck.ts';
import { isJunk } from '../shared/toss.ts';
import { board, boarding, getsOut, handling, leaving, startWalk } from './vehicles.ts';
import { takeGun, backToGun, nextGun, slotOf, swapGun } from './guns.ts';
import { counter, dist, type Inventory } from './state.ts';
import type { Game } from './index.ts';
import { ownTick } from './own-tick.ts';
import { falling, lands } from './drop.ts';
import { thrown } from './felled.ts';

export function inventory(guns: WeaponId[], yaw: number, plan?: Supplies): Inventory {
  const clips = guns.map((id) => WEAPON_STATS[id].magazine);
  return {
    frame: { seq: 0, moveX: 0, moveY: 0, yaw, pitch: 0, buttons: 0, weaponSlot: 0 },
    previous: 0,
    slot: guns.length ? 0 : -1,
    lastFirearm: guns.length && firearm(guns[0]) ? 0 : -1,
    guns,
    clips,
    spare: guns.map((id) => comesWith(id, plan)),
    cooldown: 0,
    reload: 0,
    stage: 0,
    streak: 0,
    since: 0,
    bleed: 0,
    rescue: 0,
    still: 0,
    lifted: -100,
    sure: 0,
    tend: 0,
    jam: 0,
    self: true,
    grenades: guns.length ? grenades(plan) : 0,
    netSafe: 0,
    meleeTick: -1,
    fireTick: -1,
    hits: [-100, -100],
  };
}
export function firearm(id: WeaponId) {
  return isGun(id) || id === 'crossbow' || id === 'grenadeLauncher';
}
// The standard loadout defines the reserve capacity, including loose shells
// and bolts. Prefer the current/last gun, then the fewest magazines left.
function ammoSlot(p: PlayerState, k: Inventory, plan?: Supplies) {
  let slot = -1,
    least = Infinity;
  for (let i = 0; i < k.guns.length; i++) {
    const gun = k.guns[i],
      active = i === k.slot;
    if (!firearm(gun) || k.clips[i] < 0) continue;
    const reserve = (active ? p.reserve : k.spare[i]) + packed(p.pack, gun);
    if (reserve >= carries(gun, plan)) continue;
    if (active || i === k.lastFirearm) return i;
    const left = (reserve + (active ? p.ammo : k.clips[i])) / WEAPON_STATS[gun].magazine;
    if (left < least) {
      least = left;
      slot = i;
    }
  }
  return slot;
}
/** What a box gives him, for the gun in this slot. Or why it gives him nothing: he had his share of it, or carries all he can. */
export function boxGives(g: Game, p: PlayerState, k: Inventory, i: number): { slot: number; amount: number } | 'empty' | 'full' {
  const { loose, had } = g.s.pickups[i], plan = g.mission.supplies;
  // Where little lies about there is a share for each of them in it. Before, the first one there took it all.
  if (!loose && plan && plan !== 'full' && had?.includes(p.id)) return 'empty';
  const slot = ammoSlot(p, k, plan);
  if (slot < 0) return 'full';
  const weapon = k.guns[slot], available = (slot === k.slot ? p.reserve : k.spare[slot]) + packed(p.pack, weapon);
  // Leave a fallen man's last rounds for someone running low.
  if (loose && available + (slot === k.slot ? p.ammo : k.clips[slot]) > Math.max(3, WEAPON_STATS[weapon].magazine)) return 'full';
  return { slot, amount: Math.min(carries(weapon, plan) - available, loose ?? inBox(weapon, plan, !rounds(g, g.playerIndex(p.id)).left)) };
}
/**
 * What the key gives at a thing (`{ give }` in a mission): it goes to whoever pressed it. He drinks and feels better; he takes cartridges and has them.
 * Before, a bag or a chest appeared out of nothing beside the cup. Who is well drinks all the same, and who carries all he can finds the cartridges lying there.
 */
export function give(g: Game, reward: 'heal' | 'ammo', by: string, spare: Vec3) {
  const at = g.s.props.find((q) => q.id === by)?.position;
  if (!at) return;
  let p: PlayerState | undefined, best = Infinity;
  for (const q of g.s.players) {
    const d = q.health > 0 ? (q.id === g.runtime.usedBy(by) ? -1 : dist(q.position, at)) : Infinity;
    if (d < best) [p, best] = [q, d];
  }
  if (!p) return;
  if (reward === 'heal') {
    const amount = 100 - p.health;
    p.health = 100;
    if (amount > 0) g.events.push({ type: 'supply', player: p.id, reward, amount });
    return;
  }
  const k = g.s.kit[g.playerIndex(p.id)], plan = g.mission.supplies, slot = ammoSlot(p, k, plan);
  if (slot < 0) return void g.s.pickups.push({ reward, position: [...spare] });
  const weapon = k.guns[slot], has = (slot === k.slot ? p.reserve : k.spare[slot]) + packed(p.pack, weapon);
  const amount = Math.min(carries(weapon, plan) - has, inBox(weapon, plan, !rounds(g, g.playerIndex(p.id)).left));
  if (slot === k.slot) p.reserve += amount;
  else k.spare[slot] += amount;
  g.events.push({ type: 'supply', player: p.id, reward, amount, weapon });
}
function collect(g: Game, p: PlayerState, k: Inventory) {
  const items = g.s.pickups;
  for (let i = 0; i < items.length; i++) {
    const { position, reward } = items[i];
    if (reward !== 'heal' && reward !== 'ammo' && reward !== 'repair') continue;
    if (!reachable(g, p, position)) continue;
    if (reward === 'ammo') {
      const gives = boxGives(g, p, k, i);
      if (typeof gives === 'string') continue;
      const { slot, amount } = gives, weapon = k.guns[slot], plan = g.mission.supplies, shared = !items[i].loose && plan && plan !== 'full';
      if (slot === k.slot) p.reserve += amount;
      else k.spare[slot] += amount;
      g.events.push({ type: 'supply', player: p.id, reward, amount, weapon });
      if (shared) {
        const had = (items[i].had ??= []);
        had.push(p.id);
        if (g.s.players.some((q) => q.health > 0 && !had.includes(q.id))) continue;
      }
    } else if (reward === 'heal') {
      if (p.health >= 100) continue;
      const amount = 100 - p.health;
      p.health = 100;
      g.events.push({ type: 'supply', player: p.id, reward, amount });
    } else {
      let best = 36,
        chosen;
      for (const v of g.s.vehicles) {
        const d = dist(p.position, v.position);
        if (d >= best || v.health <= 0 || v.health >= handling[v.kind].hp) continue;
        if (
          g.world.covered(
            p.position[0],
            p.position[1] + 1,
            p.position[2],
            v.position[0],
            v.position[1] + 1,
            v.position[2],
          )
        )
          continue;
        best = d;
        chosen = v;
      }
      if (!chosen) continue;
      const amount = handling[chosen.kind].hp - chosen.health;
      chosen.health += amount;
      g.events.push({ type: 'supply', player: p.id, reward, amount });
    }
    items.splice(i--, 1);
  }
}
export function equip(p: PlayerState, k: Inventory, slot: number) {
  if (k.slot === slot || !k.guns[slot] || k.clips[slot] < 0) return;
  if (p.weapon === 'propane') k.cooldown = Math.min(k.cooldown, 7);
  if (k.slot >= 0) {
    k.clips[k.slot] = p.ammo;
    k.spare[k.slot] = p.reserve;
  }
  delete p.unarmed;
  if (firearm(k.guns[slot])) k.lastFirearm = slot;
  k.slot = slot;
  p.weapon = k.guns[slot];
  p.ammo = k.clips[slot];
  p.reserve = k.spare[slot];
  k.reload = 0;
  k.streak = 0;
  p.reloading = false;
}
/** What the key does now, and with `apply` it does it. */
export function interact(g: Game, p: PlayerState, k: Inventory, apply = false): UseAction | null {
  const o = offer(g, p, k);
  if (o && apply) act(g, p, k, o);
  return o?.use ?? null;
}
function touch(g: Game, p: PlayerState, prop: number) {
  const at: Vec3 = [...g.s.props[prop].position];
  if (g.runtime.activate(prop, true, p.id)) g.events.push({ type: 'touch', player: p.id, prop, at });
}
function picks(g: Game, p: PlayerState, k: Inventory, i: number) {
  const r = g.s.pickups[i].reward;
  if (isJunk(r)) return pocket(g, p, i);
  // Whoever has an empty gun in his hands takes the new one into them, not on his back.
  const empty = firearm(p.weapon) && !p.ammo && !p.reserve;
  takeGun(g, p, k, i);
  if (empty) swapGun(g, p, k, k.guns.indexOf(r as WeaponId));
}
/** Does what offer() has said, and nothing else. What wants to be held goes on by itself as long as he has hold of it: work, heavy things, a friend on the ground. */
function act(g: Game, p: PlayerState, k: Inventory, { use, on, held }: Offer) {
  if (use === 'drive') return void (on ? board(g, p, true, g.s.vehicles.find((v) => v.id === on[1])) : getsOut(g, p));
  if (use === 'drop') return void (p.carrying && g.runtime.act({ person: p.carrying, mode: 'drop' }));
  if (held || !on) return;
  const [kind, id] = on;
  if (kind === 'prop') { if (!waits(g, p, k, id)) touch(g, p, id); }
  else if (kind === 'person') {
    g.runtime.act({ person: g.s.people[id].id, mode: 'carry', player: p.id });
    k.lifted = g.s.time;
  } else if (kind === 'player') {
    const q = g.s.players[g.playerIndex(id)];
    if (use === 'take') receive(g, p, true);
    else if (q?.netTicks) {
      q.netTicks = 0;
      counter(g.s, 'cutNet');
    }
  } else if (kind === 'pickup') {
    if (!waits(g, p, k, id, false, true)) picks(g, p, k, id);
  } else if (kind === 'engine') shootEngine(g, p, g.s.army.view.id.indexOf(id));
}
/** A captured trebuchet fires along the operator's current bearing. */
function shootEngine(g: Game, p: PlayerState, i: number) {
  const a = g.s.army,
    b = a.view;
  if (i < 0) return;
  if (!(b.flags[i] & 16)) {
    b.flags[i] |= 16;
    a.wind[i] = 0;
    a.delay[i] = 0;
    g.events.push({ type: 'mission', id: g.mission.id, phase: 'captured' });
  }
  if (a.delay[i]) return;
  const speed = 25,
    angle = Math.max(0.2, Math.min(1.28, p.pitch + 0.59)),
    v = speed * Math.cos(angle);
  b.yaw[i] = p.yaw;
  a.delay[i] = 110;
  g.s.noise = 100;
  launch(g, 'boulder', [b.x[i], b.y[i] + 2.9, b.z[i]], [-Math.sin(p.yaw) * v, speed * Math.sin(angle), -Math.cos(p.yaw) * v], false, 325, 9.81, 'boulder', 7.5, 210, p.id);
}
function revive(g: Game, i: number) {
  const { players, kit } = g.s,
    p = players[i],
    k = kit[i];
  let by: number | null = null;
  for (let j = 0; j < players.length; j++) {
    const q = players[j];
    if (p.draggedBy === undefined && grips(g, q, 'player', p.id) && canRevive(g, q, p)) {
      by = q.id;
      break;
    }
  }
  // Whoever kneels beside a friend has his hands full. A blow or a shot that has begun still lands, but nobody begins a new one at him:
  // with four, one fall brought the next, and most missions had twice the falls of a player alone.
  if (by !== null) {
    const guard = guardOf(g, players.find((q) => q.id === by)!);
    guard.strike = Math.max(guard.strike, g.s.time + 12);
    guard.shot = Math.max(guard.shot, g.s.time + 12);
    guard.shove = Math.max(guard.shove, g.s.time + 12);
    guard.grab = Math.max(guard.grab, g.s.time + 12);
    guard.helps = g.s.time + 12;
  }
  const alone = by === null && players.length === 1 && k.self && !!(k.frame.buttons & B.use);
  // Alone the same, from the moment he begins: a blow already on its way lands while he still lies there, where it takes nothing. Begun later it met him as he stood up, before he could do anything (06, 19.37 s).
  if (alone) {
    const guard = guardOf(g, p);
    guard.strike = Math.max(guard.strike, g.s.time + 12);
    guard.shot = Math.max(guard.shot, g.s.time + 12);
    guard.shove = Math.max(guard.shove, g.s.time + 12);
    guard.grab = Math.max(guard.grab, g.s.time + 12);
    guard.helps = g.s.time + 12;
  }
  if (by !== null || alone) {
    if (++k.rescue >= (by === null ? 60 : 42)) {
      if (by === null) k.self = false;
      p.health = by === null ? 57 : 78;
      const friend = by === null ? undefined : players.find((q) => q.id === by);
      // Whoever helps up a friend gets his breath back as well, and nobody falls upon the two while they stand up. Nor upon somebody who gets himself up alone.
      if (friend) friend.health = Math.min(100, friend.health + 12);
      for (const q of friend ? [p, friend] : [p]) {
        const guard = guardOf(g, q);
        guard.strike = Math.max(guard.strike, g.s.time + 60);
        guard.shot = Math.max(guard.shot, g.s.time + 75);
        // Nor does anybody push him about or take hold of him: that was the thump he got three ticks after he was up.
        guard.shove = Math.max(guard.shove, g.s.time + 60);
        guard.grab = Math.max(guard.grab, g.s.time + 60);
        guard.helps = g.s.time + 60;
      }
      // A push begun before he fell stood still as long as he lay there, and went on when he stood.
      const army = g.s.army;
      for (let j = 0; j < army.view.count; j++) if (army.press[j] && army.target[j] === p.id) army.press[j] = army.pressKind[j] = 0;
      p.stance = 'crouch';
      p.motion = newMotion();
      k.rescue = 0;
      g.events.push({ type: 'playerRevived', player: p.id, by });
    }
  } else k.rescue = 0;
  // Nobody dies in the arms of the friend who is helping, and nobody while he is getting himself up: whoever begins in time and goes on gets there.
  if (by === null && !k.rescue && p.draggedBy === undefined && !--k.bleed && p.health === 0) p.stance = 'dead';
}
/** Ticks his arm takes back before a grenade leaves it, and for how long a press waits for a free hand: longer than the slowest bolt. */
const WINDS = 6, ASKED = 60;
function fire(g: Game, p: PlayerState, k: Inventory, id: WeaponId) {
  const w = WEAPON_STATS[id],
    o: Vec3 = [p.position[0], p.position[1] + ((p.vehicle === null ? undefined : seatEye(g.s.vehicles[p.vehicle])) ?? eyeHeight(p)) - 0.09, p.position[2]];
  if (id === 'knife' || id === 'poleaxe') k.meleeTick = g.s.time;
  else k.fireTick = g.s.time;
  const seed = g.random(),
    pattern = w.recoil[k.streak % w.recoil.length];
  const climb = Math.min(p.aiming ? (w.pellets > 1 ? 0.72 : 1.2) : 2.3, k.streak * 0.26);
  const [swayX, swayY] = sway(p);
  const yaw = p.yaw + pattern[0] * climb + swayX,
    pitch = p.pitch + pattern[1] * climb + swayY;
  const d: Vec3 = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  g.s.noise = Math.max(g.s.noise, w.noise);
  g.events.push({ type: 'shot', shooter: p.id, weapon: id, origin: o, direction: d, seed });
  k.cooldown += 1800 / w.rpm;
  // Every pull of the rope takes the gun off its mark.
  if (p.hooked !== undefined) k.cooldown = Math.max(k.cooldown, 21);
  k.streak++;
  k.since = 0;
  const ring = g.s.duel;
  if (ring?.accepted && ((id !== 'knife' && id !== 'poleaxe') || ring.player !== p.id)) rage(g, ring.soldier - 1);
  if (p.netTicks) {
    if (blade(p)) {
      p.netTicks = 0;
      counter(g.s, 'bladeNet');
    } else {
      p.netTicks = Math.max(0, p.netTicks - 56);
      if (!p.netTicks) counter(g.s, 'shotNet');
    }
    return;
  }
  if (id === 'knife' || id === 'poleaxe') {
    melee(g, p, false, id);
    return;
  }
  if (id === 'propane') {
    const low = !!(k.frame.buttons & B.crouch),
      speed = low ? (p.aiming ? 0 : 7) : 9;
    const x = -Math.sin(p.yaw),
      z = -Math.cos(p.yaw);
    const base = low ? p.position[1] + 0.31 : o[1];
    const reach = g.world.blocked(o[0] + x * 0.85, base - 0.3, o[2] + z * 0.85, 0.31, 0.6) ? 0 : 0.85;
    g.s.tanks.push({
      position: [o[0] + x * reach, base, o[2] + z * reach],
      velocity: [x * speed, low ? 0 : 3.2 + 4 * d[1], z * speed],
    });
    return;
  }
  if (id === 'grenadeLauncher' || id === 'grenade' || id === 'dynamite' || id === 'firework') {
    const speed = id === 'grenadeLauncher' ? 41 : id === 'firework' ? 36 : 17;
    const v: Vec3 = [d[0] * speed, d[1] * speed + (speed < 20 ? 4.4 : 1.6), d[2] * speed];
    launch(
      g,
      id === 'firework' ? 'rocket' : 'grenade',
      o,
      v,
      false,
      w.damage,
      id === 'firework' ? 1 : 9.81,
      id === 'grenadeLauncher' ? 'grenade' : id,
      id === 'dynamite' ? 8 : id === 'firework' ? 3.6 : 5.4,
      210,
      p.id,
    );
    return;
  }
  let obscured = false;
  for (const cloud of g.s.smoke) {
    const q = cloud.position,
      t = (q[0] - o[0]) * d[0] + (q[1] - o[1]) * d[1] + (q[2] - o[2]) * d[2];
    if (t >= 0 && t < 35 && dist(q, o) - t * t < cloud.radius ** 2) {
      obscured = true;
      break;
    }
  }
  const cone =
    // The rope jerks at him. One shot in five finds the hookman, so nobody frees himself quickly this way.
    (p.hooked !== undefined ? 0.14 : 0) +
    (p.blindTicks ? 0.12 : obscured ? 0.068 : 0) +
    w.spread * (p.aiming ? (w.pellets > 1 ? 0.78 : 0.17) : 1) * (p.stance === 'crouch' ? 0.73 : 1);
  const from = shotFrom(g, p, o);
  for (let i = 0; i < w.pellets; i++) {
    const a = g.random() * 1.46291808e-9,
      r = cone * Math.sqrt(g.random() / 4294967296);
    const h = yaw + r * Math.sin(a),
      v = pitch + r * Math.cos(a);
    shoot(g, id, from, [-Math.sin(h) * Math.cos(v), Math.sin(v), -Math.cos(h) * Math.cos(v)], p.id);
  }
}
export function playerTick(g: Game, i: number) {
  const p = g.s.players[i],
    k = g.s.kit[i],
    f = k.frame,
    b = f.buttons,
    pressed = b & ~k.previous;
  k.previous = b;
  if (p.stance === 'dead') return;
  if (p.stance === 'downed') revive(g, i);
  if (g.s.stroll) p.stroll = true;
  else if (p.stroll) delete p.stroll;
  const world = g.world,
    before = p.stunt?.kind,
    lay = !!p.floored;
  // A remote friend is several ticks away from his last snapshot. Do
  // not bend a predicted step around two different versions of him.
  world.steerCrew = !g.lag;
  world.crew = g.s.players;
  world.people = g.s.people;
  world.soldiers = g.s.army.view;
  // Online there can be none, or some that come late. Each belongs to a tick, and so does the ground under it.
  const moves = inOtherHands(p) ? [f] : (k.moves ?? [f]);
  moves.forEach((move, n) => {
    if (world.course) p.clock = ownTick(p.clock, g.s.time, world.course, p.position);
    const drop = falling(p, k.drop), down = -p.velocity[1];
    stepWithReaction(p, move, world, p);
    climbOut(g, p, move);
    const on = drop && lands(g, p, drop, down);
    if (on) k.drop = on;
    else if (k.drop) delete k.drop;
    // A burst can contain the use press and many steps after it. Walk those steps toward
    // the offered door, as on the client. Seats and all other actions still wait for grasp.
    if (n + 1 < moves.length && (pressed & move.buttons & B.use) && p.use === 'drive' && p.on?.[0] === 'car' && !p.boards && p.pack?.opened === undefined) {
      const found = offer(g, p, k);
      if (found?.use === 'drive' && found.on?.[1] === p.on[1]) startWalk(g, p, g.s.vehicles[p.on[1]]);
    }
  });
  // What has thrown him in this step was the ground, the piece or the push of a mission (bodies.ts). Everybody is told, and he is left alone until he stands.
  if (p.floored && !lay && p.vehicle === null) thrown(g, p);
  if (world.course) stuntChanged(g, p, before);
  if (p.leaves) leaving(g, p);
  const pressing = !!(pressed & B.use), due = arrives(g, p, k, pressing), found = grasp(g, p, k, pressing);
  // A second press on the way is the same wish again, and not another one.
  const hand = due && found?.on?.[0] === due[0] && (due[0] === 'pickup' || found.on[1] === due[1]) ? null : found;
  if (due) (due[0] === 'prop' ? touch(g, p, due[1]) : picks(g, p, k, due[1]));
  haul(g, p, k);
  if (g.s.people.length) tend(g, p, k);
  if (g.s.vehicles.length) jamming(g, p, k);
  if (!p.health && !k.bleed) return;
  const down = p.health <= 0;
  if (p.arming && (down || p.hooked !== undefined || p.floored || p.carrying || p.vehicle !== null || p.dragging !== undefined)) delete p.arming;
  if (k.lob && (down || p.floored || p.hooked !== undefined || p.carrying || p.holding || g.s.time - k.lob.at > ASKED)) { if (!p.holding) delete p.arming; delete k.lob; }
  // Both hands are under something level. Whoever reaches for his gun, falls or has to hold on lets it go.
  if (p.holding === 'tray' && (down || p.floored || p.vehicle !== null || p.stunt || p.swimming || p.netTicks || p.hooked !== undefined || p.dragging !== undefined || p.carrying || p.stance === 'mantle' || p.stance === 'dive' || p.stance === 'slide' ||
    ((!g.s.weaponsLowered || g.s.allowRaise) && pressed & (B.fire | B.aim | B.melee | B.throwItem)))) delete p.holding;
  if (p.pack?.opened !== undefined) {
    if (k.cooldown > 0) k.cooldown--;
    return;
  }
  if (!down && p.vehicle === null && g.s.pickups.length) collect(g, p, k);
  if (p.boards) boarding(g, p, f, pressed);
  // Not if the tick itself has just knocked him over or given him something else to hold.
  else if (!down && hand && p.dragging === undefined) act(g, p, k, hand);
  // On his back, or with somebody across his shoulders, he has no hand free.
  if (p.floored || p.carrying || p.under || p.holding === 'tray' || noHand(p)) {
    p.aiming = p.reloading = false;
    k.reload = k.stage = 0;
    if (k.cooldown > 0) k.cooldown--;
    return;
  }
  if (g.s.weaponsLowered) {
    if (g.s.allowRaise && b & (B.fire | B.aim | B.melee | B.throwItem)) g.s.weaponsLowered = false;
    else {
      p.aiming = false;
      return;
    }
  }
  if (p.vehicle !== null && !canUseWeaponInSeat(p.id, g.s.vehicles[p.vehicle])) return;
  const single = p.dragging !== undefined || p.hooked !== undefined || oneHand(p);
  if ((down || single) && k.guns.length) {
    let side = k.guns.indexOf('pistol');
    if (side < 0) side = k.guns.indexOf('revolver');
    if (side < 0 && down && g.mission.sidearm === false) side = k.slot;
    // One hand is on his collar. Without a sidearm there is nothing to fire.
    if (side < 0 && !down) return;
    if (side < 0) {
      side = k.guns.push('pistol') - 1;
      k.clips.push(15);
      k.spare.push(0);
      k.lent = true;
    }
    equip(p, k, side);
  } else {
    equip(p, k, slotOf(k, f.weaponSlot));
    backToGun(g, p, k);
  }
  if (k.slot < 0) {
    if (p.hooked !== undefined || oneHand(p)) return;
    // Bare hands can shove, kick and throw what they hold.
    if (k.cooldown > 0) k.cooldown--;
    else if (!down && tossing(g, p, k)) return;
    else if (!down && pressed & (B.melee | B.fire)) {
      const kick = !!(b & B.sprint);
      k.meleeTick = g.s.time;
      melee(g, p, kick);
      k.cooldown = kick ? 21 : 13;
    }
    return;
  }
  if (++k.since > 9) k.streak = 0;
  if (k.cooldown > 0) k.cooldown -= 1;
  else k.cooldown = 0;
  const w = WEAPON_STATS[p.weapon],
    armed = !!w.reload.length;
  // A second pull at arm's length works like the melee key. Never turn
  // the last shot, a held trigger or an automatic reload into a shove.
  const dry = armed && !p.ammo && !p.reserve && !p.reloading && !p.arming && p.vehicle === null;
  if (!down && !single && k.cooldown <= 0 && (pressed & B.melee || (dry && pressed & B.fire))) {
    const kick = !!(b & B.sprint);
    const hit = melee(g, p, kick);
    if (!(pressed & B.melee)) {
      // Nobody at arm's length: whatever else he has, instead of a click.
      if (!hit) return void swapGun(g, p, k, nextGun(k));
      if (p.motion) p.motion.buttons |= B.melee;
    }
    k.meleeTick = g.s.time;
    k.cooldown = kick ? 21 : 13;
    return;
  }
  if (!down && !single && k.cooldown <= 0 && tossing(g, p, k)) return;
  // Pressed while he still racks the gun, it is kept: the throw comes as soon as the hand is free. On foot the arm goes back first, and everybody sees it.
  if (!down && !single && pressed & B.throwItem && k.grenades && !k.lob) k.lob = { at: g.s.time, left: p.vehicle === null ? WINDS : 0 };
  if (k.lob && !single && k.cooldown <= 0) {
    if (k.lob.left-- > 0) {
      p.arming = true;
      p.reloading = false;
      k.reload = k.stage = 0;
      return;
    }
    delete k.lob;
    delete p.arming;
    k.grenades--;
    fire(g, p, k, 'grenade');
    return;
  }
  if (p.reloading && w.perShell && p.ammo && b & B.fire) {
    p.reloading = false;
    k.reload = 0;
  }
  if (p.reloading) {
    // Remembered in every tick, so it does not matter who breaks it off, or how.
    const far = k.stage === 2 && !w.perShell ? 2 : k.stage === 1 && !p.ammo ? 1 : 0;
    if (far) (k.half ??= {})[p.weapon] = far;
    else if (k.half) delete k.half[p.weapon];
    if (--k.reload > 0) return;
    const step = w.reload[k.stage];
    if (step.action === 'insert') {
      const n = Math.min(p.reserve, w.perShell ? 1 : w.magazine - p.ammo);
      p.reserve -= n;
      p.ammo += n;
      if (w.perShell && p.ammo < w.magazine && p.reserve) {
        k.reload = step.ticks;
        return;
      }
    }
    if (++k.stage < w.reload.length) {
      k.reload = w.reload[k.stage].ticks;
      return;
    }
    p.reloading = false;
    if (k.half) delete k.half[p.weapon];
  }
  const half = k.half?.[p.weapon] ?? 0;
  if (armed && ((half === 2 && p.ammo > 0) || (p.reserve > 0 && p.ammo < w.magazine && (pressed & B.reload || !p.ammo)))) {
    p.reloading = true;
    k.stage = half === 2 && !p.ammo ? 0 : half;
    k.reload = w.reload[k.stage].ticks;
    return;
  }
  if (b & B.fire && k.cooldown <= 0 && (!armed || p.ammo > 0)) {
    if (armed) --p.ammo;
    fire(g, p, k, p.weapon);
  }
}
