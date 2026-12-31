import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { leaks, off, stew } from './places.ts';
import { credit } from './table.ts';
import { lines } from './lines.ts';

// Hands that carry nothing, in the kitchen. There are three bowls out at most, so the third of them gets the ladle and the
// fourth the bucket. Each holds one person for a few seconds, comes again a little later, and the bowls go past all the time. With
// one or two there is enough to carry, and nobody is asked. Nothing waits for it: a pot that has burnt is a sentence at the table.
// Memory: pot/heat 0 to 1, pot/burnt how often, leak/<0 or 1>/turn where it drips, leak/dry how many have been caught.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
export const choreProps: Prop[] = [
  { id: 'stir', says: 'Stir the pot', via: 'use', at: off(stew.pot, 0, 0, 0.9), radius: 2, hold: { open: [], shut: [], lasts: 1, wedge: 999 }, actions: [] },
  ...(['catch', 'catch2'] as const).map((id, w): Prop => ({ id, says: 'Catch the drips', via: 'use', at: leaks[w * 2], radius: 1.4, hold: { open: [], shut: [], lasts: 0.5, wedge: 999 }, actions: [] })),
];
export const idle: Action[] = choreProps.map(({ id }) => ({ setProp: id, active: false }));
/** Seconds until it boils over with nobody at it, until it is calm again, and until a leak is caught. */
export const BOILS = 20, CALMS = 9, CAUGHT = 5;
const DRY = 3, RISES = 0.4;
/** Once is a warning. */
export const burnt = (c: C) => (c.counters['pot/burnt'] ?? 0) > 1;

function pot(c: C) {
  const { counters: n } = c;
  if (n['stew/spilt'] !== undefined || c.counters['life/stew/off'] !== undefined) { if (c.prop('stir')?.active) c.act({ setProp: 'stir', active: false }); return; }
  if (mark(c, 'pot/at')) { c.act({ setProp: 'taste', active: false }); n['pot/heat'] = RISES - 0.05; c.act(lines.stir); c.act(cue('pot/ladle')); }
  const stirs = !!n['hold/stir'], was = n['pot/heat'] ?? 0, now = Math.max(0, was + (stirs ? -1 / CALMS : 1 / BOILS) / 30);
  n['pot/heat'] = now;
  if (stirs) n['pot/stirred'] = (n['pot/stirred'] ?? 0) + 1;
  // It is calm for a while, and then it rises again.
  if (was < RISES && now >= RISES) c.act(cue('pot/rises'));
  const wants = c.prop('stir')?.active ? now > 0 : now >= RISES;
  if (!!c.prop('stir')?.active !== wants) { c.act({ setProp: 'stir', active: wants }); if (!wants) n['hold/stir'] = 0; }
  if (now >= 1) {
    n['pot/heat'] = 0.2;
    n['pot/burnt'] = (n['pot/burnt'] ?? 0) + 1;
    c.act(cue('pot/over'));
    if (n['pot/burnt'] < 3) c.act(n['pot/burnt'] === 1 ? lines.burns : lines.burns2);
  }
  if ((n['pot/stirred'] ?? 0) > 8 * 30 && !n['pot/burnt'] && mark(c, 'pot/good')) { c.act(lines.stirred); credit(c); }
}
/** Two places at a time, each with a corner of the hall to itself. */
const DRIPS = ['catch', 'catch2'] as const;
function leak(c: C, w: number) {
  const { counters: n } = c, id = DRIPS[w], key = 'leak/' + w, drop = host(c).s.props.find((p) => p.id === id)!, at = n[key + '/turn'] ?? 0, k = w * 2 + (at % 2);
  if (mark(c, key + '/at')) n[key + '/moved'] = c.tick;
  // The first one, or the next one, a moment after they have pulled again.
  if (!drop.active) {
    if (since(c, key + '/moved') < 3) return;
    drop.position = [...leaks[k]];
    n['hold/' + id] = n[`hold/${id}/sum`] = n[key + '/held'] = 0;
    c.act({ setProp: id, active: true });
    c.act(cue('leak/at/' + k));
    if (mark(c, 'said/leak')) c.act(lines.leak); else if (n['leak/dry'] && mark(c, 'said/leak2')) c.act(lines.leak2);
    return;
  }
  if (n['hold/' + id]) n[key + '/held'] = (n[key + '/held'] ?? 0) + 1;
  if ((n[key + '/held'] ?? 0) < CAUGHT * 30) return;
  n[key + '/turn'] = at + 1;
  n[key + '/moved'] = c.tick;
  n['leak/dry'] = (n['leak/dry'] ?? 0) + 1;
  c.act({ setProp: id, active: false });
  c.act(cue('leak/dry/' + k));
  if (n['leak/dry'] === DRY && mark(c, 'leak/good')) { c.act(lines.leakDone); credit(c); }
}
/** Every tick in the kitchen, as soon as the bowls are out. */
export function chores(c: C) {
  if (c.players.length > 2 && since(c, 'chores/at') > 4) pot(c);
  if (c.players.length > 3) { if (since(c, 'chores/at') > 6) leak(c, 0); if (since(c, 'chores/at') > 11) leak(c, 1); }
}
