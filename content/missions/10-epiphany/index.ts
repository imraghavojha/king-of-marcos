import type { Action, Mission, MissionContext, Objective } from '../../../src/sim/mission.ts';
import { after, cue, enable, men, passage } from '../01-quiet-hours/passage.ts';
import { areas, held, ladders, lookout, start, toSnow, walls } from './places.ts';
import { walk } from '../06-home-court/walkers.ts';
import { breach } from './breach.ts';
import { extra, upright, watch } from '../06-home-court/nerve.ts';
import { lines } from './lines.ts';
import { mark, since } from '../06-home-court/host.ts';

/** The Guild left one charge, in the alley wall. Light it, get clear, and the wall goes four seconds later. */
const burst: Objective = {
  id: 'Break into the saloon', kind: 'script', area: 'alley', start: [lines.wall, enable('wall/1')],
  update(c) {
    if (!c.used('wall/1')) return;
    mark(c, 'fuse/1');
    if (since(c, 'fuse/1') < 4 || !upright(c)) return;
    breach(c, walls[0]);
    c.act(cue('wall/dust1'));
    c.act({ goto: 'Search the saloon' });
  },
};
/**
 * The other wall is theirs. While the party holds the bar the men next door take a ram to it: three blows, each one worse,
 * and at the fourth it comes in on this side with them behind it. Whoever stood by it to shoot at the windows is thrown.
 */
const blows = [15, 20, 24.5, 28];
function ram(c: MissionContext) {
  blows.forEach((at, i) => {
    if (c.elapsed < at || !mark(c, 'ram/' + i)) return;
    if (i < 3) return c.act(cue('ram/blow' + (i + 1)));
    breach(c, walls[2]);
    c.act(cue('ram/through'));
    c.act({ blast: 'wall3', radius: 2.6, kind: 'boulder', damage: 34 });
    for (const a of [men('pub', 'porter', 1, false), men('pub', 'manAtArms', 2, false), men('pub', 'levy', 3, false)]) c.act(a);
  });
}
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
    enable('awning', false), enable('wall/1', false),
  ],
  props: [
    { id: 'awning', at: 'awning', via: 'shot', radius: 2, actions: [cue('awning/fall'), { blast: 'witness', radius: 3.4, kind: 'boulder', damage: 120 }] },
    { id: 'wall/1', at: 'wall1', via: 'use', radius: 2.6, actions: [cue('wall/fuse')] },
  ],
  objectives: ([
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
    burst,
    // The army has already knocked through from here to the next bar and hung a blanket over the hole.
    passage('Search the saloon', 'saloonBack', 40, 'Fight across the bar', [cue('saloon/jukebox'), { reward: 'ammo', at: 'saloonBack' }], [after(16, men('saloon', 'levy', 3, false)), after(28, cue('saloon/glass')), after(32, men('taproom', 'spearman', 2, false))], {
      checkpoint: true, update(c) { if (mark(c, 'blanket')) breach(c, walls[1]); },
    }),
    passage('Fight across the bar', 'taproom', 62, 'Go through their hole', [men('taproomBack', 'manAtArms', 2, false), men('taproomBack', 'surgeon'), { reward: 'heal', at: 'taproom' }, { reward: 'ammo', at: 'taproomBack' }], [
      after(9, men('streetEast', 'crossbowman', 1, false)), after(17, lines.ram), after(44, men('streetEast', 'levy', 4, false), { reward: 'ammo', at: 'taproom' }),
    ], { checkpoint: true, update(c) { ram(c); extra(c, 38, men('pub', 'hookman', 1, false), men('streetEast', 'spearman', 2, false)); } }),
    { id: 'Go through their hole', kind: 'reach', area: 'pub' },
    passage('Hold the last room', 'pub', 64, 'Let the snow settle', [{ reward: 'heal', at: 'pub' }, { reward: 'ammo', at: 'pub' }, men('streetEast', 'manAtArms', 2, false)], [
      after(14, men('pubBack', 'penitent', 3, false)), after(32, men('streetEast', 'knight', 1, false), men('streetEast', 'priest')), after(50, men('pubBack', 'levy', 5, false)),
    ], { checkpoint: true, update(c) { extra(c, 24, men('pubBack', 'manAtArms', 2, false)); } }),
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
  ] satisfies Objective[]).map((o): Objective => ({ ...o, update(c) { watch(c); if ('update' in o) (o.update as (c: MissionContext) => void)(c); } })),
} satisfies Mission;
