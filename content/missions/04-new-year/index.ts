import type { Action, Mission, Objective } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, look, south, start, yaw, seats } from './places.ts';
import { lines } from './lines.ts';

const audience: Action[] = seats.map((at) => ({
  spawn: { at, unit: 'levy', yaw: look - Math.PI / 2, group: 'stand', pose: 'spectate', fixed: true },
}));
const banks = ['westLow', 'westHigh', 'north', 'south', 'eastLow', 'eastHigh'];
const lampRun = banks.map((name, i) =>
  after(
    10 * i + 2,
    cue('bank/' + name),
    ...(
      [
        [...audience, { weather: 'clear', hour: 23.93 }],
        [{ group: 'stand', pose: 'flee' }, cue('stadium/panic')],
        [{ group: 'stand', pose: 'guard' }, men('gate', 'dog'), men('truck', 'levy', 2)],
        [{ spawn: { unit: 'bearer', at: 'south', pose: 'guard', group: 'judges', fixed: true, count: 3 } }],
        [{ spawn: { unit: 'levy', at: 'east', pose: 'guard', group: 'grooms', fixed: true, count: 8 } }],
        [cue('stadium/floodlights'), { vehicle: 'pickup', at: 'truck', tag: 'red', yaw: south }],
      ] satisfies Action[][]
    )[i],
  ),
);

// One horse and one rider throughout. A stopped or abandoned truck costs
// the initiative, never the entire round. Each pass needs the front bumper first.
function ride(id: string, area: string, toward: string, phase: string, next: string, actions: Action[]): Objective {
  // Ride into the truck's path. On later passes turn in place at whatever
  // point the previous pass actually reached, even after a slow turn.
  const start: Action[] =
    phase === 'tilt/one'
      ? [
          {
            spawn: {
              at: 'lane',
              unit: 'boss',
              boss: 'champion',
              role: 'mounted',
              group: 'grey',
              contingent: 'household',
              yaw,
            },
          },
          { group: 'grey', pose: 'join' },
        ]
      : [];
  return {
    id,
    kind: 'chase',
    area,
    vehicle: 'red',
    timeout: 36,
    failTo: 'Dodge the charge',
    next,
    checkpoint: phase === 'tilt/one',
    phases: [{ id: phase, blocked: [cue('lance/sparks')] }],
    start: [...start, { turnBoss: 'champion', toward, charge: true }, ...actions],
    triggers: [
      { used: 'lists', actions: [cue('stadium/cheer')] },
      { used: 'pennant', phase: 'tilt/three', actions: [{ group: 'squires', pose: 'flee' }] },
    ],
    update(ctx) {
      const truck = ctx.vehicle('red');
      if (!ctx.players.some((p) => p.vehicle !== null) || (truck && truck.speed < 0 && ctx.inside(area)))
        ctx.act({ goto: 'Dodge the charge' });
    },
  };
}
const dismount: Action[] = [
  { group: 'grey', pose: 'guard' },
  { boss: 'champion', role: 'foot' },
  { group: 'grooms', pose: 'flee' },
  enable('lists', false),
  cue('horse/loose'),
  lines.loose,
];

export default {
  id: '04-new-year',
  day: 2,
  contingent: 'orsola',
  start,
  yaw: look,
  areas,
  setup: [
    { weather: 'clear', hour: 23.75 },
    cue('stadium/dark'),
    { spawn: { at: 'kiosk', unit: 'dog', fixed: true, pose: 'guard', group: 'kennel' } },
    { spawn: { at: 'shutter', unit: 'levy', count: 3, pose: 'guard', group: 'watch' } },
    enable('lists', false),
    enable('breaker', false),
    enable('banks', false),
    enable('wire', false),
    enable('pennant', false),
  ],
  props: [
    { id: 'breaker', via: 'use', at: 'breaker', radius: 2.4, actions: [cue('switch/hum')] },
    { id: 'banks', via: 'use', at: 'bank', radius: 2.6, actions: [cue('switch/clack')] },
    { id: 'lists', via: 'vehicle', at: 'rail', radius: 5, actions: [cue('lists/break')] },
    { id: 'pennant', via: 'vehicle', at: 'snag', radius: 4, actions: [cue('flag/caught')] },
    { id: 'wire', via: 'use', at: 'box', radius: 2.5, actions: [cue('wire/live')] },
    {
      id: 'touchOff',
      phase: 'midnight',
      via: 'use',
      at: 'plunger',
      radius: 2.8,
      bossIn: 'rack',
      actions: [{ advanceBoss: true }],
    },
    {
      id: 'lightFuse',
      phase: 'midnight',
      via: 'shot',
      at: 'fuse',
      radius: 0.75,
      bossIn: 'rack',
      actions: [{ advanceBoss: true }],
    },
  ],
  objectives: [
    {
      id: 'Slip through the concourse',
      kind: 'stealth',
      area: 'shadow',
      noiseLimit: 8,
      failTo: 'Outrun the hounds',
      next: 'Pass behind the shutters',
      triggers: [
        { enter: 'fence', actions: [lines.dark] },
        { enter: 'outer', actions: [{ goto: 'Take the outer fence' }] },
      ],
    },
    passage(
      'Pass behind the shutters',
      'switchAisle',
      33,
      'Reach the electrical room',
      [cue('shutter/lift')],
      [
        after(13, cue('shadow/patrol')),
        after(29, cue('shutter/drop')),
        { noise: 8, actions: [{ goto: 'Outrun the hounds' }] },
      ],
    ),
    passage(
      'Take the outer fence',
      'blind',
      36,
      'Reach the electrical room',
      [cue('fence/search')],
      [after(9, men('outer', 'dog')), after(24, cue('fence/gap'))],
    ),
    passage(
      'Outrun the hounds',
      'switchAisle',
      36,
      'Reach the electrical room',
      [{ group: 'kennel', pose: 'join' }, { group: 'watch', pose: 'join' }, men('fence', 'dog', 2)],
      [after(12, men('switchAisle', 'falconer')), after(25, cue('fence/gap'))],
    ),
    { id: 'Reach the electrical room', kind: 'reach', area: 'breaker', finish: [enable('breaker')] },
    {
      id: 'Restore power',
      kind: 'interact',
      area: 'breaker',
      finish: [enable('breaker', false), cue('stadium/relay')],
    },
    passage(
      'Keep the relay closed',
      'relay',
      35,
      'Light the field',
      [cue('relay/arc'), { reward: 'heal', at: 'relay' }],
      [
        after(8, { group: 'kennel', pose: 'join' }),
        after(15, { group: 'watch', pose: 'join' }),
        after(26, cue('relay/settle'), men('switchAisle', 'levy', 2)),
      ],
    ),
    {
      id: 'Light the field',
      kind: 'interact',
      area: 'bank',
      checkpoint: true,
      start: [enable('banks'), lines.lights],
      triggers: [after(3, lines.answer)],
      finish: [enable('banks', false)],
    },
    passage('Watch the west stand', 'horns', 56, 'Enter the ring', [cue('bank/warm')], lampRun),
    passage(
      'Enter the ring',
      'gauntlet',
      39,
      'Keep the flag upright',
      [cue('stadium/colour'), lines.ring, men('dais', 'duelist')],
      [after(10, cue('ring/kneel')), after(23, men('truck', 'levy', 3)), after(32, lines.hear)],
    ),
    passage(
      'Keep the flag upright',
      'dais',
      43,
      'Get the keys',
      [cue('flag/plant'), men('rail', 'hookman'), men('gauntlet', 'spearman', 2), men('snag', 'crossbowman')],
      [after(12, cue('flag/lean')), after(22, men('bank', 'manAtArms', 2)), after(34, cue('flag/return'))],
    ),
    passage(
      'Get the keys',
      'horns',
      37,
      'Bring out the truck',
      [cue('keys/toss'), men('truck', 'looter', 2), { reward: 'heal', at: 'horns' }],
      [after(10, cue('lists/close')), after(18, men('gate', 'dog', 2)), after(30, lines.call)],
    ),
    {
      id: 'Bring out the truck',
      kind: 'script',
      area: 'truck',
      vehicle: 'red',
      failTo: 'Dodge the charge',
      update(ctx) {
        if (ctx.players.some((p) => p.vehicle !== null)) ctx.act({ goto: 'Ride the lists' });
        else if (ctx.inside('rail')) ctx.act({ goto: 'Dodge the charge' });
      },
    },
    ride('Ride the lists', 'lane', 'truck', 'tilt/one', 'Turn for the second pass', [enable('lists')]),
    ride('Turn for the second pass', 'runout', 'lane', 'tilt/two', 'Take his pennant', [enable('pennant'), lines.flag]),
    ride('Take his pennant', 'lane', 'truck', 'tilt/three', 'Break the final lance', [
      { spawn: { unit: 'cavalry', at: 'tether', group: 'squires', fixed: true } },
      cue('lists/split'),
    ]),
    ride('Break the final lance', 'line', 'lane', 'tilt/four', 'Open the horse line', [
      enable('pennant', false),
      cue('lance/lower'),
    ]),
    {
      id: 'Dodge the charge',
      kind: 'reach',
      area: 'line',
      phases: [{ id: 'tilt/foul' }],
      start: [men('saddle', 'cavalry'), cue('lists/foul')],
    },
    passage(
      'Open the horse line',
      'tether',
      42,
      'Part the stampede',
      [
        ...dismount,
        { group: 'squires', pose: 'flee' },
        men('saddle', 'dog'),
        { reward: 'heal', at: 'tether' },
        { reward: 'heal', at: 'laneIn' },
        { reward: 'ammo', at: 'tether' },
      ],
      [
        after(14, cue('tether/snap')),
        after(25, { spawn: { unit: 'cavalry', at: 'south', group: 'loose', pose: 'flee', count: 5, fixed: true } }),
        after(34, cue('horses/turn')),
      ],
      { checkpoint: true },
    ),
    passage(
      'Part the stampede',
      'laneIn',
      36,
      'Fight up the stand',
      [
        cue('horse/cut'),
        { reward: 'heal', at: 'laneIn' },
        { group: 'loose', pose: 'guard' },
        men('saddle', 'levy', 3),
        { reward: 'ammo', at: 'laneIn' },
      ],
      [after(9, men('tether', 'dog', 2)), after(22, lines.wire), after(30, cue('wire/trail'))],
      { checkpoint: true },
    ),
    passage(
      'Fight up the stand',
      'aisle',
      39,
      'Take the firing box',
      [{ reward: 'heal', at: 'aisle' }, men('turf', 'levy', 4), cue('aisle/flare')],
      [after(16, men('field', 'climber', 2)), after(22, men('approach', 'hookman'), men('top', 'crossbowman'))],
    ),
    passage(
      'Take the firing box',
      'box',
      41,
      'Run the firing wire',
      [enable('wire'), cue('box/locked'), men('gallery', 'porter'), men('gallery', 'spearman', 2)],
      [
        after(13, men('top', 'climber'), { spawn: { at: 'aisle', unit: 'crossbowman', group: 'boxBow', fixed: true } }),
        after(23, cue('box/open')),
      ],
    ),
    passage(
      'Run the firing wire',
      'field',
      42,
      'Reach the fireworks',
      [enable('wire', false), cue('wire/spool'), { reward: 'firework', at: 'box' }],
      [
        after(9, cue('wire/snag')),
        after(15, men('aisle', 'spearman', 2), men('field', 'dog'), {
          spawn: { at: 'gallery', unit: 'crossbowman', group: 'wireBow', fixed: true },
        }),
        after(27, { group: 'wireBow', pose: 'flee' }),
        after(32, cue('wire/free')),
      ],
      {
        update(ctx) {
          // Once the runner falls the bowmen lose their sight line.
          if (!ctx.players.some((p) => p.health)) ctx.act({ group: 'wireBow', pose: 'flee' });
        },
      },
    ),
    passage(
      'Reach the fireworks',
      'bench',
      36,
      'Lure him over fireworks',
      [{ reward: 'heal', at: 'bench' }, { reward: 'firework', at: 'bench' }, men('turf', 'dog', 2)],
      [after(8, cue('rack/roll')), after(15, men('saddle', 'manAtArms', 2)), after(29, cue('stadium/countdown'))],
    ),
    {
      id: 'Lure him over fireworks',
      kind: 'boss',
      area: 'rack',
      checkpoint: true,
      start: [
        lines.feet,
        {
          spawn: { at: 'saddle', unit: 'boss', boss: 'champion', role: 'foot', group: 'grey', contingent: 'household' },
        },
        { group: 'grey', pose: 'join' },
      ],
      phases: [
        {
          id: 'midnight',
          enter: [cue('rack/sparks')],
          blocked: [cue('shield/sparks')],
          finish: [{ weather: 'clear', hour: 0 }, cue('stadium/salvo'), { blast: 'rack', radius: 7, kind: 'firework' }],
        },
      ],
      triggers: [after(2, lines.fuse)],
      update(ctx) {
        if (ctx.boss('champion')?.health === 0 && ctx.phase) ctx.act({ advanceBoss: true });
      },
      finish: [cue('stadium/encore')],
    },
  ],
} satisfies Mission;
