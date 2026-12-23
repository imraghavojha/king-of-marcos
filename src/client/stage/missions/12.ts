import { clamp, type Score } from '../score.ts';
export const quietFloor: Score = (f) => {
  if (f.active('cart'))
    f.put('trolley', 'trolley', 'cart', { roll: f.recent('cart/squeal', 1) ? 0.041 * Math.sin(36 * f.t) : 0 });
  if (f.active('wax')) f.put('wax', 'parcel', f.at('lab', 0.39), { size: 0.43 });
  if (f.active('silence') && !f.has('alkek/clapper')) {
    f.put('pin', 'pin', f.at('silence', 0, 0.16), { size: 0.63, roll: 1.51 });
    f.put('rope', 'rope', f.at('bell', 0, 0.47), { roll: f.recent('alkek/bell', 6) ? 0.28 * Math.sin(f.t * 5) : 0 });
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
  if (phase === 'alkek/chain') f.put('chain', 'chain', f.at('bridge', 0, 2.21), { roll: 0.16 * Math.sin(f.t * 4) });
  if (f.is('Turn the page', 'complete')) {
    f.put('desk', 'crate', 'page');
    const spot = f.at('page', 0, 0.501);
    f.put('folio', 'ledger', spot);
    const turn = f.age('alkek/roll-of-missing');
    f.put('reverse', 'cover', f.at(spot, 0, 0.054), {
      roll: f.is('complete') ? (turn < 0 ? 1 : clamp(turn * 1.4)) * 3.13 : 0,
    });
    f.lamp('light', f.at(spot, -0.35, 0, -0.19), true, 5);
  }
};
