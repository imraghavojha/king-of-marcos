import { UNITS } from '../../../shared/constants.ts';
import { clamp, mix, face, type Score } from '../score.ts';
const yaw = -2.3466918522558746;
export const dineIn: Score = (f) => {
  const supper = f.is('Stay for supper'),
    truce = !f.from('Get past the guards');
  if (f.shown('strip-tapo', 'camp') && f.is('Follow the soup cart', 'Walk with the escort', 'Pass under the neon')) {
    // Leave a walking lane through both stops. The cook never parks in
    // the player's use cylinder or pushes the cart into the cobbler.
    const a = f.at(f.is('Follow the soup cart') ? f.m.start : 'cook', 0, 0, 3.2),
      b = f.at(f.is('Follow the soup cart') ? 'cook' : 'cobbler', 0, 0, 3.2);
    const cart = mix(a, b, clamp(f.is('Pass under the neon') ? 1 : (f.elapsed + 4) / 36)),
      turn = face(a, b);
    f.put('cart', 'cart', cart, { yaw: turn });
    f.actor('soup', 'cook', f.at(cart, 0, 0, 1.05, turn), f.has('camp/bowls') ? 'work' : 'walk', turn);
    f.put('pot', 'bucket', f.at(cart, 0, 1.46, 0, turn), { size: 1.67 });
    if (f.is('Walk with the escort'))
      f.route('escort', 'roommate', f.at('cook', 0, 0, -2), f.at('cobbler', 0, 0, -2), clamp(f.elapsed / 40), 'walk');
    f.light('mess', f.at(cart, 0, 2.2), 286, 7);
    f.actor('tailor', 'owner', f.at('cobbler', 0, 0, 1.44), f.has('camp/awl') ? 'wave' : 'work');
    f.put('bench', 'table', f.at('sole', 0, 0, 0.83));
    f.put('tray', 'tray', f.at('sole', 0, 0.799, 0.83));
    f.put('shoe', 'boot', f.at('sole', -0.089, 0.833, 0.83), { yaw: f.has('camp/stitch') ? 0.77 : 0.12 });
    if (f.has('camp/pour'))
      f.put('water', 'bucket', f.at('sole', 0.41, 0.814, 0.83), { roll: f.recent('camp/pour', 3) ? 1.16 : 0 });
    if (f.has('camp/bowls'))
      for (let i = 0; i < 3; i++)
        f.put('bowl' + i, 'bucket', f.at(cart, -0.47 + i * 0.28, 1.39, 0.31, turn), { size: 0.55 });
    f.light('stove', f.at('cobbler', 0, 1.71), 210, 6);
  }

  const serving = f.is('Pass it down the line', 'Save one for the cook');
  const returning = f.is('Walk past the spears', 'Give back his share', 'Head home');
  if (serving || returning) {
    // The queue, the tray and the last man repeat in reverse after the
    // boss. The paper parcel replaces the empty cup on the return trip.
    const back = f.is('Save one for the cook', 'Head home');
    const first = f.at('truck', 0.76, 0, 1.6);
    const end = f.at('stores', 0.46, 0, 1.3);
    const angle = face(first, end);
    const t = clamp(f.elapsed / 23);
    const part = f.is('Pass it down the line') ? t : f.is('Give back his share') ? 1 - t : back ? 1 : 0;
    for (let i = 0; i < 6; i++) {
      const u = (i + 0.5) / 6;
      const loc = mix(first, end, u);
      const post = f.at(loc, 0.69, 0, 0.54, angle);
      f.put('pole' + i, 'post', post, { ground: true });
      f.lamp('lineLight' + i, f.at(post, 0, 1.24), true, 88);
      f.light('queue' + i, f.at(loc, -0.48, 2.4, 0, angle), 180, 6.6, 0xffc596);
      f.actor(
        'waiting' + i,
        i === 0 ? 'cook' : i % 2 ? 'owner' : 'student',
        loc,
        Math.abs(part - u) < 0.12 ? 'work' : u < part ? 'eat' : 'wait',
        angle + 1.57,
        { ground: true },
      );
      if (u < part) f.put('portion' + i, 'meal', f.at(loc, 0, 1.08, -0.35, angle + 1.57), { size: 0.7 });
    }
    const tray = mix(first, end, part);
    const p = f.at(tray, 0, 1.1, -0.55, angle + 1.57);
    const onDuty = f.is('Pass it down the line', 'Give back his share') && t < 1;
    const bearer = f.at(p, 0, -1.1, 0.45, returning ? angle + Math.PI : angle);
    f.actor('server', 'mechanic', bearer, onDuty ? 'carry' : 'wait', returning ? angle + Math.PI : angle, {
      ground: true,
    });
    f.put('movingTray', 'tray', p, { yaw: angle });
    f.put('ration', returning ? 'parcel' : 'cup', f.at(p, 0, 0.06), { size: 0.82 });
    f.light('hands', f.at(p, 0, 0.76), 145, 4, 0xffbf76);
    if (returning) {
      const place = f.at('flood', -1.5, 0, -1.65);
      f.actor('share', 'cook', place, 'wave', face(place, first));
      f.light('empty', f.at(place, 0, 1.8), 125, 6);
      const last = f.at('truck', 0.64, 0, -1.95);
      f.actor('recipient', 'student', last, f.is('Head home') ? 'eat' : 'work', face(last, f.at('truck')), {
        ground: true,
      });
      f.put('supperTray', 'table', f.at(last, 0, 0, 0.94), { ground: true });
      f.put('returned', 'parcel', f.at(last, 0, 0.81, 0.94));
      f.light('shareLamp', f.at(last, 0.32, 1.9, 1.12), 210, 5);
      f.lamp('homeLight', f.at('cook', 0.5, 1.25), true, 154);
    }
  }
  const spot = (x: number, y: number, z: number) => f.at('throne', x + 0.2, y + 0.8, z + 1.98, yaw);
  // The booth is behind the canopy and the cook's shadow. Keep these practical pools
  // short of the next room so the district's power switch still reads.
  if (!f.has('sign/blackout')) f.light('counter', f.at('counter', 0, 2.24), 137, 5.4, 0xfedcb7);
  f.light('grill', f.at('prep', 0, 2.1), 118, 4.7, 0xc3d7fd);
  const wrap = f.age('meal/wrap'),
    fold = clamp(wrap / 2.9);
  if (truce) {
    const time = f.elapsed,
      writing = supper && time >= 5 && time < 12;
    const turn = writing ? -0.21 : wrap >= 0 && wrap < 4 ? 0.35 : supper && time > 12 ? -0.28 : 0.05;
    f.actor(
      'quartermaster',
      'quartermaster',
      spot(-0.17, -0.69, -1.49),
      writing ? 'write' : supper && time >= 24 && time < 32 ? 'wrap' : !f.active('bread') && supper ? 'eat' : 'sit',
      yaw + Math.PI + turn,
    );

    f.light('supper', spot(-0.19, 0.94, -0.86), 248, 4, 0xffc786);
    const pause = supper && time >= 12 && time < 18;
    // Light the face from the candle side, leaving the held question still.
    f.light('candles', spot(0.55, 0.68, -0.94), pause ? 29 : 26 + 2 * Math.sin(f.t * 5.82), 1.85, 0xffaf64);
    f.light('windowEdge', spot(-0.63, 0.92, -1.84), 38, 2.6, 0xbe97ff);
    const center = spot(-0.03, 0.036, -0.86);
    f.put('ledger', 'ledger', center, { yaw });
    f.put('leaf', 'cover', f.at(center, 0, 0.057), { yaw, roll: supper ? clamp(time / 1.27) * 3.13 : 0 });
    f.put('tally', 'quill', spot(0.13 + (writing ? 0.055 * Math.sin(f.t * 5) : 0), 0.095, -0.86), {
      yaw,
      roll: writing ? 0.15 * Math.sin(7 * f.t) : 1.3,
    });
    f.put('knife', 'knife', spot(0.27, 0.031, -0.52), { yaw: yaw + 0.87 });
    if (f.recent('guards/eat', 1.4))
      f.put('share', 'meal', spot(-0.49 + 0.72 * clamp(f.age('guards/eat')), 0.06, -0.51), { yaw, size: 0.69 });
    if (!supper || (f.active('bread') && wrap < 0)) f.put('loaf', 'meal', spot(-0.61, 0.029, -0.84), { yaw });
    if (wrap >= 0)
      f.put('wrapped', 'parcel', spot(-0.59, 0.042, -0.85 + 0.29 * fold), {
        yaw,
        size: 0.5 + 0.5 * fold,
        roll: (1 - fold) * 0.67,
      });
  } else if (!f.is('complete')) f.put('toGo', 'parcel', f.at('pass', 0.32, 0.002, 0.22, yaw), { yaw });
  const breakAge = Math.max(f.age('guard/bolt'), f.age('truce/broken'));
  if (breakAge >= 0 && breakAge < 2.1) {
    f.route('withdraw', 'quartermaster', 'throne', 'pass', clamp(breakAge / 2.1), 'run');
    f.light('boltGlint', f.at('pass', 0, 1.8), 460 * (1 - clamp(breakAge / 2.1)), 4, 0xff7937);
  }
  if (f.is('Cross the dining room', 'Get past the guards') && f.has('booths/tip'))
    f.put('tipped', 'table', spot(1.32, -0.14, 0.63), { yaw, roll: 1.49 * clamp(f.age('booths/tip') * 2) });
  if (f.is('Get through the kitchen')) f.put('grate', 'shutter', f.at('pass', 0, 1.93), { yaw });
  if (f.is('Free the cook'))
    f.put('cooler', 'door', f.at('ice', -0.51, -0.8, 0, yaw), {
      yaw: yaw + (f.active('breakerPin') ? 0.075 * Math.sin(f.t * 13) : 1.43),
    });
  if (f.is('Climb out through prep', 'Get on the roof')) {
    f.light('hatchSpill', f.at('hatch', 0, 2.86), 360, 5, 0xa4ddff);
    f.actor('hatchGuide', 'cook', f.at('hatchTurn', 0.94, 0, 0, yaw), 'wave', yaw + Math.PI);
  }
  if (f.is('Free the cook')) f.light('frost', f.at('ice', 0, 1.2), 210, 3, 0x90ccff);
  if (f.is('Cover the loading door', 'Kill the drive-through lights', 'Drop into the lane')) {
    f.light('ventBounce', f.at('vent', 1, 1.24, 0, yaw), 165, 6, 0xa999e8);
    f.light('rim', f.at('edge', 0.68, 1.75, 0, yaw), 203, 6, 0xffddaf);
  }
  if (f.is('Cover the loading door', 'Kill the drive-through lights') && !f.has('sign/blackout')) {
    f.lamp('hatchLamp', f.at('roofTurn', 0.32, 0.04, 0, yaw), true, 165);
    f.light('loadingLight', f.at('back', 0, 2.85), 675, 7, 0xffc888);
  }
  if (f.is('Drop into the lane')) f.light('windowSpill', f.at('window', 0, 0.95), 410, 6, 0xba7bff);
  if (f.is('Take the side door')) f.actor('cobbler', 'owner', 'side', 'wave', yaw);
  if (f.has('sign/blackout'))
    f.light('arc', f.at('sign', 0, -0.54), f.recent('sign/blackout', 0.37) ? 1850 : 0, 6, 0xd097fa);
  if (f.active('breakerPin'))
    f.put('cold', 'pin', 'breakerPin', { yaw, roll: f.has('cooler/bang') ? 0.12 * Math.sin(f.t * 8) : 0 });
  if (f.active('bell')) {
    f.put('sign', 'bell', 'bell', { yaw, roll: 0.13 * Math.sin(f.t), size: 1.63 });
    f.light('search', f.at('sign', 0, -1), 1800, 11, 0xc79af2);
  }
  if (f.is('Intercept the supply cart', 'Turn the queue around')) {
    const tip = f.has('lane/spill') || f.has('lane/crash');
    if (tip)
      for (let i = 0; i < 4; i++)
        f.put('spill' + i, 'parcel', f.at('speaker', 1 + 0.58 * i, 0.03, 0.47 * Math.cos(i), yaw), { yaw: i });
    const tipAge = f.age('lane/spill');
    const at = mix(f.at('alley'), f.at('speaker', -1.92, 0, 0, yaw), clamp(f.elapsed / 23));
    if (f.is('Turn the queue around'))
      at.splice(0, 3, ...mix(f.at('speaker', -1.92, 0, 0, yaw), f.at('exit', -1.92, 0, 0, yaw), clamp(f.elapsed / 24)));
    f.put('supply', 'cart', at, { yaw, roll: tip ? 1.3 * clamp(tipAge * 2) : 0 });
    // After the sign goes out the lane is black. Let the lantern spill
    // out with the load, beside the fallen parcels.
    f.lamp('cartLamp', f.at(at, tip ? 1.23 : 0.48, tip ? 0.31 : 1.45, 0.42, yaw), true, tip ? 108 : 190);
    f.light('laneSpill', f.at('speaker', 0.3, 2.3, 0.7, yaw), 150, 6, 0x9981eb);
  }
  // A warm pool of light on the floor describes the fall. The release
  // brightens in the same frame in which the host accepts the trap.
  const casesLive = f.s.bossPhase === 'cases',
    rackLive = f.s.bossPhase === 'rack';
  const winding = f.active('rack/swing');
  let caught = false;
  if (casesLive || (rackLive && !winding)) {
    const mark = casesLive ? 'spill' : 'beneath';
    const { center, radius } = f.m.areas[mark],
      a = f.s.soldiers;
    for (let i = 0; i < a.count; i++) {
      if (UNITS[a.unit[i]] === 'boss' && Math.hypot(a.x[i] - center[0], a.z[i] - center[2]) <= radius) caught = true;
    }
    f.light('fall', f.at(center, 0, 1.55), caught ? 445 : 94, radius + 0.65, 0xffae47);
    if (caught) f.put('tension', 'led', f.at(casesLive ? 'band' : 'chain', 0, 0.15), { size: 2.1 });
  }
  // Match the solid cart from the first approach. The porters throw
  // the load as the straps give way, leaving the route to the hoist open.
  const spilled = f.has('cases/spill') || rackLive || f.from('Pack the food');
  const tip = spilled ? (f.has('cases/spill') ? clamp(f.age('cases/spill') / 0.76) : 1) : 0;
  const cart = f.at('barricade', -0.76 * tip, 0.26 * tip, 0, yaw);
  f.put('baggage', 'cart', cart, { yaw, roll: -tip * 1.49 });
  for (let i = 0; i < 3; i++) {
    const load = f.at(cart, -tip * (0.8 + i * 0.5), (1 - tip) * (1.34 + i * 0.47), tip * (i - 1) * 0.72, yaw);
    f.put('baggage' + i, 'crate', load, { yaw: yaw + tip * i, roll: tip * Math.PI });
  }
  if (f.active('cutBand') || casesLive) {
    f.actor('point', 'cook', f.at('counter', 0.8, 0, 0.4, yaw), 'wave', face(f.at('counter'), f.at('stack')));
    const rattle = f.recent('cases/rattle', 1) ? 0.08 * Math.sin(31 * f.t) : 0;
    f.put('strap', 'band', 'cutBand', { yaw, roll: rattle });
    f.put('buckle', 'latch', 'unbuckle', { yaw: yaw + 1.57 });
    f.light('cases', f.at('stack', 0.62, 0.4, 0.77, yaw), caught ? 560 : 104, 3);
  }
  if (winding) {
    const p = f.at('hoist');
    f.put('handle', 'lever', p, { yaw, roll: 0.2 * Math.sin(f.t * 6) });
    f.light('winch', f.at(p, 0.45, 0.33, 0, yaw), 220, 3, 0xbfe6ff);
    f.actor('hoistCook', 'cook', f.at('hinge', 0, 0, -0.93, yaw), 'pull', yaw);
  }
  if ((rackLive && !winding) || f.active('pullChain')) {
    const age = f.age('rack/swing');
    f.put('chain', 'chain', f.at('pullChain', 0, 2.05), {
      yaw,
      roll: 0.16 * Math.sin(age * 3.25) * (f.recent('rack/creak', 1) ? 1.7 : 1),
    });
    f.put('catch', 'latch', 'shootLatch', { yaw, size: 1.35 });
    f.light('pull', f.at('chain', 0, 0.72, 0.53, yaw), caught ? 510 : 130, 4);
    f.light('latch', f.at('latch', 0, 0.28, 0.44, yaw), caught ? 380 : 63, 2);
    if (age >= 0 && age < 3.7) f.actor('show', 'cook', f.at('chain', 0, -1.1, 0.91, yaw), 'pull', yaw);
  }
  if (f.has('cases/spill') || f.s.bossPhase === 'rack' || f.from('Pack the food')) {
    const u = f.has('cases/spill') ? clamp(f.age('cases/spill') * 1.32) : 1;
    for (let i = 0; i < 3; i++)
      f.put('flour' + i, 'crate', f.at('stack', i * 0.55 * u, -1.5 * u, 0.61 * u * (1 + (i % 2)), yaw), {
        yaw: yaw + i * 0.54,
        roll: (i - 1) * u * 0.25,
      });
  }
};
