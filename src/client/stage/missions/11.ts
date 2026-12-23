import { ANIMS } from '../../../shared/constants.ts';
import { clamp, type Score } from '../score.ts';
export const lastMile: Score = (f) => {
  for (const [area, role] of [
    ['workshop', 'mechanic'],
    ['loading', 'cook'],
    ['pawn', 'owner'],
  ]) {
    if (f.m.setup?.some((a) => 'reward' in a && a.at === area))
      f.actor(role, role, f.at(area, -0.76), role === 'mechanic' ? 'work' : 'wave', -0.74);
  }
  // Distinguish the rider from civilian traffic several bends ahead.
  // The pennon travels on a mounted soldier and goes down with him.
  const riders = f.s.soldiers;
  for (let i = 0; i < riders.count; i++) {
    if (!(riders.flags[i] & 8) || riders.anim[i] === ANIMS.indexOf('death')) continue;
    const yaw = riders.yaw[i];
    f.put('pennon' + riders.id[i], 'flag', f.at([riders.x[i], riders.y[i], riders.z[i]], 0.48, 1.11, 0.08, yaw), {
      yaw: yaw - 1.37,
      pitch: 0.075 * Math.sin(f.t * 5 + i),
      roll: 0.18,
      size: 1.04,
    });
  }
  const sedan = f.s.vehicles.find((v) => v.kind === 'sedan');
  // The driver can arrive in a replacement car. Keep the load by its
  // catch after everyone gets out, even with the original sedan miles away.
  const catchAt = f.at('latch');
  const delivery =
    f.from('Open the trunk') &&
    f.s.vehicles.find((v) => v.health && Math.hypot(v.position[0] - catchAt[0], v.position[2] - catchAt[2]) < 3.4);
  const active = delivery || f.s.vehicles.find((v) => v.occupants.length && v.health) || sedan;
  if (f.is('Load the fuel') || f.recent('car/jerrycans', 0.71)) f.cargo = sedan;
  if (delivery) f.cargo = delivery;
  const car = active?.position ?? f.at('keys'),
    [x, y, z, w] = active?.rotation ?? [0, 0, 0, 1];
  const yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)),
    loaded = f.from('Take Thorpe or Aquarena');
  for (const s of [-1, 1])
    f.put(
      'fuel' + s,
      'can',
      loaded ? f.at(car, s * 0.23, active?.kind === 'sedan' ? 0.99 : 0.51, 1.78, yaw) : f.at('loading', s * 0.24),
      { yaw },
    );
  if (f.from('Get back behind wheels')) f.put('cold', 'cooler', f.at(car, 0.21, 0.61, 0.66, yaw), { yaw });
  else f.put('cold', 'cooler', 'cooler', { ground: true });
  if (f.is('Cross Hopkins under fire')) {
    f.put('bed', 'loadingRamp', f.at('springboard', -21, 0, 4.4), { yaw: -1.36, ground: true });
    f.actor('marshal', 'mechanic', f.at('springboard', -25, 0, 7.4), 'wave', 1.79, { ground: true });
    if (f.recent('road/stone', 2.8)) f.light('stoneFire', f.at('engine', 0, 2.5), 1700, 12, 0xff7131);
  }
  if (f.is('Take Thorpe or Aquarena', 'Choose a crossing')) {
    for (const [i, at] of ['highMarker', 'lowMarker'].entries()) {
      f.put('way' + i, 'flag', at, { ground: true, yaw: 1.75, size: i ? 1.3 : 1.7 });
      f.actor('guide' + i, i ? 'cook' : 'mechanic', f.at(at, 1.65), 'wave', -1.6, { ground: true });
    }
  }
  if (sedan && active === sedan && f.has('car/bumper')) {
    const drop = clamp(f.age('car/bumper') / 0.9);
    const shake = 0.025 * Math.sin(f.t * 26);
    f.put('tin', 'looseBumper', f.at(car, 0, 0.43 - drop * 0.18 + shake, 2.47, yaw), {
      yaw,
      roll: drop * 0.23 + shake,
    });
    if (drop === 1 && Math.hypot(sedan.velocity[0], sedan.velocity[2]) > 9 && Math.sin(f.t * 40) > 0.38)
      f.put('scrape', 'flash', f.at(car, -0.88, 0.06, 2.61, yaw), { size: 0.12 });
  }
  if (f.is('Reach the Square', 'Bring fuel downtown', 'Pack the cold box')) {
    f.actor('catcher', 'neighbour', f.at('cooler', 0.94), 'wave', 0.12, { ground: true });
    f.lamp('coolLamp', f.at('cooler', -0.66, 0.38), true, 84);
  }
  if (f.is('Run for the bus loop', 'Carry the cold box') && (f.has('car/steam') || f.has('car/radiator'))) {
    for (let i = 0; i < 3; i++) {
      const u = (f.t * 0.74 + i / 3) % 1;
      f.put('leak' + i, 'bubbles', f.at(car, 0.7, 0.93 + 0.68 * u, -1.72 + u, yaw), { size: 0.13 + 0.28 * u });
    }
  }
  if (f.active('free-reins')) f.put('stirrup', 'rope', f.at('free-reins', 0, 0.32), { roll: 1.38, size: 0.61 });
  if (f.active('shutters') || f.recent('market/shutters-down', 2))
    f.put('market', 'shutter', f.at('lot', 0, 2.39 * (1 - clamp(f.age('market/shutters-down') * 2))));
  if (f.is('Cross Hopkins under fire', 'Find the stalled ambulance', 'Carry the stretcher')) {
    f.actor('driver', 'owner', 'infirmary', 'wave');
    f.put('ambulance', 'siren', f.at('ambulance', -2.73));
    f.put('cot', 'litter', f.at('ambulance', 0, 0.12));
  }
  if (f.is('Clamp the radiator hose')) f.put('hose', 'pin', 'hose');
  if (f.from('Run for the bus loop') && active?.occupants.length === 1)
    f.actor('medic', 'prisoner', f.at(car, 0.37, 0.56, 0.21, yaw), 'sit', yaw);
  if (f.is('Open the trunk')) {
    f.put('lid', 'latch', 'latch', { yaw });
    f.actor('unloader', 'neighbour', f.at('latch', 1.42, -0.8, 0.5, yaw), 'wave', yaw + 1.25, { ground: true });
  }
  if (f.has('loop/headlights') || f.is('Open the trunk')) f.light('loop', f.at('latch', 0, 1), 3600, 12, 0xffe5bc);
};
