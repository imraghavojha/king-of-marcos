import { clamp, mix, type Score } from '../score.ts';
export const quietHours: Score = (f) => {
  const yaw = (f.m.yaw ?? 0) - Math.PI;
  const resident = f.s.people?.find((p) => p.id === 'resident');
  const opened = f.has('neighbours/stairs') || resident?.mode === 'follow' || f.is('Brace the frame');
  const a = f.age('neighbours/stairs');
  const door = f.at('door', -0.48, -0.8, -0.62, yaw);
  const knock = f.is('Help next door') && f.elapsed % 3 < 0.6 ? 0.015 * Math.sin(f.t * 39) : 0;
  f.put('jamb', 'sill', f.at(door, 0.48, 0, 0, yaw), {
    yaw,
    roll: f.is('Brace the frame') && !f.has('door/free') ? 0.068 : 0,
  });
  if (f.has('stone/window') || f.from('Help next door')) {
    const slide = f.has('stone/window') ? clamp(f.age('stone/window') / 1.4) : 1;
    f.put('stone', 'rock', f.at('wall', 0.48 * slide, -0.98 * slide, -4.1 * slide, yaw), { roll: slide * 7 });
  }
  f.put('front', 'door', door, { yaw: yaw + knock + (opened ? 1.52 * (a < 0 ? 1 : clamp(a * 1.55)) : 0) });
  f.light('hallway', f.at('door', 0, 1.19, 0.38, yaw), f.active('door') ? 112 : 39, 5);
  if (f.is('Brace the frame')) {
    f.actor('helper', 'student', f.at('door', 0.68, -0.8, 0, yaw), f.has('door/free') ? 'wave' : 'work', yaw);
    if (f.has('door/wedge')) f.put('wedge', 'boot', f.at(door, 0.1, 0.013, -0.76, yaw), { yaw: yaw + 0.73 });
  }
  if (f.has('neighbours/window'))
    f.put('sheet', 'sheet', f.at('wall', 0, -1.31, 0.16, yaw), { yaw, roll: 0.08 * Math.sin(f.t * 3) });
  if (f.has('neighbours/window'))
    f.actor('lookout', 'roommate', f.at('wall', 0, -1.2, -0.55, yaw), 'wave', yaw + Math.PI);
  if (f.recent('stone/window', 0.4)) f.light('impact', 'wall', 350, 6, 0xffcf91);
  if (f.active('unhook')) f.put('hook', 'latch', 'unhook', { yaw: yaw + Math.PI });
  if (f.is('Take the stairs', 'Get downstairs', 'Watch the balconies')) {
    f.light('stairwell', f.at('rail', 0, 0.88, 0.66, yaw), 215, 5, 0xffcd86);
    const u = clamp((f.elapsed - 0.6) / 1.7);
    if (f.is('Take the stairs')) {
      f.put('brokenRail', 'rail', f.at('stair', -1, 0, 0, yaw), { yaw: yaw + 1.57 });
    }
    if (f.is('Take the stairs') && u < 1) {
      const p = mix(f.at('stair', -2.9, 0, 0, yaw), f.at('stair', 0.83, 0, 0, yaw), u);
      f.actor(
        'vault',
        'roommate',
        f.at(p, 0, 0.64 * Math.sin(Math.PI * u)),
        u > 0.24 && u < 0.79 ? 'vault' : 'run',
        yaw - Math.PI / 2,
      );
    }
  }
  if (f.is('Silence the car alarm', 'Get him clear')) {
    f.put('wreck', 'sedan', 'sedan');
    for (const side of [-1, 1])
      if (Math.sin(f.t * 10) > 0)
        f.put('blinker' + side, 'flame', f.at('sedan', side * 0.77, 0.69, -2.33), { size: 0.58 });
    f.light('indicator', f.at('bonnet', 0, 0.5), Math.sin(f.t * 10) > 0 ? 380 : 14, 5, 0xff761e);
    if (!f.has('car/cut')) f.put('belt', 'band', 'belt', { roll: -0.42 });
    if (f.has('car/trapped') || f.active('belt')) f.actor('rescue', 'student', f.at('bonnet', 0.2, -0.5, 0.5), 'work');
  }
  if (f.is('Choose a crossing', 'Cut through parking')) {
    if (f.is('Choose a crossing')) f.actor('fork', 'roommate', f.at('gap', 1), 'wave', 0.98);
    for (let i = 0; i < 3; i++) {
      const pos = f.at('carport', 2.43 * i, 0, i === 1 ? clamp(f.age('cars/roll') / 7) * 4 : 0);
      f.put('parked' + i, 'sedan', pos);
      if (Math.sin(4 * f.t - i) > 0) f.light('tail' + i, f.at(pos, 0, 0.7, 2.4), 150, 4, 0xff3c21);
    }
  }
  if (f.is('Keep the passage clear', 'Swing the stretcher round', 'Carry him to cover')) {
    const u = f.has('stretcher/lift') || !f.is('Keep the passage clear');
    const start = f.is('Keep the passage clear') ? 'fence' : f.is('Swing the stretcher round') ? 'paving' : 'grill';
    const end = f.is('Keep the passage clear') ? 'paving' : f.is('Swing the stretcher round') ? 'grill' : 'clinic';
    const pos = mix(f.at(start), f.at(end), clamp((f.elapsed - (start === 'fence' ? 17 : 0)) / 18));
    f.put('cot', 'litter', f.at(pos, 0, u ? 1.01 : 0.07));
    for (const s of [-1, 1])
      f.actor(
        'porter' + s,
        s === 1 ? 'owner' : 'roommate',
        f.at(pos, 0, 0, s * 1.42),
        u ? 'carry' : 'hide',
        s === 1 ? 0 : Math.PI,
      );
  }
  if (f.is('Use the covered walk') && f.has('crossing/shade')) {
    f.actor('screen', 'student', 'fence', 'read');
    f.put('blanket', 'sheet', f.at('fence', 0, 1.2, -0.5));
  }
  if (f.has('shutters/open')) f.light('shutter', f.at('paving', 0, 1.42), 174);
  if (f.is('Open the pool gate') && f.active('gateLatch')) {
    f.put('gateChain', 'chain', f.at('gateLatch', -1, 0.13), { roll: 1.57 });
    f.put('pool', 'latch', 'gateLatch', { size: 1.6 });
    f.put('gate', 'rail', f.at('hose', 0, -0.4));
  }
  if (f.from('Carry him to cover')) {
    const latched = f.is('complete') || f.has('clubhouse/latched');
    f.put('clinic', 'door', f.at('clinic', -0.52, 0, -0.83), {
      yaw: latched ? 1.52 * (1 - clamp(f.age('clubhouse/latched') < 0 ? 1 : f.age('clubhouse/latched') * 2)) : 1.52,
    });
    if (!latched) f.put('propChair', 'chair', f.at('clinic', -0.26, 0, -0.45), { yaw: 0.56 });
    else f.put('bolt', 'latch', f.at('clinic', 0.26, 0.93, -0.76));
    f.actor('nurse', 'roommate', f.at('clinic', 1.03, 0, -0.38), f.is('Carry him to cover') ? 'work' : 'wave', -0.55);
    f.light('porch', f.at('clinic', 0, 2), f.recent('evacuation/signal', 1) && Math.sin(12 * f.t) > 0 ? 580 : 125);
    if (f.has('clinic/treat') || f.is('Hold the courtyard')) f.put('bandages', 'aid', f.at('clinic', 1.23, 0, 0.32));
    if (f.is('Hold the courtyard')) {
      for (let i = 0; i < 6; i++) {
        const u = (f.elapsed - i * 19) / 10;
        if (i === 3 && u >= 0 && u < 1)
          f.route('pair', 'owner', f.at('flagstones', -0.53), f.at('clinic', -0.53), u, 'carry');
        if (u >= 0 && u < 1)
          f.route(
            'escape' + i,
            i % 2 ? 'prisoner' : 'student',
            i % 2 ? 'flagstones' : 'grill',
            'clinic',
            u,
            i === 3 ? 'carry' : 'run',
          );
      }
    }
  }
};
