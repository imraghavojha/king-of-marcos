import { Button as B, type PlayerState, type Vec3, type WeaponId, type UseAction } from '../shared/types.ts';
import { noHand, oneHand, sway } from '../shared/stunts.ts';
import { hanging, stuntChanged } from './heave.ts';
import { climbOut } from './wedged.ts';
import { stepWithReaction } from '../shared/backstep.ts';
import { inOtherHands, eyeHeight, flatWorld, newMotion } from '../shared/movement.ts';
import { WEAPON_STATS } from '../shared/weapons.ts';
import { rounds } from './ease.ts';
import { carries, comesWith, grenades, inBox, type Supplies } from '../shared/supplies.ts';
import { receive } from './pack.ts';
import { packed } from '../shared/pockets.ts';
import { blade, rage, isGun } from './specialists.ts';
import { launch, melee, shoot } from './combat.ts';
import { canReach, haul } from './drag.ts';
import { heavyNear } from './blocks.ts';
import { guardOf } from './pressure.ts';
import { fainted, tend } from './burden.ts';
import { pocket, tossing } from './toss.ts';
import { alone, canFree } from './hook.ts';
import { jamming, pedal } from './truck.ts';
import { isJunk } from '../shared/toss.ts';
import { enter, exit, handling } from './vehicles.ts';
import { ownGun, takeGun, usefulGun, backToGun, nextGun, slotOf, swapGun } from './guns.ts';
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
export function reachable(g: Game, p: PlayerState, pos: Vec3) {
  const [x, y, z] = p.position;
  return dist(p.position, pos) <= 4 && !g.world.covered(x, y + 1, z, pos[0], pos[1] + 0.16, pos[2]);
}
function collect(g: Game, p: PlayerState, k: Inventory) {
  const items = g.s.pickups;
  for (let i = 0; i < items.length; i++) {
    const { position, reward } = items[i];
    if (reward !== 'heal' && reward !== 'ammo' && reward !== 'repair') continue;
    if (!reachable(g, p, position)) continue;
    if (reward === 'ammo') {
      const plan = g.mission.supplies, loose = items[i].loose, shared = !loose && plan && plan !== 'full';
      // Where little lies about there is a share for each of them in it. Before, the first one there took it all.
      if (shared && items[i].had?.includes(p.id)) continue;
      const slot = ammoSlot(p, k, plan);
      if (slot < 0) continue;
      const weapon = k.guns[slot],
        available = (slot === k.slot ? p.reserve : k.spare[slot]) + packed(p.pack, weapon);
      // Leave a fallen man's last rounds for someone running low.
      if (loose && available + (slot === k.slot ? p.ammo : k.clips[slot]) > Math.max(3, WEAPON_STATS[weapon].magazine)) continue;
      const amount = Math.min(carries(weapon, plan) - available, loose ?? inBox(weapon, plan, !rounds(g, g.playerIndex(p.id)).left));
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
function canRevive(g: Game, p: PlayerState, other: PlayerState) {
  return (
    p.health > 0 &&
    other.stance === 'downed' &&
    dist(p.position, other.position) < 5 &&
    !g.world.covered(
      other.position[0],
      other.position[1] + 0.6,
      other.position[2],
      p.position[0],
      p.position[1] + 1,
      p.position[2],
    )
  );
}
// One ordered query for both the post-tick prompt and the rising edge of use.
// A hold-to-revive is advanced by the downed player, never by a preview.
export function interact(g: Game, p: PlayerState, k: Inventory, apply = false): UseAction | null {
  if (!p.health) return p.stance === 'downed' && g.s.players.length === 1 && k.self ? 'help' : null;
  if (p.dragging !== undefined) return 'drag';
  // With both hands on something that he is raising, the key is still what raises it.
  if (p.stunt?.kind === 'climb' && g.world.course?.def.lines?.[p.stunt.on]?.raise) return g.runtime.interact(p.position, 'use', false) ? 'work' : null;
  if (p.stunt && p.stunt.kind !== 'skid') return p.stunt.kind === 'grip' ? 'help' : null;
  if (hanging(g, p)) return 'help';
  // Use and melee both tear at the hook. With a friend about, only he can help.
  if (p.hooked !== undefined) return alone(g, p) ? 'pull' : null;
  if (canFree(g, p)) return 'free';
  // The word says what the key does for somebody moving the way he moves now.
  const back = k.frame.moveY < -0.3;
  for (const other of g.s.players) if (canRevive(g, p, other)) return back && canReach(g, p, other.position) ? 'drag' : 'help';
  if (p.vehicle !== null) {
    if (apply) exit(g, p, true);
    return 'drive';
  }
  for (const other of g.s.players)
    if (
      other !== p &&
      other.netTicks &&
      dist(other.position, p.position) < 5 &&
      !g.world.covered(
        p.position[0],
        p.position[1] + 1,
        p.position[2],
        other.position[0],
        other.position[1] + 1,
        other.position[2],
      )
    ) {
      if (!apply) return 'help';
      other.netTicks = 0;
      counter(g.s, 'cutNet');
      return 'help';
    }
  if (p.carrying) {
    if (apply) g.runtime.act({ person: p.carrying, mode: 'drop' });
    return 'drop';
  }
  if (fainted(g, p)) return 'help';
  for (const h of g.s.people)
    if (
      h.kind === 'wounded' &&
      h.health !== 0 &&
      h.mode !== 'carry' &&
      h.mode !== 'drag' &&
      dist(h.position, p.position) < 5 &&
      g.runtime.canCarry(p, h.position)
    ) {
      if (apply) {
        g.runtime.act({ person: h.id, mode: 'carry', player: p.id });
        k.lifted = g.s.time;
      }
      return back ? 'drag' : 'carry';
    }
  if (receive(g, p, apply)) return 'take';
  if (heavyNear(g, p) >= 0) return 'drag';
  if (g.runtime.interact(p.position, 'use', apply)) return 'work';
  // Of two rifles side by side he takes his own.
  for (let n = -1, own = ownGun(g, p, k); n < g.s.pickups.length; n++) {
    const i = n < 0 ? own : n;
    if (i < 0) continue;
    const pick = g.s.pickups[i],
      r = pick.reward;
    if (r === 'heal' || r === 'repair' || r === 'ammo' || r === p.holding || !reachable(g, p, pick.position)) continue;
    if (!isJunk(r) && !usefulGun(g, p, k, r)) continue;
    if (!apply) return 'take';
    if (isJunk(r)) {
      pocket(g, p, i);
      return 'take';
    }
    // Whoever has an empty gun in his hands takes the new one into them, not on his back.
    const empty = firearm(p.weapon) && !p.ammo && !p.reserve;
    takeGun(g, p, k, i);
    if (empty) swapGun(g, p, k, k.guns.indexOf(r));
    return 'take';
  }
  // A captured trebuchet fires along the operator's current bearing.
  const a = g.s.army,
    b = a.view;
  for (let i = 0; i < b.count; i++) {
    if (
      !a.hp[i] ||
      b.engine[i] !== 1 ||
      (b.x[i] - p.position[0]) ** 2 + (b.z[i] - p.position[2]) ** 2 > 9 ||
      Math.abs(b.y[i] - p.position[1]) > 2
    )
      continue;
    if (b.flags[i] & 16 && a.delay[i]) continue;
    if (!apply) return 'work';
    if (!(b.flags[i] & 16)) {
      b.flags[i] |= 16;
      a.wind[i] = 0;
      a.delay[i] = 0;
      g.events.push({ type: 'mission', id: g.mission.id, phase: 'captured' });
    }
    if (!a.delay[i]) {
      const speed = 25,
        angle = Math.max(0.2, Math.min(1.28, p.pitch + 0.59)),
        v = speed * Math.cos(angle);
      b.yaw[i] = p.yaw;
      a.delay[i] = 110;
      g.s.noise = 100;
      launch(
        g,
        'boulder',
        [b.x[i], b.y[i] + 2.9, b.z[i]],
        [-Math.sin(p.yaw) * v, speed * Math.sin(angle), -Math.cos(p.yaw) * v],
        false,
        325,
        9.81,
        'boulder',
        7.5,
        210,
        p.id,
      );
    }
    return 'work';
  }
  // Held, not pressed. See jamming().
  if (pedal(g, p)) return 'jam';
  if (enter(g, p, apply)) return 'drive';
  return g.runtime.canWork(p) ? 'work' : null;
}
function revive(g: Game, i: number) {
  const { players, kit } = g.s,
    p = players[i],
    k = kit[i];
  let by: number | null = null;
  for (let j = 0; j < players.length; j++) {
    const q = players[j];
    if (p.draggedBy === undefined && kit[j].frame.buttons & B.use && canRevive(g, q, p)) {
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
    guard.helps = g.s.time + 12;
  }
  if (by !== null || (players.length === 1 && k.self && k.frame.buttons & B.use)) {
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
        guard.helps = g.s.time + 60;
      }
      p.stance = 'crouch';
      p.motion = newMotion();
      k.rescue = 0;
      g.events.push({ type: 'playerRevived', player: p.id, by });
    }
  } else k.rescue = 0;
  // Nobody dies in the arms of the friend who is helping.
  if (by === null && p.draggedBy === undefined && !--k.bleed && p.health === 0) p.stance = 'dead';
}
function fire(g: Game, p: PlayerState, k: Inventory, id: WeaponId) {
  const w = WEAPON_STATS[id],
    o: Vec3 = [p.position[0], p.position[1] + eyeHeight(p) - 0.09, p.position[2]];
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
  for (let i = 0; i < w.pellets; i++) {
    const a = g.random() * 1.46291808e-9,
      r = cone * Math.sqrt(g.random() / 4294967296);
    const h = yaw + r * Math.sin(a),
      v = pitch + r * Math.cos(a);
    shoot(g, id, o, [-Math.sin(h) * Math.cos(v), Math.sin(v), -Math.cos(h) * Math.cos(v)], p.id);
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
  const bare = !world.course && !world.boxes.length && !world.ground && !world.lot && !world.ladders?.length && !world.boats?.length && !world.under;
  // Online there can be none, or some that come late. Each belongs to a tick, and so does the ground under it.
  const moves = inOtherHands(p) ? [f] : (k.moves ?? [f]);
  moves.forEach((move) => {
    if (world.course) p.clock = ownTick(p.clock, g.s.time, world.course, p.position);
    const drop = falling(p, k.drop), down = -p.velocity[1];
    stepWithReaction(p, move, bare ? { ...flatWorld, steerCrew: world.steerCrew, crew: world.crew, people: world.people, soldiers: world.soldiers } : world, p);
    if (!bare) climbOut(g, p, move);
    const on = drop && lands(g, p, drop, down);
    if (on) k.drop = on;
    else if (k.drop) delete k.drop;
  });
  // What has thrown him in this step was the ground, the piece or the push of a mission (bodies.ts). Everybody is told, and he is left alone until he stands.
  if (p.floored && !lay && p.vehicle === null) thrown(g, p);
  if (world.course) stuntChanged(g, p, before);
  haul(g, p, k);
  if (g.s.people.length) tend(g, p, k);
  if (g.s.vehicles.length) jamming(g, p, k);
  if (!p.health && !k.bleed) return;
  const down = p.health <= 0;
  if (p.arming && (down || p.hooked !== undefined || p.floored || p.carrying || p.vehicle !== null || p.dragging !== undefined)) delete p.arming;
  if (p.pack?.opened !== undefined) {
    if (k.cooldown > 0) k.cooldown--;
    return;
  }
  if (!down && p.vehicle === null && g.s.pickups.length) collect(g, p, k);
  if (!down && pressed & B.use) interact(g, p, k, true);
  // On his back, or with somebody across his shoulders, he has no hand free.
  if (p.floored || p.carrying || p.under || noHand(p)) {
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
  if (p.vehicle !== null && g.s.vehicles[p.vehicle].occupants[0] === p.id) return;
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
    // Bare hands can shove and kick.
    if (k.cooldown > 0) k.cooldown--;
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
  if (!down && !single && pressed & B.throwItem && k.grenades && k.cooldown <= 0) {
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
