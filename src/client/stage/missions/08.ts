import { boss } from '../lines.ts';
import { SWING, stagePoint, swingAt, swingHeight } from '../../../../content/missions/08-command-performance/machines.ts';
import { clamp, face, mix, type Score } from '../score.ts';
const cast = ['owner', 'roommate', 'student', 'prisoner'];
export const performance: Score = (f) => {
  const centre = f.at('lectern'),
    yaw = face(centre, f.at('house'));
  const stage = (x: number, y: number, z: number) => f.at(centre, x, y, z, yaw);
  if (f.is('Find a way in', 'See the actors out')) {
    const start = f.m.start,
      end = f.at('westDoor'),
      turn = face(start, end);
    for (let i = 0; i < 6; i++) {
      const p = f.at(mix(start, end, (i + 1) / 7), i % 2 ? 1.4 : -1.4, 0, 0, turn);
      f.put('stake' + i, 'post', p);
      f.lamp('torch' + i, f.at(p, 0, 1.36), true, 94);
    }
    if (f.is('Find a way in')) f.put('bill', 'sheet', f.at(end, 0, 3.23), { yaw: turn, size: 1.66 });
    else {
      for (let i = 0; i < 3; i++) {
        const t = clamp((f.elapsed - 1.2 * i) / 26);
        f.route('cape' + i, cast[i], end, start, t);
        if (i !== 0 || !f.has('bridge/coats'))
          f.put('borrowed' + i, 'shawl', f.at(mix(end, start, t), 0, 1.41, 0.02, turn + Math.PI), {
            yaw: turn + Math.PI,
            roll: 0.067 * Math.sin(5 * f.t + i),
          });
      }
      if (f.has('bridge/coats'))
        f.put('abandoned', 'sheet', f.at(mix(start, end, 0.45), 1.34, 1, 0, turn), { yaw: turn + 1.57 });
    }
  }
  if (f.is('Go through the workshop')) {
    f.put('cut', 'plank', f.at('shop', 0, 0.83), { yaw });
    f.put('saw', 'knife', f.at('shop', 0, 0.89), { size: 2, pitch: 1.57 });
  }
  if (
    f.is('Sit out the interval', 'Cut the actors loose', 'Hold the studio')
  ) {
    // The east end of the studio, facing its long clear floor. The camera has room behind anyone who comes to help.
    const door = yaw - Math.PI / 2;
    const room = f.at('actors');
    const row = (x: number, y: number, z: number) => f.at(room, x, y, z, door);
    f.put('rail', 'coats', row(0, 0, 0.67), { yaw: door });
    if (f.is('Sit out the interval')) {
      f.put('interval', 'bell', f.at('lobby', 0, 1.9), { roll: 0.3 * Math.sin(f.t * 7), size: 0.56 });
      if (f.has('interval/masks')) {
        f.put('vanity', 'table', f.at('actors', -1.4, 0, 2.3), { yaw: door });
        for (let i = 0; i < 4; i++)
          f.put('mask' + i, 'mask', f.at('actors', -1.4, 0.86, 1.85 + i * 0.3), { yaw: door + i * 0.12 });
      }
    }
    if (f.is('Cut the actors loose', 'Hold the studio')) {
      const tied = f.is('Cut the actors loose'),
        release = !tied && !f.has('actors/rope') ? 1 : clamp(f.age('actors/rope') * 2);
      for (let i = 0; i < 4; i++) {
        const p = row(i * 0.58 - 0.87, 0, 0);
        if (tied || i !== 0) f.actor('captive' + i, cast[i], p, tied ? 'sit' : 'hide', door);
        if (tied) f.put('stool' + i, 'chair', p, { yaw: door });
      }
      if (!tied) f.put('jacket', 'shawl', row(-0.87, 0.21 + 0.98 * (1 - release), -0.31), { pitch: 1.57 * release });
      if (tied || f.recent('actors/rope', 0.6))
        f.put('binding', 'rope', row(-1, 0.88 - 0.84 * release, -0.27), { yaw: door, roll: -1.57, size: 1.04 });
    }
    f.light('mirror', row(0, 1.96, -1.22), 166, 5);
  }
  const play = f.s.bossPhase === 'play';
  if (play || f.s.bossPhase === 'terms') {
    f.actor('herald', 'herald', centre, 'read', yaw);
    f.put('readerStand', 'lecternStand', centre, { yaw });
    f.put('script', 'paper', stage(0, 1.135, -0.49), { yaw, pitch: -1.23 });
    f.light('key', stage(0.93, 2.21, -1.31), 900, 4.5, 0xffbf78);
    f.light('audienceBounce', stage(0, 3.33, -2.4), 962, 8, 0xffd597);
    if (play) {
      const end = f.age('play/deaths'),
        truck = f.age('play/truck'),
        last = end >= 0 || f.elapsed >= 23;
      const travel = truck >= 0 && truck < 6 ? clamp(truck / 6) : 0;
      const truckX = 5.3 - 10.6 * travel;
      const truckPos = stage(truckX, 0.86 + 0.036 * Math.sin(11 * f.t), -2.56);
      const carrying = travel > 0;
      if (carrying) f.light('paint', f.at(truckPos, 0, 1.84), 570, 4, 0xffcf87);
      // The four cross to the west wing, kneel down front and fall by the east trap. The party has to repeat these
      // three places later, so each one is held in its own pool of light.
      const west = f.at('wingL'),
        front = f.at('apron'),
        east = f.at('trapEast');
      const spot =
        f.elapsed < 13
          ? mix(f.at('wingR'), west, clamp((f.elapsed - 3) / 5))
          : f.elapsed < 27
            ? mix(west, front, clamp((f.elapsed - 14.5) / 3))
            : mix(front, east, clamp((f.elapsed - 27) / 2.4));
      const moving =
        (f.elapsed > 3 && f.elapsed < 8) ||
        (f.elapsed > 14.5 && f.elapsed < 17.5) ||
        (f.elapsed > 27 && f.elapsed < 29.4);
      const heading =
        f.elapsed < 13 ? face(f.at('wingR'), west) : f.elapsed < 27 ? face(west, front) : face(front, east);
      f.light('cast', f.at(spot, 0, 2.7), 1500, 5.5, 0xfff0d8);
      f.light('castFloor', f.at(spot, 0, 0.9), 220, 3, 0xffe2b8);
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1,
          drop = clamp((end - i * 1.23) / 0.84),
          sink = Math.sin(drop * Math.PI);
        // Stage the fall downstage of the suspended flat. Leave the
        // east trap under their feet for the later repetition.
        const carry = carrying && i < 2;
        const depth = clamp((f.elapsed - 27) / 2.4);
        const p = carry
          ? stage(truckX + side * 0.61, 0.02, -2.56)
          : f.at(
              spot,
              side * (0.62 + 0.17 * depth) + (i < 2 ? -0.42 : 0.42) * depth,
              0.035 + 0.12 * drop - 0.15 * sink,
              (i < 2 ? -0.55 : 0.55) + 0.09 * sink - depth * 1.04,
              moving ? heading : yaw,
            );
        const pose = drop ? 'wait' : moving || carry ? 'run' : f.elapsed > 17 ? 'hide' : 'wave';
        f.actor('player' + (i < 2 ? i - 2 : i - 1), cast[i], p, pose, carry ? yaw + 1.57 : moving ? heading : yaw, {
          leftHand: carry ? f.at(truckPos, side * 0.61, 0.19, 0.48, yaw) : undefined,
          rightHand: carry ? f.at(truckPos, side * 0.61, 0.19, -0.48, yaw) : undefined,
          pitch: 1.56 * drop * drop,
          roll: side * (0.07 + 0.15 * sink),
          fall: drop,
        });
      }
      if (carrying) f.put('truck', 'comedy', truckPos, { yaw });
      for (const side of [-1, 1])
        f.light('wings' + side, stage(2.8 * side, 2.48, -1.86), last ? 670 : 510, 5, side === 1 ? 0x8dbbff : 0xff8b57);
      if (end >= 0) {
        f.light('lastVerse', stage(-3.73, 2.9, -2.17), 1550, 5.7, 0xdcedff);
        f.light('apronFoot', stage(-3.17, 1.42, -3.2), 525, 4.3, 0xffd895);
      }
      if (last) f.light('rim', stage(0, 1.8, 1.68), 230, 4, 0xffcd83);
    }
  }
  if (f.is('Play the part')) {
    const mark = f.s.objective?.target;
    f.light('reader', stage(0.93, 2.21, -1.31), 700, 4.5, 0xffbf78);
    if (mark) {
      f.light('mark', f.at(mark, 0, 2.6), 1300, 4.5, 0xfff0d8);
      f.put('chalk', 'stripe', f.at(mark, 0, 0.02), { size: 0.5, yaw });
      f.put('chalk2', 'stripe', f.at(mark, 0, 0.022), { size: 0.5, yaw: yaw + 1.57 });
    }
  }
  if (f.is('Climb above the stage')) f.put('drum', 'spool', f.at('gantryWest', 0, 0.32), { size: 1.53 });
  if (f.is('Survive the first act') && f.s.players.length) {
    const p = f.s.players[0].position;
    for (const side of [-1, 1])
      f.light(
        'found' + side,
        mix(stage(side * 3, 1.5, 0), f.at(p, side * 0.37, 1.7), clamp(f.elapsed / 2)),
        361,
        5,
        0xf4fbff,
      );
  }
  for (const p of f.s.props ?? [])
    if (p.active && !f.is('complete')) {
      if (p.id.startsWith('fly/')) {
        f.put('steel' + p.id, 'truss', p.position, { yaw });
        f.put(p.id, 'pin', p.position, { size: 1.61, yaw, roll: 0.1 * Math.sin(f.t * 3) });
        for (const i of [-1, 1])
          f.put(p.id + i, 'rope', f.at(p.position, 0.36 * i, -1.34, 0, yaw), { yaw, roll: i * 0.18 });
        f.light('bar' + p.id, f.at(p.position, 0, -0.21, 0.57), 132, 2.8);
      }
      if (p.id === 'lever') {
        f.put('base', 'breaker', p.position, { yaw });
        f.put('lever', 'lever', f.at(p.position, 0, 0, 0.18, yaw), { yaw, pitch: -0.67 });
        f.light('leverLight', f.at(p.position, 0, 0.56, 0.54, yaw), 164, 3);
      }
    }
  if (f.recent('herald/staff', 0.61) || f.recent('herald/parry', 0.42)) {
    const i = boss(f.s, 'herald'),
      a = f.s.soldiers;
    if (i >= 0) {
      const pos: [number, number, number] = [a.x[i], a.y[i] + 1.28, a.z[i]];
      if (f.recent('herald/staff', 0.61))
        f.put('swing', 'staff', pos, { yaw: a.yaw[i] + 10.3 * f.age('herald/staff') });
      if (f.recent('herald/parry', 0.42)) f.put('strike', 'flash', pos, { size: 0.34 });
    }
  }
  if (f.recent('trap/exit', 1.3)) {
    const t = Math.sin((Math.PI * f.age('trap/exit')) / 1.3);
    f.put('trap', 'plank', f.at('trapWest', -0.29, t * 0.65), { roll: -1.43 * t, yaw: 1.72 });
  }
  if (f.recent('trap/open', 2)) f.put('sawdust', 'dust', f.at('trapEast', 0, 0.69), { size: 1 });
  if (f.is('Set the second half'))
    for (const s of ['dockEast', 'dockWest']) f.put(s, 'shutter', f.at(s, 0, 2.65 * clamp(f.elapsed / 2)), { yaw });
  if (f.is('Search under the stage')) {
    const t = f.elapsed % 6;
    for (const side of [-1, 1])
      f.put('boot' + side, 'boot', f.at('pit', t - 3 + 0.31 * side, 1.64, 0.13 * side), { yaw: -1.57 });
    if (f.has('pit/dust')) f.put('fall', 'dust', f.at('pit', t - 3, 1.56 - (f.t % 1.6)), { size: 0.57 });
  }
  // Act two: the light hunts, a weight drops where it settles, and two on the turntable stop it.
  const lit = f.s.props?.find((p) => p.id === 'spot' && p.active)?.position,
    called = f.s.props?.find((p) => p.id === 'weight')?.position;
  if (lit) {
    f.light('hunt', f.at(lit, 0, 1.9), 720, 3.4, 0xf4fbff);
  }
  if (called && f.active('weight')) {
    // It hangs, sways, then goes. The red work light under it is the warning.
    const lesson = f.is('Break the trap open'),
      t = clamp(f.age('weight/call') / (lesson ? 1.7 : f.is('Set the second half') ? 0.8 : 1.35)),
      drop = clamp((t - 0.45) / 0.55);
    f.put('weight', lesson ? 'bag' : 'crate', f.at(called, 0.12 * Math.sin(f.t * 19) * (1 - drop), 7.4 * (1 - drop * drop), 0), {
      size: lesson ? 1.9 : 1.5,
      yaw: 0.4,
      roll: 0.1 * Math.sin(f.t * 13),
    });
    f.put('weightLine', 'rope', f.at(called, 0, 7.4 * (1 - drop * drop) + 1.5, 0), { size: 1.7 });
    f.light('weightMark', f.at(called, 0, 0.7), 240 + 260 * t, 2.6, 0xff4a2a);
  }
  if (called && f.recent('weight/land', 1.1)) {
    f.put('weightDust', 'dust', f.at(called, 0, 0.5), { size: 1.2 + f.age('weight/land') });
    f.put('weightHit', 'flash', f.at(called, 0, 0.3), { size: 0.7 * (1 - f.age('weight/land') / 1.1) });
  }
  for (const n of [1, 2]) {
    if (!f.has('deck/jam' + n) || f.s.bossPhase === 'act/one') continue;
    // The broken weight stays wedged against the rim.
    f.put('wedge' + n, 'crate', stage(n === 1 ? 1.9 : -1.6, 0.05, 1.5), {
      size: 1.35,
      yaw: n * 0.8,
      roll: 0.5,
      pitch: 0.2,
    });
    if (f.recent('deck/jam' + n, 2.4))
      for (let k = 0; k < 4; k++)
        f.put(
          'spark' + n + k,
          'flash',
          stage((n === 1 ? 1.9 : -1.6) + Math.sin(k * 7 + f.t * 9) * 0.5, 0.25 + 0.3 * k, 1.5),
          { yaw: k, size: 0.16 },
        );
  }
  if (f.recent('deck/throw', 2)) f.put('thrown', 'dust', stage(0, 0.6, 0), { size: 2 });
  if (f.s.bossPhase === 'act/three') f.light('house', 'house', 860, 9, 0xffbf86);
  // The way under the stage, nailed shut. Every bag that lands on it breaks something.
  if (f.is('Survive the first act', 'Break the trap open') || f.recent('trap/broken', 1.2)) {
    const broken = f.has('trap/broken'),
      cracked = f.has('trap/crack'),
      fall = broken ? clamp(f.age('trap/broken') / 0.7) : 0;
    for (let i = 0; i < 4; i++)
      f.put('nailed' + i, 'plank', f.at('trapWest', 0.1 * i - 0.15, 0.06 + 0.035 * i - 2 * fall * fall, 0.42 * i - 0.63), {
        yaw: yaw + 1.57 + (i === 3 ? 0.9 : 0.04 * Math.sin(i * 9)),
        roll: (cracked ? 0.13 * Math.sin(i * 5) : 0) + fall * (i - 1.5),
        size: 0.95,
      });
    if (f.recent('trap/crack', 1.2) || f.recent('trap/broken', 1.2)) f.put('trapDust', 'dust', f.at('trapWest', 0, 0.5), { size: 1.7 });
    if (f.is('Break the trap open')) f.light('trapMark', f.at('trapWest', 0, 1.1), 90, 2.6, 0xffc88a);
  }
  if (f.active('patch'))
    for (let i = 0; i < 5; i++) f.put('patched' + i, 'plank', f.at('trapWest', 0, 0.012 + 0.008 * (i % 2), 0.42 * i - 0.84), { yaw: yaw + 1.57 + 0.03 * Math.sin(i * 9), size: 1.1 });
  // Machines. The painted bridge waits high in the left wing, and comes back there after every swing.
  const crossing = f.s.bossPhase === 'act/bridge';
  if (f.is('Set the second half') || crossing) {
    const since = f.age('rig/swing'),
      going = since >= 0 && since < SWING.seconds,
      back = since >= SWING.seconds ? clamp((since - SWING.seconds) / 2.6) : 1;
    const u = going ? swingAt(since) : since >= 0 ? SWING.reach - 2 * SWING.reach * back : -SWING.reach,
      up = going || since < 0 ? swingHeight(u) : 3.35 + 1.6 * Math.sin(Math.PI * back);
    const [x, y, z] = stagePoint(u, SWING.lane, up);
    f.put('hangingBridge', 'setBridge', [x, y, z], { yaw, roll: -0.075 * u });
    for (const s of [-1, 1]) {
      const top = stagePoint(u * 0.75 + s * 1.05, SWING.lane, up + 2.6);
      f.put('bridgeRope' + s, 'rope', top, { size: 2.4, roll: 0.06 * u });
    }
    if (going) f.light('bridgeRush', [x, y + 1.6, z], 520, 4, 0xffd9a0);
    for (const [id, model] of [['rig/swing', 'rope'], ['rig/deck', 'wheel'], ['rig/weight', 'rope']] as const) {
      if (crossing && id !== 'rig/swing') continue;
      const at = f.at(id, 0, 1.15),
        ready = f.active(id);
      f.put(id, model, at, { size: model === 'wheel' ? 1.1 : 0.85, yaw, roll: id === 'rig/deck' && f.recent(id, 5) ? 9 * f.age(id) : 0 });
      f.put(id + '-post', 'post', f.at(at, 0.22, -1.15, 0.16));
      if (ready) {
        f.put(id + '-rag', 'band', f.at(at, 0, 0.4), { yaw: 0.6 * f.t });
        f.light(id + '-lamp', f.at(at, 0, 0.75, 0.3), 60, 2.4, 0xffcf8a);
      }
    }
  }
  if (crossing && f.active('truck')) {
    f.put('playerBridge', 'setBridge', f.at('truck'), { yaw });
    // His own key light rides with him, so the timing can be read from the rope.
    f.light('playerKey', f.at('truck', 0, 3.6, 1), 2100, 5.5, 0xffe2b0);
    f.light('laneMiddle', stagePoint(0, SWING.lane, 0.6), 260, 2.4, 0xff5a34);
  }
  for (const n of [1, 2]) if (f.recent('bridge/hit' + n, 1.4)) f.put('bridgeHit' + n, 'dust', f.at('truck', 0, 1), { size: 1.3 });
  // The last act hangs on three ties. Each one that goes lets a third of the curtain sag.
  if (f.s.bossPhase === 'act/curtain') {
    const cut = [0, 1, 2].filter((n) => !f.active('tie/' + n)).length;
    f.put('hungCurtain', 'curtain', stage(0, 9.3 - 0.55 * cut, 3), { yaw, roll: cut === 1 ? 0.05 : cut === 2 ? -0.07 : 0 });
    for (const n of [0, 1, 2]) {
      if (!f.active('tie/' + n)) continue;
      const at = f.at('tie/' + n);
      f.put('tie' + n, 'pin', at, { size: 1.9, yaw });
      f.put('tieRag' + n, 'band', f.at(at, 0, 0.3), { yaw: 0.8 * f.t, size: 1.4 });
      f.put('tieRope' + n, 'rope', f.at(at, 0, 1.3), { size: 1.6 });
      f.light('tieLamp' + n, f.at(at, 0, 0.2, -0.6), 260, 3.4, 0xffd9a0);
    }
  }
  if (f.is('Read the last page', 'See the actors out')) {
    const curtain = f.age('curtain/fall');
    if (f.recent('house/empty', 7)) {
      const t = f.age('house/empty');
      f.put('seat', 'chair', f.at('house', -1.32), {
        yaw: yaw + Math.PI,
        pitch: 0.25 * Math.sin(t * 7) * Math.exp(-t * 0.61),
      });
    }
    f.put('drape', 'curtain', stage(0, 3.62 + 6 * (1 - (curtain < 0 ? 1 : clamp(curtain / 2))), 2.55), { yaw });
    f.put('last', 'table', stage(0, 0, -0.68), { yaw });
    f.put('page', 'lastPage', stage(0, 0.799, -0.68), { yaw: yaw + Math.PI });
    f.light('pageLight', stage(0, 1.68, 0), 132, 3);
  }
};
