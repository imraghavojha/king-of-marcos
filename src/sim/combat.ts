import { jostle, wave } from './jostle.ts';
import { blown, lastThrow, THROWS } from './felled.ts';
import { resting } from './control.ts';
import { blastParked, strikeParked } from './parked-combat.ts';
import { blastTrees } from './trees.ts';
import { THICK } from '../shared/trunks.ts';
import { bandsHear } from './bands.ts';
import { withdrawReserves } from './roles.ts';
import { UNITS, WEAPONS } from '../shared/constants.ts';
import { toLocal, toWorld } from '../shared/course.ts';
import { eyeHeight } from '../shared/movement.ts';
import { damageAt, WEAPON_STATS } from '../shared/weapons.ts';
import type { PlayerState, Vec3, WeaponId } from '../shared/types.ts';
import { movedWith } from '../shared/vehicle.ts';
import type { Game } from './index.ts';
import { anim, counter, dist, unit as U, type Blast, type Cause, type Missile, type Part } from './state.ts';
import { rage, isGun } from './specialists.ts';
import { exit } from './vehicles.ts';
import { knock, pushed, spare } from './pressure.ts';
import { blasted } from './nerve.ts';
import { contactPlayer, DEAD, letGo, limb, maim, struck, type Limb } from './body.ts';
import { MAIL, strength, wears } from './armour.ts';
import { leads } from './answers.ts';
import { kickAway } from './kick.ts';
import { LOOSE } from './rest.ts';
import { jolt } from './burden.ts';
import { landed } from './toss.ts';
import { isJunk } from '../shared/toss.ts';
import { burst, chargeOnPath } from './charges.ts';

// Sliding one-second window, including ricochets into another player's path.
export function rangedHit(g: Game, p: PlayerState) {
  const times = g.s.kit[g.playerIndex(p.id)].hits;
  if (g.s.time - times[0] < 30) return false;
  times[0] = times[1];
  times[1] = g.s.time;
  return true;
}
/** Where the gun of somebody who goes down comes to lie: an arm's length to his right or left, on the same floor, with nothing between. Not on him: he lies there. */
function besideHim(g: Game, p: PlayerState): Vec3 {
  const [x, y, z] = p.position, c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  for (const [side, on] of [[1.15, 0], [-1.15, 0], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]]) {
    const X = x + c * side - s * on, Z = z - s * side - c * on, h = g.world.groundHeight(X, Z, y + 0.41);
    if (Math.abs(h - y) < 0.3 && !g.world.blocked(X, h + 0.1, Z, 0.35, 0.5) && !g.world.covered(x, y + 1, z, X, h + 0.16, Z)) return [X, h, Z];
  }
  return [x, y, z];
}
/** It costs him so much, and he and everybody else are told. Nothing else: no car takes it for him, and nobody goes down. */
export function bruise(g: Game, p: PlayerState, amount: number, from: Vec3) {
  amount = Math.min(p.health, Math.ceil(amount));
  p.health -= amount;
  g.events.push({ type: 'playerHurt', player: p.id, from, amount });
  jolt(g, p, amount, from);
}
/** `soft`: blows, arrows and fire, which together can take only so much per second. Falls, blasts and vehicles are not. */
export function hurt(g: Game, whom: PlayerState, amount: number, from: Vec3, pierce = false, soft = false) {
  // A mission may hold a copy of him, from a list of its own. The blow is for the man himself.
  const p = g.s.players[g.playerIndex(whom.id)];
  if (!p || p.health <= 0) return;
  // Whoever has been thrown is not struck before he stands again.
  if (soft && resting(g, p)) return;
  const { safe } = g.s.kit[g.s.players.indexOf(p)];
  if (safe && g.s.time < safe.until) return;
  if (p.vehicle !== null) {
    const car = g.s.vehicles[p.vehicle];
    car.health = Math.max(0, car.health - amount * 2);
    // A car that burns covers nobody, and nobody is put out of it: that he does himself.
    if (car.health && !pierce && car.kind !== 'horse' && car.kind !== 'dirtBike') return;
  }
  // Whoever hangs from a wall cannot step aside. Bolts frighten him there more than they hurt.
  if (soft && p.stunt && p.stunt.kind !== 'skid') amount *= 0.35;
  if (soft) amount = spare(g, p, Math.ceil(amount));
  if (amount <= 0) return;
  bruise(g, p, amount, from);
  if (!p.health) {
    const k = g.s.kit[g.s.players.indexOf(p)];
    k.fell = k.slot;
    delete k.beside;
    if (isGun(p.weapon) && p.weapon !== 'pistol' && p.weapon !== 'revolver' && g.mission.sidearm !== false) {
      const lies = besideHim(g, p);
      k.beside = [p.position[0] - lies[0], p.position[2] - lies[2]];
      g.s.pickups.push({ position: lies, reward: p.weapon, owner: p.id });
      // Preserve the host's slot numbers until the dropped gun is recovered.
      k.clips[k.slot] = -1;
      k.spare[k.slot] = p.reserve;
      let side = k.guns.findIndex((id) => id === 'pistol' || id === 'revolver');
      if (side < 0) {
        side = k.guns.push('pistol') - 1;
        k.clips.push(15);
        k.spare.push(0);
        k.lent = true;
      }
      k.slot = side;
      p.weapon = k.guns[side];
      p.ammo = k.clips[side];
      p.reserve = k.spare[side];
      p.reloading = false;
      k.reload = k.stage = 0;
    }
    exit(g, p);
    p.stance = 'downed';
    if (g.s.players.length === 1) withdrawReserves(g);
    // Alone he can help himself once, if he is quick. After that it is two seconds to the checkpoint.
    k.bleed = g.s.players.length > 1 ? 600 : k.self ? 240 : 60;
    k.rescue = 0;
    g.events.push({ type: 'playerDowned', player: p.id });
  }
}
export function wound(g: Game, i: number, amount: number, impulse: Vec3, cause: Cause, hit?: { part?: Limb; at?: Vec3 }) {
  const a = g.s.army,
    v = a.view;
  if (a.hp[i] <= 0) return;
  const kind = v.unit[i],
    s = g.s;
  if (kind === U.boss && g.runtime.guardBoss()) return;
  if (kind === U.duelist && (cause === 'bullet' || cause === 'blast' || cause === 'vehicle')) rage(g, i);
  if (kind === U.hornblower && a.special[i]) {
    a.disabled[i] = 1;
    counter(s, 'hornStopped');
  }
  if (kind === U.climber && a.climb[i]) {
    a.climb[i] = 0;
    a.vy[i] = -3;
    counter(s, 'climberFall');
  }
  if (kind >= U.pavise && (a.wind[i] || a.special[i]) && !(kind === U.porter && v.shield[i] && cause === 'bullet'))
    counter(s, UNITS[kind] + 'Interrupted');
  if (kind === U.surgeon && a.special[i]) counter(s, 'rescueStopped');
  a.special[i] = 0;
  if ((kind === U.pavise || kind === U.porter) && (cause === 'blast' || cause === 'vehicle')) {
    if (v.shield[i]) counter(s, 'shieldBlasted');
    letGo(g, i, true, impulse);
    v.shield[i] = 0;
    v.flags[i] &= ~1;
    a.disabled[i] = 1;
  }
  if (kind === U.looter && a.loot[i]) {
    const owner = s.looted?.[v.id[i]];
    s.pickups.push({ position: [v.x[i], v.y[i], v.z[i]], reward: WEAPONS[a.loot[i] - 1], ...(owner !== undefined && { owner }) });
    if (s.looted) delete s.looted[v.id[i]];
    a.loot[i] = 0;
    a.disabled[i] = 1;
    counter(s, 'gunRecovered');
  }
  a.hp[i] -= amount;
  if (a.hp[i] > 0) {
    // Whoever plays dead bears it and lies still. A stagger had him on his feet within a quarter of a second, and down again.
    if (cause === 'bullet' && a.maimed[i] & DEAD) return;
    if (cause !== 'fire' && !v.engine[i] && !(kind === U.porter && v.shield[i])) {
      a.vx[i] += impulse[0];
      a.vz[i] += impulse[2];
      a.vy[i] = Math.max(0, impulse[1]);
      a.stun[i] = Math.max(a.stun[i], amount > 50 || cause === 'vehicle' ? 14 : 6);
      a.morale[i] -= amount * 0.22;
      a.wind[i] = 0;
      if (amount) struck(g, i, cause, hit);
    }
    return;
  }
  a.hp[i] = 0;
  a.stun[i] = 0;
  // Wherever he was, on a rung, in a throw, led by a script: what does not hold him lets him fall. See rest.ts.
  a.aboard[i] = LOOSE;
  a.vy[i] = 0;
  if (kind === U.duelist && s.duel?.soldier === i + 1) {
    if (s.duel.accepted) counter(s, 'duelWon');
    s.duel = null;
  }
  if (kind === U.falconer) counter(s, 'handlerStopped');
  v.anim[i] = anim.death;
  v.phase[i] = 0;
  a.fallen[i] = s.time + 1;
  g.s.kills++;
  g.events.push({
    type: 'soldierDeath',
    soldier: v.id[i],
    unit: UNITS[v.unit[i]],
    look: v.look[i],
    position: [v.x[i], v.y[i], v.z[i]],
    yaw: v.yaw[i],
    impulse,
    cause,
  });
  const u = v.unit[i],
    shock = leads(g, v.id[i], u) || u === U.boss ? 59 : u === U.cavalry ? 32 : cause === 'blast' ? 18 : 8;
  for (let j = 0; j < v.count; j++) {
    if (a.hp[j] > 0 && (v.x[i] - v.x[j]) ** 2 + (v.z[i] - v.z[j]) ** 2 < 169)
      a.morale[j] = Math.max(-20, a.morale[j] - shock);
  }
}

/** The share of a bullet that still hurts through armour that stopped it. */
const BLUNT = 0.3,
  /** So much of what his door stops tears it out of his hands. */
  DOOR = 210;
function armor(g: Game, i: number, part: Part, point: Vec3, d: Vec3, side: number, pen: number, damage: number) {
  const v = g.s.army.view,
    u = v.unit[i],
    yaw = v.yaw[i];
  const facing = d[0] * Math.sin(yaw) + d[2] * Math.cos(yaw);
  const h = point[1] - v.y[i];
  const heavy = u === U.pavise || u === U.porter;
  if (heavy && v.shield[i] && facing < 0.25) counter(g.s, 'flankedShield');
  const quadrant = 1 << ((side > 0 ? 1 : 0) + (h > 1 ? 2 : 0));
  if (
    v.shield[i] & quadrant &&
    facing > 0.25 &&
    h > (heavy ? 0.08 : 0.32) &&
    h < (heavy ? 1.96 : v.engine[i] === 5 ? 2.2 : 1.54)
  ) {
    if (heavy && pen < 2.2) {
      g.events.push({
        type: 'impact',
        surface: 'metal',
        position: point,
        normal: [-d[0], 0, -d[2]],
        energy: damage,
        seed: g.random(),
      });
      // Every hit goes into his arm. A handful of them, and the door slips out of his hands and falls before his feet. A pavise stands by itself.
      if (u === U.porter) {
        const key = `door/${v.id[i]}`,
          sum = (g.s.counters[key] ?? 0) + damage;
        if (sum < DOOR) g.s.counters[key] = sum;
        else {
          delete g.s.counters[key];
          letGo(g, i, true, [d[0] * 1.2, 0, d[2] * 1.2], point);
          g.s.army.wind[i] = 0;
          g.s.army.stun[i] = Math.max(g.s.army.stun[i], 8);
        }
      }
      return -1;
    }
    // The last board goes: what is left of it falls from his arm.
    if (v.shield[i] === quadrant && !v.engine[i] && !heavy) letGo(g, i, true, [d[0] * 1.2, 0, d[2] * 1.2], point);
    v.shield[i] &= ~quadrant;
    if (!v.shield[i]) v.flags[i] &= ~1;
    g.events.push({
      type: 'impact',
      surface: 'wood',
      position: point,
      normal: [-d[0], 0, -d[2]],
      energy: damage,
      seed: g.random(),
    });
    pen -= heavy ? 2 : v.engine[i] === 5 ? 3 : 1.05;
    if (pen <= 0) return -1;
  }
  const visor = part === 'head' && h < 1.68 && facing > 0.55;
  const worn = visor ? 0 : wears(g.s.army.armour[i], part, h);
  if (!worn) return pen;
  const angle = Math.abs(facing);
  const resistance = strength(worn, part) / Math.max(0.19, angle);
  g.events.push({
    type: 'impact',
    surface: worn === MAIL ? 'mail' : 'plate',
    position: point,
    normal: [-Math.sin(yaw), 0, -Math.cos(yaw)],
    energy: damage,
    seed: g.random(),
  });
  if (pen > resistance) return pen - resistance;
  // Stopped, but he felt it. It does not make him stagger, or a fast pistol would hold a knight in place.
  if (u !== U.boss || !g.runtime.guardBoss()) {
    const a = g.s.army,
      felt = damage * BLUNT;
    if (a.hp[i] > felt) a.hp[i] -= felt;
    else wound(g, i, felt, [d[0], 0, d[2]], 'bullet');
  }
  return -1;
}

/**
 * Online: where the shooter saw soldier i, in g.past. False: where he is. A piece of the course that carries the man has moved on since then, and on the
 * shooter's screen he stands on it where it is by now (client/core/riders.ts), so he is looked for there. `last`: the tick at which the men stand.
 */
export function sawAt(g: Game, shooter: number, i: number, last = g.s.time - 1) {
  if (!g.lag?.rewind(shooter, g.s.army.view.id[i], g.past)) return false;
  const c = g.world.course, v = g.s.army.view;
  if (!c?.def.pieces?.length || !g.lag.depth) return true;
  const on = c.under([v.x[i], v.y[i], v.z[i]], last);
  if (on < 0 || (!c.moving(on, last) && !c.moving(on, last + 1))) return true;
  const at = toWorld(c.pose(on, g.s.players.find((p) => p.id === shooter)?.clock ?? g.s.time), toLocal(c.poseAt(on, last - g.lag.depth(shooter)), [g.past[0], g.past[1], g.past[2]]));
  for (let k = 0; k < 3; k++) g.past[k] = at[k];
  return true;
}
/**
 * Online: from where he shot, as he saw it. Whoever rides along or stands on a deck is drawn where the vehicle is drawn, and that is as old as the men he aims at.
 * From where it is by now his round would pass metres ahead of them: at 80 km/h one in nineteen struck. Whoever drives sees his car where it really is.
 */
export function shotFrom(g: Game, p: PlayerState, o: Vec3): Vec3 {
  const v = g.s.vehicles[p.vehicle ?? p.deck ?? -1], then = v && (p.vehicle === null || v.occupants[0] !== p.id) ? g.lag?.ride?.(p.id, v.id) : null;
  return then ? movedWith(v, then, o) : o;
}
/** Walk intersections in increasing depth, spending energy once per body or panel. */
export function shoot(g: Game, weapon: WeaponId, o: Vec3, d: Vec3, shooter = -1) {
  const w = WEAPON_STATS[weapon],
    a = g.s.army,
    v = a.view,
    world = g.world;
  // Big pieces stop a round as the earth does.
  const earth = world.terrainRay(o, d, w.range),
    piece = world.course ? world.course.ray(...o, ...d, Math.min(earth, w.range)) : -1,
    solid = piece < 0 ? earth : world.course!.distance,
    // And so does a trunk.
    trunk = world.trees ? world.trees.ray(...o, ...d, Math.min(solid, w.range)) : -1,
    ground = trunk < 0 ? solid : world.trees!.distance,
    face: Vec3 = trunk >= 0 ? [world.trees!.nx, 0, world.trees!.nz] : piece < 0 ? [0, 1, 0] : [...world.course!.normal],
    stone = trunk >= 0 ? 'wood' : piece < 0 ? null : world.course!.surface;
  const horizontal = Math.max(0.001, Math.sqrt(d[0] ** 2 + d[2] ** 2));
  let pen = w.penetration,
    start = 0,
    ignore = -1,
    scale = 1;
  for (let pass = 0; pass < 14 && pen > 0 && start < w.range; pass++) {
    const panel = world.ray(
      o[0] + d[0] * start,
      o[1] + d[1] * start,
      o[2] + d[2] * start,
      ...d,
      w.range - start,
      ignore,
    );
    const car = world.lot?.ray(
      o[0] + d[0] * start,
      o[1] + d[1] * start,
      o[2] + d[2] * start,
      ...d,
      Math.min(world.distance, ground - start),
    );
    let nearest = car ? start + world.lot!.distance : Math.min(start + world.distance, ground),
      id = -1,
      side = 0,
      part: Part = 'torso';
    for (let i = 0; i < v.count; i++) {
      if (a.hp[i] <= 0) continue;
      const past = sawAt(g, shooter, i);
      const x = (past ? g.past[0] : v.x[i]) - o[0],
        z = (past ? g.past[2] : v.z[i]) - o[2];
      const t = (x * d[0] + z * d[2]) / Math.max(0.001, d[0] ** 2 + d[2] ** 2);
      if (t < start || t >= nearest) continue;
      const off = (x * d[2] - z * d[0]) / horizontal,
        r = Math.abs(off),
        dog = v.unit[i] === U.dog;
      const h =
          (o[1] + t * d[1] - (past ? g.past[1] : v.y[i])) *
          (v.anim[i] === anim.kneel && a.carUntil[i] > g.s.time ? 1.6 : 1),
        engine = v.engine[i];
      if (engine ? r > 1.25 || h < 0 || h > (engine === 4 ? 5 : 2.3) : r > 0.41 || h < 0 || h > (dog ? 0.83 : 1.88))
        continue;
      // Half a wall: through the frame there is nothing yet.
      if (engine === 5 && v.flags[i] & 16 && v.phase[i] < 1) {
        const front = d[0] * Math.sin(v.yaw[i]) + d[2] * Math.cos(v.yaw[i]) >= 0;
        if (!(v.shield[i] & (1 << ((off > 0 === front ? 1 : 0) + (h > 1 ? 2 : 0))))) continue;
      }
      let body: Part = 'torso';
      if (!engine && !dog) {
        if (h > 1.52) {
          if (r > 0.19) continue;
          body = 'head';
        } else if (h < 0.78) {
          if (r > 0.26) continue;
          body = 'leg';
        } else if (r > 0.255) body = 'arm';
      }
      nearest = t;
      id = i;
      side = off;
      part = body;
    }
    // Resolve prop and bird hits at their true depth so opaque cover still wins.
    let prop = -1,
      bird = -1;
    for (let j = 0; j < g.s.props.length; j++) {
      const def = g.mission.props![j],
        p = g.s.props[j];
      if (!p.active || def.via !== 'shot') continue;
      const t = raySphere(o, d, p.position, def.radius ?? 0.5);
      if (t >= start && t < nearest) {
        prop = j;
        nearest = t;
      }
    }
    for (let j = 0; j < g.s.birds.length; j++) {
      const t = raySphere(o, d, g.s.birds[j].position, 0.45);
      if (t >= start && t < nearest) {
        bird = j;
        nearest = t;
      }
    }
    // What he holds up is beside his head or behind it. The arm around it does not protect it, the head does.
    let charge = -1;
    for (let i = 0; i < v.count; i++) {
      if (!a.wind[i] || a.hp[i] <= 0) continue;
      const past = sawAt(g, shooter, i);
      const t = chargeOnPath(g, i, o, d, past ? g.past : null);
      if (t >= start && (t < nearest || (i === id && part === 'arm' && prop < 0 && bird < 0))) {
        charge = i;
        nearest = t;
      }
    }
    let tank = -1;
    for (let j = 0; j < g.s.tanks.length; j++) {
      if (g.s.tanks[j].shut) continue;
      const t = raySphere(o, d, g.s.tanks[j].position, 0.36);
      if (t >= start && t < nearest) {
        tank = j;
        nearest = t;
      }
    }
    if (tank >= 0) {
      const hit = g.s.tanks.splice(tank, 1)[0];
      explode(g, hit.position, 6.5, 'propane', WEAPON_STATS.propane.damage);
      return;
    }
    if (charge >= 0) {
      burst(g, charge, shooter);
      return;
    }
    if (bird >= 0) {
      a.disabled[g.s.birds[bird].soldier - 1] = 1;
      g.s.birds.splice(bird, 1);
      counter(g.s, 'birdShot');
      return;
    }
    if (prop >= 0) {
      g.runtime.activate(prop);
      return;
    }
    const point: Vec3 = [o[0] + nearest * d[0], o[1] + nearest * d[1], o[2] + nearest * d[2]];
    const impulse: Vec3 = [d[0] * w.knockback, d[1] * w.knockback, d[2] * w.knockback];
    const base = damageAt(w, nearest) * scale;
    if (id >= 0) {
      const h = point[1] - v.y[id],
        u = v.unit[id];
      if (u === U.falconer && !a.disabled[id] && h > 1 && h < 1.55 && Math.abs(side) > 0.25) {
        a.disabled[id] = 1;
        a.special[id] = 0;
        counter(g.s, 'lureShot');
        return;
      }
      if (
        u === U.siphoneer &&
        h > 0.92 &&
        h < 1.58 &&
        (Math.abs(side) > 0.26 || d[0] * Math.sin(v.yaw[id]) + d[2] * Math.cos(v.yaw[id]) < -0.3)
      ) {
        counter(g.s, 'tankShot');
        explode(g, point, 4, 'propane', 190);
        return;
      }
      if (u === U.lantern && part === 'arm' && !a.deployed[id]) {
        a.deployed[id] = 1;
        a.wind[id] = 0;
        counter(g.s, 'lampShot');
      }
      const remaining = armor(g, id, part, point, d, side, pen, base);
      g.events.push({
        type: 'soldierHit',
        soldier: v.id[id],
        position: point,
        impulse,
        part,
        armor: remaining < 0 ? 'deflect' : remaining < pen ? 'pierce' : 'none',
      });
      if (remaining < 0) return;
      const where = limb(g, id, part, point);
      wound(
        g,
        id,
        base * (part === 'head' ? 2.55 : part === 'torso' ? 1 : part === 'leg' ? 0.72 : 0.6),
        impulse,
        'bullet',
        { part: where, at: point },
      );
      maim(g, id, where, base, impulse, point);
      pen = remaining - 1;
      scale *= 0.75;
    } else if (car) {
      strikeParked(g, car, base * 0.25);
      g.events.push({
        type: 'impact',
        position: point,
        normal: [...world.lot!.normal],
        surface: 'metal',
        energy: base,
        seed: g.random(),
      });
      return;
    } else if (nearest === ground) {
      const surface = stone ?? world.ground?.surfaceAt(point[0], point[2], 'terrain') ?? 'dirt';
      g.events.push({ type: 'impact', position: point, normal: face, surface, energy: base, seed: g.random() });
      return;
    } else if (panel >= 0) {
      const p = world.boxes[panel].panel,
        s = p.surface;
      // Railings and wire fences are mostly air. A round goes through and leaves them standing.
      const air = p.kind === 'rail' && s === 'metal';
      const cost = air ? 0.1 : s === 'glass' ? 0.09 : s === 'drywall' ? 0.32 : s === 'wood' ? 0.73 : s === 'metal' ? 1.85 : 4;
      g.events.push({
        type: 'impact',
        position: point,
        normal: [...world.normal],
        surface: s,
        energy: base,
        seed: g.random(),
      });
      world.damage(g, panel, air ? base * 0.1 : base, impulse, point);
      if (p.furnishing && !air) return;
      pen -= air ? cost : cost * Math.max(0.6, Math.min(...p.half) * 10);
      scale *= air ? 0.97 : 0.82;
      ignore = panel;
    } else return;
    start = nearest + 0.01;
  }
}

/** What a knife in the back costs a commander at least, as a share of his full health, and for how many ticks he is on his guard after it. */
const STAB = 0.22,
  WARY = 150;
export function melee(g: Game, p: PlayerState, kick: boolean, weapon?: WeaponId) {
  const v = g.s.army.view,
    w = weapon && WEAPON_STATS[weapon],
    r = w ? w.range : kick ? 2.2 : 1.7;
  const [x, y, z] = p.position,
    dx = -Math.sin(p.yaw),
    dz = -Math.cos(p.yaw);
  let best = -1,
    min = r * r;
  for (let i = 0; i < v.count; i++) {
    if (g.s.army.hp[i] <= 0) continue;
    const past = sawAt(g, p.id, i);
    const a = (past ? g.past[0] : v.x[i]) - x,
      b = (past ? g.past[2] : v.z[i]) - z,
      d = a * a + b * b;
    if (
      d > min ||
      Math.abs((past ? g.past[1] : v.y[i]) - y) > 1.7 ||
      a * dx + b * dz < 0.45 * Math.sqrt(d) ||
      g.world.covered(x, y + 1, z, v.x[i], v.y[i] + 1, v.z[i])
    )
      continue;
    best = i;
    min = d;
  }
  if (best < 0) return false;
  const duel = g.s.duel;
  if (duel?.accepted && (duel.player !== p.id || duel.soldier !== v.id[best])) rage(g, duel.soldier - 1);
  if (weapon === 'poleaxe') {
    for (let j = 0; j < v.count; j++) {
      if (j === best || g.s.army.hp[j] <= 0 || g.s.duel?.accepted) continue;
      const a = v.x[j] - x,
        b = v.z[j] - z;
      if (
        a * a + b * b <= r * r &&
        Math.abs(v.y[j] - y) < 1.7 &&
        a * dx + b * dz > 0 &&
        !g.world.covered(x, y + 1, z, v.x[j], v.y[j] + 1, v.z[j])
      )
        wound(g, j, 96, [dx * 7, 2, dz * 7], 'melee');
    }
  }
  if (kick) {
    if (v.shield[best]) counter(g.s, 'shieldKicked');
    if (v.unit[best] === U.pavise) g.s.army.disabled[best] = 1;
    else if (!v.engine[best]) letGo(g, best, true, [dx * 1.6, 0, dz * 1.6]);
    v.shield[best] = 0;
    v.flags[best] &= ~1;
  }
  if (kick && kickAway(g, p, best, dx, dz)) return true;
  const f = w ? w.knockback : kick ? 12 : 8;
  const back = (x - v.x[best]) * Math.sin(v.yaw[best]) + (z - v.z[best]) * Math.cos(v.yaw[best]) > 0.3;
  const stars = g.s.army.dazed[best] > 0;
  if (stars) counter(g.s, 'toss/finish');
  const deadly = !v.engine[best] && (stars || (weapon === 'knife' && (back || g.s.army.stun[best])));
  const army = g.s.army;
  if (deadly && (army.boss[best] || v.unit[best] === U.boss)) {
    // A commander takes it as a bad wound and answers it. He does not let it happen again at once.
    if (g.s.time >= army.onGuard[best]) {
      army.onGuard[best] = g.s.time + WARY;
      const hp = army.hp[best];
      wound(g, best, Math.max(army.max[best] * STAB, (w ? w.damage : 55) * 1.2), [dx * 4, 1, dz * 4], 'melee');
      // The mission may forbid that he is hurt now. Then nothing has happened.
      if (army.hp[best] < hp) {
        counter(g.s, 'boss/stabbed');
        g.events.push({ type: 'mission', id: g.mission.id, phase: 'boss/stabbed', at: [v.x[best], v.y[best], v.z[best]] });
        if (army.hp[best] > 0) {
          army.dazed[best] = 0;
          army.stun[best] = 9;
          army.delay[best] = 0;
          knock(p, x - v.x[best], z - v.z[best], 9, 2);
          pushed(g, p);
        }
      }
      return true;
    }
    wound(g, best, (w ? w.damage : 24) * 0.3, [dx * 2, 0, dz * 2], 'melee');
    return true;
  }
  const finish = deadly && !army.boss[best] && v.unit[best] !== U.boss;
  // Away from him who pushes, as much as the way he looks: whoever stood beside the cross went past the shoulder that pushed him, or into the wall there.
  const ox = v.x[best] - x, oz = v.z[best] - z, off = Math.max(0.05, Math.hypot(ox, oz)), px = dx + ox / off, pz = dz + oz / off, whole = Math.hypot(px, pz) || 1;
  wound(g, best, finish ? army.hp[best] : w ? w.damage : kick ? 55 : 24, [(px / whole) * f, kick ? 3 : 1, (pz / whole) * f], 'melee');
  return true;
}
export function ignite(g: Game, p: Vec3, r = 2) {
  if (g.s.fires.length >= 64 || g.s.fires.some((f) => dist(f.position, p) < 1)) return;
  g.s.fires.push({ position: p, radius: r, ticks: 220 });
}
/** How fast the blast that kills somebody takes him along, m/s, and how much of that is gone at its edge. Under 4 the body fights for its balance (FLIES in physical/body.ts), and nobody does who was just killed. */ const GOES = 8, FADES = 0.45;
export function explode(g: Game, o: Vec3, r: number, kind: Blast, damage = 210, enemy = false, source = -1) {
  const [x, y, z] = o,
    s = g.s,
    a = s.army,
    v = a.view,
    W = g.world;
  g.events.push({ type: 'explosion', position: o, radius: r, kind, seed: g.random() });
  s.noise = Math.max(s.noise, 145);
  if (s.bands.length) bandsHear(g, o);
  for (let j = s.smoke.length - 1; j >= 0; j--)
    if (dist(o, s.smoke[j].position) < r * r) {
      s.smoke.splice(j, 1);
      counter(s, 'smokeCleared');
    }
  if (W.lot) blastParked(g, o, r, damage, kind === 'firePot', source);
  if (W.trees) blastTrees(g, o, r);
  if (kind === 'firePot' || kind === 'firework' || kind === 'propane') ignite(g, o, r * 0.7);
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0) continue;
    const dx = v.x[i] - x,
      dy = v.y[i] + 1 - y,
      dz = v.z[i] - z,
      d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d >= r || W.stops(x, y, z, v.x[i], v.y[i] + 1, v.z[i], -1, source, THICK)) continue;
    const k = 1 - d / r,
      t = (k * 18) / Math.max(0.3, d);
    wound(g, i, damage * k, [dx * t, 8 * k, dz * t], 'blast');
  }
  blasted(g, o, r, kind);
  for (const p of s.players) {
    const d = Math.sqrt(dist(o, p.position)), lies = resting(g, p), lived = p.health > 0;
    if (
      !lies &&
      d < r &&
      !W.stops(x, y, z, p.position[0], p.position[1] + 1, p.position[2], -1, source, THICK) &&
      (!enemy || rangedHit(g, p))
    )
      hurt(g, p, damage * 0.52 * (1 - d / r), o);
    // Whom it took the last of his health from goes over with it, and lies where it threw him.
    if (lived && p.health <= 0 && kind !== 'firePot') { const far = Math.max(0.3, Math.hypot(p.position[0] - x, p.position[2] - z)), near = d < THROWS, k = (GOES * (1 - (d / r) * FADES)) / far; lastThrow(g, p, { x: (p.position[0] - x) * k, z: (p.position[2] - z) * k, up: near ? 2.8 : 1.8, cause: 'blast', at: o }); }
    // Out in the open the wave moves him. Behind something, or already on the floor, it is only seen. A fire has none.
    if (d < r * 2.2 && p.health > 0) {
      const k = wave(d, r), far = Math.max(0.3, Math.hypot(p.position[0] - x, p.position[2] - z)), push = { x: ((p.position[0] - x) / far) * k, z: ((p.position[2] - z) / far) * k, cause: 'blast' as const, at: o };
      if (kind === 'firePot' || W.stops(x, y, z, p.position[0], p.position[1] + 1, p.position[2], -1, source, THICK) || !(blown(g, p, o, d, r) || jostle(g, p, push))) contactPlayer(g, p, { what: 'shove', cause: 'blast', at: o, push: [((p.position[0] - x) / Math.max(0.3, d)) * k, k * 0.4, ((p.position[2] - z) / Math.max(0.3, d)) * k] });
    }
  }
  for (const car of s.vehicles) {
    const d = Math.sqrt(dist(o, car.position));
    if (d < r && !W.stops(x, y, z, ...car.position, -1, source, THICK))
      car.health = Math.max(0, car.health - damage * (1 - d / r));
  }
  // Resolve cover against the pre-blast geometry before breaking any panels.
  const hits = W.around(x, z, r);
  let count = 0;
  for (const i of hits) {
    const c = W.boxes[i].panel.center;
    if (W.boxes[i].owner === i && W.hp[i] > 0 && dist(o, c) < r * r && !W.covered(x, y, z, ...c, i, source))
      hits[count++] = i;
  }
  hits.length = count;
  for (const i of hits) {
    const p = W.boxes[i].panel,
      d = Math.sqrt(dist(o, p.center));
    W.damage(g, i, damage * 2 * (1 - d / r), [p.center[0] - x, 4, p.center[2] - z], p.center);
    if (p.surface === 'wood' && kind === 'firePot') ignite(g, p.center);
  }
}
export function launch(
  g: Game,
  kind: Missile,
  origin: Vec3,
  velocity: Vec3,
  enemy: boolean,
  damage: number,
  gravity: number,
  blast?: Blast,
  radius = 0,
  ticks = 210,
  owner?: number,
) {
  g.events.push({ type: 'projectile', id: ++g.s.serial, kind, origin, velocity });
  g.s.missiles.push({
    id: g.s.serial,
    owner,
    kind,
    position: [...origin],
    velocity: [...velocity],
    from: origin,
    enemy,
    damage,
    gravity,
    ticks,
    blast,
    radius,
    pierced: -1,
  });
}
export function hazards(g: Game) {
  const s = g.s,
    w = g.world;
  for (const tank of s.tanks) {
    if (tank.on !== undefined) continue;
    const p = tank.position,
      v = tank.velocity;
    const x = p[0] + v[0] / 30,
      z = p[2] + v[2] / 30;
    if (w.blocked(x, p[1] - 0.28, z, 0.31, 0.6)) {
      v[0] *= -0.25;
      v[2] *= -0.25;
    } else {
      p[0] = x;
      p[2] = z;
    }
    v[1] -= 9.81 / 30;
    const floor = w.groundHeight(p[0], p[2], p[1] + 0.16) + 0.3;
    p[1] = Math.max(floor, p[1] + v[1] / 30);
    if (p[1] === floor) {
      v[1] = 0;
      v[0] *= 0.968;
      v[2] *= 0.968;
    }
  }
  for (let i = s.missiles.length - 1; i >= 0; i--) {
    const m = s.missiles[i],
      p = m.position,
      v = m.velocity;
    v[1] -= m.gravity / 30;
    const speed = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2);
    const panel = speed ? w.ray(...p, v[0] / speed, v[1] / speed, v[2] / speed, speed / 30, m.pierced) : -1;
    const obstacle = speed ? w.lot?.ray(...p, v[0] / speed, v[1] / speed, v[2] / speed, speed / 30) : undefined;
    const bark = speed && w.trees && w.trees.ray(...p, v[0] / speed, v[1] / speed, v[2] / speed, speed / 30) >= 0 ? w.trees.distance : Infinity;
    let metal = false;
    let body = false;
    let struck = -1;
    let hit = --m.ticks <= 0;
    const steps = Math.max(1, Math.ceil(speed / 8));
    for (let j = 0; j < steps && !hit; j++) {
      if (bark <= (speed * (j + 1)) / (30 * steps) && !(obstacle && w.lot!.distance < bark) && !(panel >= 0 && m.pierced !== panel && w.distance < bark)) {
        // It stays where it meets the bark.
        const on = bark - (speed * j) / (30 * steps);
        for (let k = 0; k < 3; k++) p[k] += (v[k] / speed) * on;
        hit = true;
        break;
      }
      if (
        obstacle &&
        w.lot!.distance <= (speed * (j + 1)) / (30 * steps) &&
        (panel < 0 || m.pierced === panel || w.lot!.distance < w.distance)
      ) {
        hit = metal = true;
        strikeParked(g, obstacle, m.damage * 0.12, m.kind === 'firePot');
        break;
      }
      if (panel >= 0 && m.pierced !== panel && (speed * (j + 1)) / (30 * steps) >= w.distance) {
        const wall = w.boxes[panel].panel;
        const pierce =
          m.pierced < 0 &&
          m.kind === 'bolt' &&
          !wall.furnishing &&
          (wall.surface === 'wood' || wall.surface === 'glass' || wall.surface === 'drywall');
        w.damage(g, panel, m.damage * 2, [...v], [...p]);
        if (!pierce) {
          hit = true;
          break;
        }
        m.pierced = panel;
        m.damage *= 0.68;
      }
      for (let k = 0; k < 3; k++) p[k] += v[k] / (30 * steps);
      if (p[1] <= w.groundHeight(p[0], p[2], p[1] + 0.12) || (w.course && w.course.overlap(p[0], p[1], p[2], 0.08, 0.16) > 0)) {
        hit = true;
        break;
      }
      if (m.enemy) {
        for (const player of s.players) {
          const [x, y, z] = player.position;
          if (
            player.health > 0 &&
            (x - p[0]) ** 2 + (z - p[2]) ** 2 < 0.2 &&
            p[1] >= y &&
            p[1] < y + eyeHeight(player) + 0.23
          ) {
            body = true;
            if (!m.blast && rangedHit(g, player)) hurt(g, player, m.damage, m.from, m.kind === 'bolt', true);
            hit = true;
            break;
          }
        }
      } else if (m.blast || isJunk(m.kind)) {
        const a = s.army,
          b = a.view;
        for (let h = 0; h < b.count; h++)
          if (
            a.hp[h] > 0 &&
            (p[0] - b.x[h]) ** 2 + (p[2] - b.z[h]) ** 2 < 0.18 &&
            p[1] >= b.y[h] &&
            p[1] < b.y[h] + 1.85
          ) {
            struck = h;
            body = true;
            hit = true;
            break;
          }
      }
    }
    if (hit) {
      if (m.blast) explode(g, p, m.radius, m.blast, m.damage, m.enemy);
      else
        g.events.push({
          type: 'impact',
          position: p,
          normal: [0, 1, 0],
          surface: metal
            ? 'metal'
            : body
              ? 'flesh'
              : panel < 0 || m.pierced === panel
                ? 'dirt'
                : w.boxes[panel].panel.surface,
          energy: m.damage,
          seed: g.random(),
        });
      s.missiles[i] = s.missiles[s.missiles.length - 1];
      s.missiles.pop();
      landed(g, m, struck);
    }
  }
  for (let j = s.fires.length - 1; j >= 0; j--) {
    const f = s.fires[j],
      o = f.position,
      r = f.radius;
    if (--f.ticks <= 0) {
      s.fires[j] = s.fires[s.fires.length - 1];
      s.fires.pop();
      continue;
    }
    if (s.time % 10) continue;
    const a = s.army,
      b = a.view;
    for (let i = 0; i < b.count; i++)
      if (
        a.hp[i] > 0 &&
        (b.x[i] - o[0]) ** 2 + (b.z[i] - o[2]) ** 2 < r * r &&
        Math.abs(b.y[i] - o[1]) < 2.3 &&
        !w.covered(...o, b.x[i], b.y[i] + 1, b.z[i])
      ) {
        a.burn[i] = 75;
        b.flags[i] |= 4;
      }
    for (const p of s.players) if (dist(o, p.position) < r * r && !w.covered(...o, ...p.position)) hurt(g, p, 9, o, false, true);
    if (s.time % 30 === 0)
      for (const i of w.around(o[0], o[2], r + 1.8)) {
        const b = w.boxes[i].panel;
        if (w.boxes[i].owner === i && w.hp[i] > 0 && b.surface === 'wood' && dist(o, b.center) < (r + 1.8) ** 2) {
          w.damage(g, i, 38, [0, 1, 0], b.center);
          ignite(g, b.center);
        }
      }
  }
}

function raySphere(o: Vec3, d: Vec3, p: Vec3, r: number) {
  const x = p[0] - o[0],
    y = p[1] - o[1],
    z = p[2] - o[2];
  const t = x * d[0] + y * d[1] + z * d[2],
    delta = r * r - (x * x + y * y + z * z - t * t);
  return delta < 0 ? -1 : t - Math.sqrt(delta);
}
