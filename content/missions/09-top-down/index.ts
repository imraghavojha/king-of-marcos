import type { Action, Mission, MissionContext, Trigger } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, start } from './places.ts';
import { fall, follow } from './tower.ts';
import { open } from './floors.ts';
import { watch } from '../06-home-court/nerve.ts';
import { lines } from './lines.ts';

const engine = (at: string): Action => ({ spawn: { at, unit: 'trebuchet', pose: 'work', group: 'engines', fixed: true } });
/** Dust falls from the ceiling of the floor that goes next. */
const warn = (n: number): Action => cue('kellam/warn/' + n);
/** The stone lands, the ceiling sheds dust, and some seconds later that part of the tower goes. */
const strike = (seconds: number, n: number): Trigger[] => [after(seconds, cue('stone/hit'), warn(n)), after(seconds + 13, ...fall(n))];

export default {
  id: '09-top-down', day: 7, contingent: 'guild', start, yaw: 2.3, areas,
  setup: [
    { weather: 'overcast', hour: 11.3 }, cue('roof/wind'),
    engine('engineWest'), engine('engineSouth'), engine('engineHill'),
    { spawn: { at: 'ranks', unit: 'manAtArms', count: 180, yaw: 2.4, pose: 'guard', group: 'ranks', fixed: true } },
    { spawn: { at: 'counter', unit: 'levy', count: 6, pose: 'eat', group: 'mess', fixed: true } },
    enable('sling', false),
  ],
  props: [{ id: 'sling', at: 'engineHill', via: 'shot', radius: 3, actions: [cue('sling/cut'), { group: 'engines', pose: 'flee' }] }],
  objectives: ([
    // The parapets are too high to see over. The first stone takes the corner, and the gap shows who threw it.
    passage('Cross the roof', 'gap', 34, 'Get off the roof', [cue('roof/flags')], [after(2, cue('stone/loose')), ...strike(5, 0), after(21, lines.see), after(26, cue('stone/loose'))]),
    passage('Get off the roof', 'eleven', 26, 'Cross the banquet hall', [{ target: 'roofA' }, men('roofB', 'climber', 2, false)], [
      { enter: 'roofA', actions: [{ target: 'banquet' }] }, after(6, lines.stairs), ...strike(9, 1), { enter: 'ten', actions: [{ goto: 'Clear the tenth floor' }] },
    ], { checkpoint: true, readyEarly: undefined }),
    passage('Cross the banquet hall', 'conference', 46, 'Go down one floor', [cue('banquet/set'), men('viewing', 'climber', 2, false), { reward: 'ammo', at: 'conference' }], [
      after(12, men('viewing', 'hookman', 1, false)), after(26, cue('stone/hit'), men('banquet', 'manAtArms', 2, false)), { enter: 'ten', actions: [{ goto: 'Clear the tenth floor' }] }, after(66, { goto: 'Go down one floor' }),
    ]),
    { id: 'Go down one floor', kind: 'reach', area: 'ten', finish: [cue('ten/lamps')], next: 'Clear the tenth floor' },
    passage('Clear the tenth floor', 'tenWest', 40, 'Find who is knocking', [men('tenWest', 'climber', 2, false), men('tenEast', 'levy', 3, false), { reward: 'heal', at: 'ten' }], [after(18, men('tenEast', 'spearman', 2, false)), after(30, cue('nine/knock'))], { checkpoint: true }),
    { id: 'Find who is knocking', kind: 'reach', area: 'nineWest', start: [{ person: 'guard', kind: 'neighbour', at: 'nineWest', hideAt: 'nine' }] },
    passage('Wait for his keys', 'nineWest', 36, 'Take him down to eight', [lines.guard, cue('guard/thermos')], [after(12, cue('guard/keys')), after(27, cue('stone/hit'), warn(3))]),
    { id: 'Take him down to eight', kind: 'reach', area: 'eight', checkpoint: true, start: [{ person: 'guard', mode: 'follow' }, cue('nine/crack')] },
    passage('Hold the crossing', 'eight', 58, 'Get to the west window', [lines.blocked, { reward: 'heal', at: 'eight' }, men('eightA', 'manAtArms', 2, false), men('eightB', 'climber', 2, false), { reward: 'ammo', at: 'eight' }], [
      after(18, men('eightA', 'sapper')), after(32, men('eightB', 'levy', 5, false)), after(46, men('eightA', 'knight')),
    ], { checkpoint: true }),
    { id: 'Get to the west window', kind: 'reach', area: 'sixWindow', start: [men('sevenWest', 'siphoneer'), men('seven', 'levy', 3, false), { reward: 'heal', at: 'six' }] },
    passage('Shoot the trebuchet’s sling', 'sixWindow', 40, 'Fight down the stairs', [lines.sling, enable('sling'), { reward: 'heal', at: 'sixWindow' }], [
      after(14, men('sixEast', 'climber', 2, false)), { used: 'sling', after: 8, actions: [{ goto: 'Fight down the stairs' }] },
    ], { checkpoint: true }),
    { id: 'Fight down the stairs', kind: 'reach', area: 'three', start: [enable('sling', false), men('five', 'manAtArms', 1, false), men('four', 'spearman', 1, false), men('three', 'levy', 3, false), { reward: 'ammo', at: 'five' }] },
    // The bridge to the hill gets the guard out. It is too open for anyone the army is looking for.
    passage('Send him over the bridge', 'hillDoor', 34, 'Stop them cutting the columns', [cue('hill/door'), { person: 'guard', mode: 'hide' }, { reward: 'heal', at: 'three' }, { reward: 'ammo', at: 'hillDoor' }], [after(10, cue('hill/fog')), after(22, cue('hill/wave'))], { checkpoint: true }),
    // The Guild is not waiting for the stones. Its crew has the second-floor columns half cut.
    passage('Stop them cutting the columns', 'two', 42, 'Clear the lobby', [cue('two/saws'), { reward: 'ammo', at: 'two' }, { spawn: { at: 'two', unit: 'engineer', count: 3, fixed: true } }, men('twoEast', 'manAtArms', 1, false)], [
      after(9, men('twoWest', 'sapper')), after(22, men('twoEast', 'levy', 4, false), cue('two/crack')),
    ], { checkpoint: true }),
    passage('Clear the lobby', 'screen', 56, 'Get out from under it', [{ group: 'mess', pose: 'join' }, men('screen', 'manAtArms', 1, false), { reward: 'ammo', at: 'lobbyStair' }, { reward: 'heal', at: 'lobbyStair' }], [
      after(16, men('canopy', 'manAtArms', 2, false)), after(32, men('counter', 'penitent', 2, false), { reward: 'ammo', at: 'screen' }), after(46, cue('lobby/pillars'), warn(6)),
    ], { checkpoint: true }),
    {
      id: 'Get out from under it', kind: 'script', area: 'clear', start: [lines.out, { group: 'ranks', pose: 'flee' }, cue('ranks/look-up')],
      // It waits for the last of them to get clear and turn round. Anyone who stays inside gets half a minute.
      triggers: [after(30, ...fall(6)), { enter: 'clear', actions: [{ goto: 'Look back' }] }],
    },
    // No marker. One on the tower would send people back into it.
    { id: 'Look back', kind: 'survive', seconds: 18, start: [cue('stone/loose')], triggers: [after(2.5, ...fall(6)), after(5, cue('dust/over'))], finish: [cue('dust/paper')] },
  ] satisfies Mission['objectives']).map((o) => ({ ...o, update(c: MissionContext) { open(c); watch(c); follow(c); } })),
} satisfies Mission;
