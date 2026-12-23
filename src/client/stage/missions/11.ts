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
  const sedan = f.s.vehicles.find((v) => v.kind === 'sedan');
  const car = sedan?.position ?? f.at('keys'),
    [x, y, z, w] = sedan?.rotation ?? [0, 0, 0, 1];
  const yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)),
    loaded = f.from('Choose a crossing');
  for (const s of [-1, 1])
    f.put('fuel' + s, 'can', loaded ? f.at(car, s * 0.2, 0.51, 1.73, yaw) : f.at('loading', s * 0.24), { yaw });
  if (f.from('Get back behind wheels')) f.put('cold', 'cooler', f.at(car, 0.21, 0.61, 0.66, yaw), { yaw });
  else f.put('cold', 'cooler', 'cooler', { ground: true });
  if (f.active('free-reins')) f.put('stirrup', 'rope', f.at('free-reins', 0, 0.32), { roll: 1.38, size: 0.61 });
  if (f.active('shutters') || f.recent('market/shutters-down', 2))
    f.put('market', 'shutter', f.at('lot', 0, 2.39 * (1 - clamp(f.age('market/shutters-down') * 2))));
  if (f.is('Cross Hopkins under fire', 'Find the stalled ambulance', 'Carry the stretcher')) {
    f.actor('driver', 'owner', 'infirmary', 'wave');
    f.put('ambulance', 'siren', f.at('ambulance', -2.73));
    f.put('cot', 'litter', f.at('ambulance', 0, 0.12));
  }
  if (f.is('Clamp the radiator hose')) f.put('hose', 'pin', 'hose');
  if (f.is('Open the trunk')) f.put('lid', 'latch', f.at('latch', 0, 0.91));
  if (f.has('loop/headlights') || f.is('Open the trunk')) f.light('loop', f.at('latch', 0, 1), 3600, 12, 0xffe5bc);
};
