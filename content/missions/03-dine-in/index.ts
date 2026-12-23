import type { Mission, MissionContext } from '../../../src/sim/mission.ts';
import { areas, start, yaw, storefront, serviceDoor } from './places.ts';
import { lines } from './lines.ts';

function truce(ctx: MissionContext) {
  if (ctx.noise > 0 || ctx.kills || ctx.inside('pass') || ctx.inside('steward') || ctx.inside('kitchen') || ctx.players.some(p => p.health && p.aiming))
    ctx.act({ goto: 'Get past the guards' });
}

export default {
  id: '03-dine-in', day: 1, contingent: 'redBoar', start, yaw, areas,
  setup: [{ weather: 'rain', hour: 21.4 }, storefront, { signal: 'truce/lower' },
    { spawn: { at: 'steward', unit: 'porter', fixed: true, passive: true } },
    { spawn: { at: 'ice', unit: 'looter', fixed: true, passive: true } }, { setProp: 'bread', active: false }],
  props: [
    { id: 'bread', via: 'use', at: 'table', radius: 2.3,
      actions: [{ signal: 'guards/eat' }, { reward: 'heal', at: 'table' }] },
    // Either a bullet through the retaining band or a hand on its buckle.
    { id: 'cutBand', at: 'stack', via: 'shot', radius: 0.65, phase: 'cases', actions: [{ advanceBoss: true }] },
    { id: 'unbuckle', at: 'band', via: 'use', radius: 2.1, phase: 'cases', actions: [{ advanceBoss: true }] },
    { id: 'pullChain', at: 'chain', via: 'use', radius: 2.5, phase: 'rack', bossIn: 'kitchen',
      actions: [{ advanceBoss: true }] },
    { id: 'shootLatch', at: 'latch', via: 'shot', radius: 0.62, phase: 'rack', bossIn: 'kitchen',
      actions: [{ advanceBoss: true }] },
  ],
  objectives: [
    { id: 'Walk in', kind: 'reach', area: 'booth', update: truce,
      triggers: [{ enter: 'awning', actions: [lines.peace, { signal: 'guard/open' }] }] },
    { id: 'Stay for supper', kind: 'survive', area: 'table', seconds: 48, update(ctx) {
      truce(ctx);
      if ((ctx.elapsed > 3 && ctx.inside('awning')) || ctx.inside('window')) ctx.act({ goto: 'Get past the guards' });
    },
    start: [lines.seat, { setProp: 'bread', active: true }, { signal: 'ledger/open' }],
    triggers: [
      { after: 6, actions: [{ signal: 'ledger/tally' }] },
      { after: 13, actions: [lines.count] }, { after: 18, actions: [lines.answer] },
      { after: 25, actions: [{ signal: 'meal/wrap' }] },
      { after: 34, actions: [lines.terms] }, { after: 41, actions: [lines.no] },
    ],
    finish: [{ signal: 'guard/bolt' }], next: 'Cross the dining room' },
    { id: 'Get past the guards', kind: 'reach', area: 'booth',
      start: [lines.early, { alert: true }, { signal: 'truce/broken' }, { setProp: 'bread', active: false },
        { spawn: { at: 'awning', unit: 'manAtArms', count: 2 } },
        { spawn: { at: 'strip', unit: 'looter', count: 2 } }],
      triggers: [{ enter: 'window', actions: [{ goto: 'Cross the dining room' }] }] },
    { id: 'Cross the dining room', kind: 'reach', area: 'counter',
      start: [{ setProp: 'bread', active: false }, { signal: 'truce/over' },
        { alert: true }, { reward: 'doubleBarrel', at: 'booth' }],
      update(ctx) {
        if (ctx.elapsed <= 1 / 30 && !ctx.used('bread')) ctx.act({ spawn: { at: 'back', unit: 'looter', count: 2 } });
      } },
    { id: 'Get through the kitchen', kind: 'reach', area: 'back',
      start: [serviceDoor, { reward: 'heal', at: 'ice' }, { spawn: { at: 'alley', unit: 'manAtArms', count: 3 } },
        { spawn: { at: 'window', unit: 'looter' } }] },
    { id: 'Bury him under supplies', kind: 'boss', area: 'stack', checkpoint: true,
      start: [lines.order, { spawn: { at: 'booth', unit: 'boss', boss: 'quartermaster', contingent: 'household' } }],
      phases: [
        { id: 'cases', blocked: [{ signal: 'cases/rattle' }], finish: [{ signal: 'cases/spill' }] },
        { id: 'rack', enter: [lines.rack, { signal: 'rack/swing' }], blocked: [{ signal: 'rack/creak' }],
          finish: [{ signal: 'rack/fall' }] },
      ],
      finish: [{ reward: 'heal', at: 'pass' }] },
    { id: 'Pack the food', kind: 'interact', area: 'pass',
      finish: [{ signal: 'meal/load' }] },
  ],
} satisfies Mission;
