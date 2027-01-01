import assert from 'node:assert/strict';
import type { Game } from '../../src/sim/index.ts';

/** Whatever the key gives goes to him who pressed it (`give()` in src/sim/players.ts): until 31 December a bag fell out of nothing beside the thing instead. While `press` goes on
 *  everybody is hurt and has no cartridges left. Says what was handed over, by what it is, and how many bags and boxes have come to lie anywhere meanwhile, which is none. */
export function handed(g: Game, press: () => void) {
  const tick = g.tick, lay = new Set(g.s.pickups), got = { heal: [] as number[], ammo: [] as number[] };
  g.tick = () => {
    for (const [i, p] of g.s.players.entries()) { p.health = 40; p.reserve = 0; g.s.kit[i].spare = g.s.kit[i].spare.map(() => 0); delete p.pack; }
    const r = tick.call(g);
    for (const e of r.events) if (e.type === 'supply' && (e.reward === 'heal' || e.reward === 'ammo')) {
      got[e.reward].push(e.amount);
      if (e.reward === 'heal') assert.equal(g.s.players[g.playerIndex(e.player)].health, 100, 'it makes him well');
    }
    return r;
  };
  try { press(); } finally { g.tick = tick; }
  return { ...got, lies: g.s.pickups.filter((q) => !lay.has(q) && !q.loose && (q.reward === 'heal' || q.reward === 'ammo')).length };
}
