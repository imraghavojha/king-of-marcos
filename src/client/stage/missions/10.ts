import { clamp, face, type Score } from '../score.ts';
export const epiphany: Score = (f) => {
  const bench = f.at('bench'),
    witness = f.at('witness');
  if (f.courtHeight !== undefined) {
    bench[1] = witness[1] = f.courtHeight;
    // Keep the witness ahead of the line of four shield bearers.
    witness[2] += 0.77;
  }
  const trial = f.s.bossPhase === 'trial' || f.is('Hear the trial');
  const north = f.m.areas.roofView ? f.at('roofView') : witness;
  const yaw = face(bench, north);
  const court = (x: number, y: number, z: number) => f.at(bench, x, y, z, yaw);
  if (
    f.shown('courthouse', 'trial') &&
    (trial ||
      f.is('Climb to the roofs', 'Cross the rooftops', 'Get above the steps', 'Break up the trial', 'Read the charges'))
  ) {
    const table = court(0, 0, -0.71);
    f.put('bench', 'table', table, { yaw });
    f.put('record', 'register', f.at(table, 0, 0.805), { yaw });
    f.light('task', court(-0.22, 1.89, -1.16), 450, 4);
    if (!f.is('Read the charges')) {
      const t = clamp(f.age('awning/fall') / 1.34);
      if (
        (f.courtHeight === undefined && f.shown('courthouse', 'awning')) ||
        (t > 0 && !f.shown('courthouse', 'awning', false))
      )
        f.put('awning', 'tent', f.at('awning', 0, -2.79 * t * t), { yaw, roll: t * 0.46 });
      if (!t && f.shown('courthouse', 'awning')) {
        f.put('stay', 'pin', 'awning', { yaw, size: 1.3 });
        f.put('tie', 'wire', f.at('awning', 0, 0.24), { pitch: 1.57, yaw, size: 0.143 });
      }
      if (trial) {
        f.actor('judge', 'pilgrimCaptain', bench, 'sit', yaw);
        f.put('seat', 'chair', bench, { yaw });
        f.actor('witness', 'roommate', witness, 'wait', face(witness, bench));
        if (f.has('trial/lamp')) {
          // A crook clamped to the table holds the evidence where the roofs can see it.
          f.put('crook', 'crook', court(-0.55, 0.8, -0.82), { yaw });
          f.put('exhibit', 'headlamp', court(-1.16, 1.76, -1.22), { size: 1.44 });
          f.light('evidence', court(-1.16, 1.76, -1.22), 186, 3);
        }
      }
    }
  }
  if (f.has('roof/snow') && f.is('Cross the rooftops', 'Get above the steps')) {
    for (let i = 0; i < 7; i++)
      f.put('track' + i, 'stripe', f.at('roofMid', i * 0.35, 0.021, 0.102 * (i % 2)), { size: 0.142, yaw: 0.3 });
  }
  if (f.recent('awning/fall', 2)) {
    const t = f.age('awning/fall');
    f.put('powder', 'dust', f.at('awning', 0, -Math.min(2.9, 4.91 * t * t)), { yaw, size: 2 });
  }
  if (f.shown('courthouse', 'banners') && f.recent('crowd/roar', 9))
    for (const [i, a] of ['crowdEast', 'crowdWest'].entries())
      f.put(a, 'flag', a, { roll: (i ? 1 : -1) * clamp(f.age('crowd/roar') * 0.67) * 0.68 });
  if (f.shown('courthouse', 'barricades') && f.is('Hold the alley for her') && f.has('street/mantlets'))
    for (const p of ['street', 'streetEast']) f.put(p, 'shutter', p, { yaw: 1.7 });
  for (let i = 1; i <= 1; i++) {
    const key = 'wall/' + i,
      age = f.age(key);
    if (f.active(key) || f.recent(key, 4)) {
      f.put(key, 'charge', key, { yaw: 1.54 });
      if (age >= 0) f.put('spark' + i, 'flame', f.at(key, 0.12, 0.41 - age * 0.092), { size: 0.5 });
      f.light('fuse' + i, f.at(key, 0.24, 0.42), age >= 0 ? 190 : 39, 3, 0xff8429);
    }
    const dust = f.age('wall/dust' + i);
    if (dust >= 0 && dust < 2) {
      f.put('dust' + i, 'dust', f.at(key, 0, 1 - dust), { size: 0.5 + dust * 0.54 });
      for (let j = 0; j < 6; j++) {
        const u = clamp((dust - j * 0.043) * 1.35);
        f.put(
          'debris' + i + j,
          'brick',
          f.at(key, 2 * u - 1, 0.74 - 1.96 * u * u, 0.25 * (j - 2)),
          { yaw: j, roll: 4 * u + j * 0.37 },
        );
      }
    }
  }
  // The hole the army already made, with a blanket over it that moves in the draught.
  if (f.is('Search the saloon', 'Fight across the bar')) {
    const pulled = f.is('Fight across the bar') ? clamp(f.elapsed / 0.8) : 0;
    for (const s of [-1, 1])
      f.put('blanket' + s, 'sheet', f.at('wall2', 0, 0.75 - 0.9 * pulled, s * 0.42), { size: 0.95, yaw: 1.57 + 0.09 * Math.sin(2 * f.t + s), pitch: 1.2 * pulled });
    f.light('throughHole', f.at('wall2', 1.4, 0.6), 240, 4, 0xffc98a);
  }
  // Their ram. Every blow jumps the wall, throws plaster into the bar and takes bottles off the shelf.
  for (const n of [1, 2, 3]) {
    const t = f.age('ram/blow' + n);
    if (t < 0 || t > 1.6 || f.has('ram/through')) continue;
    for (let i = 0; i < 2 + 2 * n; i++) {
      const u = clamp(t * 1.6 - 0.04 * i);
      f.put('chip' + n + i, i % 3 === 2 ? 'bottle' : 'plaster', f.at('wall3', -0.4 - u * (1 + 0.24 * (i % 4)), 0.9 + 0.5 * Math.sin(i * 7) - 1.9 * u * u, 0.38 * (i - n)), { yaw: i, roll: 5 * u + i });
    }
    f.put('ramDust' + n, 'dust', f.at('wall3', -0.5, 0.5), { size: 0.7 + 0.35 * n + t });
    f.light('ramCrack' + n, f.at('wall3', -0.3, 0.2), 210 * n * (1 - t / 1.6), 3.2, 0xffd7a0);
  }
  if (f.has('ram/blow1') && !f.has('ram/through'))
    for (let i = 0; i < (f.has('ram/blow3') ? 3 : f.has('ram/blow2') ? 2 : 1); i++)
      f.put('wallCrack' + i, 'wire', f.at('wall3', -0.32, 0.5 * i - 0.4, 0.5 * (i - 1)), { yaw: -1.57, size: 1.6 + 0.5 * i });
  if (f.recent('ram/through', 2.4)) {
    const t = f.age('ram/through');
    for (const s of [-1, 0, 1]) f.put('burstDust' + s, 'dust', f.at('wall3', -0.8 - 1.6 * clamp(t), 0.3, 0.8 * s), { size: 1.6 + t });
    for (let i = 0; i < 12; i++) {
      const u = clamp(t * 1.3 - 0.02 * i);
      f.put('burst' + i, i % 2 ? 'brick' : 'plaster', f.at('wall3', -3.4 * u * (0.5 + 0.06 * i), 0.9 - 2.1 * u * u + 0.4 * Math.sin(i * 5), 0.3 * (i - 6) * (0.4 + u)), { yaw: i, roll: 6 * u + i, size: 1.3 });
    }
  }
  if (f.is('Search the saloon')) {
    f.put('music', 'juke', 'saloonBack');
    f.light('musicLight', f.at('saloonBack', 0, 1, 0.56), 130, 4, 0xf75948);
    if (f.has('saloon/glass'))
      for (let i = 0; i < 5; i++)
        f.put('glass' + i, 'cup', f.at('saloon', 0.17 * i, 2.09), { pitch: 3.14, roll: 0.26 * Math.sin(f.t * 9 + i) });
  }
  // The final timed cue can also release the objective on this same
  // tick. Keep the lit shade and the witness as the player heads out.
  if (f.from('Let the snow settle')) {
    const p = f.at('pubBack', -0.84, 0, 1.97),
      on = f.has('pub/lamp') || f.from('Read the charges');
    const reach = on
      ? f.has('pub/lamp')
        ? clamp(1 - (f.age('pub/lamp') - 2) * 0.66)
        : 0
      : clamp((f.elapsed - 14.5) / 1.5);
    f.actor('witness', 'roommate', p, 'wait', 0, {
      rightHand: reach > 0 ? f.at(p, 0.32, 0.79 + 1.078 * reach, -0.19) : undefined,
    });
    f.put('cloth', 'shawl', f.at(p, 0, 1.38, 0.03));
    f.put('pendant', 'pendant', f.at(p, 0.34, 1.977, -0.19));
    f.put('bulb', on ? 'headlamp' : 'coldBulb', f.at(p, 0.34, 1.97, -0.19), { yaw: reach * 2.7 });
    f.light('bar', f.at(p, 0.34, 1.76, -0.36), on ? 495 : 33, 5);
  }
  if (f.recent('court/steps', 11)) {
    const t = f.age('court/steps');
    for (let i = 0; i < 6; i++) {
      if (i > t) continue;
      const x = i % 2 ? 0.16 : -0.16;
      f.put('trackOut' + i, 'print', f.at('northDoor', x - i * 0.18, 0.052, -0.83 - i * 0.51), {
        ground: true,
        yaw: 0.15,
      });
    }
  }
  if (f.from('Go in for the rest') && !f.is('complete')) {
    f.light('courtEntrance', f.at('northDoor', 0, 2.25), 890, 6, 0xffcc8e);
    if (f.is('Clear the rotunda') && f.has('court/book')) {
      const u = clamp(f.age('court/book') / 1.3);
      f.put('fallenBook', 'ledger', f.at('rotunda', 1.56 * u, 0.058 + 1.17 * (1 - u * u)), {
        yaw: u * 4,
        roll: Math.PI * 2 * u,
      });
    }
    if (f.is('Open the waiting room')) {
      f.put('latch', 'latch', f.at('waiting', 0.23, 1), { yaw: 1.57 });
      f.light('waitingGlow', f.at('waiting', 0.38, 1.51), 173, 3.5, 0xffd199);
    }
    if (f.recent('court/door', 2))
      f.put('catch', 'latch', f.at('waiting', 0.23, 1 - clamp(f.age('court/door') * 2) ** 2), {
        roll: f.age('court/door') * 4,
      });
  }
  if (f.is('complete')) {
    if (f.shown('courthouse', 'trial')) f.put('book', 'register', court(0, 0.804, -0.71), { yaw });
    if (f.shown('courthouse', 'trial')) f.put('table', 'table', court(0, 0, -0.71), { yaw });
    for (const [i, m] of ['saloon', 'taproom', 'pub'].entries())
      if (!f.has('freed/square') || f.age('freed/square') > i * 0.55)
        f.light(m + 'Window', f.at(m, 0, 1.87, 1.4), 740, 7, 0xffdbac);
  }
};
