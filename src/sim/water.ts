import type { VehicleState } from '../shared/types.ts';
import type { Game } from './index.ts';
import type { Car } from './state.ts';
import { unit } from './state.ts';
import { wound } from './combat.ts';

export function onDeck(v: VehicleState, x: number, z: number) {
  const yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]);
  const u = x - v.position[0],
    t = z - v.position[2],
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  // The boards run to the stern, which is open. They ended 1.6 m before it, and whoever walked on fell through the hull.
  const back = u * s + t * c;
  return Math.abs(u * c - t * s) <= 1.26 && back >= -3.08 && back <= 4.6;
}
export function carryDeck(g: Game, v: Car, x: number, z: number, yaw: number) {
  const a = g.s.army,
    b = a.view;
  const c = Math.cos(v.yaw - yaw),
    s = Math.sin(v.yaw - yaw),
    top = v.position[1] + 0.45;
  for (const p of g.s.players) {
    if (p.deck !== v.id || p.vehicle !== null) continue;
    if (!v.health) {
      delete p.deck;
      continue;
    }
    const u = p.position[0] - x,
      t = p.position[2] - z;
    p.position[0] = v.position[0] + u * c + t * s;
    p.position[2] = v.position[2] + t * c - u * s;
    // Whoever is in the middle of a jump goes with it and round with it, and comes down by himself.
    if (p.stance !== 'air') p.position[1] = top;
  }
  for (let i = 0; i < b.count; i++) {
    // The dead too: the boat takes along whoever lies in it.
    if (a.deck[i] !== v.id + 1) continue;
    if (!v.health) {
      a.deck[i] = 0;
      continue;
    }
    const u = b.x[i] - x,
      t = b.z[i] - z;
    b.x[i] = v.position[0] + u * c + t * s;
    b.z[i] = v.position[2] + t * c - u * s;
    b.y[i] = top;
  }
}

// Currents are drift, never accumulated momentum. This pass includes dormant
// observers and the low-frequency ranks, even when their AI is not scheduled.
export function waterTick(g: Game) {
  const a = g.s.army,
    b = a.view,
    w = g.world;
  if (!w.ground && !g.s.vehicles.length) return;
  for (let i = 0; i < b.count; i++) {
    if (!a.hp[i]) continue;
    const x = b.x[i],
      z = b.z[i],
      y = b.y[i];
    if (a.deck[i]) {
      const v = g.s.vehicles[a.deck[i] - 1];
      if (v?.health && onDeck(v, x, z)) {
        b.y[i] = v.position[1] + 0.45;
        b.water[i] = 4;
        a.vy[i] = 0;
        continue;
      }
      a.deck[i] = 0;
    }
    const water = w.waterHeight(x, z);
    b.water[i] = 0;
    if (water <= y) {
      a.air[i] = 0;
      continue;
    }
    const push = w.wavePush(x, y, z) / 30;
    if (push) {
      const next = w.groundHeight(x, z + push, y + 0.41);
      if (next <= y + 0.39 && !w.blocked(x, Math.max(next, y), z + push, 0.25, 1.6)) b.z[i] += push;
    }
    const floor = w.groundHeight(x, b.z[i], y + 0.41);
    if (water - floor <= w.swimDepth(x, b.z[i])) {
      a.air[i] = 0;
      continue;
    }
    const heavy =
      !a.diver[i] && (b.unit[i] === unit.knight || b.unit[i] === unit.manAtArms || b.unit[i] === unit.porter);
    if (heavy) {
      b.water[i] = 3;
      b.y[i] = Math.max(floor, y - 0.07);
      if (++a.air[i] > 90 && a.air[i] % 15 === 0) wound(g, i, 30, [0, -1, 0], 'fall');
    } else {
      b.water[i] = a.diver[i] === 2 ? 2 : 1;
      const target = Math.max(floor, water - (a.diver[i] === 2 ? 2.45 : 1.24));
      b.y[i] += Math.max(-0.12, Math.min(0.23, target - b.y[i]));
      a.vy[i] = 0;
      a.air[i] = 0;
    }
  }
}
