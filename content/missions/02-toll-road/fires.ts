import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { OWN } from '../../../src/shared/parked.ts';
import { host } from '../06-home-court/host.ts';
import { BURNT, fires } from './places.ts';

/** Fires that somebody feeds. They are the simulation's own, so they light, burn and spread like any other. Radius in metres. */
export function keepFires(c: MissionContext, list: readonly (readonly [at: Vec3, radius: number])[]) {
  const { s, world } = host(c);
  // A wreck that somebody shoves takes its fire along.
  for (const [n, k] of BURNT.entries()) {
    const car = world.lot?.bodies.get(OWN + k)?.state, fire = list === fires.line && car && s.shoves.has(car.id) ? s.fires.find((f) => Math.hypot(f.position[0] - car.x, f.position[2] - car.z) < 1.2 && f.radius === fires.line[n][1]) : undefined;
    if (car && fire) fire.position = [car.x, car.y + 0.9, car.z];
  }
  if (c.tick % 15) return;
  for (const [k, [home, radius]] of list.entries()) {
    const car = list === fires.line && k < BURNT.length ? world.lot?.bodies.get(OWN + BURNT[k]) : undefined, { x, y, z } = car?.state ?? { x: 0, y: 0, z: 0 }, at: Vec3 = car && car.state !== car.home ? [x, y + 0.9, z] : home;
    const old = s.fires.find((f) => f.position[0] === at[0] && f.position[2] === at[2]);
    if (old) old.ticks = 220;
    else if (s.fires.length < 64 && c.near(at, 170)) s.fires.push({ position: [...at], radius, ticks: 220 });
  }
}
