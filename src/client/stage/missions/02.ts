import { clamp, mix, face, type Score } from '../score.ts';
export const tollRoad: Score = (f) => {
  const yaw = -0.667;
  if (!f.from('Get under the bridge') || f.is('Wave the ambulance through', 'complete')) {
    const final = f.from('Wave the ambulance through');
    const start = f.at(final ? 'cart' : 'glass'),
      end = f.at(final ? 'open' : 'cover');
    const t = final ? clamp(f.age('siren/through') / 15) : f.is('Shadow the ambulance') ? clamp(f.elapsed / 31) : 0;
    const at = mix(start, end, t);
    const bearing = face(start, end);
    f.put('van', 'siren', at, { yaw: bearing });
    f.put('back', 'vanRear', f.at(at, 0, 0, 2.8, bearing), { yaw: bearing });
    if (f.recent('traffic/north', 6)) f.light('tail', f.at('cart', 0, 0.88), 4600, 16, 0xffebcf);
    f.light('beacon', f.at(at, 0, 2.99), Math.sin(f.t * 14) > 0 ? 3600 : 80, 10, 0xff3932);
    if (f.is('Get the driver out'))
      f.put('pry', 'door', f.at(at, 1, 0.3, 1.14), { yaw: f.has('glass/give') ? 1.3 : 0, size: 0.74 });
    if (final) f.actor('marshal', 'student', f.at('nurse', 2), 'wave', yaw + Math.PI);
  }
  if (f.active('axlePin')) {
    f.put('pin', 'pin', 'axlePin', { size: 1.52, yaw: 1.28, roll: 0.1 * Math.sin(f.t * 8) });
    f.light('axle', f.at('axlePin', 0.42, 0.36), 265, 3);
  }
  if (f.is('Run the frontage ditch')) {
    f.put('ripples', 'bubbles', f.at('tow', 0, 0.043), { size: 1.97 });
    if (f.has('ditch/debris'))
      f.put('tyre', 'wheelRim', mix(f.at('island', 0, 0.39), f.at('tow', 0, 0.39), clamp(f.age('ditch/debris') / 26)), {
        roll: f.t * 3.23,
      });
  }
  if (f.is('Hook the tow line')) {
    f.put('stranded', 'sedan', f.at('winch', -0.13, -0.6, -2.41 - clamp(f.age('tow/clear') / 6) * 6));
    f.put('hook', 'pin', 'winch', { roll: f.has('tow/hook') ? 1.45 : 0.2 });
    f.put('cable', 'rope', 'winch', { roll: f.has('tow/tight') ? 1.52 : 1.9 });
    f.actor('helper', 'mechanic', f.at('winch', 0, -0.6, 0.63), f.has('tow/clear') ? 'wave' : 'work');
  }
  if (f.is('Bring the battery uphill', 'Get it turning', 'Take the pickup')) {
    const pos = mix(f.at('jump'), f.at('truck', 1.36), f.is('Bring the battery uphill') ? clamp(f.elapsed / 30) : 1);
    f.actor('fix', 'mechanic', pos, f.is('Bring the battery uphill') ? 'carry' : 'work', yaw);
    f.put('battery', 'battery', f.at(pos, 0, 0.93, -0.4, yaw), { yaw });
    if (f.has('engine/lights')) f.light('headlights', f.at('truck', 0, 1, -3, yaw), 4500, 13, 0xffe6ca);
  }
  if (f.active('shieldCrash')) f.put('pike', 'rail', 'shieldCrash', { yaw, size: 1.17 });
  if (f.active('tollCart') && !f.has('toll/broken') && !f.from('Open the northbound lanes'))
    f.put('toll', 'cart', 'tollCart', { yaw });
  if (f.has('cart/splinters') || f.has('toll/broken') || f.from('Open the northbound lanes')) {
    const u = f.has('cart/splinters') ? clamp(f.age('cart/splinters') * 1.54) : 1;
    for (const i of [-1, 1])
      f.put('boards' + i, 'crate', f.at('cart', 3 * u * i, 0.95 * Math.sin(u * Math.PI), -2 * u, yaw), {
        yaw: i * u * 3,
        roll: i * u * 1.49,
      });
  }
  if (f.recent('cart/splinters', 3)) {
    const t = f.age('cart/splinters');
    f.put('wheel', 'wheelRim', f.at('cart', t * 3, 0.35 + Math.abs(Math.sin(5 * t)) * (3 - t), -t * 2, yaw), {
      yaw,
      roll: 8 * t,
    });
  }
  if (f.active('padlock')) {
    f.put('axleChain', 'chain', f.at('padlock', -1.02, 0.84), { roll: 1.57 });
    f.put('lock', 'latch', f.at('padlock', 0, 0.88), { yaw, size: 1.43 });
  }
};
