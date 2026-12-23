import { workLights } from '../../../../content/missions/13-bus-loop/places.ts';
import { clamp, face, mix, type Score } from '../score.ts';
export const busLoop: Score = (f) => {
  const bus = f.s.vehicles.find((v) => v.kind === 'bus' && v.health > 0);
  const [x, y, z, w] = bus?.rotation ?? [0, 0, 0, 1];
  const yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x));
  const bay = (x: number, y: number, z: number) => f.at(bus?.position ?? f.at('doors'), x, y, z, yaw);
  // The fluorescent strips in the venue do not light the lower decks.
  // Cool spill follows the player. Amber work lights mark a usable handle.
  const target = f.s.objective?.target;
  for (const p of f.s.players)
    if (p?.vehicle === null) {
      const indoor = p.position[0] < -599 || p.position[0] > -560;
      if (indoor) f.light('spill' + p.id, f.at(p.position, 0.25, 1.41, -0.64, p.yaw), 1120, 7, 0xc5deff);
    }
  if (target && f.s.players.some((p) => p.vehicle === null && Math.abs(target[1] - p.position[1]) < 3.5))
    f.light('hand', f.at(target, 0, 1.72), 2140, 6, 0xffbe6d);
  if (f.is('Open a way upstairs', 'Cover the main stair', 'Find the missing student', 'Bring her to the bus')) {
    for (const [i, at] of workLights.vault.entries()) {
      f.light('vault' + i, at, 2350, 7, 0xffdfa8);
    }
    f.lamp('deskWick', f.at('desk', 0.45, 1.08), true, 840);
    f.actor('deckGuide', 'mechanic', f.at('desk', 0.85), 'wave', -2.45);
  }
  if (
    f.is(
      'Climb above the tower',
      'Break the siege tower',
      'Release the counterweight',
      'Wind it backwards',
      'Bring up the wheelchair',
      'Cover the last crossing',
    )
  ) {
    for (const [j, at] of workLights.garage.entries()) {
      f.light('garage' + j, at, 2700, 8, 0xf4d9b5);
      f.light('garageFar' + j, workLights.exit[j], 2700, 8, 0xc4dff2);
    }
  }
  if (f.is('Break the siege tower') || f.recent('tower/alongside', 7)) {
    const a = f.s.soldiers,
      i = a.engine?.indexOf(4) ?? -1;
    const pos = i < 0 ? f.at('breach', 0, 9.7) : f.at([a.x[i], a.y[i], a.z[i]], 0, 9.7);
    f.put('pennant', 'flag', pos, { yaw: Math.sin(f.t * 2) * 0.25 });
    f.light('towerTop', f.at(pos, 1.3, 0.7), 675, 9, 0xff822e);
    if (f.active('wheel-stop')) f.light('hub', f.at('wheel-stop', 0, 1.1), 488, 6, 0xff9b55);
  }
  if (f.is('Find the missing student')) {
    f.put('lastBag', 'bag', f.at('bowl', -0.74));
    f.light('emergency', f.at('bowl', 0, 0.9), 930 + Math.sin(f.t * 5) * 640, 6, 0xff974e);
  }
  if (bus) {
    for (const side of [-1, 1]) {
      f.light('busLamp' + side, bay(side * 0.94, 0.91, -5.7), 460, 9, 0xffe5c2);
      if (f.from('Drive out of the loop')) f.light('tailLamp' + side, bay(side * 0.96, 0.92, 5.35), 68, 3, 0xff3322);
    }
  }
  // Side pairs in the vehicle model are spaced 82 cm apart. The three
  // standing aisle slots and the driver's seat belong to the players.
  if (bus && f.from('Release the ballroom doors')) {
    const seats = f.from('Find the missing student') ? 6 : f.from('Stop the sappers') ? 4 : 2;
    const roles = ['owner', 'roommate', 'student', 'neighbour', 'prisoner', 'mechanic'];
    for (let i = 0; i < seats; i++) f.actor('rider' + i, roles[i], bay(-0.93, 0.63, -2.5 + 0.82 * i), 'sit', yaw);
    f.light('busStrip', bay(0, 2.55, -0.55), 136, 4, 0xffe8c5);
  }
  if (f.is('Shepherd them past the bays') && (f.s.objective?.progress ?? 0) > 0.61) {
    f.actor('curbGuide', 'mechanic', f.at('curb', -0.5), 'wave', -1.52, { ground: true });
    f.light('rearPool', f.at('curb', 0, 1.24), 2100, 5, 0xffc16e);
  }
  if (f.active('short-ramp')) f.put('rampLock', 'latch', f.at('short-ramp', 0, 0.67));
  const chair = f.s.people?.find((p) => p.id === 'porter-chair');
  if (chair && chair.mode !== 'carry') f.put('wheels', 'wheelchair', chair.position);
  if (f.is('Cover the main stair')) f.actor('usher', 'roommate', 'vault', 'wave');
  if (f.is('Release the ballroom doors')) {
    // Portable work lamps either side of the aisle, below the high windows.
    for (const side of [-1, 1]) {
      const base = f.at('ballroom', side * 1.86, 0, 0.69);
      f.put('support' + side, 'post', base);
      f.put('bulb' + side, 'flame', f.at(base, 0, 1.47), { size: 1.32 });
    }
  }
  if (f.is('Release the ballroom doors'))
    for (let i = 0; i < 5; i++)
      f.put('seat' + i, 'chair', f.at('ballroom', i * 0.58 - 1.16, 0, -1.3), {
        pitch: clamp(f.elapsed - i * 0.54) * 0.63,
      });
  if (!f.from('Drive out of the loop')) {
    f.actor('driver', 'owner', bay(1.78, 0, -4.24), f.has('queue/walk-around') ? 'wave' : 'wait', yaw - 1.47);
    if (f.is('Find the missing student', 'Bring her to the bus'))
      f.put('empty', 'wheelchair', bay(1.86, 0, -5.16), { yaw });
  }
  if (f.active('sprinkler') || f.has('garage/fuses-soaked')) {
    f.put('valve', 'valve', f.at('sprinkler', 0, 1), { roll: clamp(f.age('garage/fuses-soaked')) * 5 });
    if (f.active('sprinkler') && f.has('garage/fuse')) f.lamp('spark', f.at('pit', 1.21), true, 35);
  }
  if (f.active('wheel-stop')) {
    f.put('stop', 'pin', 'wheel-stop', { size: 2.3, roll: 0.67 });
    f.put('cableEnd', 'chain', f.at('wheel-stop', 0, -1.14), { roll: 0.12 });
    f.put('marker', 'band', f.at('wheel-stop', 0, -0.14), { size: 0.65 });
  }
  if (f.has('garage/shut') || f.is('Drop the fire shutter'))
    f.put('shutter', 'shutter', f.at('switchback', 0, f.has('garage/shut') ? 0 : 2.32));
  if (f.is('Get below the water', 'Unstick the drain')) {
    f.put('grille', 'rail', f.at('pit', 0, 0.13), { pitch: 1.57 });
    f.put('trickle', 'bubbles', f.at('drain', 0, 0.05), { size: 1 + 0.23 * Math.sin(5 * f.t) });
  }
  if (f.is('Wind it backwards', 'Bring up the wheelchair')) {
    f.put('winch', 'spool', f.at('winch', 0, 0.42), { pitch: -f.t * 1.5, size: 2 });
    f.put('cable', 'chain', f.at('cable', 0, 2.21), { roll: 0.14 * Math.sin(2 * f.t) });
    if (f.is('Bring up the wheelchair')) {
      // The actual passenger moves between turns, not a second empty
      // chair teleporting to the next objective as soon as the team arrives.
      const leg = Math.round((f.s.objective?.progress ?? 0) * 4);
      const path = ['winch', 'counterweight', 'cable', 'switchback'];
      const prev = path[Math.max(0, leg - 1)],
        next = path[leg] ?? 'switchback';
      const start = f.at(prev),
        end = f.at(next);
      const u = clamp(f.age('queue/past-' + prev) / ((f.has('garage/surge')?56:82) / 3));
      const at = mix(start, end, u);
      const heading = face(start, end);
      f.put('stranded', 'wheelchair', at, { yaw: heading, ground: true });
      f.actor('helper', 'mechanic', f.at(at, 0, 0, 0.79, heading), 'walk', heading, { ground: true });
      f.light('wheelLight', f.at(at, 0, 1.44), 115, 4, 0xffaf58);
    }
  }
  if (f.is('Transfer at the bend'))
    f.light('relief', f.at('relief', 0, 1.1), Math.sin(f.t * 7) > 0 ? 4300 : 70, 13, 0xffedcf);
};
