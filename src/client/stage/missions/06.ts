import { clamp, face, mix, type Score } from '../score.ts';

// The gate marks are standing positions. The catch belongs on the timber
// panels 499, 504, 509 and 514 along Strahan's rotated long axis.
const gateYaw = 1.6075;
export const homeCourt: Score = (f) => {
  if (f.is('Cut through the weights'))
    f.light('doorway', f.at('passage', 0, 1.74), f.elapsed > 4 ? 690 : 31, 8, 0xcbdfff);
  const prison = f.shown('strahan', 'prison');
  if (prison && f.is('Watch the roll call')) {
    // Two rows of four, seated on the 98 cm formation grid at centre court.
    for (let i = 0; i < 2; i++) f.put('soup' + i, 'mess', f.at('court', 0, 0, i * 0.98 - 0.5));
    f.put('lectern', 'table', f.at('scorer', 0, 0, -0.56), { size: 1.14 });
    if (f.has('host/recall')) f.light('westDoor', f.at('concourse', 0, 2), 620, 9, 0xffb36a);
  }
  if (f.is('Reach the scorer’s table') || f.recent('host/enters', 10)) {
    for (let i = 0; i < 3; i++) {
      const t = clamp((f.age('host/enters') - 1.4 * i) / 8);
      if (t > 0 && t < 1)
        f.put('standard' + i, 'flag', mix(f.at('dock'), f.at('footNW'), t), {
          yaw: gateYaw,
          roll: 0.1 * Math.sin(21 * t),
        });
    }
  }
  if (f.is('Make the place ready')) {
    f.put('sweepHead', 'broom', f.at('scorer', 0.56, 0, -0.21 + Math.sin(3 * f.t) * 0.34), {
      yaw: 1.24,
      roll: 0.17 * Math.sin(f.t * 3),
    });
    if (f.has('court/water'))
      for (let i = 0; i < 7; i++) f.put('cup' + i, 'cup', f.at('scorer', 0.56 * i - 1.68, 0.94, 1.96));
  }
  if (f.recent('dock/ram', 3) || f.recent('dock/breaks', 3))
    f.put('lintel', 'dust', f.at('dock', 0, 2.19 - (f.t % 2.1)), { yaw: gateYaw });
  if (f.is('Catch your breath')) {
    f.actor('nurse', 'neighbour', f.at('footSW', 1.06), 'hide', 0.91);
    f.put('aidBag', 'aid', f.at('footSW', 0.76));
    if (f.has('lobby/glass')) f.light('torchlight', f.at('lobby', 0, 1.73), 1050, 9, 0xff9541);
  }
  if (f.is('Walk out the front', 'complete')) {
    f.light('doorSun', f.at('front', 0, 1.47), 1320, 7, 0xeaf5ff);
    if (f.is('complete')) {
      f.put('coats', 'coats', f.at('star', 0, 0, 0.87));
      for (const [i, role] of ['owner', 'neighbour', 'student'].entries())
        f.actor('freed' + i, role, f.at('star', i - 1), 'work', i === 1 ? 3.14 : (i - 1) * 1.57);
    }
  }
  if (prison) f.light('courtTable', f.at('scorer', 0, 2.45, 1.86), 260, 5, 0xffdebb);
  for (const p of f.s.props ?? [])
    if (prison && p.active && p.id.startsWith('cell/')) {
      const sign = p.id.endsWith('W') ? 1 : -1;
      const yaw = gateYaw + (sign === 1 ? 0 : Math.PI);
      const catchAt = f.at(p.position, -1.08 * sign, 1.13, 0.036 * sign);
      f.put(p.id, 'latch', catchAt, { yaw, size: 1.28 });
      f.put(p.id + '-chain', 'chain', f.at(catchAt, -1.02, -0.07, -0.031, yaw), { yaw, roll: 1.57 });
      f.light(p.id + '-lamp', f.at(catchAt, 0, 0.51, 0.43, yaw), 162, 3.2);
    }
  if (f.is('Follow the bread cart')) {
    const a = f.at('dock'),
      b = f.at('concourse'),
      yaw = face(a, b);
    const pos = mix(a, b, 0.13 + clamp(f.elapsed / 12) * 0.31);
    f.put('breadCart', 'cart', pos, { yaw });
    f.put('basket', 'meal', f.at(pos, 0, 1.45, 0, yaw), { yaw, size: 1.42 });
  }
  if (prison && f.is('Watch the roll call', 'Open the pens')) {
    const paper = f.at('scorer', 0, 0.923, -0.56);
    if (f.is('Open the pens')) f.put('lectern', 'table', f.at('scorer', 0, 0, -0.56), { size: 1.14 });
    f.put('list', 'ledger', paper);
    f.put('pen', 'quill', f.at(paper, 0.14 + 0.063 * Math.sin(f.t * 3), 0.055), {
      roll: f.has('rollcall/names') ? 0.46 : 1.35,
    });
  }
  if (f.recent('dock/breaks', 3)) {
    for (const side of [-1, 1])
      f.put('shattered' + side, 'plank', f.at('dock', 0, 0.111, side * 1.47), { yaw: side * 0.31 });
  }
  if (f.is('Try the loading door', 'Bar the loading door', 'Make the place ready')) {
    f.light('dockLight', f.at('dock', 0, 2.31), 410, 8, 0xffe0b3);
    const closed = f.from('Make the place ready') || f.has('dock/barred');
    if (f.is('Bar the loading door'))
      for (const s of [-1, 1])
        f.actor(
          'brace' + s,
          s === 1 ? 'prisoner' : 'roommate',
          f.at('dock', 0.52, 0, 0.9 * s),
          closed ? 'work' : 'pull',
          gateYaw,
        );
    f.put(
      'bar',
      'rail',
      f.at('dock', f.recent('dock/ram', 1.2) ? 0.117 * Math.sin(f.age('dock/ram') * 25) : 0, closed ? 0.41 : 1.72),
      { yaw: gateYaw },
    );
    if (closed) f.put('bolt', 'latch', f.at('dock', 0.04, 1.29), { yaw: gateYaw });
  }
  if (f.recent('seats/drop', 2.3)) {
    const t = clamp(f.age('seats/drop') / 0.78);
    for (let i = 0; i < 3; i++)
      f.put('fold' + i, 'dust', f.at('pins', -1.8, 0.4 + 1.42 * t, -8 * i), { size: 1.56 * t });
  }
  if (f.has('board/fall')) {
    const t = f.age('board/fall'),
      height = Math.max(0.92, 10.47 - 4.905 * t * t);
    const pos = f.at('court', 0, height, -1.51);
    f.put('fallenBoard', 'fallenBoard', pos, { pitch: 1.57 * clamp(t / 1.4), yaw: 0.18 * clamp(t) });
    for (let i = 0; i < 4; i++)
      f.light('boardGlow' + i, f.at(pos, i - 1.5, 0.45, 1), 490 * (1 - clamp((t - 1.2 - 0.16 * i) * 6)), 4, 0xff5b3a);
  }
  if (f.shown('strahan', 'bleachers') && f.active('pins')) {
    for (const side of [-1, 1])
      f.put('peg' + side, 'pin', f.at('pins', -0.37, 0.45, side * 0.42), { yaw: gateYaw, roll: 1.38 });
  }
  if (f.active('winch')) {
    f.put('cable', 'chain', f.at('winch', 0, 3.67), { size: 1.83, roll: 0.047 * Math.sin(2 * f.t) });
    f.put('winch', 'pin', f.at('winch', 0.072), { size: 2.43, yaw: gateYaw });
    f.light('winchLamp', f.at('winch', 0.78, 0.2), 220, 4);
  }
  if (f.is('Make the place ready', 'Hold the west side', 'Hold the lobby side')) {
    f.actor('sweep', 'mechanic', f.at('scorer', 1.25), 'work', 1.25);
    if (f.has('court/water') || !f.is('Make the place ready')) f.put('pail', 'bucket', f.at('scorer', 0.71));
  }
  if (f.is('Catch your breath') && f.has('court/ball')) {
    const t = clamp(f.age('court/ball') / 6);
    f.put('basketball', 'ball', f.at('court', -4.6 + 9.2 * t, 0.128 + Math.abs(Math.sin(18.85 * t)) * (1 - t) * 0.89), {
      roll: -20 * t,
    });
  }
  if (f.is('Carry him to the lockers')) f.put('linen', 'litter', f.at('lockers', 0, 0.05));
  if (f.from('Reach the scorer’s table')) {
    f.put('scoringBox', 'control', f.at('scorer', 0, 0.94, 1.86), { size: 0.56 });
    f.put('buzzer', 'plunger', f.at('scorer', 0, f.is('Hold down the buzzer') ? 1.25 : 1.38, 1.86));
    if (f.is('Hold down the buzzer'))
      f.light('signal', f.at('scorer', 0, 1.56, 1.86), 100 + 60 * Math.cos(7 * f.t), 3, 0xff5434);
  }
};
