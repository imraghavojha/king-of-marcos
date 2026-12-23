import { ANIMS, UNITS } from '../../../shared/constants.ts';
import { boardAt, CLOCK, TOP } from '../../../../content/missions/06-home-court/board.ts';
import { clamp, face, mix, type Score } from '../score.ts';

const LEVY = UNITS.indexOf('levy'),
  DEAD = ANIMS.indexOf('death');

// The gate marks are standing positions. The catch belongs on the timber
// panels 499, 504, 509 and 514 along Strahan's rotated long axis.
const gateYaw = 1.6075;
/** Seven bars to a figure, in the usual order: top, two right, bottom, two left, middle. */
const figures = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
const bars: [x: number, z: number, upright: boolean][] = [
  [0, -1, false], [0.5, -0.5, true], [0.5, 0.5, true], [0, 1, false], [-0.5, 0.5, true], [-0.5, -0.5, true], [0, 0, false],
];
export const homeCourt: Score = (f) => {
  if (f.is('Cut through the weights'))
    f.light('doorway', f.at('passage', 0, 1.74), f.elapsed > 4 ? 690 : 31, 8, 0xcbdfff);
  const prison = f.shown('strahan', 'prison');
  const dark = f.has('strahan/dark') && !f.has('strahan/power');
  if (prison && f.is('Watch the roll call')) {
    // Their bowls, along both sides of the long table.
    for (const i of [0, 1]) f.put('soup' + i, 'mess', f.at(boardAt, 0, 0, i ? 1.05 : -1.05), { yaw: gateYaw + 1.57 });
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
    f.put('sweepHead', 'broom', f.at('fort', -1.2, 0, -0.21 + Math.sin(3 * f.t) * 0.34), {
      yaw: 1.24,
      roll: 0.17 * Math.sin(f.t * 3),
    });
    if (f.has('court/water'))
      for (let i = 0; i < 7; i++) f.put('cup' + i, 'cup', f.at('scorer', 1.5, 0.92, 0.2 * i - 0.6));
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
  // The scorer's table stands on the sideline with its back to the seats, clear of the middle of the court.
  const desk = f.at('scorer', 1.5);
  if (prison) {
    f.put('lectern', 'table', desk, { size: 1.14, yaw: gateYaw });
    if (!dark) f.light('courtTable', f.at(desk, 0, 2.45), 260, 5, 0xffdebb);
  }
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
    const paper = f.at(desk, -0.1, 0.923);
    f.put('list', 'ledger', paper, { yaw: gateYaw });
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
      f.put('fold' + i, 'dust', f.at([584.2 - 0.3 * i, -34, 86.1 - 8.5 * i], 0, 1.42 * t), { size: 1.56 * t });
  }
  if (f.has('board/fall')) {
    const t = f.age('board/fall'),
      rest = f.at(boardAt, 0, TOP - 0.77),
      pos = f.at(boardAt, 0, Math.max(rest[1] - boardAt[1], 10.47 - 4.905 * t * t));
    // It lands flat across the court and goes through the boards. The host puts solid cover in the same place.
    f.put('fallenBoard', 'fallenBoard', pos, { pitch: 1.57 * clamp(t / 1.4), yaw: gateYaw });
    if (t > 1.4)
      for (let i = 0; i < 9; i++)
        f.put('floorboard' + i, 'plank', f.at(boardAt, (i % 2 ? 1 : -1) * (2.05 + 0.13 * (i % 3)), 0.06 + 0.05 * (i % 3), i * 0.6 - 2.4), {
          yaw: gateYaw + 1.2 * Math.sin(i * 5),
          roll: 0.3 * Math.sin(i * 9),
          size: 0.8,
        });
    if (t > 1.4 && t < 3.2)
      for (let i = 0; i < 4; i++)
        f.put('boardDust' + i, 'dust', f.at(boardAt, i % 2 ? 2.2 : -2.2, 0.4, i < 2 ? -1.6 : 1.6), { size: 0.8 + t });
    if (!dark && t < 4)
      for (let i = 0; i < 4; i++)
        f.light('boardGlow' + i, f.at(pos, 0, 1.2, i - 1.5), 490 * (1 - clamp((t - 1.2 - 0.16 * i) * 6)), 4, 0xff5b3a);
  }
  // The clock on the broken board still runs. In the dark it is the only light in the hall, and it reads from the seats.
  if (f.has('clock/start') && (dark || f.recent('buzzer/zero', 6))) {
    const left = f.has('buzzer/zero') ? 0 : f.is('Fight from the seats') ? Math.max(0, Math.ceil(CLOCK - f.elapsed)) : CLOCK,
      blink = f.has('clock/run') || f.t % 1 < 0.6;
    const digits = [Math.floor(left / 60), Math.floor((left % 60) / 10), left % 10],
      top = f.at(boardAt, 0, TOP + 0.09);
    if (blink) {
      for (const [n, figure] of digits.entries())
        for (const [k, [x, z, upright]] of bars.entries())
          if (figures[figure] & (1 << k))
            // Read from the west: up is away from the reader and the first figure is on the left.
            f.put('digit' + n + k, upright ? 'segment' : 'segmentShort', f.at(top, -z * 0.68, 0, [-1.55, 0.2, 1.45][n] + x * 0.95), {
              yaw: upright ? 0 : 1.57,
            });
      for (const s of [-1, 1]) f.put('colon' + s, 'segmentShort', f.at(top, s * 0.3, 0, -0.72), { size: 0.24 });
    }
    f.light('clock', f.at(boardAt, 0, 2.7), blink ? 2600 : 900, 17, 0xff7a4a);
  }
  // Some of the men who come in from the lobby carry torches.
  if (f.is('Get up in the seats', 'Fight from the seats')) {
    const a = f.s.soldiers;
    for (let i = 0, lit = 0; i < a.count && lit < 5; i++) {
      if (a.unit[i] !== LEVY || a.pose?.[i] || a.anim[i] === DEAD || i % 3) continue;
      const hand = f.at([a.x[i], a.y[i], a.z[i]], 0.34, 1.62, 0, a.yaw[i]);
      f.put('brand' + i, 'flame', hand, { size: 1.5 });
      f.light('brand' + i, f.at(hand, 0, 0.3), 210, 5.5, 0xff9541);
      lit++;
    }
  }
  if (f.shown('strahan', 'bleachers') && f.active('pins')) {
    for (const side of [-1, 1])
      f.put('peg' + side, 'pin', f.at('pins', 0.5, 0.45, side * 0.42), { yaw: gateYaw, roll: 1.38 });
    f.light('pegLamp', f.at('pins', 0.5, 0.9), 120, 3, 0xffd08a);
  }
  if (f.active('winch')) {
    f.put('cable', 'chain', f.at('winch', 0, 3.67), { size: 1.83, roll: 0.047 * Math.sin(2 * f.t) });
    f.put('winch', 'pin', f.at('winch', 0.072), { size: 2.43, yaw: gateYaw });
    f.light('winchLamp', f.at('winch', 0.78, 0.2), 220, 4);
  }
  if (f.is('Make the place ready', 'Shoot the scoreboard down')) {
    f.actor('sweep', 'mechanic', f.at('fort', -0.6, 0, -0.2), 'work', 1.25);
    f.put('pail', 'bucket', f.at('fort', 0.3, 0, -0.6));
  }
  if (f.is('Catch your breath') && f.has('court/ball')) {
    const t = clamp(f.age('court/ball') / 6);
    f.put('basketball', 'ball', f.at('fort', 1.4, 0.128 + Math.abs(Math.sin(18.85 * t)) * (1 - t) * 0.89, -5 + 5.4 * t), {
      roll: -20 * t,
    });
  }
  if (f.is('Carry him to the lockers')) f.put('linen', 'litter', f.at('lockers', 0, 0.05));
  if (f.from('Reach the scorer’s table')) {
    f.put('scoringBox', 'control', f.at(desk, 0, 0.92, 0.3), { size: 0.56, yaw: gateYaw });
    f.put('buzzer', 'plunger', f.at(desk, 0, f.is('Hold down the buzzer') ? 1.23 : 1.36, 0.3), { yaw: gateYaw });
    if (f.is('Hold down the buzzer'))
      f.light('signal', f.at(desk, 0, 1.56, 0.3), 100 + 60 * Math.cos(7 * f.t), 3, 0xff5434);
  }
};
