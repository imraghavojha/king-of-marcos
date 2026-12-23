import { clamp, face, type Score } from '../score.ts';
export const banks = ['westLow', 'westHigh', 'north', 'south', 'eastLow', 'eastHigh'];
export const newYear: Score = (f) => {
  const yaw = f.m.yaw ?? 0;
  for (const [id, angle, on] of [
    ['breaker', yaw, f.from('Keep the relay closed') || f.has('stadium/relay')],
    ['banks', yaw + 1.57, f.from('Watch the west stand') || f.has('switch/clack')],
    ['wire', yaw - 1.57, f.from('Run the firing wire') || f.has('wire/live')],
  ] as const) {
    const p = f.at(id, id === 'banks' ? -1.01 : 0, 1.16, 0, angle);
    f.put(id, 'breaker', p, { yaw: angle });
    f.put(id + 'switch', 'lever', f.at(p, 0, 0, 0.164, angle), { yaw: angle, pitch: on ? -0.96 : 0.96 });
    if (on || Math.sin(f.t * 5) > -0.44) f.put(id + 'lamp', 'led', f.at(p, 0, 0.246, 0.154, angle), { yaw: angle });
    f.light(id + 'spill', f.at(p, 0, 0.4, 0.64, angle), f.active(id) ? 71 : 17, 3, 0xffd098);
  }
  // The wall of concrete masks the electrical-room door from the approach.
  if (f.is('Pass behind the shutters', 'Take the outer fence', 'Reach the electrical room', 'Restore power')) {
    f.light('roomSpill', f.at('relay', 0, 1.42), 135, 5, 0xffbf68);
    f.put('fusebox', 'led', f.at('relay', 0, 0.25), { size: 0.72 });
  }
  if (f.is('Light the field')) {
    f.light('tunnelMouth', f.at('tunnel', 0, 2.1), 425, 7, 0xfce4ba);
    f.actor('runner', 'student', f.at('tunnel', 0, 0, 1.12, yaw), 'wave', yaw - 1.57);
  }
  if (f.is('Keep the relay closed') && !f.has('relay/settle'))
    f.light('arc', f.at('relay', 0, 1), Math.sin(f.t * 23) > 0.79 ? 520 : 30, 5, 0xb2dfff);
  if (f.is('Pass behind the shutters')) {
    f.put('shutter', 'shutter', f.at('shutter', 0, f.has('shutter/drop') ? 0 : 0.54), { yaw });
    if (f.recent('shadow/patrol', 4))
      for (const s of [-1, 1])
        f.put('foot' + s, 'boot', f.at('shutter', f.age('shadow/patrol') * 0.6 - 1 + s * 0.19, 0.02, -0.13, yaw), {
          yaw: yaw + 1.57,
        });
  }
  if (f.has('fence/search') && f.is('Take the outer fence'))
    f.light(
      'search',
      f.at('blind', Math.cos(f.t) * (f.has('fence/gap') ? 1 : 4), 1.6, f.has('fence/gap') ? 6 : 0),
      285,
      7,
      0xd1dfeb,
    );
  if (!f.shown('stadium', 'tournament')) return;
  // The press box backlights the crowd. Put warm, low points on the
  // aisle edges so the rush reads in silhouette from the east switch.
  if (f.is('Watch the west stand') && f.has('bank/westLow')) {
    for (let row = 0; row < 2; row++)
      for (let section = 0; section < 4; section++) {
        const high = f.has('bank/westHigh');
        if (row && !high) continue;
        const p = f.at('west', -27 - row * 6.2, 7.1 + row * 3.7, -15 + section * 7, yaw);
        f.light('rake' + row + section, p, 10000, 18, section % 2 ? 0xdbedff : 0xffcf8b);
      }
    const rush = clamp(f.age('stadium/panic') / 5);
    for (const [i, z] of [-15, -4, 6].entries()) {
      const edge = f.at('west', -32 - 5 * rush, 3.7 + 2.35 * rush, z, yaw);
      f.put('westPennant' + i, 'flag', edge, { yaw: yaw + 1.5, roll: 0.06 * Math.sin(f.t * 3 + i) - 0.68 * rush });
      const wick = f.at(edge, 0, 2.1);
      f.put('westFire' + i, 'flame', wick, { size: 1.3 });
      f.light('westBank' + i, wick, 520 + 120 * Math.sin(f.t * 8 + i), 8, 0xffac57);
    }
  }
  if (f.from('Watch the west stand'))
    for (const [i, name] of banks.entries()) {
      if (f.has('bank/' + name) || f.from('Enter the ring'))
        f.put('bulb' + i, 'led', f.at('banks', i * 0.065 - 1.17, 0.92, 0.154, yaw + 1.57), {
          yaw: yaw + 1.57,
          size: 0.71,
        });
    }
  if (f.from('Enter the ring') && !f.from('Open the horse line')) {
    const a = f.at('dais'),
      turn = face(a, f.at('gauntlet'));
    const offer = f.is('Enter the ring', 'Keep the flag upright');
    const address = turn + 0.25 * Math.sin(f.t * 0.86);
    f.actor('herald', 'herald', a, offer ? 'read' : 'wave', address);
    if (offer) {
      f.put('readingStand', 'lecternStand', a, { yaw: turn });
      f.put('terms', 'paper', f.at(a, 0, 1.135, -0.49, turn), { yaw: turn, pitch: -1.23 });
    }
    f.light('dais', f.at(a, 0, 2, -0.87, turn), 186);
    f.put('standard', 'flag', f.at(a, 3.34, 0, 1.14, turn), {
      yaw: turn,
      roll: f.has('flag/lean') && !f.has('flag/return') ? 0.84 : 0.09 * Math.sin(f.t * 2),
    });
  }
  if (f.is('Get the keys', 'Bring out the truck')) {
    const t = f.has('keys/toss') ? clamp(f.age('keys/toss') / 1.24) : 1;
    f.put('keys', 'keys', f.at('horns', 1.1 - 1.1 * t, 0.06 + 1.5 * Math.sin(t * Math.PI)), { yaw: 6 * t, size: 1.37 });
  }
  // Mark the open half of each turning circle with a running light.
  if (f.is('Ride the lists', 'Turn for the second pass', 'Take his pennant', 'Break the final lance')) {
    for (const end of ['lane', 'runout']) {
      const side = end === 'lane' ? 1 : -1;
      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI) / 4;
        const foot = f.at(end, 3.5 - 3.5 * Math.cos(angle), 0, side * (4 * Math.sin(angle) - 1.6), yaw);
        const key = end + i;
        const bright = Math.floor(f.t * 4) % 5 === i;
        f.put(key, 'led', f.at(foot, 0, 0.11), { size: bright ? 3 : 1.7 });
        if (bright) f.light(key + 'glow', f.at(foot, 0, 0.27), 140, 3, 0xffbe5b);
      }
    }
  }
  if (f.recent('lists/break', 2))
    f.put('splinter', 'rail', f.at('rail', 3 * clamp(f.age('lists/break')), 0, 0, yaw), {
      yaw,
      roll: clamp(f.age('lists/break') * 2) * 1.42,
    });
  if (f.active('lists')) f.put('lists', 'rail', 'lists', { yaw });
  if (f.active('pennant')) f.put('pennant', 'flag', 'pennant', { yaw, roll: 0.19 * Math.cos(3 * f.t) });
  if (
    f.is(
      'Bring out the truck',
      'Ride the lists',
      'Turn for the second pass',
      'Take his pennant',
      'Break the final lance',
    )
  ) {
    const turn = f.is('Ride the lists', 'Take his pennant') ? 'lane' : f.is('Bring out the truck') ? 'truck' : 'runout';
    const side = f.at(turn, 3.8, 0, 0, yaw);
    f.actor('marshal', 'herald', side, 'wave', f.is('Ride the lists', 'Take his pennant') ? yaw : yaw + Math.PI);
    f.light('pennantSpot', f.at(side, 0, 1.6), 290, 5, 0xffbe6a);
  }
  if (f.is('Open the horse line') && !f.has('tether/snap'))
    f.put('tether', 'rope', f.at('tether', 0, 1), { roll: 1.58, yaw });
  if (f.from('Part the stampede') && !f.is('complete')) {
    if (f.has('aisle/flare') || f.from('Take the firing box'))
      f.light('flare', f.at('aisle', 0, 0.46), 420, 7, 0xff4131);
    const free = f.has('wire/free') || f.from('Reach the fireworks');
    const t = free ? 1 : f.is('Run the firing wire') ? clamp(f.elapsed / 33) : 0;
    if (f.from('Take the firing box')) {
      const p = f.at('box', -31 * t, 0.29 - 12.97 * t, 0, yaw);
      f.put('spool', 'spool', p, { yaw, pitch: -35 * t });
    }
    if (f.is('Fight up the stand', 'Take the firing box', 'Run the firing wire')) {
      for (let i = 0; i < 6; i++) {
        const k = f.is('Run the firing wire') ? 5 - i : i;
        const u = k / 5;
        const at = f.at('aisle', 27.2 * u, 0.32 + 12.92 * u, -0.92, yaw);
        f.put('aisleTag' + i, 'led', at, { size: 1.1, yaw });
        if (Math.floor(f.t * 3) % 6 === i) f.light('aisleRunner', at, 80, 3, 0xffac55);
      }
    }
    if (f.has('wire/trail') || f.from('Fight up the stand'))
      for (let i = 0; i < 4; i++) f.put('lead' + i, 'wire', f.at('rack', 0, 0.042, -4 * i, yaw), { yaw });
  }
  if (!f.is('complete')) {
    const turn = yaw - 1.57;
    const p = f.at('touchOff', 0, -0.68);
    f.put('box', 'control', p, { yaw: turn });
    f.put('push', 'plunger', f.at(p, 0, 0.797), { yaw: turn });
    f.put('rack', 'rockets', f.at('fuse', 0, -1.14, -0.31, yaw), { yaw });
    f.put('fuse', 'fuse', 'lightFuse', { yaw: turn });
    if (f.s.bossPhase === 'midnight' || f.has('rack/sparks')) {
      f.light('ember', 'fuse', 130 + 120 * Math.sin(13 * f.t), 3, 0xff7b36);
      f.put('spark', 'flame', f.at('fuse', 0.21, 0.037), { size: 0.4 + 0.21 * Math.sin(f.t * 13) });
      f.light('plunger', f.at('plunger', 0, 0.44), 112, 3);
    }
  }
  if (f.recent('stadium/salvo', 3.4)) {
    const u = clamp(f.age('stadium/salvo') * 7);
    f.put('box', 'control', f.at('touchOff', 0, -0.68), { yaw: yaw - 1.57 });
    f.put('push', 'plunger', f.at('touchOff', 0, 0.117 - 0.23 * u), { yaw: yaw - 1.57 });
    // A low fan over the pitch precedes the venue's high shells.
    for (let i = 0; i < 6; i++) {
      const t = f.age('stadium/salvo') - 0.17 * i;
      if (t > 0 && t < 0.72)
        f.put('mine' + i, 'flash', f.at('rack', -8 * t, 1.37 + 9 * t - 4.905 * t * t, (i - 2.5) * 2.4, yaw), {
          yaw: i,
          size: 3.7 * Math.sin((Math.PI * t) / 0.72),
        });
    }
  }
  if (f.recent('stadium/salvo', 2.3))
    f.light('burst', f.at('rack', 0, 4 + f.age('stadium/salvo') * 9), 45000, 32, 0xff6536);
};
