import { THICK } from '../shared/trunks.ts';
import { strike } from '../shared/movement.ts';
import { hurl } from '../shared/bodies.ts';
import { gait } from '../shared/gait.ts';
import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { WEAPONS } from '../shared/constants.ts';
import { anim as A, unit as U, dist, counter } from './state.ts';
import { exit } from './vehicles.ts';
import { holds, hookOn } from './hook.ts';
import { netsLeft, took } from './control.ts';
import { hurt, ignite, launch, rangedHit } from './combat.ts';

export const teams = ['', 'pilgrims', 'redBoar', 'orsola', 'guild', 'lantern', 'household'] as const;
export function blade(p: PlayerState) {
  return p.weapon === 'knife' || p.weapon === 'poleaxe';
}
export function rage(g: Game, i: number) {
  const s = g.s,
    a = s.army,
    b = a.view;
  if (!s.duel && a.rage[i]) return;
  s.duel = null;
  a.disabled[i] = 1;
  for (let j = 0; j < b.count; j++)
    if (a.hp[j] > 0 && (b.x[i] - b.x[j]) ** 2 + (b.z[i] - b.z[j]) ** 2 < 400) {
      a.rage[j] = 240;
      a.panic[j] = 0;
      a.morale[j] = 100;
      a.delay[j] = Math.min(a.delay[j], 5);
    }
  g.runtime.act({ signal: 'duel/broken' });
  counter(s, 'duelBroken');
}

export function specialistTick(g: Game) {
  const s = g.s,
    a = s.army,
    v = a.view;
  if (s.lightsOut) s.lightsOut--;
  for (let j = s.smoke.length - 1; j >= 0; j--) {
    const cloud = s.smoke[j],
      i = cloud.soldier - 1;
    if (!--cloud.ticks) {
      s.smoke.splice(j, 1);
      continue;
    }
    // Fresh smoke follows the censer. The last half-second hangs where released.
    if (cloud.ticks > 20 && a.hp[i]) {
      cloud.position[0] += (v.x[i] - cloud.position[0]) * 0.17;
      cloud.position[1] += (v.y[i] + 1 - cloud.position[1]) * 0.17;
      cloud.position[2] += (v.z[i] - cloud.position[2]) * 0.17;
    }
  }
  for (let j = s.birds.length - 1; j >= 0; j--) {
    const bird = s.birds[j],
      i = bird.soldier - 1,
      p = s.players[g.playerIndex(bird.target)];
    if (!a.hp[i] || a.disabled[i] || !p || !--bird.ticks) {
      s.birds.splice(j, 1);
      continue;
    }
    const q = p.position,
      o = bird.position;
    const x = q[0] - o[0],
      z = q[2] - o[2],
      d = Math.sqrt(x * x + z * z);
    const f = Math.min(0.4 / Math.max(0.1, d), 1);
    o[0] += x * f;
    o[2] += z * f;
    o[1] += (q[1] + 3.1 - o[1]) * 0.18;
    if (d < 3 && !g.world.covered(...o, q[0], q[1] + 1, q[2])) {
      if (!p.markedTicks) s.abilities[U.falconer]++;
      p.markedTicks = 60;
    }
  }
  const duel = s.duel;
  if (!duel) return;
  const i = duel.soldier - 1,
    p = s.players[g.playerIndex(duel.player)];
  if (!a.hp[i] || !p?.health) {
    s.duel = null;
    return;
  }
  if (!duel.accepted) {
    if (s.time >= s.duelUntil) {
      s.duel = null;
      return;
    }
    if (blade(p) && dist(p.position, duel.center) <= duel.radius ** 2 && p.vehicle === null) {
      duel.accepted = true;
      counter(s, 'bladeAccepted');
      g.runtime.act({ signal: 'duel/accepted' });
      for (let j = 0; j < v.count; j++)
        if (j !== i) {
          a.wind[j] = 0;
          a.special[j] = 0;
        }
    }
  } else if (!blade(p) || dist(p.position, duel.center) > duel.radius ** 2 || p.vehicle !== null) rage(g, i);
}

// Sustained actions have no damage frame until the pose completes.
// A stagger cancels the action, including a horn call in its last tick.
function prepare(g: Game, i: number, ticks: number, anim: number) {
  const a = g.s.army;
  a.special[i] = ticks;
  a.lastAction[i] = ticks;
  a.view.anim[i] = anim;
  a.view.phase[i] = 0;
}
function nearest(g: Game, i: number, kind: number, max: number) {
  const a = g.s.army,
    b = a.view;
  let chosen = -1;
  for (let j = 0; j < b.count; j++) {
    if (
      j === i ||
      !a.hp[j] ||
      b.engine[j] ||
      (kind < 0 ? a.hp[j] >= a.max[j] * 0.8 || b.unit[j] === U.boss : b.unit[j] !== kind)
    )
      continue;
    const d = (b.x[j] - b.x[i]) ** 2 + (b.z[j] - b.z[i]) ** 2 + (b.y[j] - b.y[i]) ** 2;
    if (d < max) {
      max = d;
      chosen = j;
    }
  }
  return chosen;
}
export function isGun(id: string) {
  switch (id) {
    case 'pistol':
    case 'revolver':
    case 'pumpShotgun':
    case 'doubleBarrel':
    case 'autoShotgun':
    case 'carbine':
    case 'battleRifle':
    case 'huntingRifle':
    case 'leverAction':
    case 'beltFed':
    case 'fiftyCal':
      return true;
    default:
      return false;
  }
}
function lootIndex(g: Game, i: number) {
  const s = g.s,
    b = s.army.view;
  let j = -1,
    best = 24 ** 2;
  for (let k = 0; k < s.pickups.length; k++) {
    const pick = s.pickups[k],
      q = pick.position;
    if (!isGun(pick.reward)) continue;
    const d = (b.x[i] - q[0]) ** 2 + (b.z[i] - q[2]) ** 2 + (b.y[i] - q[1]) ** 2;
    if (d < best) {
      j = k;
      best = d;
    }
  }
  return j;
}

export function utility(g: Game, i: number, p: PlayerState, d: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    u = b.unit[i],
    x = b.x[i],
    y = b.y[i],
    z = b.z[i],
    q = p.position;
  if (a.special[i]) {
    const remaining = --a.special[i];
    b.phase[i] = 1 - remaining / a.lastAction[i];
    if (u === U.surgeon) {
      const j = a.ally[i];
      if (
        j < 0 ||
        !a.hp[j] ||
        a.hp[j] >= a.max[j] ||
        Math.abs(b.y[j] - y) > 1.6 ||
        (b.x[j] - x) ** 2 + (b.z[j] - z) ** 2 > 6
      ) {
        a.special[i] = 0;
        return false;
      }
      const dx = ((x - q[0]) / Math.max(1, d)) * 0.052,
        dz = ((z - q[2]) / Math.max(1, d)) * 0.052;
      if (
        !g.world.blocked(x + dx, y, z + dz, 0.3, 1.7) &&
        !g.world.blocked(b.x[j] + dx, b.y[j], b.z[j] + dz, 0.3, 1.7)
      ) {
        b.x[i] += dx;
        b.z[i] += dz;
        b.x[j] += dx;
        b.z[j] += dz;
      }
      a.stun[j] = 2;
      b.anim[j] = A.knockdown;
    }
    if (remaining) return true;
    a.delay[i] = 95;
    if (u === U.pavise) {
      a.deployed[i] = 1;
      b.flags[i] |= 1;
      b.shield[i] = 15;
      a.delay[i] = 9;
    }
    if (u === U.hornblower) {
      s.director.call = true;
      s.director.next = s.time;
      a.disabled[i] = 1;
    }
    if (u === U.censer && s.smoke.length < 32)
      s.smoke.push({ soldier: i + 1, position: [x, y + 1, z], radius: 3.4, ticks: 142 });
    if (u === U.falconer && s.birds.length < 16)
      s.birds.push({ soldier: b.id[i], position: [x, y + 2, z], target: p.id, ticks: 210 });
    if (u === U.duelist && !s.duel) {
      s.duel = {
        soldier: b.id[i],
        player: p.id,
        center: [(x + q[0]) / 2, y, (z + q[2]) / 2],
        radius: 5.5,
        accepted: false,
      };
      s.duelUntil = s.time + 105;
      a.disabled[i] = 1;
      g.runtime.act({ signal: 'duel/challenge' });
    }
    if (u === U.surgeon) {
      const j = a.ally[i];
      a.hp[j] = a.max[j];
      a.morale[j] = 70;
      a.panic[j] = a.stun[j] = 0;
      b.anim[j] = A.getUp;
    }
    if (u === U.looter) {
      const j = lootIndex(g, i);
      if (j < 0) return true;
      const pick = s.pickups[j],
        pos = pick.position;
      if ((x - pos[0]) ** 2 + (z - pos[2]) ** 2 > 3) return true;
      a.loot[i] = WEAPONS.findIndex((id) => id === pick.reward) + 1;
      if (pick.owner !== undefined) (s.looted ??= {})[b.id[i]] = pick.owner;
      else if (s.looted) delete s.looted[b.id[i]];
      s.pickups.splice(j, 1);
      a.delay[i] = 18;
    }
    s.abilities[u]++;
    return true;
  }
  // A free weapon is worth abandoning an unarmed rush.
  if (u === U.looter && !a.loot[i] && !a.disabled[i] && s.pickups.length && lootIndex(g, i) >= 0) {
    a.wind[i] = 0;
    a.delay[i] = 0;
  }
  if (a.wind[i] || a.panic[i]) return false;
  if (s.duel?.soldier === b.id[i] && !s.duel.accepted) {
    b.anim[i] = A.brace;
    return true;
  }
  if (a.delay[i] || a.disabled[i]) return false;
  if (u === U.pavise && !a.deployed[i] && d < 50) prepare(g, i, 26, A.brace);
  if (u === U.hornblower && d < 38) prepare(g, i, 54, A.cheer);
  if (u === U.censer && s.smoke.length < 32 && d < 35) prepare(g, i, 22, A.operate);
  if (u === U.falconer && s.birds.length < 16 && d < 55 && !s.birds.some((t) => t.soldier === i + 1))
    prepare(g, i, 27, A.throw);
  if (u === U.duelist && !a.rage[i] && !s.duel && d < 9 && !g.world.covered(x, y + 1, z, q[0], q[1] + 1, q[2]))
    prepare(g, i, 19, A.cheer);
  if (u === U.surgeon) {
    const j = (s.time + i - 1) % 6 === 0 ? nearest(g, i, -1, 3) : -1;
    if (j >= 0 && !g.world.covered(x, y + 1, z, b.x[j], b.y[j] + 1, b.z[j])) {
      a.ally[i] = j;
      prepare(g, i, 50, A.carry);
    }
  }
  if (u === U.looter && !a.loot[i]) {
    const j = lootIndex(g, i);
    if (j >= 0) {
      const pos = s.pickups[j].position;
      if ((x - pos[0]) ** 2 + (z - pos[2]) ** 2 < 2.5 && !g.world.covered(x, y + 1, z, ...pos))
        prepare(g, i, 17, A.kneel);
    }
  }
  return !!a.special[i];
}

export function specialStrike(g: Game, i: number, p: PlayerState, o: Vec3): boolean {
  const s = g.s,
    a = s.army,
    v = a.view,
    u = v.unit[i],
    q = p.position;
  const dx = a.aimX[i] - o[0],
    dz = a.aimZ[i] - o[2],
    d = Math.max(0.1, Math.sqrt(dx * dx + dz * dz));
  const miss = (q[0] - a.aimX[i]) ** 2 + (q[2] - a.aimZ[i]) ** 2;
  const clear = !g.world.stops(...o, q[0], q[1] + 1, q[2], -1, -1, THICK);
  switch (u) {
    case U.hookman: {
      if (!clear || miss > 1.7 || p.stance === 'dive' || !rangedHit(g, p)) {
        counter(s, 'hookEvaded');
        return true;
      }
      if (holds(g, p)) {
        hurt(g, p, 11, o, false, true);
        if (p.health > 0) hookOn(g, i, p);
        break;
      }
      const car = p.vehicle === null ? undefined : s.vehicles[p.vehicle], goes = car && car.kind !== 'glassBoat' ? ([...car.velocity] as Vec3) : undefined;
      const seat = car?.occupants.indexOf(p.id) ?? -1, inside = p.position;
      const side = car && (o[0] - car.position[0]) * Math.cos(car.yaw) - (o[2] - car.position[2]) * Math.sin(car.yaw) > 0 ? 1 : -1;
      exit(g, p, side);
      hurt(g, p, 11, o, false, true);
      const x = o[0] - p.position[0],
        z = o[2] - p.position[2],
        far = Math.max(0.1, Math.hypot(x, z)),
        // He lands and slides before the hookman, not behind him.
        jerk = Math.min(6, Math.max(2, (far - 0.6) * 1.15));
      if (goes && gait.on) {
        // Out of the seat over the sill, with the speed the car has, and the rope jerks him to its side. The rest is a fall like any other.
        // At the near door the first step is just to the sill. The pull itself
        // clears the rest in three ticks. Preserve the safe exit chosen for a
        // blocked door, a pull across the cab, a bed rider or a different mount.
        if (car && (car.kind === 'pickup' || car.kind === 'sedan' || car.kind === 'suburban') &&
            seat === (side < 0 ? 0 : 1) && p.position !== inside) {
          const nx = side * Math.cos(car.yaw), nz = -side * Math.sin(car.yaw);
          const reach = (p.position[0] - inside[0]) * nx + (p.position[2] - inside[2]) * nz;
          const pull = (x * nx + z * nz) * jerk / far;
          const X = inside[0] + nx * 0.44, Z = inside[2] + nz * 0.44;
          if (reach > 0.44 && pull > 4 && Math.abs(p.position[1] - inside[1]) < 0.4 &&
              !g.world.withoutCar(car.id).blocked(X, inside[1], Z, 0.31, 1.75) && !g.world.covered(X, inside[1] + 1, Z, p.position[0], p.position[1] + 1, p.position[2])) {
            p.position = [X, inside[1], Z];
            s.counters[`car/through/${p.id}`] = car.id;
          }
        }
        p.velocity = goes;
        hurl(p, [(x / far) * jerk, 1.6, (z / far) * jerk]);
        p.reloading = false;
      } else strike(p, (x / far) * jerk, (z / far) * jerk, 0, 18);
      took(g, p);
      break;
    }
    case U.netter:
      if (!netsLeft(g)) return false;
      counter(s, 'net/thrown');
      if (
        !clear ||
        miss > 2.3 ||
        p.vehicle !== null ||
        p.stance === 'dive' ||
        p.netTicks ||
        s.kit[g.playerIndex(p.id)].netSafe > s.time
      ) {
        counter(s, 'netEvaded');
        return true;
      }
      p.netTicks = 70;
      s.kit[g.playerIndex(p.id)].netSafe = s.time + 135;
      break;
    case U.siphoneer:
      if (a.disabled[i]) return false;
      for (let j = 1; j <= 8; j++) {
        const x = o[0] + (j * dx) / d,
          z = o[2] + (j * dz) / d;
        if (g.world.covered(...o, x, o[1], z)) break;
        if (j % 2 === 0) ignite(g, [x, g.world.groundHeight(x, z, o[1]), z], 1.55);
      }
      if (clear && miss < 2 && rangedHit(g, p)) hurt(g, p, 17, o, false, true);
      break;
    case U.lantern: {
      if (a.deployed[i]) return false;
      s.lightsOut = 180;
      const dot = (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d;
      if (clear && dot > 0.5 && !p.blindTicks) p.blindTicks = 36;
      else counter(s, 'lookAway');
      break;
    }
    case U.porter: {
      if (!v.shield[i]) return false;
      v.shield[i] = 0;
      v.flags[i] &= ~1;
      const t = Math.max(0.4, d / 15);
      launch(
        g,
        'boulder',
        o,
        [dx / t, (a.aimY[i] - o[1]) / t + 4.905 * t, dz / t],
        true,
        38,
        9.81,
        undefined,
        0,
        210,
        v.id[i],
      );
      break;
    }
    case U.looter:
      if (!a.loot[i] || !(g.mission.armedLooters ?? (g.mission.day ?? 0) >= 8)) return false;
      launch(
        g,
        'bolt',
        o,
        [(dx / d) * 53 + ((g.random() % 81) - 40) * 0.1, (-0.42 * 53) / d, (dz / d) * 53],
        true,
        23,
        0,
        undefined,
        0,
        210,
        v.id[i],
      );
      break;
    default:
      return false;
  }
  s.abilities[u]++;
  return true;
}

export interface Steering {
  x: number;
  z: number;
  pace: number;
}
export function tactics(g: Game, i: number, p: PlayerState, d: number, out: Steering) {
  const s = g.s,
    a = s.army,
    b = a.view,
    x = b.x[i],
    y = b.y[i],
    z = b.z[i],
    u = b.unit[i],
    team = b.flags[i] >> 5,
    q = p.position;
  const nx = (q[0] - x) / Math.max(0.5, d),
    nz = (q[2] - z) / Math.max(0.5, d);
  if (s.duel?.accepted && s.duel.soldier !== i + 1) {
    const center = s.duel.center,
      angle = Math.atan2(z - center[2], x - center[0]);
    out.x = center[0] + Math.cos(angle) * 6.5 - x;
    out.z = center[2] + Math.sin(angle) * 6.5 - z;
    out.pace = out.x ** 2 + out.z ** 2 < 0.2 ? 0 : 3.7;
    return;
  }
  if (a.rage[i]) {
    out.pace *= 1.4;
    return;
  }
  if (team === 1) {
    // They walk, and nothing stops them.
    out.pace *= 0.86;
  } else if (team === 2) {
    if (d < 7 && u !== U.porter && u !== U.hookman && u !== U.looter) {
      out.x = -nx;
      out.z = -nz;
      out.pace = 2.65;
    }
    if (a.coverUntil[i] > s.time) {
      out.x = a.coverX[i] - x;
      out.z = a.coverZ[i] - z;
      out.pace = out.x ** 2 + out.z ** 2 < 0.12 ? 0 : 3.6;
    } else if (a.delay[i] > 20 && g.world.boxes.length && (s.time + i) % 12 === 0) {
      for (const j of g.world.nearby(x, z)) {
        if (!(g.world.hp[j] > 0)) continue;
        const c = g.world.boxes[j].panel.center,
          X = c[0] - nx * 1.1,
          Z = c[2] - nz * 1.1;
        if (
          (X - x) ** 2 + (Z - z) ** 2 < 36 &&
          !g.world.blocked(X, y, Z, 0.3, 1.7) &&
          g.world.covered(X, y + 1, Z, q[0], q[1] + 1, q[2])
        ) {
          a.coverX[i] = X;
          a.coverZ[i] = Z;
          a.coverUntil[i] = s.time + a.delay[i] - 9;
          break;
        }
      }
    }
  } else if (team === 3 && d > 4 && s.time % 144 < 85) {
    const sign = i % 2 ? 1 : -1;
    out.x = nx * 0.45 + nz * sign;
    out.z = nz * 0.45 - nx * sign;
    out.pace = Math.max(4, out.pace);
  } else if (team === 5) {
    if (s.lightsOut || (s.hour ?? 12) < 6 || (s.hour ?? 12) >= 19) out.pace *= 1.4;
    if (d > 4) {
      out.x += nz * 6;
      out.z -= nx * 6;
    }
  }
  if (u === U.pavise && a.deployed[i] && b.shield[i]) out.pace = 0;
  if (u === U.looter) {
    const j = a.loot[i] || a.disabled[i] ? -1 : lootIndex(g, i);
    if (j >= 0) {
      out.x = s.pickups[j].position[0] - x;
      out.z = s.pickups[j].position[2] - z;
      out.pace = 5;
    } else if (a.loot[i]) {
      out.x = -nx;
      out.z = -nz;
      out.pace = d < 36 ? 5.9 : 0;
    }
  }
  if (u === U.censer || u === U.surgeon) {
    if ((i + s.time) % 15 === 0 || a.ally[i] === -1) {
      const wounded = u === U.surgeon ? nearest(g, i, -1, 144) : -1;
      a.ally[i] = wounded >= 0 ? wounded : nearest(g, i, u === U.surgeon ? U.porter : U.manAtArms, 225);
      if (a.ally[i] < 0) a.ally[i] = -2;
    }
    const j = a.ally[i];
    if (j >= 0 && a.hp[j]) {
      const lead = u === U.censer ? 1.8 : a.hp[j] < a.max[j] * 0.8 ? 0 : -1.7;
      out.x = b.x[j] - x + nx * lead;
      out.z = b.z[j] - z + nz * lead;
      out.pace = out.x ** 2 + out.z ** 2 < 0.26 ? 0 : 3.85;
    }
  }
  if (u === U.hookman && q[1] - y > 1.8 && d > 4) {
    out.x = q[0] - x;
    out.z = q[2] - z;
    out.pace = 3.8;
  }
}
