import type { Action, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, building, channel, cribs, ladders, start, timber } from './places.ts';
import { extra, upright, watch } from '../06-home-court/nerve.ts';
import { host, since } from '../06-home-court/host.ts';
import { settle } from '../06-home-court/solid.ts';
import { drum, form } from './square.ts';
import { closed, release } from './wave.ts';
import { lines } from './lines.ts';

/** Files of ten standing in the dry channel, bend after bend. Every fifth file is levies with the baggage. */
const column = channel.map((at, i): Action => ({ spawn: { at, unit: i % 5 === 4 ? 'levy' : 'manAtArms', count: 10, pose: 'guard', group: 'column', fixed: true } }));
/** The first plate takes the second with it. A ladder goes with the plate it led to, or it would climb to nowhere. */
const lost = [['dam/west', 'dam/middle'], [], ['dam/east']];
const crib = (n: number): Action[] => [{ collapse: building, panels: [cribs[n - 1]] }, ...lost[n - 1].map((ladder): Action => ({ ladder, state: 'topple' })), cue('dam/fall' + n)];

export default {
  id: '07-high-water', day: 5, contingent: 'guild', start, yaw: 1.2, areas, ladders, structures: [timber],
  setup: [
    { weather: 'storm', hour: 16.6 }, { flood: closed },
    ...column,
    { spawn: { at: 'pontoon', unit: 'engineer', count: 4, pose: 'work', group: 'crew', fixed: true } },
    { spawn: { at: 'yard', unit: 'levy', count: 3, pose: 'work', group: 'looters', fixed: true } },
    ...[1, 2, 3].map((n) => enable('dam/' + n, false)), enable('drift', false), enable('square', false),
  ],
  props: [
    ...[1, 2, 3].map((n) => ({ id: 'dam/' + n, at: 'pin' + n, via: 'use' as const, radius: 3, actions: crib(n) })),
    // Not targets. One says the timber has washed up and is solid, the other is the middle of the shield square.
    { id: 'drift', at: 'midSteps', via: 'shot', radius: 0.001, repeat: true, actions: [] },
    { id: 'square', at: 'stage', via: 'shot', radius: 0.001, repeat: true, actions: [] },
  ],
  objectives: ([
    { id: 'Go down to the river', kind: 'reach', area: 'yard', start: [cue('storm/gutters')], finish: [{ group: 'looters', pose: 'join' }] },
    passage('Search the rental shed', 'jackets', 36, 'Pick a crossing', [cue('shed/tubes')], [
      after(8, men('breezeway', 'levy', 3, false)), after(22, men('yard', 'siphoneer')),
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
      id: 'Pull the last pin', kind: 'script', area: 'crib3', checkpoint: true, start: [enable('dam/3'), { reward: 'ammo', at: 'crib3' }],
      triggers: [{ used: 'dam/3', actions: [{ goto: 'Get off the riverbed' }] }],
    },
    // The clock is the sound of it. Anyone still below is carried south and can swim out.
    {
      id: 'Get off the riverbed', kind: 'script', area: 'eastSteps', next: 'Throw him a line',
      start: [lines.hear, cue('wave/birds')],
      triggers: [after(3, lines.run), after(4.5, { group: 'column', pose: 'flee' }, cue('wave/front')), after(22, { goto: 'Throw him a line' })],
      update: release,
    },
    passage('Throw him a line', 'eastSteps', 40, 'Stop the drum', [
      { flood: { frontZ: 270, drawdown: 0, crest: 0 } }, lines.rope, cue('wave/after'), enable('drift'), { reward: 'ammo', at: 'eastSteps' }, { reward: 'heal', at: 'eastSteps' }, { person: 'swimmer', kind: 'wounded', at: 'eastSteps', hideAt: 'bank' },
    ], [after(16, cue('rope/caught')), after(28, { person: 'swimmer', mode: 'hide' }, cue('rope/bank'))], { checkpoint: true, update(c) { extra(c, 7, men('bank', 'crossbowman', 1, false)); extra(c, 20, men('stage', 'spearman', 2, false)); } }),
    // The drum holds the cut-off men together, and they walk it at the party as one closed square.
    {
      id: 'Stop the drum', kind: 'script', area: 'stage', checkpoint: true,
      start: [cue('stage/drum'), enable('square'), ...form, { reward: 'ammo', at: 'eastSteps' }, { reward: 'heal', at: 'eastSteps' }, { reward: 'dynamite', at: 'bank' }],
      triggers: [after(4, lines.square)],
      update(c) {
        drum(c);
        extra(c, 10, men('bank', 'crossbowman', 1, false));
        extra(c, 26, men('lawn', 'levy', 4, false));
        if (since(c, 'square/broken') > 2.5 && upright(c)) { c.act(lines.stops); c.act({ setProp: 'square', active: false }); c.act({ goto: 'Get onto the bridge' }); }
      },
    },
    // The upper bridge is two metres wide and they want both ends of it. The river runs under the whole fight.
    { id: 'Get onto the bridge', kind: 'reach', area: 'crown', checkpoint: true, start: [{ reward: 'heal', at: 'crown' }, { reward: 'ammo', at: 'crown' }] },
    passage('Hold the bridge', 'crown', 98, 'Watch the river', [men('bridgeEast', 'manAtArms', 1, false), men('bridgeWest', 'levy', 2, false)], [
      after(14, men('bridgeWest', 'manAtArms', 1, false), { reward: 'ammo', at: 'crown' }), after(28, men('bridgeEast', 'levy', 4, false)), after(44, men('bridgeWest', 'spearman', 1, false), men('bridgeEast', 'priest'), { reward: 'heal', at: 'crown' }),
      after(56, men('bridgeEast', 'levy', 4, false), { reward: 'ammo', at: 'crown' }), after(70, men('bridgeWest', 'levy', 3, false)), after(84, men('bridgeEast', 'levy', 5, false)),
    ], {
      checkpoint: true,
      update(c) {
        extra(c, 6, men('bridgeEast', 'manAtArms', 1, false), men('bridgeWest', 'crossbowman')); extra(c, 18, men('bridgeEast', 'hookman', 1, false), men('bridgeEast', 'crossbowman', 2)); extra(c, 32, men('bridgeWest', 'pavise', 1, false), men('bridgeWest', 'knight', 1, false), men('bank', 'longbowman', 2));
        extra(c, 40, men('bridgeEast', 'siphoneer', 1, false));
        extra(c, 48, men('bridgeEast', 'manAtArms', 4, false), men('bridgeWest', 'spearman', 2, false)); extra(c, 64, men('bridgeEast', 'knight', 1, false), men('bridgeWest', 'penitent', 4, false)); extra(c, 76, men('bridgeWest', 'siphoneer', 1, false), men('bridgeEast', 'spearman', 2, false));
      },
    }),
    // It ends over the water. What is left of the dam drifts under the bridge and the birds come back.
    { id: 'Watch the river', kind: 'survive', seconds: 14, start: [cue('river/sound'), cue('storm/eases'), { weather: 'overcast' }, { group: 'column', pose: 'guard' }, { alert: false }] },
  ] satisfies Mission['objectives']).map((o) => ({
    ...o,
    update(c: MissionContext) {
      watch(c);
      settle(host(c).world, host(c).mission.structures, host(c).s.props);
      if ('update' in o) (o.update as ((c: MissionContext) => void) | undefined)?.(c);
    },
  })),
} satisfies Mission;
