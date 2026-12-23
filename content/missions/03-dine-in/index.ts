import type { Mission, MissionContext, Objective } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, start, campYaw, ladders, cases, rack, coldLine, serviceBreach } from './places.ts';
import { lines } from './lines.ts';

function truce(ctx: MissionContext) {
  if (
    ctx.melee() ||
    ctx.noise ||
    ctx.kills ||
    ctx.inside('pass') ||
    ctx.inside('steward') ||
    ctx.inside('kitchen') ||
    ctx.players.some((p) => p.health && p.aiming)
  )
    ctx.act({ goto: 'Get past the guards' });
}
const camp: Objective[] = [
  passage(
    'Follow the soup cart',
    'cook',
    40,
    'Walk with the escort',
    [cue('camp/cart'), cue('camp/cook')],
    [after(12, cue('camp/bowls')), after(29, cue('camp/inspection'), { group: 'guard', pose: 'guard' })],
    { update: truce },
  ),
  passage(
    'Walk with the escort',
    'cobbler',
    49,
    'Pass under the neon',
    [cue('camp/tray'), enable('sole')],
    [after(16, cue('camp/pour')), after(31, lines.sole), { used: 'sole', actions: [lines.gift, cue('camp/awl')] }],
    { update: truce },
  ),
  passage(
    'Pass under the neon',
    'neon',
    36,
    'Walk in',
    [enable('sole', false), cue('camp/neon')],
    [after(8, cue('camp/shadow'), { group: 'mess', pose: 'spectate' }), after(25, cue('camp/salute'))],
    { update: truce },
  ),
];
export default {
  id: '03-dine-in',
  day: 1,
  contingent: 'redBoar',
  start,
  yaw: campYaw,
  areas,
  ladders,
  setup: [
    { weather: 'rain', hour: 21.4 },
    cue('truce/lower'),
    { spawn: { at: 'kettle', unit: 'levy', pose: 'eat', group: 'mess', count: 21, fixed: true } },
    { spawn: { at: 'brazier', unit: 'engineer', pose: 'work', group: 'mess', count: 5, fixed: true } },
    { spawn: { at: 'awl', unit: 'levy', pose: 'work', group: 'tailor', fixed: true } },
    { spawn: { at: 'flood', unit: 'levy', pose: 'talk', group: 'mess', count: 13, fixed: true } },
    { spawn: { at: 'canvas', unit: 'manAtArms', pose: 'guard', group: 'guard', count: 4, fixed: true } },
    {
      spawn: { at: 'throne', unit: 'boss', boss: 'quartermaster', contingent: 'household', pose: 'sit', group: 'host' },
    },
    { spawn: { at: 'steward', unit: 'porter', fixed: true, passive: true } },
    { spawn: { at: 'ice', unit: 'looter', fixed: true, passive: true } },
    enable('bread', false),
    enable('sole', false),
    enable('breakerPin', false),
    enable('bell', false),
  ],
  props: [
    { id: 'sole', via: 'use', at: 'cobbler', radius: 2.7, actions: [cue('camp/stitch')] },
    {
      id: 'bread',
      via: 'use',
      at: 'table',
      radius: 2.6,
      actions: [cue('guards/eat'), { reward: 'heal', at: 'table' }],
    },
    { id: 'breakerPin', via: 'use', at: 'ice', radius: 2, actions: [cue('cooler/unpin')] },
    { id: 'bell', via: 'shot', at: 'sign', radius: 1.7, actions: [cue('sign/blackout')] },
    { id: 'cutBand', at: 'stack', via: 'shot', radius: 0.65, phase: 'cases', actions: [{ advanceBoss: true }] },
    { id: 'unbuckle', at: 'band', via: 'use', radius: 2.6, phase: 'cases', actions: [{ advanceBoss: true }] },
    {
      id: 'pullChain',
      at: 'chain',
      via: 'use',
      radius: 2.5,
      phase: 'rack',
      bossIn: 'kitchen',
      actions: [{ advanceBoss: true }],
    },
    {
      id: 'shootLatch',
      at: 'latch',
      via: 'shot',
      radius: 0.62,
      phase: 'rack',
      bossIn: 'kitchen',
      actions: [{ advanceBoss: true }],
    },
  ],
  objectives: [
    ...camp,
    {
      id: 'Walk in',
      kind: 'reach',
      area: 'booth',
      phases: [{ id: 'audience' }],
      update: truce,
      triggers: [{ enter: 'awning', actions: [lines.peace, cue('guard/open')] }],
    },
    {
      id: 'Stay for supper',
      kind: 'survive',
      area: 'table',
      seconds: 48,
      phases: [{ id: 'supper' }],
      update(ctx) {
        truce(ctx);
        if ((ctx.elapsed > 3 && ctx.inside('awning')) || ctx.inside('window')) ctx.act({ goto: 'Get past the guards' });
      },
      start: [{ group: 'host', pose: 'talk' }, lines.seat, enable('bread'), cue('ledger/open')],
      triggers: [
        after(6, cue('ledger/tally')),
        after(13, lines.count),
        after(18, lines.answer),
        after(25, cue('meal/wrap')),
        after(34, lines.terms),
        after(41, lines.no),
      ],
      finish: [cue('guard/bolt')],
      next: 'Cross the dining room',
    },
    {
      id: 'Get past the guards',
      kind: 'script',
      area: 'booth',
      seconds: 31,
      start: [
        lines.early,
        { boss: 'quartermaster', role: 'foot', at: 'stores' },
        { group: 'guard', pose: 'join' },
        { group: 'mess', pose: 'flee' },
        { alert: true },
        cue('truce/broken'),
        enable('bread', false),
        enable('sole', false),
        men('awning', 'manAtArms', 2, false),
        men('strip', 'looter', 2),
      ],
      triggers: [
        after(10, cue('booths/tip')),
        after(18, men('side', 'levy', 2)),
        { enter: 'booth', after: 31, actions: [{ goto: 'Cross the dining room' }] },
        { enter: 'side', actions: [{ goto: 'Cross the dining room' }] },
      ],
    },
    passage(
      'Cross the dining room',
      'counter',
      31,
      'Get through the kitchen',
      [
        enable('bread', false),
        cue('truce/over'),
        { group: 'mess', pose: 'flee' },
        { boss: 'quartermaster', role: 'foot', at: 'stores' },
        { group: 'host', pose: 'guard' },
        { alert: true },
        // A broken truce can leave the party badly hurt at this checkpoint.
        // The cook's first-aid tin is shared and must be picked up in person.
        { reward: 'heal', at: 'counter' },
        { reward: 'doubleBarrel', at: 'booth' },
      ],
      [after(9, cue('booths/tip')), after(19, men('side', 'levy', 3), { group: 'mess', pose: 'guard' })],
      {
        checkpoint: true,
        update(ctx) {
          if (ctx.elapsed <= 1 / 30 && !ctx.used('bread')) ctx.act(men('back', 'looter', 2));
        },
      },
    ),
    passage(
      'Get through the kitchen',
      'pass',
      28,
      'Free the cook',
      [cue('kitchen/grate'), { reward: 'heal', at: 'pass' }, men('back', 'manAtArms', 2)],
      [after(10, cue('hood/steam')), after(17, men('side', 'looter')), after(24, lines.cold)],
    ),
    passage(
      'Free the cook',
      'cooler',
      38,
      'Climb out through prep',
      [
        coldLine,
        { person: 'cook', kind: 'neighbour', at: 'cooler', hideAt: 'back' },
        cue('cooler/bang'),
        enable('breakerPin'),
      ],
      [
        after(8, cue('cooler/frost')),
        after(20, men('back', 'levy', 3)),
        { used: 'breakerPin', after: 30, enter: 'cooler', actions: [{ goto: 'Climb out through prep' }] },
      ],
    ),
    {
      id: 'Climb out through prep',
      kind: 'reach',
      area: 'hatch',
      start: [
        enable('breakerPin', false),
        { person: 'cook', mode: 'hide' },
        lines.high,
        cue('cooler/open'),
        { reward: 'ammo', at: 'hatchTurn' },
      ],
    },
    { id: 'Get on the roof', kind: 'reach', area: 'roof', finish: [cue('hatch/shut')] },
    passage(
      'Cover the loading door',
      'vent',
      44,
      'Kill the drive-through lights',
      [cue('cook/flight'), men('edge', 'climber', 2)],
      [after(10, cue('cook/duck')), after(20, men('roof', 'climber')), after(34, cue('cook/truck'))],
      {
        checkpoint: true,
        update(ctx) {
          if (ctx.elapsed >= 43 && ctx.players.every((p) => !p.health || p.position[1] < areas.roof.center[1] - 2))
            ctx.act({ goto: 'Force the loading door' });
        },
      },
    ),
    passage(
      'Kill the drive-through lights',
      'edge',
      34,
      'Drop into the lane',
      [enable('bell'), cue('sign/search')],
      [after(12, men('vent', 'climber')), after(22, cue('sign/arc'), men('roof', 'climber'))],
      {
        update(ctx) {
          if (ctx.elapsed >= 33 && ctx.players.every((p) => !p.health || p.position[1] < areas.roof.center[1] - 2))
            ctx.act({ goto: 'Force the loading door' });
        },
      },
    ),
    passage(
      'Force the loading door',
      'breach',
      34,
      'Intercept the supply cart',
      [serviceBreach, enable('bell', false), cue('hatch/fall'), men('alley', 'looter', 2)],
      [after(15, men('exit', 'levy', 3)), after(30, cue('lane/roll'))],
    ),
    {
      id: 'Drop into the lane',
      kind: 'reach',
      area: 'window',
      start: [enable('bell', false), cue('lane/roll')],
      update(ctx) {
        if (ctx.elapsed <= 1 / 30 && !ctx.used('bell')) ctx.act(men('exit', 'levy', 3));
      },
    },
    passage(
      'Intercept the supply cart',
      'speaker',
      39,
      'Turn the queue around',
      [cue('lane/cart'), men('alley', 'porter'), { reward: 'heal', at: 'speaker' }],
      [after(11, men('exit', 'looter', 2)), after(24, cue('lane/spill')), after(30, men('alley', 'levy', 3))],
    ),
    passage(
      'Turn the queue around',
      'exit',
      38,
      'Return to the booth',
      [cue('lane/reverse'), men('alley', 'hookman')],
      [after(12, men('strip', 'levy', 4)), after(25, cue('lane/crash'))],
      {
        checkpoint: true,
        update(ctx) {
          if (ctx.elapsed > 31 && ctx.inside('exit') && ctx.used('sole')) {
            ctx.act(lines.paid);
            ctx.act({ goto: 'Take the side door' });
          }
        },
      },
    ),
    {
      id: 'Take the side door',
      kind: 'reach',
      area: 'side',
      start: [cue('cobbler/divert'), { group: 'tailor', pose: 'talk' }, { reward: 'heal', at: 'side' }],
      next: 'Return to the booth',
    },
    {
      id: 'Return to the booth',
      kind: 'reach',
      area: 'booth',
      start: [cue('hoard/barred')],
      update(ctx) {
        if (ctx.elapsed <= 1 / 30 && !ctx.used('sole')) ctx.act(men('awning', 'manAtArms', 2));
      },
    },
    {
      id: 'Bury him under supplies',
      kind: 'boss',
      area: 'stack',
      checkpoint: true,
      start: [
        lines.order,
        { spawn: { at: 'back', unit: 'boss', boss: 'quartermaster', group: 'host', contingent: 'household' } },
        { group: 'host', pose: 'join' },
      ],
      update(ctx) {
        if (ctx.phase && ctx.boss('quartermaster')?.health === 0) ctx.act({ goto: 'Pack the food' });
      },
      phases: [
        { id: 'cases', blocked: [cue('cases/rattle')], finish: [cases, cue('cases/spill')] },
        {
          id: 'rack',
          enter: [lines.rack, cue('rack/swing')],
          blocked: [cue('rack/creak')],
          finish: [rack, cue('rack/fall')],
        },
      ],
      finish: [{ reward: 'heal', at: 'pass' }],
    },
    { id: 'Pack the food', kind: 'interact', area: 'pass', finish: [cue('meal/load')] },
  ],
} satisfies Mission;
