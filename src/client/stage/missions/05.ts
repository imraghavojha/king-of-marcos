import { clamp, type Score } from '../score.ts';
export const stillWater: Score = (f) => {
  const hull = f.s.vehicles.find((v) => v.kind === 'glassBoat');
  if (hull) {
    const [x, y, z, w] = hull.rotation,
      yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
    const local = (a: number, b: number, c: number) => f.at(hull.position, a, b, c, yaw);
    if (
      f.recent('glass/print', 4) ||
      f.recent('glass/drag', 4) ||
      f.recent('diver/hand', 4) ||
      f.recent('glass/reach', 3)
    ) {
      const age = Math.max(
        0,
        Math.min(
          ...['glass/print', 'glass/drag', 'diver/hand', 'glass/reach'].map((k) => (f.recent(k, 4) ? f.age(k) : 4)),
        ),
      );
      f.put('hand', 'glove', local(0.15, 0.18, -1.23 + age), { pitch: 1.57, yaw, size: 1.3 });
    }
    if (f.is('Let the shadow pass')) {
      const side = clamp(f.age('diver/cross') / 8);
      if (side < 1) f.put('shadow', 'rock', local(1.4 - 2.8 * side, 0.054, 0.48), { yaw, size: 1.46 });
    }
    if (f.recent('motor/start', 4) || f.recent('motor/choke', 1) || f.recent('motor/miss', 4))
      f.put('washBack', 'bubbles', local(0.32, 0.079, 4.79), { yaw, size: 0.79 + 0.18 * Math.sin(7 * f.t) });
    if (f.is('Look through the glass') || f.recent('glass/fade', 2)) {
      const size = f.has('glass/fade') ? 1 - clamp(f.age('glass/fade') / 2) : 1;
      f.put('window', 'spring', local(0, 0.084, 0.7), { yaw, size });
      f.put('sky', 'crack', local(0, 0.137, 0.7), { yaw, size });
    }
    if (f.is('Coast into the fog', 'Clear the propeller') && !f.has('rope/free'))
      f.put('jam', 'rope', local(0, 0.14, 4.29), { yaw, roll: 1.45 + Math.sin(f.t * 4) * 0.16 });
    if (f.is('Let the shadow pass', 'Wait for the last bubbles', 'Clear the propeller') && !f.has('vent/silence'))
      f.put('wash', 'bubbles', local(0.77 * Math.sin(f.t), 0.064, -3.4 + (f.t % 6)), { yaw });
  }
  for (const boat of f.s.vehicles)
    if (boat.kind === 'glassBoat' && boat !== hull) {
      f.lamp('bow' + boat.id, f.at(boat.position, 0, 1.2), !f.has('patrol/astern'), 140);
    }
  const army = f.s.soldiers;
  if (army.water)
    for (let i = 0; i < army.count; i++)
      if (army.water[i] === 2)
        f.put('diver' + army.id[i], 'bubbles', [army.x[i], f.at('boat')[1] + 0.061, army.z[i]], {
          yaw: army.yaw[i],
          size: 0.95 + 0.2 * Math.sin(f.t * 3),
        });
  if (!f.from('Cast off')) {
    f.put('pier', 'post', 'booth');
    f.lamp('kiosk', f.at('booth', 0, 1.36), !f.has('lamp/out'), 71);
    if (!f.has('boat/loose')) f.put('knot', 'rope', f.at('landing', 0, 0.39), { roll: -1.58 });
  }
  if (f.is('Pass the reeds', 'Let the shadow pass', 'Drift past the patrol', 'Lose the patrol', 'Round the island')) {
    const a = f.is('Round the island') ? 'bend' : f.from('Drift past the patrol') ? 'patrol' : 'reeds';
    const p = f.at(a, Math.sin(f.t * 0.58) * 5, 0.74, 1.91);
    f.lamp('watch', p, true, f.recent('watch/answer', 2) && Math.sin(6.28 * f.t) > 0 ? 480 : 82);
    f.put('buoy', 'crate', f.at(p, 0, -0.47));
    if (f.recent('diver/line', 4)) f.put('sounder', 'rope', f.at('skiff', 0, 0.28), { roll: 1.32 });
  }
  if (f.is('Pass between the floats', 'Slip past the lanterns', 'Duck under the chain')) {
    for (const s of [-1, 1]) {
      const p = f.at(f.is('Pass between the floats') ? 'floats' : 'narrows', s * 4, 0.091);
      f.put('float' + s, 'crate', p, { pitch: 0.07 * Math.sin(f.t + s) });
      f.lamp('lamp' + s, f.at(p, 0, 0.49), true, 140);
    }
    if (f.is('Pass between the floats')) {
      const lift = clamp(f.age('net/rise') / 2) - clamp(f.age('net/fall') / 1.4);
      f.put('net', 'mesh', f.at('floats', 0, -1.42 + lift * 1.12));
      if (f.recent('net/knife', 5)) f.put('knife', 'knife', f.at('floats', 0.35, 0.39), { roll: 0.98 });
    }
    if (f.is('Duck under the chain'))
      for (let i = -2; i < 3; i++)
        f.put(
          'span' + i,
          'chain',
          f.at('net', 2 * i - 1, f.has('chain/slack') ? 0.06 : f.has('chain/dip') ? 0.69 : 1.92),
          { roll: 1.57 },
        );
  }
  if (f.is('Beach the boat', 'Tie off')) f.lamp('lower', f.at('steps', 0.46, 0.23), true, 69);
  const dark = f.is('complete') || f.has('lamp/snuff');
  const hood = f.age('lamp/snuff');
  if (dark) f.put('lastHood', 'hood', f.at('lamp', 0, 2.43 + 0.46 * (hood < 0 ? 0 : 1 - clamp(hood * 2.2))));
  else f.light('lastWick', f.at('lamp', 0, 2.44), 71, 4);
  if (f.active('rope') || f.has('boat/moored') || f.is('Put out the lamp'))
    f.put('line', 'rope', f.at('steps', 0, 0.32), { roll: f.active('rope') ? 1.28 : 1.58 });
};
