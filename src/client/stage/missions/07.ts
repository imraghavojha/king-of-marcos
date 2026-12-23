import { UNITS } from '../../../shared/constants.ts';
import { clamp, face, mix, type Score } from '../score.ts';

export const highWater: Score = (f) => {
  if (f.is('Go down to the river', 'Search the rental shed'))
    for (let i = 0; i < 3; i++)
      f.put('gutter' + i, 'spray', f.at('breezeway', 1.26 * i, 2.1 - (f.t % 1.2)), { size: 1.05 });
  if (f.shown('river-center', 'span-1') && f.has('dam/leak') && !f.from('Hold the west bank'))
    f.put('leak', 'spray', f.at('crib1', 0, 0.08, -0.05), { pitch: 1.26, roll: 0.12 * Math.sin(23 * f.t) });
  if (f.is('Look at the dam')) {
    f.put('drum', 'spool', f.at('westLawn', 1.82, 0.32), { size: 1.55, pitch: f.t });
    for (let i = 1; i <= 3; i++)
      if (f.shown('river-center', 'span-' + i)) f.put('pin' + i, 'pin', f.at('pin' + i, 0, 0.54), { size: 1.54 });
  }
  if (f.is('Walk the riverbed', 'Pull the middle pin')) {
    const gravel = f.at(f.m.ladders?.[1].foot ?? f.at('bedBend'), -0.47, 0.04, -0.43);
    f.put('lost', 'phone', gravel, { yaw: 0.94, ground: true });
    f.put('shades', 'shades', f.at(gravel, 0.148, 0, 0.19), { yaw: 0.38, ground: true });
    f.put('boot', 'boot', f.at(gravel, -0.23, 0, 0.34), { yaw: 0.31, ground: true });
    if (f.has('bed/fish'))
      f.put('fish', 'fish', f.at(gravel, 1.25, 0.09, -0.2), { roll: Math.sin(f.t * 14) * 0.46, ground: true });
  }
  if (f.recent('wave/birds', 8)) {
    const t = f.age('wave/birds');
    for (let i = 0; i < 5; i++) {
      const p = f.at('bedBend', -13 + i * 5 + Math.sin(i * 15) * t * 2.5, 4 + 1.3 * i + 3.2 * t, -6 + t * 3 + i * 0.6);
      f.put('flock' + i, Math.sin(15 * t + i) > 0 ? 'gull' : 'glide', p, {
        yaw: i * 0.43 + 0.58,
        roll: 0.13 * Math.sin(t + i),
        size: 0.84 + 0.08 * i,
      });
    }
  }
  if (f.from('Throw him a line') && !f.is('complete')) {
    for (let i = 0; i < 8; i++)
      f.put(
        'floatShield' + i,
        'shield',
        f.at('bedSouth', (i % 3) * 1.8, 0.58 + 0.12 * Math.sin(f.t * 4 + i), i * 0.88 + (f.t % 4)),
        { yaw: i, pitch: 0.09 * Math.sin(i + f.t * 2) },
      );
  }
  if (f.is('Search the rental shed')) {
    for (let i = 0; i < 4; i++) f.put('tube' + i, 'tube', f.at('jackets', i * 0.96 - 1.42, 1.62, 0.55), { yaw: 0.2 });
    f.put('towLine', 'rope', f.at('jackets', 0.1, 0.26), { roll: 1.51 });
  }
  if (f.is('Clear the lower bridge')) f.put('barrow', 'cart', 'southBridge', { yaw: 1.73 });
  if (f.is('Clear the upper bridge')) f.put('planks', 'plank', 'northBridge', { yaw: 0.4 });
  if (f.is('Look at the dam') && f.has('bed/tubes')) f.put('rental', 'tube', f.at('bedBend', 0, 0.15), { pitch: 1.57 });
  for (const p of f.s.props ?? [])
    if (p.active && p.id.startsWith('dam/') && f.shown('river-center', 'span-' + p.id.slice(4))) {
      const pos = f.at(p.position, 0, 0.84);
      f.put(p.id, 'pin', pos, { size: 1.45, roll: f.has('dam/groan') ? Math.sin(13 * f.t) * 0.09 : 0 });
      f.put(p.id + '-rag', 'band', f.at(pos, 0, 0.36), { yaw: f.t * 0.41, roll: 0.086 * Math.sin(11 * f.t) });
      f.put(p.id + '-line', 'rope', pos, { roll: 1.51 });
      f.light(p.id + '-shine', f.at(pos, 0, 0.55, 0.39), 178, 2.5);
    }
  for (let i = 1; i <= 3; i++) {
    const t = f.age('dam/fall' + i);
    if (t >= 0 && t < 2) {
      const p = f.at('crib' + i);
      f.put('plate' + i, 'plank', f.at(p, 0, -t * t * 1.5, t), { pitch: t * 0.76, roll: -t * 0.49 });
      for (let n = 0; n < 3; n++) f.put('leak' + i + n, 'spray', f.at(p, n - 1, 0.16, t), { pitch: 1.1, size: 2 - t });
    }
  }
  if (f.is('Stop them bracing it')) {
    f.put('brace', 'rail', f.at('crib3', 0, 0.24), { pitch: 0.48 });
    const a = f.s.soldiers;
    for (let i = 0; i < a.count; i++)
      if (UNITS[a.unit[i]] === 'engineer' && a.pose?.[i] === 0 && f.elapsed < 8) {
        f.put('prop' + i, 'plank', [a.x[i], a.y[i] + 1.49, a.z[i]], { yaw: a.yaw[i] + 1.57, roll: 0.16, size: 0.66 });
      }
  }
  if (f.is('Get off the riverbed') && f.s.flood) {
    const { frontZ, startZ, endZ } = f.s.flood;
    if (frontZ >= startZ && frontZ <= endZ) {
      const u = clamp((frontZ - 97.5) / 75);
      const p =
        u < 0.5 ? mix(f.at('bedNorth'), f.at('bedBend'), 2 * u) : mix(f.at('bedBend'), f.at('bedSouth'), 2 * u - 1);
      if (frontZ >= 97.5 && frontZ < 172.5)
        for (let i = 0; i < 6; i++)
          f.put('timber' + i, 'plank', f.at(p, Math.sin(i * 13) * 3.46, 1.54 + 0.13 * Math.cos(f.t * 9 + i), i * 0.4), {
            yaw: i + f.t,
            pitch: 0.34 * Math.sin(i + f.t),
          });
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
    if (f.has('rope/bank')) f.put('castOff', 'knife', f.at(b, 0.4, 0.071), { size: 1.81, pitch: 1.57 });
    f.put('bough', 'plank', f.at(a, -0.27, 0.34, 0.54, yaw), { yaw, roll: 0.29, size: 0.56 });
    f.actor('rescue', 'mechanic', helper, f.has('rope/bank') ? 'wave' : 'pull', yaw + Math.PI);
    f.put('throw', 'rope', f.at(a, 0, 0.23 + u * 0.63), { pitch: -1.16 - u * 0.42, yaw });
    f.put('float', 'tube', f.at(a, 0, 0.26 + u * 0.19), { pitch: 1.57, yaw });
  }
};
