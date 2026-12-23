import type { Mission, Action, Trigger, MissionContext } from '../../../src/sim/mission.ts';
import { areas, ladders, look, start } from './places.ts';
import { passage, after, men, enable, cue } from './passage.ts';
import { lines } from './lines.ts';

// The columns are visible from the pool but are marching across the
// property. They have orders elsewhere until the bearer turns.
const host: Action[] = [
  { spawn: { at: 'road', unit: 'levy', pose: 'spectate', count: 164, group: 'column', yaw: -1.4, fixed: true } },
  { spawn: { at: 'rear', unit: 'levy', pose: 'guard', count: 148, group: 'column', yaw: -1.44, fixed: true } },
  { spawn: { at: 'west', unit: 'levy', pose: 'guard', count: 7, group: 'files', fixed: true } },
  cue('host/crossing'),
];

function rush(after: number, at: keyof typeof areas, count: number, extra: Action[] = []): Trigger {
  return { after, actions: [{ spawn: { unit: 'levy', at, count } }, ...extra] };
}

// Helping next door gives the evacuation a second pair of hands. The
// shortcut only takes effect in the courtyard, never from a safe balcony.
function evacuation(ctx: MissionContext) {
  if (ctx.used('door') && ctx.elapsed >= 118 && ctx.inside('court')) ctx.act({ goto: 'Get everyone inside' });
}

export default {
  id: '01-quiet-hours',
  day: 0,
  contingent: 'pilgrims',
  start,
  yaw: look,
  areas,
  ladders,
  weapons: ['pistol', 'pumpShotgun', 'huntingRifle', 'knife'],
  setup: [
    { weather: 'clear', hour: 6.48 },
    enable('belt', false),
    enable('gateLatch', false),
    { setProp: 'unhook', active: false },
  ],
  props: [
    {
      id: 'belt',
      via: 'use',
      at: 'bonnet',
      radius: 2.6,
      actions: [cue('car/cut'), { person: 'passenger', mode: 'carry' }],
    },
    {
      id: 'gateLatch',
      via: 'shot',
      at: 'hose',
      radius: 0.8,
      actions: [cue('gate/burst'), { reward: 'ammo', at: 'hose' }],
    },
    {
      id: 'door',
      at: 'neighbour',
      via: 'use',
      radius: 2.5,
      actions: [lines.safe, { reward: 'heal', at: 'neighbour' }, { signal: 'neighbours/stairs' }],
    },
    {
      id: 'unhook',
      at: 'rail',
      via: 'use',
      radius: 2.5,
      actions: [{ ladder: 'rail', state: 'topple' }, cue('ladder/fall')],
    },
  ],
  objectives: [
    {
      id: 'Get out',
      kind: 'script',
      area: 'hall',
      triggers: [
        { after: 1.2, actions: [{ signal: 'stone/window' }, { blast: 'wall', radius: 3.7 }] },
        { after: 4, actions: [lines.wake] },
        { after: 6, enter: 'hall', actions: [{ goto: 'Help next door' }] },
        { after: 9, actions: [{ goto: 'Help next door' }] },
        { after: 8, enter: 'neighbour', actions: [{ goto: 'Help next door' }] },
        { after: 8, enter: 'stair', actions: [{ goto: 'Take the stairs' }] },
      ],
    },
    {
      id: 'Help next door',
      kind: 'script',
      area: 'neighbour',
      start: [
        lines.knock,
        { person: 'resident', kind: 'neighbour', at: 'neighbour', hideAt: 'hall' },
        { spawn: { unit: 'levy', at: 'stair', fixed: true } },
      ],
      triggers: [
        { used: 'door', actions: [{ goto: 'Brace the frame' }] },
        { enter: 'stair', actions: [{ goto: 'Take the stairs' }] },
        { enter: 'out', actions: [{ goto: 'Reach the courtyard' }] },
        { after: 45, actions: [{ signal: 'neighbours/window' }, { goto: 'Take the stairs' }] },
      ],
    },
    passage(
      'Brace the frame',
      'neighbour',
      32,
      'Take the stairs',
      [cue('door/brace'), { person: 'resident', mode: 'follow' }],
      [after(10, cue('door/wedge')), after(21, lines.landing), after(29, cue('door/free'))],
    ),
    {
      id: 'Take the stairs',
      kind: 'reach',
      area: 'stair',
      start: [
        { spawn: { unit: 'climber', contingent: 'guild', at: 'farLadder', fixed: true } },
        { setProp: 'unhook', active: true },
      ],
      triggers: [
        { enter: 'out', actions: [{ goto: 'Reach the courtyard' }] },
        { enter: 'grill', actions: [{ goto: 'Reach the courtyard' }] },
      ],
    },
    {
      id: 'Get downstairs',
      kind: 'reach',
      area: 'out',
      checkpoint: true,
      start: [lines.stairs, { blast: 'impact', radius: 2.2 }, { signal: 'ladder/rail' }],
      triggers: [
        { enter: 'grill', actions: [{ goto: 'Reach the courtyard' }] },
        { after: 8, actions: [{ goto: 'Watch the balconies' }] },
      ],
      next: 'Silence the car alarm',
    },
    {
      id: 'Watch the balconies',
      kind: 'reach',
      area: 'out',
      next: 'Silence the car alarm',
      triggers: [{ enter: 'grill', actions: [{ goto: 'Reach the courtyard' }] }],
      update(ctx) {
        if (ctx.elapsed <= 1 / 30 && !ctx.used('unhook'))
          ctx.act({ spawn: { unit: 'climber', contingent: 'guild', at: 'ladder', fixed: true } });
      },
    },
    passage(
      'Silence the car alarm',
      'sedan',
      39,
      'Get him clear',
      [
        cue('car/alarm'),
        lines.keys,
        { person: 'passenger', kind: 'wounded', at: 'sedan', hideAt: 'fence' },
        men('carport', 'levy', 2),
        { reward: 'heal', at: 'sedan' },
      ],
      [
        after(9, cue('car/flash')),
        after(17, men('gap', 'climber')),
        after(28, cue('car/trapped')),
        after(36, lines.belt),
      ],
      { checkpoint: true },
    ),
    passage(
      'Get him clear',
      'sedan',
      26,
      'Choose a crossing',
      [enable('belt'), cue('belt/jammed')],
      [after(9, men('rear', 'levy', 3)), { used: 'belt', actions: [cue('car/drag')] }, after(20, cue('car/smoke'))],
    ),
    {
      id: 'Choose a crossing',
      kind: 'reach',
      area: 'gap',
      start: [enable('belt', false), cue('crossing/fork')],
      triggers: [{ enter: 'breezeway', actions: [{ goto: 'Use the covered walk' }] }],
    },
    passage(
      'Cut through parking',
      'fence',
      42,
      'Keep the passage clear',
      [men('breezeway', 'levy', 3), cue('cars/horns')],
      [
        after(15, cue('cars/roll')),
        after(24, { blast: 'carport', radius: 4, kind: 'propane' }),
        after(32, men('out', 'climber')),
      ],
    ),
    passage(
      'Use the covered walk',
      'fence',
      46,
      'Keep the passage clear',
      [cue('stairs/dust'), men('out', 'climber', 2)],
      [after(12, men('rear', 'levy', 3)), after(23, cue('crossing/shade')), after(37, men('gap', 'levy', 2))],
    ),
    passage(
      'Keep the passage clear',
      'paving',
      48,
      'Swing the stretcher round',
      [{ person: 'passenger', mode: 'drop' }, cue('stretcher/unfold'), { reward: 'ammo', at: 'fence' }],
      [
        after(6, men('gap', 'levy', 3)),
        after(17, cue('stretcher/lift')),
        after(24, { person: 'passenger', mode: 'follow' }),
        after(37, men('breezeway', 'climber')),
      ],
    ),
    passage(
      'Swing the stretcher round',
      'grill',
      33,
      'Reach the courtyard',
      [cue('stretcher/turn'), { reward: 'heal', at: 'grill' }],
      [after(12, cue('shutters/open')), after(22, { person: 'resident', mode: 'wait' }), after(30, lines.pivot)],
    ),
    {
      id: 'Reach the courtyard',
      kind: 'reach',
      area: 'grill',
      start: [
        { setProp: 'door', active: false },
        { setProp: 'unhook', active: false },
        ...host,
        { weather: 'clear', hour: 6.98 },
        { reward: 'ammo', at: 'breezeway' },
      ],
      next: 'Open the pool gate',
    },
    passage(
      'Open the pool gate',
      'hose',
      39,
      'Draw them off',
      [enable('gateLatch'), cue('gate/padlock'), { group: 'files', pose: 'join' }],
      [
        after(14, cue('host/turn')),
        after(24, men('paving', 'levy', 4)),
        { used: 'gateLatch', after: 30, enter: 'hose', actions: [{ goto: 'Draw them off' }] },
      ],
      { checkpoint: true },
    ),
    passage(
      'Draw them off',
      'turn',
      37,
      'Carry him to cover',
      [enable('gateLatch', false), cue('sail/tear'), men('grill', 'climber', 2)],
      [after(12, men('east', 'levy', 3)), after(22, cue('host/standards')), after(32, cue('stretcher/run'))],
    ),
    passage(
      'Carry him to cover',
      'clinic',
      43,
      'Hold the courtyard',
      [cue('clubhouse/glass'), { reward: 'heal', at: 'clinic' }, men('fence', 'levy', 4)],
      [
        after(20, cue('clinic/treat')),
        after(24, { person: 'passenger', mode: 'wait' }),
        after(34, cue('evacuation/signal')),
      ],
    ),
    {
      id: 'Hold the courtyard',
      kind: 'defend',
      area: 'court',
      seconds: 148,
      checkpoint: true,
      start: [
        lines.door,
        { signal: 'evacuation/start' },
        { spawn: { at: 'west', count: 10, unit: 'levy' } },
        { spawn: { at: 'road', unit: 'bearer', fixed: true } },
        { reward: 'heal', at: 'clinic' },
      ],
      triggers: [
        rush(21, 'east', 6, [{ group: 'column', pose: 'flee' }]),
        after(34, { group: 'column', pose: 'guard' }),
        rush(38, 'west', 4, [{ spawn: { unit: 'climber', at: 'breezeway', contingent: 'guild' } }]),
        {
          after: 56,
          actions: [{ weather: 'clear', hour: 7.24 }, { reward: 'ammo', at: 'court' }, { signal: 'evacuation/carry' }],
        },
        rush(76, 'east', 7, [{ spawn: { at: 'east', unit: 'bearer', fixed: true } }]),
        rush(95, 'carport', 9, [{ spawn: { at: 'west', unit: 'climber', count: 2, contingent: 'guild' } }]),
        rush(124, 'west', 6),
      ],
      update: evacuation,
    },
    {
      id: 'Get everyone inside',
      kind: 'interact',
      area: 'clinic',
      start: [lines.last, { weather: 'clear', hour: 7.56 }],
      finish: [{ signal: 'clubhouse/latched' }],
    },
  ],
} satisfies Mission;
