import { stairLights as stairs, floorLevels as floors } from '../../../../content/missions/12-quiet-floor/places.ts';
import { clamp, mix, type Score } from '../score.ts';
export const quietFloor: Score = (f) => {
  if (f.shown('alkek', 'monks') && !f.from('Get the monks out')) {
    const point = (x: number, y: number, z: number) => f.at([-407.49, 0, 43.915], x, y, z, 0.13859016089834197);
    for (const x of [-14, 11.5])
      for (const z of [21, 26, 32, 37]) {
        f.actor('scribe' + x + '-' + z, 'scribe', point(x - 0.55, 17.4, z + 0.88), 'work', 0.13859);
        f.put('nib' + x + '-' + z, 'quill', point(x - 0.43, 18.24, z + 0.24), {
          roll: f.has('alkek/hands-still') ? 0.52 : 0.45 + 0.18 * Math.sin(f.t * 5 + z),
        });
      }
    for (let i = 0; i < 4; i++)
      f.actor(
        'sleep' + i,
        'sleeper',
        point(-17.25, 17.58 + 0.009 * Math.sin(f.t * 1.53 + i), -21 - 3 * i),
        'wait',
        1.71,
      );
  }
  const lit = new Set<string>();
  const goal = f.s.objective?.target;
  for (const me of f.s.players) {
    // The weak spill from a hooded reading lamp follows the bearer, never
    // the objective. The fixed lamps below give the stairs a warmer edge.
    const p = me.position;
    f.light('readingLamp' + me.id, f.at(p, 0.22, 1.28, -0.75, me.yaw), 96, 7.5, 0xffd89d);
    f.light('bounce' + me.id, f.at(p, 0, 1.7, 1.15, me.yaw), 38, 4.8, 0xb4c9ee);

    if (goal && Math.abs(goal[1] - p[1]) > 2) {
      const up = goal[1] > p[1];
      // A staggered trail runs up each flight, including the return.
      for (const [i, [x, z, dir]] of stairs.entries()) {
        if (Math.hypot(x - p[0], z - p[2]) > 29) continue;
        const lower = floors.findLastIndex((h) => h < p[1] + (up ? 0.42 : -0.42));
        const k = Math.min(i === 0 ? 2 : 5, Math.max(i === 0 ? 0 : 1, lower));
        const y = floors[k],
          top = floors[k + 1];
        if (Math.min(Math.abs(y - p[1]), Math.abs(top - p[1])) > 3.2) continue;
        const flight = i + '-' + k;
        if (lit.has(flight)) continue;
        lit.add(flight);
        f.light('landing' + flight, [x + 1, y + 1.55, z], 172, 6, 0xffaf56);
        f.light('turn' + flight, [x + 1 + dir * 0.69, (y + top) / 2 + 1.42, z + dir * 5.25], 120, 5, 0xffcb82);
        f.light('top' + flight, [x + 2, top + 1.34, z - 0.3], 134, 6, 0xffaf56);
      }
    }
  }
  if (goal && !f.s.bossPhase && f.s.players.some((p) => Math.abs(goal[1] - p.position[1]) < 2))
    f.light('tableLight', f.at(goal, 0, 1.3), 116, 5, 0xffa54a);
  // The 'bell' area is the hand pull on the landing. The fixed crossbeam
  // over the stairwell and the shot pin on its rope are several metres away.
  const cut = f.has('alkek/clapper') || f.s.props?.some((p) => p.id === 'silence' && !p.active);
  if (f.shown('alkek', 'monks') && !f.is('complete')) {
    const strike = f.age('alkek/bell'),
      sway = strike < 0 || cut ? 0 : Math.exp(-strike * 0.32) * Math.sin(strike * 6);
    const roll = sway * 0.49;
    const pivot = f.at([-407.49, 0, 43.915], 14.6, 15.43, -26, 0.13859016089834197);
    const casting = f.at(pivot, 0.692 * Math.sin(roll), -0.692 * Math.cos(roll));
    f.put('bronze', 'bronze', casting, { size: 1.94, roll });
    if (!cut) {
      f.put('bellChain', 'chain', f.at(casting, 0, -0.16), { size: 0.73, roll: sway * 0.4 });
      f.light('clapperLight', f.at(casting, 0.71, -0.16, 0.51), 112 + 52 * Math.abs(sway), 3.6, 0xfcc978);
      f.light('bronzeRim', f.at(casting, -0.83, 0.46, -0.9), 137, 4.6, 0xb4dbff);
      f.light('bellGlow', f.at('bell', 0, 1.77), 44 + 77 * Math.abs(sway), 5, 0xffa050);
    }
  }
  if (f.is('Cut the bell rope', 'Save the last binder')) {
    f.light('stairRim', f.at('rope', -0.8, -2.54, 0.3), 165, 6, 0xcadfff);
    f.light('binderLight', f.at('language', 0.7, 1.41), 160, 5);
  }
  if (f.is('Find the other copy', 'Return by the backstair')) {
    const a = f.at('gallery7'),
      b = f.at('south7');
    for (let i = 0; i < 5; i++) {
      const page = mix(a, b, (i + 0.5) / 5);
      f.light('gallery' + i, f.at(page, 0, 2.1), 105, 9, 0xf5d5ac);
    }
    f.lamp('copyLight', f.at('south7', 0.37, 0.22), true, 52);
  }
  if (f.is('Take him across', 'Reach the treatment table', 'Get the monks out')) {
    for (const [i, at] of ['language', 'commons', 'southDoor', 'data'].entries()) {
      f.lamp('rescueLamp' + i, f.at(at, 0.66, 0.08), true, 106);
      if (i < 2) f.put('burnt' + i, 'ledger', f.at(at, 1.04, 0.09));
    }
  }
  if (f.active('cart')) {
    const cart = f.at('cart');
    const north = f.at('railNorth'),
      south = f.at('railSouth');
    const fraction = (cart[2] - north[2]) / (south[2] - north[2]);
    const pass = mix(north, south, 0.11),
      catchAt = mix(north, south, 0.64);
    const handoff = clamp(f.age('cart/pass') / 1.12);
    f.actor('firstBinder', 'scribe', f.at(pass, -1.28), handoff === 1 ? 'wave' : 'read', -1.56);
    f.put('redBook', 'ledger', mix(f.at(pass, -1, 0.98), f.at(cart, -0.28, 1.06), handoff), { yaw: 0.55 * handoff });
    const padded = f.has('cart/blankets');
    f.actor('padding', 'scribe', f.at(catchAt, 1.29), padded ? 'work' : fraction > 0.52 ? 'wave' : 'hide', 1.56);
    f.put(
      'felt',
      'sheet',
      mix(f.at(catchAt, 1.11, 0.82), f.at(catchAt, 0, 0.03), clamp(f.age('cart/blankets') * 1.7)),
      { pitch: 1.56, size: 0.71 },
    );
    if (f.recent('cart/tilt', 6) && !f.has('stacks/domino')) {
      for (let i = 0; i < 5; i++) {
        const t = clamp(f.age('cart/tilt') * 0.78 - i * 0.31);
        f.put('warning' + i, 'ledger', f.at('page', -1.1 + i * 0.32, 1.72 - t * 1.65, -2.75), {
          roll: t * 3.14,
          yaw: i * 0.18,
        });
      }
    }
    if (f.recent('stacks/domino', 14)) {
      for (let i = 0; i < 14; i++) {
        const t = clamp((f.age('stacks/domino') - i * 0.1) * 0.95);
        f.put('loose' + i, 'paper', f.at('page', Math.sin(i) * t * 2, 1.58 * (1 - t * t) + 0.03, -4 + i * 0.42), {
          pitch: 1.57 + t * 6.28,
          yaw: t * i,
        });
      }
    }
    if (fraction > 0.83) f.actor('receiver', 'scribe', f.at(south, 0.85), 'wave', 0.25);
    f.lamp('cartLamp', f.at(cart, 0.32, 1.02), true, 100);
    for (let i = 0; i < 3; i++) f.put('volume' + i, 'ledger', f.at(cart, -0.25, 0.82 + 0.071 * i), { yaw: 0.17 * i });
  }
  if (f.active('cart'))
    f.put('trolley', 'trolley', 'cart', { roll: f.recent('cart/squeal', 1) ? 0.041 * Math.sin(36 * f.t) : 0 });
  if (f.active('wax')) f.put('wax', 'parcel', f.at('lab', 0.39), { size: 0.43 });
  if (f.shown('alkek', 'monks') && f.active('silence') && !cut) {
    f.put('pin', 'pin', f.at('silence', 0, 0.16), { size: 0.63, roll: 1.51 });
    f.put('pullLine', 'bellLead', 'bell');
    f.light('pullGlow', f.at('silence', 0, 0.6), 66, 2.7);
    const roll = f.recent('alkek/bell', 6) ? 0.22 * Math.sin(f.t * 5) : 0;
    f.put('rope', 'rope', f.at('bell', 1.96 * Math.sin(roll), 2.43 - 1.96 * Math.cos(roll)), { roll });
  }
  if (f.is('Get the monks out')) f.lamp('embers', f.at('southDoor', 0.63), true, 19);
  if (f.is('Open the staff passage')) f.put('key', 'latch', f.at('staff', 0, 0.97));
  if (f.is('Free the caster')) f.put('lever', 'lever', 'east');
  if (f.is('Find the other copy')) f.put('copy', 'ledger', 'south7');
  const phase = f.s.bossPhase;
  if (phase === 'alkek/pen' || f.recent('alkek/false', 1.5)) {
    const mark = f.recent('alkek/false', 1.5) ? 'east' : 'oak';
    f.put('pen', 'quill', f.at(mark, Math.sin(f.t * 5) * 0.039, 0.81), { roll: 0.42 + 0.1 * Math.cos(f.t * 6) });
  }
  if (phase) {
    const source = phase === 'alkek/pen' ? 'oak' : phase === 'alkek/chain' ? 'bridge' : 'carrel';
    const pulse = f.recent(phase, 0.57) ? 1 - f.age(phase) * 1.75 : 0;
    f.light('telltale', f.at(source, 0, 1.2), 32 + 220 * pulse, 5, 0xffbe6d);
  }
  if (phase === 'alkek/chain') f.put('chain', 'chain', f.at('bridge', 0, 2.21), { roll: 0.16 * Math.sin(f.t * 4) });
  if (f.is('Turn the page', 'complete')) {
    f.put('desk', 'crate', 'page', { size: 1.55 });
    const spot = f.at('page', 0, 0.79);
    f.put('folio', 'ledger', spot, { size: 1.4 });
    const turn = f.age('alkek/roll-of-missing');
    f.put('reverse', 'cover', f.at(spot, 0, 0.077), {
      size: 1.4,
      roll: f.is('complete') ? (turn < 0 ? 1 : clamp(turn * 1.4)) * 3.13 : 0,
    });
    f.lamp('light', f.at(spot, -0.35, 0, -0.19), true, 5);
  }
};
