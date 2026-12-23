import { clamp, face, type Score } from '../score.ts';
import { crossingHorse } from '../crossing.ts';
import { boss } from '../lines.ts';
export const firstDay: Score = (f) => {
  const seat = f.s.people?.find((p) => p.id === 'classmate')?.position ?? f.m.areas.seat201?.center ?? f.at('seat');
  if (f.has('bus/blanket')) f.put('blanket', 'sheet', f.at('shelter', 0, 0.45), { pitch: 1.41 });
  if (f.has('hall/turn-back') && !f.from('Clear the lower hall')) f.put('south', 'door', 'southDoors', { yaw: 1.48 });
  if (f.is('Open the west entrance')) f.put('lock', 'latch', f.at('west', 0, 1.06));
  if (f.is('Find the lecture room')) f.put('lectern', 'rope', f.at('lecture', 0, 0.32), { roll: 1.16 });
  if (f.has('sky/chapel-light')) f.light('ribs', f.at('ribs', 0, 2.43), 540, 8, 0xe6efff);
  if (f.is('Loose the southeast line'))
    f.put('guy', 'rope', f.at('southeast', 0, 0.48), { roll: 0.16 * Math.sin(f.t * 6) });
  if (f.is('Climb to the ridge'))
    for (let i = 0; i < 6; i++) {
      const t = (f.t + i * 0.71) % 3;
      f.put('updraft' + i, 'paper', f.at('dormer', Math.sin(t + i), t * 1.77, Math.cos(t + i)), {
        yaw: t,
        pitch: t * 2,
      });
    }
  if (f.is('Catch the west line', 'Bring the standard east')) {
    const pos = f.at('sail'),
      gust = f.recent('sky/gust', 9);
    f.put('sail', 'sheet', f.at(pos, 0, 2.12), { roll: gust ? 0.36 : 0.069 * Math.sin(f.t * 3), size: 3.3 });
    f.put('spar', 'pole', pos, { roll: gust ? 0.26 : 0 });
    f.put('tether', 'rope', f.at(pos, 0.28, 0.38), { roll: 0.41 });
  }
  if (f.is('Lower your weapon', 'Hold the rope', 'Let go')) {
    const i = boss(f.s, 'king'),
      a = f.s.soldiers;
    if (i >= 0) {
      const pos: [number, number, number] = [a.x[i], a.y[i], a.z[i]];
      const walking = (f.s.objective?.progress ?? 0) >= 1;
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
    for (const m of ['standard', 'crown', 'crack']) f.put(m, 'post', f.at(m, 0, 0, 0.65));
    if (f.active('rope/handhold') && f.is('Hold the rope')) {
      f.put('hold', 'rope', f.at('rope/handhold', 0, 0.89, 0.65), {
        pitch: -1.12,
        roll: f.recent('king/rope-slips', 2) ? 0.52 : 0,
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
    for (const s of [-1, 1])
      if (!f.recent('class/fluorescents', 0.31) || s < 0)
        f.light('class' + s, f.at(seat, s * 1.17, 2.55), 220, 5, 0xe0eeff);
    if (f.is('Meet the first bus', 'Hold the door')) f.actor('driver', 'owner', f.at('booth', 1.22), 'wave', 1.62);
    const incoming = f.s.people?.find((p) => p.id === 'incoming');
    if (incoming && f.from('Show her the stairs') && !f.from('Make room'))
      f.put('backpack', 'bag', f.at(incoming.position, 0, 0.96, 0.227));
    if (f.recent('class/door', 6)) f.put('seminar', 'door', 'seminar', { yaw: clamp(f.age('class/door') * 2) * 1.4 });
  }
  if (f.is('Make room', 'complete')) {
    const age = f.age('class/bag-under-chair'),
      down = f.is('complete') ? (age < 0 ? 1 : clamp(age * 1.32)) : 0;
    f.put('seat', 'chair', seat);
    f.put('next', 'chair', f.at(seat, 0.64));
    f.put(
      'bag',
      'bag',
      f.at(seat, 0.36 * Math.sin(down * Math.PI), 0.49 - 0.49 * down, -0.42 * Math.sin(down * Math.PI)),
      { roll: 0.23 * down },
    );
    f.actor(
      'student',
      'roommate',
      f.at(seat, -0.71 + 0.71 * down),
      down === 1 ? 'sit' : down ? 'walk' : 'wait',
      down ? 0 : -1.2,
    );
    f.actor('reader', 'prisoner', f.at(seat, 0.64), 'sit');
  }
};
