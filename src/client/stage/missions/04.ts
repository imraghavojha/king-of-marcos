import { clamp, face, type Score } from '../score.ts';
export const banks = ['westLow', 'westHigh', 'north', 'south', 'eastLow', 'eastHigh'];
export const newYear: Score = (f) => {
  const yaw = f.m.yaw ?? 0;
  for (const [id, angle, on] of [
    ['breaker', yaw, f.from('Keep the relay closed') || f.has('stadium/relay')],
    ['banks', yaw + 1.57, f.from('Watch the west stand') || f.has('switch/clack')],
    ['wire', yaw - 1.57, f.from('Run the firing wire') || f.has('wire/live')],
  ] as const) {
    const p = f.at(id, 0, 1.16);
    f.put(id, 'breaker', p, { yaw: angle });
    f.put(id + 'switch', 'lever', f.at(p, 0, 0, 0.164, angle), { yaw: angle, pitch: on ? -0.96 : 0.96 });
    if (on || Math.sin(f.t * 5) > -0.44) f.put(id + 'lamp', 'led', f.at(p, 0, 0.246, 0.154, angle), { yaw: angle });
    f.light(id + 'spill', f.at(p, 0, 0.4, 0.64, angle), f.active(id) ? 71 : 17, 3, 0xffd098);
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
  if (f.from('Watch the west stand'))
    for (const [i, name] of banks.entries()) {
      if (f.has('bank/' + name) || f.from('Enter the ring'))
        f.put('bulb' + i, 'led', f.at('banks', i * 0.065 - 0.16, 0.92, 0.154, yaw + 1.57), {
          yaw: yaw + 1.57,
          size: 0.71,
        });
    }
  if (f.from('Enter the ring') && !f.from('Open the horse line')) {
    const a = f.at('dais'),
      turn = face(a, f.at('gauntlet'));
    f.actor('herald', 'herald', a, 'read', turn);
    f.put('terms', 'paper', f.at(a, 0, 1.28, -0.47, turn), { yaw: turn, pitch: -0.49 });
    f.light('dais', f.at(a, 0, 2, -0.87, turn), 186);
    f.put('standard', 'flag', f.at(a, 1.32, 0, 0.32, turn), {
      yaw: turn,
      roll: f.has('flag/lean') && !f.has('flag/return') ? 0.84 : 0.09 * Math.sin(f.t * 2),
    });
  }
  if (f.is('Get the keys', 'Bring out the truck')) {
    const t = f.has('keys/toss') ? clamp(f.age('keys/toss') / 1.24) : 1;
    f.put('keys', 'keys', f.at('horns', 1.1 - 1.1 * t, 0.06 + 1.5 * Math.sin(t * Math.PI)), { yaw: 6 * t, size: 1.37 });
  }
  if (f.recent('lists/break', 2))
    f.put('splinter', 'rail', f.at('rail', 3 * clamp(f.age('lists/break')), 0, 0, yaw), {
      yaw,
      roll: clamp(f.age('lists/break') * 2) * 1.42,
    });
  if (f.active('lists')) f.put('lists', 'rail', 'lists', { yaw });
  if (f.active('pennant')) f.put('pennant', 'flag', 'pennant', { yaw, roll: 0.19 * Math.cos(3 * f.t) });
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
    for (let i = 0; i < 5; i++) {
      const t = f.age('stadium/salvo') - 0.38 * i;
      if (t > 0 && t < 1.48)
        f.put('shell' + i, 'flash', f.at('rack', i * 11 - 29, 13 + i * 3 + 9 * t - 4.9 * t * t, i * 3, yaw), {
          yaw: i,
          size: 8 * (1 - Math.exp(-3 * t)),
        });
    }
  }
  if (f.recent('stadium/salvo', 2.3))
    f.light('burst', f.at('rack', 0, 4 + f.age('stadium/salvo') * 9), 45000, 32, 0xff6536);
};
