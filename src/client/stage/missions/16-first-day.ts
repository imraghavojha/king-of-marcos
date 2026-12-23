import { homecoming } from './homecoming.ts';
import { clamp, face, type Score } from '../score.ts';
import { crossingHorse } from '../crossing.ts';
import { boss } from '../lines.ts';
export const firstDay: Score = (f) => {
  homecoming(f);
  for (let i = -7; i <= 7; i++) {
    if (Math.abs(i) < 2) continue;
    f.put('ridge' + i, 'ridgeDeck', f.at('walk', i * 2, 6.125, 0, 0.133), { yaw: 0.133 });
  }
  const seat = f.at('windowSeat');
  if (
    f.is('Walk with the standard', 'Give him water', 'Pass the drawn bows', 'Stand between them', 'Finish the climb')
  ) {
    const p = f.s.objective?.target;
    if (p) {
      const bob = 0.045 * Math.sin(f.t * 5.5);
      f.put('staff', 'pole', f.at(p, -0.33, bob), { roll: 0.076 * Math.sin(f.t * 2) });
      f.put('truce', 'sheet', f.at(p, -1.01, 3.08 + bob), { yaw: 0.11 * Math.sin(3 * f.t), roll: -0.115, size: 0.72 });
    }
  }
  // Let the player see the handoff even if they press use as soon as
  // the bearer reaches the stop. The same orderly is here after class.
  if (f.is('Walk with the standard', 'Give him water') || f.recent('host/cup', 6)) {
    const t = clamp(f.age('host/cup') / 1.2);
    const at = f.at('drink', 1.87 - t * 1.05);
    const water = f.at('drink', 1.52 - t * 1.23, 0.83 + t * 0.41, 0.12);
    f.put('water', 'bottle', water, { roll: -t * 0.7 });
    f.actor('orderly', 'neighbour', at, t > 0.01 && t < 1 ? 'walk' : 'work', 1.54, {
      ground: true,
      leftHand: f.at(water, 0.05, 0.12),
    });
  }
  if (f.is('Pass the drawn bows', 'Stand between them')) {
    const raised = clamp(f.age('host/one-bow') / 1.6);
    f.actor('shielding', 'prisoner', f.at('cheek', 2.54), raised > 0 ? 'hide' : 'wait', 2.8, { ground: true });
    f.put('bowShaft', 'arrow', f.at('cheek', 2.49, 0.66 + raised * 0.76), { roll: 1.14 * raised });
  }
  if (f.is('Give him water')) {
    f.light('cup', f.at('drink', 1.16, 1.4, 0.65), 88, 2.4, 0xffdcaf);
  }
  if (f.recent('host/arrow', 9)) {
    const t = clamp(f.age('host/arrow') / 0.87);
    f.put('staff', 'pole', f.at('wall', -0.3), { roll: 1.54 * t * t });
    f.put('truce', 'sheet', f.at('wall', -3 * t, 0.16 + 2.84 * (1 - t * t)), { roll: -1.48 * t, size: 0.72 });
  }
  if (f.is('Cross the display hall', 'Lift the wounded bearer')) {
    f.put('fallen-cloth', 'sheet', f.at('foyer', 0, 0.14), { pitch: 1.56, size: 0.78 });
    f.light('wound', f.at('foyer', 0, 1.6), 154, 4, 0xffddae);
  }
  if (f.is('Find the split stair', 'Cross the upper hall')) {
    f.put('torn', 'sheet', f.at('eastFoot', 0.62, 1.3), { yaw: 1.45, roll: 1.1, size: 0.62 });
    const light = f.s.objective?.target;
    f.light('split', f.at(light ?? 'eastFoot', 0, 1.97), 710, 6, 0xffcf96);
  }
  if (f.is('Cross the catwalk')) {
    f.light('steelFoot', f.at('steelFoot', 0, 1.54), 710, 5.7, 0xa5dbff);
  }
  if (f.is('Climb the northwest tower', 'Cross the catwalk', 'Return to the catwalk', 'Loose the southeast line')) {
    const point = f.is('Climb the northwest tower')
      ? 'northwest'
      : f.is('Loose the southeast line')
        ? 'southeast'
        : 'walk';
    f.lamp('torch', f.at(point, 0.26, 0.5), true, 1250);
    f.light('steel', f.at('walk', 0, 1.4), 2120, 7, 0xa5dbff);
  }
  if (f.has('bus/blanket')) f.put('blanket', 'sheet', f.at('shelter', 0, 0.45), { pitch: 1.41 });
  if (f.has('hall/turn-back') && !f.from('Enter the west foyer')) f.put('south', 'door', 'southDoors', { yaw: 1.48 });
  if (f.is('Open the west entrance')) f.put('lock', 'latch', f.at('westDoor', 0, 1.06));
  if (f.is('Open the west entrance', 'Enter the west foyer'))
    f.light('westSpill', f.at('westDoor', 0.28, 1.92), 1420, 6, 0xffde9c);
  if (f.is('Find the lecture room')) f.put('lectern', 'rope', f.at('lecture', 0, 0.32), { roll: 1.16 });
  if (f.has('sky/chapel-light')) f.light('ribs', f.at('ribs', 0, 2.43), 2100, 8, 0xe6efff);
  if (f.shown('old-main', 'occupation') && f.active('roof/anchor')) {
    f.put('brassPin', 'pin', 'guyFoot', { size: 1.58 });
    f.light('lowAnchor', f.at('guyFoot', 0.32, 0.41, 0.06), 720, 4, 0xffb651);
    for (let j = 0; j < 2; j++)
      f.put('line' + j, 'rope', f.at('guyFoot', 0.02, 0.64 + j * 1.34, 0.22 + j * 0.38), { pitch: 0.27 });
  }
  if (f.shown('old-main', 'occupation') && f.is('Loose the southeast line'))
    f.put('guy', 'rope', f.at('southeast', 0, 0.48), { roll: 0.16 * Math.sin(f.t * 6) });
  if (f.is('Take the attic stair', 'Follow the white ribs')) {
    f.light('stairTop', f.at('atticStair', 0, 2.21), 1370, 6, 0xffcf96);
    f.put('trail', 'sheet', f.at('atticStair', 0.74, 1.18), { pitch: 0.94, roll: 0.36, size: 0.49 });
  }
  if (f.active('roof/return-cord')) {
    for (let j = 0; j < 2; j++)
      f.put('looseEnd' + j, 'rope', f.at('returnCord', 0.06 * Math.cos(3 * f.t), 0.44 + j * 1.37));
    f.put('grip', 'band', 'returnCord', { size: 0.48 });
    f.light('step', f.at('returnCord', 0.08, 0.43, 0.24), 510, 3.8, 0xffcc73);
  }
  if (f.is('Climb to the ridge'))
    for (let i = 0; i < 6; i++) {
      const t = (f.t + i * 0.71) % 3;
      f.put('updraft' + i, 'paper', f.at('walk', Math.sin(t + i), t * 1.77, Math.cos(t + i)), {
        yaw: t,
        pitch: t * 2,
      });
    }
  if (f.is('Catch the west line', 'Bring the standard east')) {
    const pos = f.at('sail'),
      gust = f.recent('sky/gust', 9);
    // The leeward cloth must clear the shoulder camera in both directions.
    const lean = (gust ? 0.25 : 0.08) + 0.046 * Math.sin(f.t * 3);
    f.put('sail', 'sheet', f.at(pos, -1.78, 2.74, -1.36), { yaw: 0.13, roll: lean, pitch: 0.25, size: 1.46 });
    f.put('spar', 'pole', f.at(pos, 0, -0.42, -0.93), { roll: lean, pitch: -0.13 });
    f.put('tether', 'rope', f.at(pos, 0.12, 0.78, -0.41), { pitch: -0.27, roll: lean });
    f.put('knot', 'band', f.at(pos, 0, 0.88, -0.61), { size: 0.53 });
    // The leading edge snags one peg at a time. Red ties change to
    // white in the player's line of sight as each peg clears.
    const progress = f.s.objective?.progress ?? 0;
    for (const [i, at] of ['standard', 'belay', 'crown', 'crack'].entries()) {
      const passed = pos[0] >= f.at(at)[0] && progress > 0;
      f.put('pin' + i, 'post', f.at(at, 0.12, 0, 0.63), { size: 0.62 });
      f.put('tie' + i, passed ? 'sheet' : 'band', f.at(at, 0.12, 0.69, 0.63), {
        roll: 0.16 * Math.sin(f.t * 4 + i),
        size: passed ? 0.23 : 0.52,
      });
    }
    if (gust)
      for (let i = 0; i < 5; i++) {
        const u = (f.t * 0.82 + i * 0.23) % 1;
        f.put('loose' + i, 'paper', f.at(pos, 1.1 + i * 0.96, 1 + u * 3, -0.58 - u * 4), {
          roll: u * 6,
          yaw: i + u * 4,
        });
      }
  }
  if (f.is('Lower your weapon', 'Hold the rope', 'Let go')) {
    const i = boss(f.s, 'king'),
      a = f.s.soldiers;
    if (i >= 0) {
      const pos: [number, number, number] = [a.x[i], a.y[i], a.z[i]];
      const walking = (f.s.objective?.progress ?? 0) >= 1;
      const turn = face(pos, f.at('standard'));
      const fade = walking ? clamp(Math.hypot(pos[0] - f.at('crack')[0], pos[2] - f.at('crack')[2]) / 3) : 1;
      f.light('skyRim', f.at(pos, 0.7, 1.77, 0.88, turn), 2350 * fade, 3.6, 0xb1dbff);
      f.light('tileBounce', f.at(pos, -0.52, 0.92, -1.21, turn), 830 * fade, 2.94, 0xffc29a);
      f.actor(
        'king',
        'king',
        pos,
        walking ? 'walk' : f.s.bossPhase === 'king/passage' ? 'pull' : 'wait',
        walking ? a.yaw[i] : face(pos, f.at('standard')),
      );
    }
    const opening = f.has('sky/closes') ? 1 - clamp(f.age('sky/closes') / 4.6) : 1;
    f.put('rift', 'crack', f.at('crack', 0, 2.2), { pitch: 1.57, size: opening });
    f.put('otherSide', 'spring', f.at('crack', 0.21, 2.2), { pitch: 1.57, yaw: 1.57, size: opening });
    f.light('sky', f.at('crack', 0, 1.6), 14500 * opening, 9, 0xa5e4ff);
    if (f.recent('king/parry', 0.32)) f.put('glint', 'flash', f.at('crown', 0, 1.48), { size: 0.44 });
    if (f.recent('sky/arrows-rise', 4))
      for (let j = 0; j < 9; j++) {
        const t = clamp((f.age('sky/arrows-rise') - 0.2 * j) / 2);
        f.put('shaft' + j, 'arrow', f.at('standard', j * 1.63, 10 * t, 1.4 * Math.cos(j)), {
          roll: 0.15 * Math.sin(j),
        });
      }
    for (const m of ['westRail', 'standard', 'crown', 'belay', 'crack']) f.put(m, 'post', f.at(m, 0, 0, 0.65));
    if (f.active('rope/handhold') && f.is('Hold the rope')) {
      f.light('ropeGlow', f.at('rope/handhold', 0, 1.36, 0.65), 146, 3.2, 0xffca79);
      f.put('hold', 'rope', f.at('rope/handhold', 0, 0.89, 0.65), {
        pitch: -1.12,
        roll: f.recent('king/rope-slips', 2) ? 0.52 : 0,
      });
      for (let i = 0; i < 3; i++)
        f.put('shortLine' + i, 'rope', f.at('westRail', 0.65 + 1.28 * i, 1.08, 0.57 - 0.17 * i), {
          roll: 1.57,
          yaw: 0.132,
        });
      f.put('skyLine', 'line', f.at('standard', 0, 1.12, 0.65), { yaw: 0.132 });
      crossingHorse(f);
    }
    const litter = f.s.people?.find((p) => p.id === 'litter');
    if (litter && (f.s.objective?.progress ?? 0) < 0.65) {
      const pos = litter.position,
        yaw = face(pos, f.at('crack'));
      f.put('litter', 'litter', f.at(pos, 0, 0.99), { yaw });
      for (const s of [-1, 1])
        f.actor(
          'carry' + s,
          s === 1 ? 'prisoner' : 'student',
          f.at(pos, 0, 0, 1.36 * s, yaw),
          'carry',
          yaw + (s === 1 ? 0 : Math.PI),
        );
    }
  }
  if (f.has('sky/thread')) {
    f.put('residual', 'crack', f.at('crack', 2.5, 5), { pitch: 1.57, yaw: 1.43, size: 0.35 });
  }
  const fallen =
    (f.has('paper/rack-falls') || f.from('Lift the wounded bearer') || f.from('Find the split stair')) &&
    !f.has('paper/rack-upright') &&
    !f.from('Meet the first bus');
  const fall = f.age('paper/rack-falls'),
    rise = f.age('paper/rack-upright');
  const u = fallen ? (fall < 0 ? 1 : clamp(fall * 1.5)) : rise < 0 ? 0 : 1 - clamp(rise);
  f.put('rack', 'news', f.at('rack', 0, 0.34 * u), { roll: u * 1.53 });
  if (u > 0)
    for (let i = 0; i < 6; i++)
      f.put('notice' + i, 'paper', f.at('rack', u * (0.29 * i - 1.49), 0.03 + 0.008 * i, u * Math.sin(i)), {
        pitch: 1.57,
        yaw: i,
      });
  if (f.from('Go back downstairs')) {
    // A first edition goes to the waiting student. At the water stop
    // the same hands that passed the bottle now pack away the table.
    const paper = clamp(f.age('paper/rack-upright') / 1.35);
    f.actor('subscriber', 'student', f.at('rack', 1.23), paper === 1 ? 'read' : 'wait', 1.56);
    f.put('edition', 'paper', f.at('rack', 0.27 + 0.61 * paper, 0.84 + 0.24 * paper), { pitch: 1.39 - 0.86 * paper });
    if (!f.from('Make room')) {
      f.actor('orderly', 'neighbour', f.at('drink', 1.87), 'work', 1.54, { ground: true });
      f.put('lastBottle', 'bottle', f.at('drink', 1.5, 0.06), { ground: true });
      f.actor('returning', 'prisoner', f.at('shelter', 1.14), 'wave', 0.26, { ground: true });
      f.put('folded', 'sheet', f.at('shelter', 1.08, 0.82), { pitch: 1.38, size: 0.46 });
    }
    // The same walk held soldiers. Now students climb in irregular pairs.
    if (!f.from('Make room')) {
      for (let i = 0; i < 9; i++) {
        const t = (f.t / 49 + i * 0.217) % 1;
        const a = i % 3 === 0 ? 'drink' : i % 3 === 1 ? 'south' : 'cheek',
          b = i % 3 === 0 ? 'south' : i % 3 === 1 ? 'cheek' : 'wall';
        const from = f.at(a, ((i % 2) - 0.5) * 2.6),
          to = f.at(b, ((i % 2) - 0.5) * 2.6);
        const p = f.at(from, (to[0] - from[0]) * t, (to[1] - from[1]) * t, (to[2] - from[2]) * t);
        f.actor('walker' + i, i % 2 ? 'student' : 'roommate', p, 'walk', face(from, to), { ground: true });
        if (i % 2) f.put('books' + i, 'ledger', f.at(p, 0.19, 1.02, -0.29), { pitch: -0.95 });
      }
    }
    for (const s of [-1, 1])
      if (!f.recent('class/fluorescents', 0.31) || s < 0)
        f.light('class' + s, f.at(seat, s * 1.17, 2.55), 1050, 5, 0xe0eeff);
    if (f.is('Show her the stairs', 'Go in together')) {
      f.actor('classGuide', 'student', f.at('southDoors', 1.3), 'wave', 3.0);
      f.light('welcome', f.at('southDoors', 0, 2), 155, 4, 0xffde9c);
    }
    if (f.is('Meet the first bus', 'Hold the door')) f.actor('driver', 'owner', f.at('booth', 1.22), 'wave', 1.62);
    const incoming = f.s.people?.find((p) => p.id === 'incoming');
    if (incoming && f.from('Show her the stairs') && !f.from('Make room'))
      f.put('backpack', 'bag', f.at(incoming.position, 0, 0.96, 0.227));
    if (f.recent('class/door', 6)) f.put('seminar', 'door', 'seminar', { yaw: clamp(f.age('class/door') * 2) * 1.4 });
  }
  if (f.is('Make room', 'complete')) {
    const age = f.age('class/bag-under-chair'),
      down = f.is('complete') ? (age < 0 ? 1 : clamp(age * 1.32)) : 0;
    // The finished classroom already has chairs. Move the bag across
    // the tablet edge instead of stacking another chair in the aisle.
    const yaw = -1.438;
    f.put(
      'bag',
      'bag',
      f.at(seat, 0.36 * Math.sin(down * Math.PI), 0.46 - 0.46 * down, -0.35 * Math.sin(down * Math.PI), yaw),
      { roll: 0.23 * down },
    );
    f.actor(
      'student',
      'roommate',
      f.at(seat, -0.69 * (1 - down), 0, -0.12 * (1 - down), yaw),
      down === 1 ? 'sit' : down ? 'walk' : 'wait',
      yaw,
    );
    f.actor('reader', 'neighbour', 'nextSeat', 'sit', yaw);
  }
};
