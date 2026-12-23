import { clamp, face, mix, type Score } from '../score.ts';
export const stillWater: Score = (f) => {
  if (
    f.is(
      'Follow the wet footprints',
      'Slip behind the display',
      'Take the dock keys',
      'Follow the lamp downstairs',
      'Stay below the lights',
    )
  ) {
    const crossing = f.is('Follow the wet footprints'),
      inside = f.is('Slip behind the display', 'Take the dock keys');
    const facing = crossing ? 'terrace' : inside ? 'lobby' : f.is('Follow the lamp downstairs') ? 'oldSlip' : 'landing';
    // A beam moves over the glass before the lantern itself appears.
    const sweep = inside
      ? f.at(facing, Math.max(-4, Math.min(4, (f.elapsed - 16) * 1.4)), 1.58, 0)
      : f.at(facing, Math.cos(f.t * 0.71) * 2.7, 0.98, Math.sin(f.t * 0.71) * 1.6);
    f.light('watchGlass', sweep, inside ? 680 : 290, 5, 0xffc37d);
    const source = f.at(facing, 1.27, 0.86);
    f.lamp('watchGlassLantern', source, true, 60);
    f.put('mount', 'post', f.at(source, 0, -0.86));
    if (crossing) {
      const start = f.at('passage');
      const bend = f.at('shed', 10, 1.5, -2);
      const path = [start, bend, f.at('terrace')];
      for (let i = 0; i < 24; i++) {
        const k = i < 12 ? 0 : 1,
          u = (i % 12) / 12;
        const foot = mix(path[k], path[k + 1], u);
        f.put('wet' + i, 'wetPrint', f.at(foot, i % 2 ? 0.14 : -0.14), {
          ground: true,
          yaw: face(path[k], path[k + 1]),
          size: 0.8,
        });
      }
    }
    if (inside) {
      const hook = f.at('exhibit', 0, 1.19);
      f.put('keys', 'keys', hook, { roll: 0.07 * Math.sin(f.t * 4), size: 1.5 });
      f.put('stand', 'post', f.at('exhibit', 0, 0, -0.1));
      f.light('keyLight', f.at(hook, 0, 0.5), 215, 3, 0x89dbff);
      f.put('tag', 'led', f.at(hook, 0, 0.17), { size: 1.7 });
      if (f.is('Take the dock keys') || f.has('glass/print'))
        f.put('wetHand', 'glove', f.at(hook, 0.34, 0.1), { roll: 0.34 });
    }
    if (f.is('Follow the lamp downstairs')) {
      f.lamp('upper', f.at('glassDoor', 0.79, 0.36), true, 117);
      f.actor('keeper', 'owner', f.at('oldSlip', 1.2), 'wave', 1.92);
    }
  }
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
    if (f.recent('motor/start', 4) || f.recent('motor/choke', 1) || f.recent('motor/miss', 4))
      f.put('washBack', 'bubbles', local(0.32, 0.079, 4.79), { yaw, size: 0.79 + 0.18 * Math.sin(7 * f.t) });
    if (f.is('Look through the glass') || f.recent('glass/fade', 2)) {
      const size = f.has('glass/fade') ? 1 - clamp(f.age('glass/fade') / 2) : 1;
      f.put('window', 'spring', local(0, 0.084, 0.7), { yaw, size });
      f.put('sky', 'crack', local(0, 0.137, 0.7), { yaw, size });
    }
    if (f.is('Look through the glass', 'Follow the split', 'Drift over the spring')) {
      const strength = f.is('Look through the glass') ? 1 : 0.64;
      // Follow the cut over the gunwale: the same light falls across the
      // wood and comes up in the water either side of the viewing well.
      for (const side of [-1, 1]) {
        f.put('split' + side, 'crack', local(side * 2.14, 0.105, -2.85), {
          yaw: yaw + side * 0.41,
          size: 1.12 * strength,
        });
        f.light('waterline' + side, local(side * 1.24, 0.69, -1.26), 960 * strength, 4, 0x8ecaff);
      }
    }
    if (f.is('Let the shadow pass')) {
      // One pass across the bow, under the glass at the knock, then into the port wake.
      const u = clamp(f.elapsed / 9),
        v = clamp((f.elapsed - 9) / 9);
      const x = 4.9 * (1 - u * u) - 4.8 * v,
        z = -6.8 + 6.91 * u + 3 * v;
      if (v < 1) {
        f.put('swimmer', 'lakeShadow', local(x, 0.068, z), { yaw: yaw + 0.74 - 0.52 * v, size: 1.18 });
        f.put('swimmerWake', 'bubbles', local(x + 0.76, 0.104, z - 0.43), { yaw: yaw + 0.8, size: 0.58 });
        if (f.recent('diver/knock', 1.3)) f.put('fist', 'glove', local(0.27, 0.119, 0.12), { pitch: 1.57, yaw });
      }
    }
    if (f.is('Wait for the last bubbles') && !f.has('vent/silence')) {
      for (const side of [-1, 1])
        f.put('vent' + side, 'springBoil', local(2.6 * side, 0.083, -1.3), {
          yaw,
          size: 1.2 + 0.25 * Math.sin(5 * f.t + side),
        });
    }
    if (f.is('Coast into the fog', 'Clear the propeller') && !f.has('rope/free'))
      f.put('jam', 'rope', local(0, 0.14, 4.29), { yaw, roll: 1.45 + Math.sin(f.t * 4) * 0.16 });
    if (
      f.is('Let the shadow pass', 'Clear the propeller') ||
      (f.is('Wait for the last bubbles') && !f.has('vent/silence'))
    )
      f.put('wash', 'bubbles', local(0.77 * Math.sin(f.t), 0.064, -3.4 + (f.t % 6)), { yaw });
  }
  // Put the trail on the water rather than on the screen. The last
  // stream breaks the surface between the hull and the next spring.
  const target = f.s.objective?.target;
  if (
    hull &&
    target &&
    f.is(
      'Follow the bubbles',
      'Cross the sounding line',
      'Follow the split',
      'Take the south channel',
      'Coast into the fog',
    )
  ) {
    const dx = target[0] - hull.position[0],
      dz = target[2] - hull.position[2],
      length = Math.hypot(dx, dz);
    for (let i = 0; i < 4; i++) {
      const d = 5 + ((i * 4 + f.t * 1.45) % 16);
      if (d > length) continue;
      // The canopy masks the centre of the wake from the helm. Break
      // the surface alongside the gunwale, converging on the spring.
      const side = (5.7 + 0.39 * Math.sin(d * 0.36)) * clamp((length - d) / 7);
      f.put(
        'bubbleLine' + i,
        'springBoil',
        [
          hull.position[0] + (dx * d - dz * side) / length,
          f.at('boat')[1] + 0.081,
          hull.position[2] + (dz * d + dx * side) / length,
        ],
        {
          yaw: Math.atan2(dx, dz) + 0.09 * Math.sin(i),
          size: 1.14 + 0.19 * Math.sin(4 * f.t + i),
        },
      );
    }
  }
  if (f.is('Clear the propeller') && hull && !f.has('rope/free')) {
    const r = hull.rotation,
      angle = 2 * Math.atan2(r[1], r[3]);
    const end = f.at(hull.position, -0.4, 0.52, 2.7, angle);
    f.light('shaft', end, 60, 2.6, 0xaff7f0);
    f.put('shaftKnife', 'knife', end, { yaw: angle + 0.65, roll: 0.34 });
  }
  for (const boat of f.s.vehicles)
    if (boat.kind === 'glassBoat' && boat !== hull) {
      const [x, y, z, w] = boat.rotation;
      const bearing = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
      f.lamp('bow' + boat.id, f.at(boat.position, -1.26, 0.87, -4.18, bearing), !f.has('patrol/astern'), 205);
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
    f.lamp('slip', 'slip', true, 85);
    f.actor('dockhand', 'owner', f.at('landing', 0.2, 0, -1.45), f.has('boat/loose') ? 'wave' : 'pull', -1.43);
    f.lamp('kiosk', f.at('booth', 0, 1.36), !f.has('lamp/out'), 71);
    if (!f.has('boat/loose')) f.put('knot', 'rope', f.at('landing', 0, 0.39), { roll: -1.58 });
  }
  if (f.is('Pass the reeds', 'Let the shadow pass', 'Drift past the patrol', 'Lose the patrol', 'Round the island')) {
    const a = f.is('Round the island') ? 'bend' : f.from('Drift past the patrol') ? 'patrol' : 'reeds';
    const p = f.at(a, Math.sin(f.t * 0.58) * 1.3, 0.74 + 0.04 * Math.sin(2 * f.t), 1.91);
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
  if (f.is('Clear the propeller') && hull) {
    for (const side of [-1, 1]) {
      const r = hull.rotation;
      f.put('coil' + side, 'rope', f.at(hull.position, side * 0.8, 0.69, 1.54, 2 * Math.atan2(r[1], r[3])), {
        roll: 1.23,
      });
    }
  }
  if (f.is('Beach the boat', 'Tie off')) f.lamp('lower', f.at('steps', 0.46, 0.23), true, 69);
  const dark = f.is('complete', 'Reach the tree line') || f.has('lamp/snuff') || f.has('watch/dark');
  const hood = f.age('lamp/snuff');
  if (dark) f.put('lastHood', 'hood', f.at('lamp', 0, 2.43 + 0.46 * (hood < 0 ? 0 : 1 - clamp(hood * 2.2))));
  else f.light('lastWick', f.at('lamp', 0, 2.44), 71, 4);
  if (f.active('rope') || f.has('boat/moored') || f.is('Put out the lamp'))
    f.put('line', 'rope', f.at('steps', 0, 0.32), { roll: f.active('rope') ? 1.28 : 1.58 });
};
