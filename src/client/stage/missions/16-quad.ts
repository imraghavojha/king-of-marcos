import { batteries, clothAt, clothProgress } from '../../../../content/missions/16-quad/places.ts';
import { clamp, face, type Score } from '../score.ts';
export const officeHours: Score = (f) => {
  if (f.shown('quad-grounds', 'wall'))
    for (const battery of batteries) {
      const { name, wall, yaw } = battery;
      const age = f.age('wall/' + name);
      const broken = age >= 0 || f.from('Face the remaining captains');
      for (let j = -2; j <= 2; j++) {
        const fall = broken ? (age < 0 ? 1 : clamp((age - Math.abs(j) * 0.11) / 0.8)) : 0;
        const side = j % 2 ? -1 : 1;
        const point = f.at(wall, j * 3, -fall * 0.22, side * fall * 0.63, yaw);
        f.put('wall' + name + j, 'stockade', point, { yaw: yaw + 0.09 * j * fall, pitch: side * fall * fall * 1.52 });
      }
      if (!broken) {
        f.put('colours' + name, 'flag', f.at(wall, 0, 3.74), { yaw: yaw + 0.2 * Math.sin(f.t) });
        for (const s of [-1, 1]) f.lamp('brazier' + name + s, f.at(wall, s * 5.25, 3.72, 0, yaw), true, 144);
      }
    }
  const target = f.s.objective?.target;
  if (target && f.is('Bring the tower around', 'Push into the breach')) {
    const army = f.s.soldiers,
      i = army.engine?.subarray(0, army.count).lastIndexOf(4) ?? -1;
    const yaw = i < 0 ? 0 : army.yaw[i];
    const centre = i < 0 ? target : f.at([army.x[i], army.y[i], army.z[i]]);
    f.put('grip', 'band', f.at(target, 0, 0.96), { yaw, size: 0.6 });
    f.put('towline', 'rope', f.at(target, -0.8, 0.94, -0.19, yaw), { yaw, roll: 1.41 });
    f.light('hub', f.at(target, 0, 1.1), 128, 3, 0xffb956);
    const warning = f.recent('quad/bows-up', 3) || f.recent('quad/volley', 3.5);
    const crew = warning ? (f.recent('quad/bows-up', 2) ? 'wave' : 'hide') : 'pull';
    for (const s of [-1, 1]) {
      const h = f.at(centre, s * 1.26, 0.97, 2.3, yaw);
      f.put('tow' + s, 'rope', h, { pitch: 1.19, yaw });
      f.actor('crew' + s, 'prisoner', f.at(centre, s * 1.28, 0, 3.25, yaw), crew, yaw, { ground: true });
    }
    // Shafts stick in the rear sheathing as the outer fan reaches
    // the ground. The next volley hits a different part of the frame.
    const flight = f.age('quad/volley');
    if (flight >= 3.25) {
      for (let j = 0; j < 4; j++) {
        const rise = 1.46 + j * 0.56 + 0.19 * Math.sin(j + Math.floor(f.elapsed / 19));
        const depth = 2.8 + Math.max(0, 3.5 - flight + j * 0.03) * 12;
        f.put('buried' + j, 'arrow', f.at(centre, 1.68 - j * 0.27, rise, depth, yaw), { pitch: 1.27, yaw });
      }
    }
    if (warning) f.light('volleyGlint', f.at(target, 0.4, 1.9), 940, 6, 0xff8320);
  }
  if (f.is('Cut the axle chain')) f.lamp('lockLamp', f.at('letters', 0.36, 0.28), true, 140);
  if (f.is('Recover the fallen standard')) f.put('fallen', 'flag', f.at('cat', 0, 0.25), { roll: 1.43 });
  if (f.active('wheel/chain')) f.put('axle', 'chain', f.at('wheel/chain', 0, 0.76), { roll: 1.56 });
  if (f.active('sheet') || f.is('Collect the white sheet')) {
    const start = f.at('westWall'),
      end = f.at('upper');
    const progress = clothProgress(f.at('sheet')[0]);
    const heading = face(clothAt(progress), clothAt(progress + 0.002)),
      span = Math.hypot(end[0] - start[0], end[2] - start[2]);
    const torn = f.is('Recover the fallen standard'),
      cloth = f.at('sheet', 0, torn ? 0.51 : 1.37);
    f.put('white', 'sheet', cloth, { yaw: heading, roll: torn ? 0.57 : 0.065 * Math.sin(f.t * 2.4) });
    f.put('staff', 'pole', f.at('sheet', -0.92, 0, 0, heading), { yaw: heading, size: 0.63, roll: torn ? 0.36 : 0 });
    if (f.is('Collect the white sheet')) {
      // Along the return to the breach, the first prisoners flag down
      // the player and point out the waiting bearers.
      for (const [i, t] of [0.79, 0.48, 0.19].entries()) {
        const spot = clothAt(t);
        f.actor('signal' + i, 'prisoner', spot, 'wave', face(spot, end), { ground: true });
      }
    }
    if (f.active('sheet')) {
      for (const s of [-1, 1])
        f.actor(
          'bearer' + s,
          s > 0 ? 'prisoner' : 'student',
          f.at('sheet', s * 0.81, 0, 0.39, heading),
          torn ? 'work' : 'walk',
          heading,
          { ground: true },
        );
      // The first prisoners wait at intervals. Each falls in as the
      // sheet reaches them. Looking back shows how far the line reaches.
      const distance = progress * span;
      for (let i = 0; i < 6; i++) {
        const x = span * (0.1 + i * 0.15),
          offset = distance - x;
        const blend = clamp(offset / 6);
        const along = Math.max(x, distance - 2.2 - i * 1.45);
        const side = (i % 2 ? 1 : -1) * (3.25 - blend * 2.48);
        const at = f.at(clothAt(along / span), side, 0, 0, heading);
        f.actor(
          'released' + i,
          i % 2 ? 'student' : 'prisoner',
          at,
          along > x ? (torn ? 'wait' : 'walk') : 'hide',
          along > x ? heading : face(at, f.at('sheet')),
          { ground: true },
        );
      }
    }
  }
  if (f.shown('quad-grounds', 'engines') && f.is('Turn the trebuchets'))
    for (const aim of ['west', 'north', 'east']) {
      const wall = aim + 'Wall',
        cast = aim + 'Cast',
        yaw = face(f.at(cast), f.at(wall));
      if (f.has('wall/' + aim)) continue;
      if (f.has('powder/' + aim)) {
        f.put(aim, 'crate', wall);
        f.put(aim + 'fuse', 'fuse', f.at(wall, 0, 0.611), { size: 0.57 });
        if (f.recent('powder/hiss', 6)) f.light(aim + 'spark', f.at(wall, 0, 0.75), 73, 3);
      } else {
        f.put('grip' + aim, 'band', f.at(aim + 'Grip', 0, 1), { size: 0.58 });
        f.light('knot' + aim, f.at(aim + 'Grip', 0, 1.24), 350, 3, 0xffc178);
        for (const s of [-1, 1])
          f.put(aim + s, 'rope', f.at(aim + 'Grip', s * (f.has('rope/' + aim) ? 0.08 : 0.4), 0.76, -1, yaw), {
            yaw,
            pitch: -1.18,
          });
      }
    }
  const bare = f.has('quad/four-empty-poles') || f.is('complete');
  if (f.shown('quad-grounds', 'camp') && f.from('Face the remaining captains'))
    for (const [i, house] of ['orsola', 'pilgrims', 'guild', 'redBoar'].entries()) {
      const lowered = f.has(house + '/paroled') || f.has(house + '/dead') || f.has('empty/' + house);
      f.put('standard' + i, bare || lowered ? 'pole' : 'flag', f.at('upper', i * 2 - 3, 0, -1.6), {
        yaw: 0.14 * Math.sin(f.t + i),
      });
      if (f.has(house + '/dead')) f.put('dropped' + i, 'flag', f.at('upper', i * 2 - 3, 0.22, -1.6), { pitch: 1.56 });
      if (f.has(house + '/paroled')) f.put('rolled' + i, 'band', f.at('upper', i * 2 - 3, 1.04, -1.6), { size: 0.7 });
    }
};
