import { clamp, type Score } from '../score.ts';
export const busLoop: Score = (f) => {
  const bus = f.s.vehicles.find((v) => v.kind === 'bus' && v.health > 0);
  const [x, y, z, w] = bus?.rotation ?? [0, 0, 0, 1];
  const yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x));
  const bay = (x: number, y: number, z: number) => f.at(bus?.position ?? f.at('doors'), x, y, z, yaw);
  // Side pairs in the vehicle model are spaced 82 cm apart. The three
  // standing aisle slots and the driver's seat belong to the players.
  if (bus && f.from('Release the ballroom doors')) {
    const seats = f.from('Find the missing student') ? 6 : f.from('Stop the sappers') ? 4 : 2;
    const roles = ['owner', 'roommate', 'student', 'neighbour', 'prisoner', 'mechanic'];
    for (let i = 0; i < seats; i++) f.actor('rider' + i, roles[i], bay(-0.93, 0.63, -2.5 + 0.82 * i), 'sit', yaw);
    f.light('busStrip', bay(0, 2.55, -0.55), 136, 4, 0xffe8c5);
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
  if (f.active('wheel-stop')) f.put('stop', 'pin', 'wheel-stop', { size: 1.6 });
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
      const p = f.s.objective?.target;
      if (p) f.put('stranded', 'wheelchair', p);
    }
  }
  if (f.is('Transfer at the bend'))
    f.light('relief', f.at('relief', 0, 1.1), Math.sin(f.t * 7) > 0 ? 4300 : 70, 13, 0xffedcf);
};
