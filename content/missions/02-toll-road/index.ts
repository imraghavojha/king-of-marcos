import type { Mission, Action } from '../../../src/sim/mission.ts';
import { passage, enable, cue, after, men } from '../01-quiet-hours/passage.ts';
import { areas, facing, start, uphill, west, ranks, tollGate, camp } from './places.ts';
import { lines } from './lines.ts';

const scatter: Action[] = [{ group: 'wall', pose: 'flee' }, tollGate, cue('toll/broken')];
const blockade: Action[] = [
  ...ranks.map((at) => ({
    spawn: { at, unit: 'manAtArms' as const, group: 'wall', fixed: true, yaw: facing, pose: 'guard' as const },
  })),
  enable('shieldCrash'),
  { spawn: { at: 'pikes', unit: 'spearman', count: 3, fixed: true, yaw: facing, group: 'pikes', pose: 'guard' } },
  { spawn: { at: 'gap', unit: 'manAtArms', count: 4, group: 'escort', yaw: facing, passive: true } },
  { spawn: { at: 'flag', unit: 'bearer', yaw: facing, group: 'flag', fixed: true, passive: true } },
  { setProp: 'tollCart', active: true },
];
export default {
  id: '02-toll-road',
  day: 1,
  contingent: 'household',
  start,
  yaw: west,
  areas,
  setup: [
    enable('shieldCrash', false),
    enable('winch', false),
    enable('padlock', false),
    { weather: 'rain', hour: 16.2 },
    { setProp: 'axlePin', active: false },
    { setProp: 'tollCart', active: false },
    { vehicle: 'pickup', at: 'truck', yaw: uphill, tag: 'truck' },
    // Stagger the abandoned traffic. The centre remains open to the
    // ambulance while a runner can cross between two solid engine bays.
    { vehicle: 'sedan', at: 'blockingCar', yaw: uphill + 0.76 },
    { vehicle: 'sedan', at: 'blindSide', yaw: uphill - 0.49 },
    { vehicle: 'sedan', at: 'lastCar', yaw: uphill + 0.28 },
  ],
  props: [
    { id: 'shieldCrash', at: 'grille', via: 'vehicle', radius: 2.65, actions: scatter },
    { id: 'winch', at: 'cable', via: 'use', radius: 2.6, actions: [cue('tow/hook')] },
    { id: 'padlock', at: 'lock', via: 'use', radius: 2.5, actions: [camp, cue('toll/chain')] },
    { id: 'axlePin', at: 'fuse', via: 'shot', radius: 0.65, actions: [{ blast: 'axle', radius: 6 }] },
    { id: 'tollCart', at: 'cart', via: 'vehicle', radius: 2.8, actions: [cue('cart/splinters')] },
  ],
  objectives: [
    passage(
      'Find the ambulance',
      'siren',
      34,
      'Get the driver out',
      [lines.stalled, cue('siren/stuck'), men('paint', 'levy', 3)],
      [after(11, cue('siren/blood')), after(20, men('eastPier', 'spearman')), after(28, cue('glass/fog'))],
    ),
    passage(
      'Get the driver out',
      'glass',
      36,
      'Shadow the ambulance',
      [{ person: 'medic', kind: 'wounded', at: 'glass', hideAt: 'cover' }, cue('glass/pry')],
      [
        after(6, men('paint', 'manAtArms', 2)),
        after(18, cue('glass/give'), men('paint', 'levy', 2)),
        after(29, { person: 'medic', mode: 'follow' }),
      ],
    ),
    passage(
      'Shadow the ambulance',
      'cover',
      46,
      'Get under the bridge',
      [lines.reverse, cue('siren/reverse'), { reward: 'heal', at: 'cover' }],
      [
        after(14, cue('wipers/stop'), men('eastPier', 'spearman')),
        after(26, cue('bolts/bonnet')),
        after(34, men('axle', 'levy', 3)),
      ],
    ),

    {
      id: 'Get under the bridge',
      kind: 'reach',
      area: 'eastPier',
      start: [{ spawn: { at: 'paint', unit: 'levy', count: 5 } }],
      triggers: [
        { enter: 'paint', actions: [{ spawn: { at: 'axle', unit: 'spearman', count: 2 } }, cue('bolts/bonnet')] },
      ],
    },
    {
      id: 'Stop the ram',
      kind: 'clear',
      group: 'ram',
      start: [
        lines.wheels,
        { person: 'medic', mode: 'hide' },
        { setProp: 'axlePin', active: true },
        { spawn: { at: 'axle', unit: 'ram', contingent: 'guild', group: 'ram', yaw: -west } },
        { spawn: { at: 'island', unit: 'manAtArms', count: 4 } },
      ],
      triggers: [
        after(6, lines.warn, cue('bolts/brace')),
        after(12, { spawn: { unit: 'crossbowman', at: 'island', group: 'lowBow', fixed: true } }),
      ],
      finish: [
        { setProp: 'axlePin', active: false },
        { reward: 'leverAction', at: 'island' },
      ],
    },
    {
      id: 'Cross under the span',
      kind: 'reach',
      area: 'island',
      checkpoint: true,
      start: [cue('bolts/brace'), { reward: 'heal', at: 'eastPier' }],
      // The concrete pier cuts the first sight line. The next archer
      // cannot fire until the previous one is dead or screened by it.
      triggers: [
        { enter: 'refuge', actions: [{ group: 'lowBow', pose: 'guard' }, cue('bolts/pier')] },
        {
          after: 12,
          cleared: 'lowBow',
          actions: [{ spawn: { unit: 'crossbowman', at: 'south', group: 'highBow', fixed: true } }],
        },
      ],
      finish: [
        { group: 'highBow', pose: 'guard' },
        { spawn: { at: 'shoulder', unit: 'spearman', count: 2 } },
        { spawn: { at: 'cut', unit: 'levy', count: 6 } },
      ],
    },
    {
      id: 'Pick a way through',
      kind: 'reach',
      area: 'south',
      next: 'Run the frontage ditch',
      triggers: [{ enter: 'lane', actions: [{ goto: 'Use the dry shoulder' }] }],
    },
    passage(
      'Run the frontage ditch',
      'tow',
      42,
      'Hook the tow line',
      [cue('ditch/fill'), men('shoulder', 'levy', 3)],
      [after(12, cue('ditch/debris')), after(21, men('island', 'spearman', 2)), after(30, cue('ditch/overflow'))],
    ),
    passage(
      'Use the dry shoulder',
      'tow',
      46,
      'Hook the tow line',
      [cue('lane/sighted'), { reward: 'heal', at: 'tow' }, men('island', 'manAtArms', 2)],
      [after(14, cue('bolts/brace')), after(19, men('lane', 'crossbowman'))],
    ),
    passage(
      'Hook the tow line',
      'tow',
      35,
      'Climb the embankment',
      [enable('winch'), cue('tow/slack'), { reward: 'heal', at: 'tow' }],
      [
        after(8, men('south', 'levy', 3)),
        after(18, cue('tow/tight'), men('lane', 'levy', 2)),
        after(21, cue('tow/clear')),
        { used: 'winch', enter: 'tow', after: 18, actions: [{ goto: 'Climb the embankment' }] },
      ],
    ),
    { id: 'Climb the embankment', kind: 'reach', area: 'shoulder' },
    passage(
      'Bring the battery uphill',
      'jump',
      44,
      'Get it turning',
      [enable('winch', false), cue('battery/lift'), { reward: 'ammo', at: 'jump' }],
      [after(7, men('cut', 'levy', 3)), after(19, cue('battery/slide')), after(28, men('grease', 'spearman', 2))],
    ),
    passage(
      'Get it turning',
      'driverDoor',
      34,
      'Take the pickup',
      [cue('engine/choke'), men('grease', 'manAtArms', 3)],
      [
        after(9, lines.cold),
        after(20, cue('engine/catch'), men('cut', 'levy', 2)),
        after(26, cue('engine/lights')),
        { after: 27, enter: 'driverDoor', actions: [{ goto: 'Take the pickup' }] },
      ],
      { checkpoint: true },
    ),
    {
      id: 'Take the pickup',
      kind: 'script',
      area: 'truck',
      vehicle: 'truck',
      failTo: 'Climb onto the freeway',
      start: [lines.keys, ...blockade],
      update(ctx) {
        if (ctx.players.some((p) => p.vehicle !== null)) ctx.act({ goto: 'Drive onto the bridge' });
        else if (ctx.inside('stop')) ctx.act({ goto: 'Flank the shields' });
      },
    },
    {
      id: 'Drive onto the bridge',
      kind: 'chase',
      vehicle: 'truck',
      area: 'stop',
      checkpoint: true,
      timeout: 65,
      failTo: 'Climb onto the freeway',
      next: 'Break the toll line',
    },
    { id: 'Climb onto the freeway', kind: 'reach', area: 'stop', next: 'Flank the shields' },
    {
      id: 'Break the toll line',
      kind: 'script',
      area: 'cart',
      vehicle: 'truck',
      failTo: 'Abandon the pickup',
      start: [lines.brake, { signal: 'spears/set' }],
      triggers: [
        { used: 'tollCart', actions: [{ goto: 'Open the northbound lanes' }] },
        { cleared: 'flag', actions: [{ goto: 'Open the northbound lanes' }] },
        { after: 3, actions: [{ alert: true }] },
        { after: 28, actions: [{ goto: 'Flank the shields' }] },
        { after: 12, actions: [{ spawn: { at: 'flag', unit: 'crossbowman', fixed: true } }] },
      ],
      update(ctx) {
        if (!ctx.used('tollCart') && ctx.remaining('flag') && !ctx.players.some((p) => p.vehicle !== null))
          ctx.act({ goto: 'Flank the shields' });
      },
    },
    { id: 'Abandon the pickup', kind: 'reach', area: 'wall', start: [lines.wreck] },
    {
      id: 'Flank the shields',
      kind: 'clear',
      group: 'flag',
      start: [{ alert: true }, { group: 'pikes', pose: 'join' }, { reward: 'ammo', at: 'stop' }],
      triggers: [
        { used: 'tollCart', actions: [{ goto: 'Open the northbound lanes' }] },
        { enter: 'flag', actions: [{ goto: 'Open the northbound lanes' }] },
      ],
    },
    passage(
      'Open the northbound lanes',
      'nurse',
      40,
      'Free the axles',
      [
        cue('toll/retreat'),
        { group: 'pikes', pose: 'flee' },
        enable('shieldCrash', false),
        { reward: 'heal', at: 'nurse' },
      ],
      [
        after(8, men('cache', 'levy', 3)),
        after(19, lines.rope, { group: 'wall', pose: 'guard' }),
        after(27, men('flag', 'spearman')),
      ],
      {
        checkpoint: true,
        update(ctx) {
          if (ctx.elapsed <= 1 / 30 && !ctx.used('shieldCrash')) for (const a of scatter) ctx.act(a);
        },
      },
    ),
    passage(
      'Free the axles',
      'lock',
      39,
      'Wave the ambulance through',
      [enable('padlock'), cue('axles/caught')],
      [
        after(10, men('nurse', 'levy', 3)),
        after(24, cue('axles/buckle'), men('cache', 'levy', 2)),
        after(34, camp),
        { used: 'padlock', after: 10, enter: 'lock', actions: [{ goto: 'Wave the ambulance through' }] },
      ],
    ),
    passage(
      'Wave the ambulance through',
      'open',
      46,
      'Find the second beacon',
      [enable('padlock', false), cue('siren/approach'), men('cache', 'manAtArms', 2)],
      [after(18, cue('siren/through')), after(26, men('nurse', 'levy', 4)), after(32, cue('traffic/north'))],
    ),
    // The enemy has copied the medic's flash pattern. The ambulance
    // brakes short of the false marshal while the squad gets around him.
    passage(
      'Find the second beacon',
      'flare',
      35,
      'Follow the red reflection',
      [
        lines.beacon,
        { reward: 'ammo', at: 'open' },
        { spawn: { at: 'decoy', unit: 'bearer', group: 'falseSignal', pose: 'guard', fixed: true } },
        {
          spawn: {
            at: 'brakeLights',
            unit: 'spearman',
            group: 'trap',
            pose: 'guard',
            count: 8,
            fixed: true,
            yaw: facing,
          },
        },
      ],
      [
        after(5, men('puddle', 'manAtArms', 2)),
        after(14, men('open', 'levy', 3)),
        after(24, cue('wipers/stop'), lines.red),
      ],
      { checkpoint: true },
    ),
    passage(
      'Follow the red reflection',
      'puddle',
      36,
      'Douse the stolen beacon',
      [cue('bolts/brace'), { group: 'falseSignal', pose: 'join' }],
      [
        after(4, men('decoy', 'crossbowman')),
        after(14, men('flare', 'spearman', 2)),
        after(24, { group: 'trap', pose: 'join' }),
      ],
    ),
    {
      id: 'Douse the stolen beacon',
      kind: 'interact',
      area: 'decoy',
      finish: [cue('siren/blood'), { reward: 'heal', at: 'decoy' }],
    },
    passage(
      'Turn the pikes around',
      'brakeLights',
      37,
      'Bring her past the trap',
      [{ group: 'trap', pose: 'flee' }, men('tail', 'manAtArms', 3)],
      [after(9, men('puddle', 'levy', 4)), after(19, men('tail', 'spearman', 3)), after(25, lines.turn)],
    ),
    passage(
      'Bring her past the trap',
      'tail',
      36,
      'complete',
      [cue('siren/through'), men('flare', 'climber', 3)],
      [after(9, men('decoy', 'levy', 3)), after(24, cue('traffic/north'))],
    ),
  ],
} satisfies Mission;
