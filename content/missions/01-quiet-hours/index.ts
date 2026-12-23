import type { Mission, Action, Trigger, MissionContext } from '../../../src/sim/mission.ts';
import { areas, ladders, look, start, breachGate } from './places.ts';
import { passage, after, men, enable, cue } from './passage.ts';
import { lines } from './lines.ts';

// The columns are visible from the pool but are marching across the
// property. They have orders elsewhere until the bearer turns.
// The front ranks are already in the scene when the banner turns.
// Shooting a file before it charges reduces the number that reach the gate.
const files = [
  ['parking', 'west', 10],
  ['pool', 'east', 6],
  ['rearGuard', 'rear', 4],
  ['lastBanner', 'sideStreet', 7],
  ['cars', 'carport', 9],
  ['reserve', 'street', 6],
] as const satisfies readonly [string, keyof typeof areas, number][];
type File = (typeof files)[number][0];
const host: Action[] = [
  { spawn: { at: 'road', unit: 'levy', pose: 'spectate', count: 164, group: 'column', yaw: -1.64, fixed: true } },
  { spawn: { at: 'rear', unit: 'levy', pose: 'guard', count: 148, group: 'column', yaw: -1.6, fixed: true } },
  { spawn: { at: 'west', unit: 'levy', pose: 'guard', count: 7, group: 'files', fixed: true } },
  ...files.map(
    ([group, at, count]): Action => ({
      spawn: { at, unit: 'levy', count, pose: 'guard', group, yaw: at === 'east' ? 1.12 : -1.45 },
    }),
  ),
  cue('host/crossing'),
];

function rush(after: number, group: File, ...extra: Action[]): Trigger {
  return { after, actions: [{ group, pose: 'join' }, ...extra] };
}

// A balcony drop or the opposite stair must not send survivors back into the flat.
function outside(ctx: MissionContext) {
  if (
    ctx.inside('out') ||
    ctx.inside('southExit') ||
    (ctx.inside('farLadder') &&
      ctx.players.some(
        (p) =>
          p.health &&
          p.position[1] < areas.landing.center[1] - 1.5 &&
          Math.hypot(p.position[0] - areas.farLadder.center[0], p.position[2] - areas.farLadder.center[2]) < 1.5,
      ))
  )
    ctx.act({ goto: 'Silence the car alarm' });
}

// Helping next door gives the evacuation a second pair of hands. The
// shortcut only takes effect in the courtyard, never from a safe balcony.
function evacuation(ctx: MissionContext) {
  // A shared pickup gives one player three magazines. Split up the
  // second box on the evacuation route for larger crews.
  if (ctx.elapsed <= 1 / 30 && ctx.players.length > 2) {
    ctx.act({ reward: 'ammo', at: 'gateDeck' });
    ctx.act({ reward: 'ammo', at: 'gateIn' });
  }
  if (ctx.used('door') && ctx.elapsed >= 100 && ctx.inside('court')) ctx.act({ goto: 'Get everyone inside' });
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
    enable('door/wedge', false),
    enable('car/trapped', false),
    enable('belt', false),
    enable('gateLatch', false),
    enable('gate/burst', false),
    { setProp: 'unhook', active: false },
  ],
  props: [
    { id: 'door/wedge', at: 'mat', via: 'use', radius: 2, actions: [cue('door/free')] },
    // The alarm drowns out the passenger. Turning it off early avoids
    // calling the climber and lets the rescue start straight away.
    { id: 'car/trapped', via: 'use', at: 'bonnet', radius: 2.6, actions: [] },
    {
      id: 'belt',
      via: 'use',
      at: 'bonnet',
      radius: 2.6,
      actions: [
        cue('car/cut'),
        { person: 'passenger', kind: 'wounded', at: 'sedan', hideAt: 'fence' },
        { person: 'passenger', mode: 'carry' },
      ],
    },
    {
      id: 'gateLatch',
      via: 'shot',
      at: 'clasp',
      radius: 0.8,
      actions: [enable('gate/burst', false), breachGate, cue('gate/burst'), { reward: 'ammo', at: 'hose' }],
    },
    {
      // Up close the use key should work too, even with an empty gun.
      id: 'gate/burst',
      via: 'use',
      at: 'clasp',
      radius: 2.6,
      actions: [enable('gateLatch', false), breachGate],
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
      update: outside,
      triggers: [
        { after: 1.2, actions: [{ signal: 'stone/window' }, { blast: 'wall', radius: 3.7 }] },
        {after:3.4,actions:[{goto:'Catch her hand'}]},
      ],
    },
    // The first person up the siege ladder lives downstairs. There is a
    // second way out through the front door if someone else takes her hand.
    {
      id:'Catch her hand',kind:'interact',area:'strand',
      start:[lines.wake, cue('neighbours/window')],
      update:outside,
      triggers:[
        {enter:'front',actions:[{goto:'Help next door'}]},
        {enter:'hall',actions:[{goto:'Help next door'}]},
        {enter:'stairDoor',actions:[{goto:'Take the stairs'}]},
        {after:22,actions:[{goto:'Back away from the window'}]},
      ],
    },
    {
      id:'Back away from the window',kind:'script',area:'front',update:outside,
      triggers:[
        {after:3,enter:'front',actions:[{goto:'Help next door'}]},
        {after:3,enter:'hall',actions:[{goto:'Help next door'}]},
        {enter:'stairDoor',actions:[{goto:'Take the stairs'}]},
        {after:5,actions:[{spawn:{at:'farLadder',unit:'climber',fixed:true,group:'rungs'}}]},
        {after:7,actions:[{goto:'Help next door'}]},
      ],
    },
    {
      id: 'Help next door',
      kind: 'script',
      area: 'neighbour',
      update: outside,
      start: [
        lines.knock,
        {spawn:{unit:'climber',at:'farLadder',contingent:'guild',fixed:true,group:'rungs'}},
        { person: 'resident', kind: 'neighbour', at: 'tenant', hideAt: 'mat' },
        { spawn: { unit: 'levy', at: 'upperTurn', fixed: true } },
      ],
      triggers: [
        { used: 'door', actions: [{ goto: 'Brace the frame' }] },
        { enter: 'stair', actions: [{ goto: 'Take the stairs' }] },
        { enter: 'out', actions: [{ goto: 'Silence the car alarm' }] },
        { after: 45, actions: [{ goto: 'Take the stairs' }] },
      ],
    },
    passage(
      'Brace the frame',
      'neighbour',
      32,
      'Take the stairs',
      [cue('door/brace'), enable('door/wedge'), { person: 'resident', mode: 'follow' }],
      [
        { used: 'door/wedge', actions: [{ goto: 'Take the stairs' }] },
        { enter: 'stairDoor', actions: [cue('door/free'), { goto: 'Take the stairs' }] },
        after(4, cue('door/wedge')),
        after(8, lines.landing),
        after(12, cue('door/free')),
        { after: 13, enter: 'mat', actions: [{ goto: 'Take the stairs' }] },
      ],
    ),
    {
      id: 'Take the stairs',
      kind: 'reach',
      area: 'stair',
      update: outside,
      start: [
        enable('door/wedge', false),
        { ladder: 'kitchen',state:'topple' },
        { setProp: 'unhook', active: true },
      ],
      triggers: [
        { enter: 'out', actions: [{ goto: 'Silence the car alarm' }] },
        { enter: 'grill', actions: [{ goto: 'Reach the courtyard' }] },
      ],
    },
    {
      id: 'Get downstairs',
      kind: 'reach',
      area: 'out',
      update: outside,
      checkpoint: true,
      start: [lines.stairs, { blast: 'impact', radius: 1.95 }, { signal: 'ladder/rail' }],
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
        outside(ctx);
        if (ctx.elapsed <= 1 / 30 && !ctx.used('unhook'))
          ctx.act({ spawn: { unit: 'climber', contingent: 'guild', at: 'ladder', fixed: true } });
      },
    },
    passage(
      'Silence the car alarm',
      'sedan',
      39,
      'Get him clear',
      [enable('car/trapped'), cue('car/alarm'), lines.keys, men('carport', 'levy', 2), { reward: 'heal', at: 'sedan' }],
      [
        { used: 'car/trapped', actions: [{ goto: 'Get him clear' }] },
        after(9, cue('car/flash')),
        after(14, men('gap', 'climber')),
        after(28, cue('car/flash')),
      ],
      { checkpoint: true },
    ),
    passage(
      'Get him clear',
      'sedan',
      26,
      'Choose a crossing',
      [enable('car/trapped', false), enable('belt'), cue('belt/jammed'), lines.belt],
      [
        after(9, men('rear', 'levy', 3)),
        { used: 'belt', actions: [cue('car/drag')] },
        { used: 'belt', after: 5, actions: [{ goto: 'Choose a crossing' }] },
        after(20, cue('car/smoke')),
      ],
    ),
    {
      id: 'Choose a crossing',
      kind: 'reach',
      area: 'gap',
      start: [
        enable('belt', false),
        { person: 'passenger', kind: 'wounded', at: 'sedan', hideAt: 'fence' },
        cue('crossing/fork'),
      ],
      triggers: [{ enter: 'breezeway', actions: [{ goto: 'Use the covered walk' }] }],
    },
    passage(
      'Cut through parking',
      'fence',
      42,
      'Keep the passage clear',
      [men('breezeway', 'levy', 3), cue('cars/horns')],
      [
        after(6, cue('cars/roll')),
        after(13, { blast: 'carport', radius: 4, kind: 'propane' }),
        after(19, men('out', 'climber'), men('paving', 'levy', 2)),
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
        after(6, men('gap', 'levy', 3), men('out', 'climber', 2)),
        after(17, cue('stretcher/lift')),
        // Until the gate opens, the porters own the litter. Following
        // the player here would let the casualty intercept the use key.
        after(24, { person: 'passenger', mode: 'hide' }),
        after(26, men('breezeway', 'climber')),
      ],
    ),
    passage(
      'Swing the stretcher round',
      'grill',
      33,
      'Reach the courtyard',
      [cue('stretcher/turn'), { reward: 'heal', at: 'grill' }],
      [after(12, cue('shutters/open')), after(18, { person: 'resident', mode: 'wait' }), after(20, lines.pivot)],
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
      [enable('gateLatch'), enable('gate/burst'), cue('gate/padlock'), { group: 'files', pose: 'join' }],
      [
        { used: 'gateLatch', enter: 'gateIn', actions: [{ goto: 'Draw them off' }] },
        { used: 'gate/burst', enter: 'gateIn', actions: [{ goto: 'Draw them off' }] },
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
      [
        enable('gateLatch', false),
        enable('gate/burst', false),
        breachGate,
        cue('sail/tear'),
        men('grill', 'climber', 2),
      ],
      [after(12, men('east', 'levy', 3)), after(22, cue('host/standards')), after(32, cue('stretcher/run'))],
    ),
    passage(
      'Carry him to cover',
      'clinic',
      43,
      'Hold the courtyard',
      [
        cue('clubhouse/glass'),
        { person: 'passenger', mode: 'follow' },
        { reward: 'heal', at: 'clinic' },
        men('fence', 'levy', 4),
      ],
      [
        after(20, cue('clinic/treat')),
        after(24, { person: 'passenger', mode: 'wait' }),
        after(26, cue('evacuation/signal')),
      ],
    ),
    {
      id: 'Hold the courtyard',
      kind: 'defend',
      area: 'court',
      seconds: 148,
      readyEarly: { when: (ctx) => files.every(([name]) => ctx.remaining(name) === 0) },
      checkpoint: true,
      start: [
        lines.door,
        { signal: 'evacuation/start' },
        { group: 'parking', pose: 'join' },
        { spawn: { at: 'road', unit: 'bearer', fixed: true } },
        { reward: 'heal', at: 'clinic' },
      ],
      triggers: [
        rush(21, 'pool', { group: 'column', pose: 'flee' }),
        after(34, { group: 'column', pose: 'guard' }),
        rush(38, 'rearGuard', { spawn: { unit: 'climber', at: 'breezeway', contingent: 'guild' } }),
        {
          after: 56,
          actions: [{ weather: 'clear', hour: 7.24 }, { reward: 'ammo', at: 'court' }, { signal: 'evacuation/carry' }],
        },
        rush(76, 'lastBanner', { spawn: { at: 'sideStreet', unit: 'bearer', fixed: true } }),
        rush(95, 'cars', { spawn: { at: 'west', unit: 'climber', count: 2, contingent: 'guild' } }),
        rush(107, 'reserve'),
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
