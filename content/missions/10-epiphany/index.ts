import type { Action, Mission, MissionContext, Objective } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, held, ladders, lookout, start, toSnow, walls } from './places.ts';
import { walk } from '../06-home-court/walkers.ts';
import { breach } from './breach.ts';
import { lines } from './lines.ts';
import { mark, since } from '../06-home-court/host.ts';

/** The Guild left charges in the party walls. Light one, get clear, and the wall goes four seconds later. */
const burst = (id: string, n: number, away: string, next: string, begin: Action[] = []): Objective => ({
  id, kind: 'script', area: away, start: [...begin, enable('wall/' + n)],
  update(c) {
    if (!c.used('wall/' + n)) return;
    mark(c, 'fuse/' + n);
    if (since(c, 'fuse/' + n) < 4) return;
    breach(c, walls[n - 1]);
    c.act(cue('wall/dust' + n));
    c.act({ goto: next });
  },
});
const out = (c: MissionContext) => walk(c, 'snow', toSnow, 0.8);
const crowd = (at: string, count: number): Action => ({ spawn: { at, unit: 'levy', count, yaw: Math.PI, pose: 'spectate', group: 'crowd', fixed: true } });

export default {
  id: '10-epiphany', day: 8, contingent: 'pilgrims', start, yaw: 0.6, areas, ladders,
  setup: [
    { weather: 'lightSnow', hour: 16.1 },
    crowd('crowdWest', 190), crowd('crowdEast', 190),
    { spawn: { at: 'bench', unit: 'boss', boss: 'pilgrimCaptain', pose: 'sit', group: 'judge' } },
    { spawn: { at: 'witness', unit: 'manAtArms', count: 4, pose: 'guard', group: 'guards', fixed: true } },
    { spawn: { at: 'yard', unit: 'levy', count: 2, pose: 'eat', group: 'watch', fixed: true } },
    { person: 'witness', kind: 'prisoner', at: 'witness', hideAt: 'refuge' },
    ...['awning', 'wall/1', 'wall/2', 'wall/3'].map((id) => enable(id, false)),
  ],
  props: [
    { id: 'awning', at: 'awning', via: 'shot', radius: 2, actions: [cue('awning/fall'), { blast: 'witness', radius: 3.4, kind: 'boulder', damage: 120 }] },
    ...[1, 2, 3].map((n) => ({ id: 'wall/' + n, at: 'wall' + n, via: 'use' as const, radius: 2.6, actions: [cue('wall/fuse')] })),
  ],
  objectives: [
    { id: 'Climb to the roofs', kind: 'reach', area: 'roofWest', start: [cue('square/bell')],
      update(c) { if (mark(c, 'lookout')) breach(c, lookout); }, triggers: [{ enter: 'yard', actions: [{ group: 'watch', pose: 'join' }] }] },
    passage('Cross the rooftops', 'roofMid', 36, 'Get above the steps', [men('roofMid', 'crossbowman', 1, false), { reward: 'ammo', at: 'roofWest' }], [
      after(8, cue('roof/snow'), men('roofView', 'climber', 2, false)), after(24, men('roofView', 'hookman', 1, false), men('roofWest', 'levy', 2, false)),
    ], { checkpoint: true }),
    { id: 'Get above the steps', kind: 'reach', area: 'roofView', start: [men('roofEast', 'climber', 2, false)] },
    {
      id: 'Hear the trial', kind: 'script', checkpoint: true, phases: [{ id: 'trial' }], start: [cue('trial/hush')],
      triggers: [
        after(4, lines.charge), after(12, cue('trial/lamp')), after(19, lines.answer), after(28, lines.ask), after(35, lines.now), after(38, { goto: 'Break up the trial' }),
        { noise: 30, actions: [{ goto: 'Break up the trial' }] },
      ],
    },
    passage('Break up the trial', 'roofView', 58, 'Drop to the alley', [
      enable('awning'), { group: 'guards', pose: 'join' }, men('street', 'crossbowman', 1, false), { group: 'judge', pose: 'guard' }, { reward: 'heal', at: 'roofView' }, { reward: 'ammo', at: 'roofView' }, cue('crowd/roar'),
    ], [
      after(8, { person: 'witness', mode: 'hide' }), after(10, men('street', 'longbowman', 2, false)), after(24, men('roofMid', 'climber', 2, false)), after(40, men('street', 'crossbowman', 1, false), men('roofWest', 'penitent', 2, false)),
      // Anyone who fell through the gap into the rooms below goes on from there.
      after(72, { goto: 'Drop to the alley' }),
    ]),
    { id: 'Drop to the alley', kind: 'reach', area: 'alley', checkpoint: true, start: [{ person: 'witness', mode: 'hide' }, { group: 'crowd', pose: 'flee' }, cue('crowd/scatter')] },
    passage('Hold the alley for her', 'alley', 44, 'Break into the saloon', [{ ladder: 'alley', state: 'topple' }, lines.shut, { person: 'witness', mode: 'follow' }, { reward: 'heal', at: 'alley' }, men('alleyMouth', 'manAtArms', 2, false)], [
      after(14, men('street', 'spearman', 2, false)), after(28, men('alleyMouth', 'penitent', 3, false)), after(36, cue('street/mantlets')),
    ]),
    burst('Break into the saloon', 1, 'alley', 'Search the saloon', [lines.wall]),
    passage('Search the saloon', 'saloonBack', 38, 'Break into the taproom', [cue('saloon/jukebox'), { reward: 'ammo', at: 'saloonBack' }], [after(16, men('saloon', 'levy', 3, false)), after(28, cue('saloon/glass'))], { checkpoint: true }),
    burst('Break into the taproom', 2, 'saloon', 'Fight across the bar'),
    passage('Fight across the bar', 'taproom', 50, 'Break into the pub', [men('taproomBack', 'manAtArms', 2, false), men('taproomBack', 'surgeon'), { reward: 'heal', at: 'taproom' }], [
      after(16, men('streetEast', 'crossbowman', 1, false), men('taproomBack', 'hookman')), after(32, men('streetEast', 'levy', 4, false)),
    ], { checkpoint: true }),
    burst('Break into the pub', 3, 'taproom', 'Hold the last room'),
    passage('Hold the last room', 'pub', 64, 'Let the snow settle', [{ reward: 'heal', at: 'pub' }, { reward: 'ammo', at: 'pub' }, men('streetEast', 'manAtArms', 2, false)], [
      after(14, men('pubBack', 'penitent', 3, false)), after(32, men('streetEast', 'knight', 1, false), men('streetEast', 'priest')), after(50, men('pubBack', 'levy', 5, false)),
    ], { checkpoint: true }),
    passage('Let the snow settle', 'pubBack', 32, 'Read the charges', [{ person: 'witness', mode: 'hide' }, cue('pub/blanket')], [after(16, cue('pub/lamp'))]),
    { id: 'Read the charges', kind: 'interact', area: 'bench', start: [cue('square/empty')], finish: [lines.list, cue('trial/record')] },
    // Forty names, and the rest of them are inside, waiting their turn.
    { id: 'Go in for the rest', kind: 'reach', area: 'hall', checkpoint: true, start: [cue('court/lamps'), { reward: 'ammo', at: 'northDoor' }, { reward: 'heal', at: 'northDoor' }, ...held.map((at, i): Action => ({ person: 'held' + i, kind: 'prisoner', at, hideAt: at }))] },
    passage('Clear the rotunda', 'rotunda', 46, 'Open the waiting room', [men('southHall', 'manAtArms', 2, false), men('gallery', 'crossbowman', 1, false)], [
      after(12, men('mapRoom', 'penitent', 3, false)), after(26, men('southHall', 'knight'), cue('court/book')),
    ], { checkpoint: true }),
    { id: 'Open the waiting room', kind: 'interact', area: 'waiting', start: [cue('court/voices')], finish: [lines.rest, cue('court/door'), ...held.map((_, i): Action => ({ person: 'held' + i, mode: 'hide' }))] },
    { id: 'Walk them out', kind: 'reach', area: 'northWalk', start: [lines.yes, { alert: false }], update: out },
    // Turn round and count them out. The shops light up behind the last one.
    { id: 'Wait for the last one', kind: 'survive', seconds: 18, start: [cue('court/steps'), { group: 'crowd', pose: 'guard' }], triggers: [after(11, cue('freed/square'))], update: out },
  ],
} satisfies Mission;
