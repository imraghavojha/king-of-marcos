import type { Action, Mission } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, building, channel, cribs, ladders, start } from './places.ts';
import { closed, release } from './wave.ts';
import { lines } from './lines.ts';

/** Files of ten standing in the dry channel, bend after bend. Every fifth file is levies with the baggage. */
const column = channel.map((at, i): Action => ({ spawn: { at, unit: i % 5 === 4 ? 'levy' : 'manAtArms', count: 10, pose: 'guard', group: 'column', fixed: true } }));
/** The first plate takes the second with it. A ladder goes with the plate it led to, or it would climb to nowhere. */
const lost = [['dam/west', 'dam/middle'], [], ['dam/east']];
const crib = (n: number): Action[] => [{ collapse: building, panels: [cribs[n - 1]] }, ...lost[n - 1].map((ladder): Action => ({ ladder, state: 'topple' })), cue('dam/fall' + n)];

export default {
  id: '07-high-water', day: 5, contingent: 'guild', start, yaw: 1.2, areas, ladders,
  setup: [
    { weather: 'storm', hour: 16.6 }, { flood: closed },
    ...column,
    { spawn: { at: 'pontoon', unit: 'engineer', count: 4, pose: 'work', group: 'crew', fixed: true } },
    { spawn: { at: 'yard', unit: 'levy', count: 3, pose: 'work', group: 'looters', fixed: true } },
    ...[1, 2, 3].map((n) => enable('dam/' + n, false)),
  ],
  props: [1, 2, 3].map((n) => ({ id: 'dam/' + n, at: 'pin' + n, via: 'use' as const, radius: 3, actions: crib(n) })),
  objectives: [
    { id: 'Go down to the river', kind: 'reach', area: 'yard', start: [cue('storm/gutters')], finish: [{ group: 'looters', pose: 'join' }] },
    passage('Search the rental shed', 'jackets', 36, 'Pick a crossing', [cue('shed/tubes'), { reward: 'heal', at: 'jackets' }], [
      after(8, men('breezeway', 'levy', 3, false)), after(22, men('yard', 'siphoneer')), after(30, { reward: 'dynamite', at: 'jackets' }),
    ]),
    {
      id: 'Pick a crossing', kind: 'script', area: 'lawn', checkpoint: true,
      triggers: [
        after(4, men('lawn', 'spearman', 2, false)),
        { enter: 'northBridge', actions: [{ goto: 'Clear the upper bridge' }] },
        { enter: 'southBridge', actions: [{ goto: 'Clear the lower bridge' }] },
      ],
    },
    passage('Clear the upper bridge', 'tables', 26, 'Look at the dam', [cue('bridge/planks'), cue('bed/column'), lines.dry, { reward: 'heal', at: 'tables' }, men('tables', 'pavise', 2, false), men('tables', 'crossbowman')], [after(9, men('westLawn', 'levy', 4, false)), after(18, men('tables', 'hookman'))]),
    passage('Clear the lower bridge', 'westLawn', 26, 'Look at the dam', [cue('bridge/cart'), cue('bed/column'), lines.dry, { reward: 'heal', at: 'westLawn' }, men('westLawn', 'porter'), men('westLawn', 'levy', 4, false)], [after(9, men('courts', 'firePot')), after(18, men('westSteps', 'crossbowman', 1, false))]),
    passage('Look at the dam', 'westLawn', 38, 'Pull the first pin', [cue('bed/drum'), { reward: 'ammo', at: 'westLawn' }], [after(6, lines.dam), after(20, cue('bed/tubes')), after(30, cue('dam/leak'))], { checkpoint: true }),
    {
      id: 'Pull the first pin', kind: 'script', area: 'crib1',
      start: [enable('dam/1'), { group: 'crew', pose: 'join' }, men('courts', 'sapper', 2), men('stage', 'hookman', 1, false)],
      triggers: [{ used: 'dam/1', actions: [{ goto: 'Hold the west bank' }] }],
    },
    passage('Hold the west bank', 'westSteps', 66, 'Walk the riverbed', [{ reward: 'heal', at: 'westSteps' }, { reward: 'ammo', at: 'westSteps' }, men('bank', 'longbowman', 1, false), men('westLawn', 'levy', 3, false)], [
      after(14, men('courts', 'firePot', 2)), after(28, men('tables', 'manAtArms', 2, false), men('tables', 'siphoneer'), { reward: 'heal', at: 'westSteps' }), after(46, men('westLawn', 'penitent', 4, false)),
    ], { checkpoint: true }),
    passage('Walk the riverbed', 'plate', 44, 'Pull the middle pin', [cue('bed/phone'), { reward: 'heal', at: 'plate' }, { reward: 'ammo', at: 'plate' }], [after(14, cue('bed/fish')), after(32, cue('dam/groan'))]),
    {
      id: 'Pull the middle pin', kind: 'script', area: 'plate', checkpoint: true,
      start: [enable('dam/2'), men('eastSteps', 'manAtArms', 3, false), men('stage', 'netter')],
      triggers: [{ used: 'dam/2', actions: [{ goto: 'Stop them bracing it' }] }],
    },
    passage('Stop them bracing it', 'plate', 52, 'Pull the last pin', [cue('dam/brace'), { reward: 'heal', at: 'plate' }, { reward: 'ammo', at: 'plate' }, { spawn: { at: 'stage', unit: 'engineer', count: 3 } }, men('bank', 'longbowman', 1, false)], [
      after(12, men('eastSteps', 'manAtArms', 1, false)), after(26, men('eastSteps', 'levy', 6, false)), after(38, men('westSteps', 'spearman', 3, false)), after(44, cue('column/march')),
    ], { checkpoint: true }),
    {
      id: 'Pull the last pin', kind: 'script', area: 'crib3', checkpoint: true, start: [enable('dam/3'), { reward: 'heal', at: 'crib3' }, { reward: 'ammo', at: 'crib3' }],
      triggers: [{ used: 'dam/3', actions: [{ goto: 'Get off the riverbed' }] }],
    },
    // The clock is the sound of it. Anyone still below is carried south and can swim out.
    {
      id: 'Get off the riverbed', kind: 'script', area: 'eastSteps', next: 'Throw him a line',
      start: [lines.hear, cue('wave/birds')],
      triggers: [after(3, lines.run), after(4.5, { group: 'column', pose: 'flee' }, cue('wave/front')), after(22, { goto: 'Throw him a line' })],
      update: release,
    },
    passage('Throw him a line', 'eastSteps', 40, 'Take the bandstand', [
      { flood: { frontZ: 270, drawdown: 0, crest: 0 } }, lines.rope, cue('wave/after'), { reward: 'ammo', at: 'eastSteps' }, { reward: 'heal', at: 'eastSteps' }, { person: 'swimmer', kind: 'wounded', at: 'eastSteps', hideAt: 'bank' },
    ], [after(16, cue('rope/caught')), after(28, { person: 'swimmer', mode: 'hide' }, cue('rope/bank'))], { checkpoint: true }),
    // Their drum still calls from the bandstand, and as long as it does the cut-off men will not give up.
    passage('Take the bandstand', 'stage', 40, 'Finish the bridgehead', [cue('stage/drum'), men('stage', 'drummer'), men('stage', 'manAtArms', 1, false), { reward: 'ammo', at: 'eastSteps' }, { reward: 'heal', at: 'eastSteps' }], [
      after(10, men('lawn', 'levy', 3, false)), after(24, men('lawn', 'spearman', 1, false), { reward: 'ammo', at: 'stage' }),
    ], { checkpoint: true }),
    passage('Finish the bridgehead', 'bank', 70, 'Walk to the water', [{ reward: 'heal', at: 'bank' }, { reward: 'ammo', at: 'bank' }, men('stage', 'manAtArms', 3, false), men('stage', 'priest')], [
      after(14, men('lawn', 'pavise', 2, false), men('lawn', 'crossbowman')), after(32, men('lawn', 'knight', 2)), after(46, men('lawn', 'levy', 7, false)),
    ]),
    // It ends at the water, not at a door. The men left on the far bank have stopped fighting too.
    { id: 'Walk to the water', kind: 'reach', area: 'eastSteps', start: [cue('storm/eases'), { weather: 'overcast' }, { group: 'column', pose: 'guard' }, { alert: false }] },
    { id: 'Watch the river', kind: 'survive', seconds: 14, start: [cue('river/sound')] },
  ],
} satisfies Mission;
