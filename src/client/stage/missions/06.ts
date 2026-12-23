import { clamp, face, mix, type Score } from '../score.ts';

// The gate marks are standing positions. The catch belongs on the timber
// panels 499, 504, 509 and 514 along Strahan's rotated long axis.
const gateYaw = 1.6075;
export const homeCourt: Score = (f) => {
  f.light('courtTable', f.at('scorer', 0, 2.45, 1.86), 260, 5, 0xffdebb);
  for (const p of f.s.props ?? [])
    if (p.active && p.id.startsWith('cell/')) {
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
    const pos = mix(a, b, clamp(f.elapsed / 12));
    f.put('breadCart', 'cart', pos, { yaw });
    f.put('basket', 'meal', f.at(pos, 0, 1.45, 0, yaw), { yaw, size: 1.42 });
  }
  if (f.is('Watch the roll call', 'Open the pens')) {
    const paper = f.at('scorer', 0, 0.94, 1.86);
    f.put('list', 'ledger', paper);
    f.put('pen', 'quill', f.at(paper, 0.14 + 0.063 * Math.sin(f.t * 3), 0.055), {
      roll: f.has('rollcall/names') ? 0.46 : 1.35,
    });
  }
  if (f.is('Lead them out west', 'Bar the loading door', 'Make the place ready')) {
    f.light('dockLight', f.at('dock', 0, 2.31), 410, 8, 0xffe0b3);
    const closed = f.from('Make the place ready') || f.has('dock/barred');
    f.put('bar', 'rail', f.at('dock', 0, closed ? 0.41 : 1.72), { yaw: gateYaw });
    if (closed) f.put('bolt', 'latch', f.at('dock', 0.04, 1.29), { yaw: gateYaw });
  }
  if (f.active('pins')) {
    for (const side of [-1, 1])
      f.put('peg' + side, 'pin', f.at('pins', -0.37, 0.45, side * 0.42), { yaw: gateYaw, roll: 1.38 });
  }
  if (f.active('winch')) {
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
