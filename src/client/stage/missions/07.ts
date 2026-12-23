import { clamp, face, mix, type Score } from '../score.ts';

export const highWater: Score = (f) => {
  if (f.is('Search the rental shed')) {
    for (let i = 0; i < 4; i++) f.put('tube' + i, 'tube', f.at('jackets', 0.74, 0.137 + i * 0.19), { pitch: 1.57 });
    f.put('towLine', 'rope', f.at('jackets', 0.1, 0.26), { roll: 1.51 });
  }
  if (f.is('Clear the lower bridge')) f.put('barrow', 'cart', 'southBridge', { yaw: 1.73 });
  if (f.is('Clear the upper bridge')) f.put('planks', 'rail', 'northBridge', { pitch: 1.5 });
  if (f.is('Look at the dam') && f.has('bed/tubes')) f.put('rental', 'tube', f.at('bedBend', 0, 0.15), { pitch: 1.57 });
  for (const p of f.s.props ?? [])
    if (p.active && p.id.startsWith('dam/')) {
      const pos = f.at(p.position, 0, 0.84);
      f.put(p.id, 'pin', pos, { size: 1.45, roll: f.has('dam/groan') ? Math.sin(13 * f.t) * 0.09 : 0 });
      f.put(p.id + '-line', 'rope', pos, { roll: 1.51 });
      f.light(p.id + '-shine', f.at(pos, 0, 0.55, 0.39), 178, 2.5);
    }
  if (f.is('Stop them bracing it')) f.put('brace', 'rail', f.at('crib3', 0, 0.24), { pitch: 0.48 });
  if (f.is('Get off the riverbed') && f.s.flood) {
    const { frontZ, startZ, endZ } = f.s.flood;
    if (frontZ >= startZ && frontZ <= endZ) {
      const u = clamp((frontZ - 97.5) / 75);
      const p =
        u < 0.5 ? mix(f.at('bedNorth'), f.at('bedBend'), 2 * u) : mix(f.at('bedBend'), f.at('bedSouth'), 2 * u - 1);
      if (frontZ >= 97.5 && frontZ < 172.5)
        f.put('swept', 'tube', f.at(p, 0, 1.26), { pitch: 1.57 + 0.31 * Math.sin(f.t * 6), yaw: f.t });
    }
  }
  if (f.is('Throw him a line')) {
    const a = f.at('eastSteps'),
      b = f.at('bank'),
      yaw = face(a, b);
    const u = clamp(f.age('rope/caught') / 10);
    const helper = f.at(a, 0, 0, -2.36, yaw);
    f.actor('rescue', 'mechanic', helper, f.has('rope/bank') ? 'wave' : 'pull', yaw + Math.PI);
    f.put('throw', 'rope', f.at(a, 0, 0.23 + u * 0.63), { pitch: -1.16 - u * 0.42, yaw });
    f.put('float', 'tube', f.at(a, 0, 0.26 + u * 0.19), { pitch: 1.57, yaw });
  }
};
