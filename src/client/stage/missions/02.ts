import { clamp, mix, face, type Score } from '../score.ts';
export const tollRoad: Score = (f) => {
  const yaw = -0.667;
  if (f.from('Find the second beacon') && !f.from('Turn the pikes around')) {
    const mark = f.at('decoy', 0, 0.93);
    f.put('stolen', 'post', 'decoy');
    f.put('red', 'strobe', mark);
    const flash = Math.sin(10.5 * f.t) > 0.22;
    f.light('fraud', mark, flash ? 36000 : 40, 16, 0xff2720);
    for (const s of [-1, 1]) {
      const bar = f.at(mark, 1.3 * s, 0, 0, yaw);
      f.put('falseStand' + s, 'post', f.at(bar, 0, -0.93));
      if (flash) f.put('falseGlass' + s, 'strobe', bar, { size: 2.25, yaw });
      f.light('fraudSpill' + s, bar, flash ? 8000 : 45, 8, 0xe20101);
    }
    f.put('redFlag', 'flag', f.at('decoy', 1.22), { yaw });
    f.actor('signal', 'mechanic', f.at('open', -2, 0, 1, yaw), 'wave', face(f.at('open'), mark));
  }
  if (!f.from('Get under the bridge') || f.from('Wave the ambulance through')) {
    const final = f.from('Wave the ambulance through');
    // The casualty and use point are beside the driver's door. Keep the lane
    // clear of the chase camera and the front edge of the bridge.
    const start = final ? f.at('cart', 2, 0, 0, yaw) : f.at('glass', -1, -0.18, -4.5),
      end = final ? f.at('open', 3.8, 0, -5, yaw) : f.at('cover', -2, 0, -4.5);
    // Keep moving through the cleared lane and past the party, even on
    // a late arrival at the end. Never jump back to the tollbooth.
    const depart = f.age('siren/through');
    const t = final
      ? f.is('complete')
        ? 1
        : clamp(depart / 12)
      : f.is('Shadow the ambulance')
        ? clamp(f.elapsed / 31)
        : 0;
    const crossing = f.from('Find the second beacon');
    const progress = f.is('complete') ? 1 : f.is('Bring her past the trap') ? clamp(f.elapsed / 23) : 0;
    const at = crossing ? mix(end, f.at('tail', 3.4, 0, -12, yaw), progress) : mix(start, end, t);
    const bearing = face(start, end) + (final ? 0 : Math.PI);
    f.put('van', 'siren', at, { yaw: bearing });
    f.put('back', 'vanRear', f.at(at, 0, 0, 2.8, bearing), { yaw: bearing });
    if (f.recent('traffic/north', 6)) f.light('tail', f.at('cart', 0, 0.88), 4600, 16, 0xffebcf);
    for (const side of [-1, 1]) {
      const flash = side * Math.sin(f.t * 10.5) > 0.26;
      const lens = f.at(at, side * 0.63, 2.84, -1.39, bearing);
      if (flash) f.put('strobe' + side, 'strobe', lens, { yaw: bearing });
      f.light('beacon' + side, lens, flash ? 6700 : 56, 10, 0xff2621);
      f.light('beam' + side, f.at(at, 0.81 * side, 0.88, -3.36, bearing), 840, 6, 0xffefce);
    }
    if (f.is('Get the driver out'))
      f.put('pry', 'door', f.at(at, -1.16, 0.3, -1.6, bearing), { yaw: f.has('glass/give') ? 1.3 : 0, size: 0.74 });
    if (final && !crossing) {
      const crossing = f.at('open', -3.4, 0, -7, yaw);
      const move = f.is('complete') ? 1 : clamp((depart - 10) / 4);
      const marshal = f.at(crossing, move * 3, 0, 0, yaw);
      f.actor(
        'marshal',
        'student',
        marshal,
        move > 0 && move < 1 ? 'walk' : 'wave',
        move > 0 && move < 1 ? yaw - 1.57 : face(marshal, at),
        { ground: true },
      );
      for (const side of [-1, 1]) {
        const lane = f.at(crossing, side * 3.65, 0, -3.8, yaw);
        f.put('torch' + side, 'flame', lane, { size: 0.61, ground: true });
        f.light('guide' + side, f.at(lane, 0, 0.31), 365, 4, 0xff4835);
      }
    }
  }
  if (f.recent('bolts/brace', 6) || f.recent('bolts/bonnet', 3)) {
    const shoulder = f.is('Use the dry shoulder');
    const relief = f.at(shoulder ? 'tow' : 'refuge', 0, 0.28, -1);
    f.light('refuge', relief, 260, 6, 0xffac4a);
    f.actor('guide', 'mechanic', f.at(relief, 0, -0.28), 'wave', -1.57);
    f.light('warning', f.at(shoulder ? 'lane' : 'island', 0, 1.65), 130 + 110 * Math.cos(7 * f.t), 4, 0xff8554);
  }
  if (f.recent('bolts/pier', 1.2)) {
    const t = clamp(f.age('bolts/pier') * 6);
    f.put('quarrel', 'arrow', f.at('refuge', -7 + t * 7, 1.49 - 0.2 * t, -1.62), { roll: -1.56 });
  }
  if (f.is('Pick a way through', 'Run the frontage ditch', 'Use the dry shoulder')) {
    f.light('ditch', f.at('south', 0, 0.49), 120, 6, 0xffb655);
    f.actor('marshal', 'mechanic', f.at('tow', 1.5), 'wave', -1.57);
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
    const pulled = f.has('tow/hook') ? clamp(f.age('tow/hook') / 18) : clamp(f.age('tow/clear') / 6);
    f.put('stranded', 'sedan', f.at('winch', -0.13, -0.6, -3.4 - pulled * 6));
    f.light('hookGlint', f.at('winch', 0, 0.44), f.active('winch') ? 105 : 12, 3, 0xffb953);
    f.put('hook', 'pin', 'winch', { roll: f.has('tow/hook') ? 1.45 : 0.2 });
    f.put('cable', 'rope', 'winch', { roll: f.has('tow/tight') ? 1.52 : 1.9 });
    f.actor('helper', 'mechanic', f.at('winch', 1.78, -0.6, 0.75), f.has('tow/clear') ? 'wave' : 'work');
  }
  if (f.is('Bring the battery uphill', 'Get it turning', 'Take the pickup')) {
    const pos = mix(
      f.at('jump'),
      f.at('truck', 1.68, 0, -1.69, yaw),
      f.is('Bring the battery uphill') ? clamp(f.elapsed / 30) : 1,
    );
    f.actor('fix', 'mechanic', pos, f.is('Bring the battery uphill') ? 'carry' : 'work', yaw);
    f.put('battery', 'battery', f.at(pos, 0, 0.93, -0.4, yaw), { yaw });
    if (f.has('engine/catch')) f.light('cab', f.at('driverDoor', 0, 1.25), 82, 3, 0xffc67c);
    if (f.has('engine/lights')) f.light('headlights', f.at('truck', 0, 1, -3, yaw), 4500, 13, 0xffe6ca);
  }
  if (!f.shown('strip-tapo', 'toll')) return;
  if (f.active('shieldCrash')) {
    f.put('pike', 'rail', 'shieldCrash', { yaw, size: 1.17 });
    if (f.is('Break the toll line')) {
      for (const side of [-1, 1]) {
        const at = f.at('grille', side * 3.35, 0, 1.4, yaw);
        f.put('banner' + side, 'flag', at, { yaw, roll: 0.15 * Math.sin(3 * f.t) });
        f.light('opening' + side, f.at(at, 0, 1), 220, 5, 0xff8a34);
      }
    }
  }
  if (f.recent('toll/broken', 1.6)) {
    const t = f.age('toll/broken');
    for (const side of [-1, 1])
      f.put('split' + side, 'rail', f.at('grille', side * (1 + 4 * t), Math.max(0, 4 * t - 4 * t * t), -3 * t, yaw), {
        yaw: yaw + side * 2 * t,
        roll: side * 2.7 * t,
        size: 0.65,
      });
  }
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
