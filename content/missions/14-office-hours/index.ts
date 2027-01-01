import { voices } from './lines.ts';
import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { inside } from '../../../src/sim/region.ts';
import { areas, FELLED, hall, start, starts, structures } from './places.ts';
import { bell, boiler, calm, doors, fired, forging, gun, hammer, impact, keeps, peace, printing, regroup, store, stored } from './works.ts';
import { bound, course, crane, ride } from './crane.ts';
import { bench, off, returnProof, rule, things } from './bench.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { gone, OTHER, stair } from './stair.ts';
import { idle, voice } from './voice.ts';
import { engines, siege } from './siege.ts';
import { life, lifeOff, lifeProps, lifeSetup } from './life.ts';
import set from './set.json' with { type: 'json' };

// Machines, not men. Every workshop that is left alone makes the next fight worse. See PLAN.md, and works.ts for the machines.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });
const free = (c: C) => c.used('chain');
function gunGoal(c: C) {
  if (fired(c) || c.counters['gun/lit'] !== undefined) return null;
  if (c.prop('fuse')?.active && (!c.prop('hoist')?.active || c.used('life/wedge'))) return 'fuse';
  return c.prop('hoist')?.active ? 'hoist' : 'gun';
}
/** A second of it, and not just a corner cut. */
const stays = (c: C) => (c.counters['elsewhere'] = (c.counters['elsewhere'] ?? 0) + 1) > 30;

const smiths: Encounter[] = [
  { id: 'apprentices', contingent: 'guild', units: ['engineer', 'levy', 'engineer'] },
  { id: 'watchmen', contingent: 'guild', units: ['manAtArms', 'spearman', 'climber'] },
  { id: 'pots', contingent: 'guild', units: ['firePot', 'manAtArms', 'levy'] },
  { id: 'carters', contingent: 'redBoar', units: ['looter', 'crossbowman', 'levy'] },
];
const crew: Encounter[] = [
  { id: 'gunners', contingent: 'guild', units: ['engineer', 'manAtArms', 'spearman', 'levy'] },
  { id: 'ropes', contingent: 'guild', units: ['climber', 'climber', 'engineer'] },
];
/** They have learned to hold it the right way round. Not much more. */
const learned: Encounter[] = [
  { id: 'shots', contingent: 'redBoar', units: ['looter', 'looter', 'levy'] },
  { id: 'salvo', contingent: 'redBoar', units: ['looter', 'looter', 'looter', 'sergeant'] },
  { id: 'cover', contingent: 'redBoar', units: ['pavise', 'looter', 'levy'] },
];

/** The machines work in every act, so that they can be broken in any order. */
const works: Beat[] = [alive('stair', stair), alive('crane', crane), alive('doors', doors), alive('bell', bell), alive('boiler', boiler), alive('store', store), alive('gun', gun), alive('impact', impact), alive('keeps', keeps), alive('regroup', regroup), alive('bench', bench), alive('life', life), alive('hammer', hammer), alive('voice', voice), alive('siege', siege)];
/** One attack on the gun, `after` seconds after the chain began to run. With a workshop still working it is a worse one. */
const wave = (id: string, after: number, from: string, still: (c: C) => boolean, bad: UnitId[], good: UnitId[], horn = false): Beat[] =>
  [true, false].map((worse) => ({
    id: id + (worse ? '/worse' : ''),
    when: (c: C) => since(c, 'gun/first') > after && !fired(c) && still(c) === worse && mark(c, 'wave/' + id),
    actions: [{ send: worse ? bad : good, from, horn }],
  }));

export default {
  id: '14-office-hours', supplies: 'army', voices,
  departed: returnProof,
  day: 13,
  contingent: 'guild',
  armedLooters: true,
  start,
  starts,
  yaw: 1.09,
  approach(act, [x, y, z], player) {
    if (act !== 'site' || x < -798.2 || x > -790 || z < 266.3 || z > 270 || y < -1.6 || y > 24.8 || player.velocity[1] < -0.1) return null;
    // From either flight keep the next illuminated landing beyond the rail.
    const floor = Math.floor((y + 1.4 + 0.05) / 4.4) * 4.4 - 1.4;
    const west = z > 268.18;
    if (west ? x < -796.4 : x > -792.6) return null;
    return { at: west ? [-797.2, floor + 3.6, 268.85] : [-791.8, floor + 5.8, 267.35], pull: 0.34, wider: 6, back: -0.3 };
  },
  areas,
  set: set as unknown as Mission['set'],
  structures,
  felled: FELLED,
  course,
  weapons: ['battleRifle', 'autoShotgun', 'knife'],
  objectives: [],
  setup: [
    { weather: 'overcast', hour: 16.5 },
    { person: 'classmate', kind: 'student', at: 'bench' },
    { spawn: { unit: 'siegeTower', at: 'watch', group: 'watch', passive: true } },
    { spawn: { unit: 'sergeant', at: [-651.6, -5.07, 222.4], count: 1, fixed: true, group: 'master', pose: 'talk', yaw: -0.65, wakes: 'hurt' } },
    ...engines,
    { setProp: 'fuse', active: false },
    { setProp: 'aim', active: false },
    ...off,
    ...lifeOff, ...lifeSetup,
    { reward: 'heal', at: 'gallery2' },
    { reward: 'ammo', at: 'receiving' },
    { reward: 'grenadeLauncher', at: 'roof' },
    { reward: 'ammo', at: [-645.3, 4.83, 221.4] },
    { reward: 'brick', at: [-752, -3.3, 293] },
    { reward: 'ammo', at: 'canteen' },
    { reward: 'ammo', at: [-797, 25, 283] },
    { reward: 'heal', at: 'glassStore' },
    { reward: 'brick', at: [-690, 6.78, 178] },
    { reward: 'bottle', at: 'lounge' },
    { reward: 'ammo', at: [-689.1, 6.60, 178] },
    // A player who reached the glass with nothing left can get a shot
    // without entering the store. Keep a second box beyond the doorway.
    { reward: 'ammo', at: [-705, 8.94, 154] },
    { reward: 'ammo', at: [-720, 10.17, 146] },
    { reward: 'heal', at: [-720.6, 10.17, 122] },
  ],
  props: [
    { id: 'chain', at: [-650, -4, 220.4], via: 'use', radius: 2.4, says: 'Hold: break the chain', work: 1.2, actions: [cue('chain/off')] },
    { id: 'printers', at: [-645.13, -4, 219.63], via: 'use', radius: 2.6, says: 'Hold: kill the printers', work: 0.8, actions: [cue('printers/dead')] },
    { id: 'bell', at: [-629.92, -3.8, 206.33], via: 'use', radius: 2.4, says: 'Hold: cut the bell rope', work: 0.8, actions: [cue('bell/off')] },
    { id: 'drums', at: [-713.5, 11.7, 155.3], via: 'shot', radius: 1, actions: [] },
    { id: 'tap', at: hall(1, 1.4, 1.1), via: 'use', radius: 2.4, says: 'Hold: open the tap', work: 1, actions: [] },
    { id: 'hoist', at: [-738.6, 17, 79.6], via: 'use', radius: 2.4, says: 'Start the hoist', work: 0.4, actions: [] },
    { id: 'fuse', at: [-735.6, 16.9, 72.4], via: 'use', radius: 2.2, says: 'Light the fuse', work: 0.5, actions: [] },
    { id: 'aim', at: 'gun', via: 'shot', radius: 0.1, actions: [] },
    ...things,
    ...lifeProps,
  ],
  // One warned shot or throw from the side at a time, also for somebody alone. See src/sim/second.ts.
  second: { from: 1, pause: 10, bows: 0, men: 2, lean: 2 },
  acts: [
    {
      id: 'site',
      goal: 'Climb to the crane',
      // They have a routine. It goes on until somebody sees a stranger, or hears one.
      quiet: true,
      region: ['site', 'street', 'road'],
      // Whoever has fallen down the stair again is shown the stair, and not the load through the ceiling.
      beacon: (c) => ((c.big === 'hook' && c.players.some((p) => p.health > 0 && p.position[1] > 24)) || (!c.big && c.inside('boarding')) ? [-786.3, 25, 266.35] : c.big && c.big !== 'hook' ? bound(c) : gone(c) ? OTHER : 'top'),
      arrive: [cue('film/printer')],
      population: [
        { id: 'yardmen', kind: 'camp', pastime: true, at: 'yard', count: [4, 5, 6, 7], units: ['levy', 'engineer', 'spearman', 'levy'] },
        { id: 'gatemen', kind: 'patrol', pastime: true, at: 'northStreet', count: [3, 4, 5, 6], units: ['sergeant', 'spearman', 'crossbowman'] },
        { id: 'plans', kind: 'camp', pastime: true, at: 'canteen', count: [3, 3, 4, 5], units: ['engineer', 'manAtArms', 'engineer', 'levy'], pose: 'eat' },
        { id: 'sleepers', kind: 'stragglers', at: 'beds', count: 4 },
        { id: 'hoisters', kind: 'guard', at: 'hoistDeck', count: [2, 2, 3, 3], units: ['engineer', 'levy'], pose: 'work' },
        { id: 'boardmen', kind: 'patrol', pastime: true, at: 'boards', count: [2, 3, 3, 4], units: ['manAtArms', 'levy', 'crossbowman'] },
        { id: 'glaziers', kind: 'looters', pastime: true, at: 'glassStore', count: [2, 3, 4, 4], units: ['levy', 'engineer'] },
        { id: 'scaffolders', kind: 'guard', at: 'scaffold', count: [2, 2, 3, 3], units: ['spearman', 'levy'] },
        { id: 'carters', kind: 'patrol', pastime: true, at: 'carts', count: [4, 5, 6, 7], units: ['levy', 'engineer', 'levy'], route: ['carts', 'woodsEast', 'forecourt', 'carts', 'woodsWest'] },
        { id: 'door', kind: 'guard', pastime: true, at: 'forecourt', count: [3, 4, 5, 6], units: ['manAtArms', 'spearman', 'levy'] },
      ],
      pressure: { limit: 5, rest: [32, 48], mix: smiths, mobs: false },
      big: ride,
      beats: [
        ...works,
        { id: 'awake', when: (c) => c.elapsed > 15 && (c.seen || c.noise > 22 || c.elapsed > 110), actions: [{ director: true }] },
        // Somebody has got into Ingram on foot after all and set the prisoner free. Then the mission is there.
        { id: 'opposite', when: (c) => c.big === '' && (c.used('chain') || (['hill', 'lawn'].some((a) => c.inside(a)) && stays(c))), actions: [{ goto: 'forge' }] },
      ],
      nudge: idle,
      done: (c) => c.id === 'site' && c.big === 'over',
    },
    {
      id: 'forge',
      goal: 'Free the student',
      region: ['ingram', 'court', 'street', 'road'],
      beacon: (c) => (free(c) ? null : 'bench'),
      population: [
        { id: 'fire', kind: 'camp', pastime: true, at: 'forge', count: [4, 5, 6, 7], units: ['engineer', 'manAtArms', 'engineer', 'levy'], pose: 'work' },
        { id: 'racks', kind: 'guard', pastime: true, at: 'corridor', count: [2, 3, 3, 4], units: ['manAtArms', 'spearman'] },
        { id: 'printmen', kind: 'guard', pastime: true, at: 'printers', count: [2, 2, 3, 3], units: ['engineer', 'looter'], pose: 'work' },
        { id: 'goods', kind: 'looters', pastime: true, at: 'receiving', count: [2, 3, 4, 4], units: ['levy', 'looter'] },
        { id: 'class', kind: 'camp', at: 'class3', count: [5, 6, 7, 9], units: ['levy', 'priest', 'levy', 'engineer'], pose: 'sit', contingent: 'pilgrims' },
        { id: 'overlook', kind: 'guard', pastime: true, at: 'gallery3', count: [2, 2, 3, 4], units: ['crossbowman'] },
        { id: 'labs', kind: 'looters', pastime: true, at: 'lab2', count: [3, 3, 4, 5], units: ['firePot', 'engineer', 'levy'] },
        { id: 'sleepers', kind: 'stragglers', at: 'lounge', count: 3, contingent: 'pilgrims' },
        { id: 'courtmen', kind: 'patrol', pastime: true, at: 'court', count: [3, 4, 4, 5], units: ['manAtArms', 'crossbowman', 'levy'] },
        { id: 'bellmen', kind: 'guard', at: [-628.6, -5.07, 208.6], count: [1, 1, 2, 2], units: ['engineer'], pose: 'work' },
        { id: 'dockers', kind: 'guard', pastime: true, at: 'dock', count: [2, 3, 4, 4], units: ['levy', 'crossbowman'], pose: 'work' },
        { id: 'roofmen', kind: 'guard', at: 'roof', perch: true, count: [2, 2, 3, 3], units: ['crossbowman', 'levy'] },
      ],
      pressure: { limit: 9, rest: [24, 36], mix: smiths.slice(0, 2) },
      big: rule,
      beats: [
        ...works,
        { id: 'quiet', when: (c) => c.used('bell'), actions: [cue('bell/off')] },
      ],
      nudge: idle,
      done: (c) => since(c, 'boiler/burst') > 3,
    },
    {
      id: 'store',
      goal: 'Blow up the store',
      region: ['hill', 'road'],
      beacon: 'storeWindow',
      arrive: [cue('store/smoke')],
      population: [
        { id: 'chemists', kind: 'camp', pastime: true, at: 'drums', count: [5, 6, 7, 9], units: ['firePot', 'levy', 'engineer', 'levy'], pose: 'work' },
        { id: 'porters', kind: 'patrol', pastime: true, at: 'slope', count: [3, 4, 5, 6], units: ['levy', 'manAtArms', 'levy'], route: ['slope', 'drums', 'vista', 'slope'] },
        { id: 'high', kind: 'guard', pastime: true, at: 'supple', count: [2, 3, 4, 4], units: ['crossbowman', 'spearman'] },
        { id: 'tanks', kind: 'camp', pastime: true, at: 'store', count: [3, 4, 5, 6], units: ['engineer', 'levy', 'firePot'], pose: 'work' },
        { id: 'fumes', kind: 'stragglers', pastime: true, at: 'slope', count: 3 },
      ],
      pressure: { limit: 9, rest: [22, 34], mix: smiths.slice(2) },
      beats: [
        ...works,
        { id: 'with', when: (c) => c.elapsed > 0.3 && free(c), actions: [{ person: 'classmate', to: 'slope', pace: 'run' }] },
      ],
      nudge: idle,
      done: (c) => c.id === 'store' && since(c, 'store/gone') > 3.5,
    },
    {
      id: 'gun',
      goal: 'Turn the cannon around',
      region: ['lawn', 'road'],
      beacon: gunGoal,
      // Whatever has happened below, by now she has got out on her own.
      arrive: [
        { person: 'classmate', to: 'nook', pace: 'run' }, { setProp: 'chain', active: false },
        { reward: 'ammo', at: 'nook' }, { reward: 'ammo', at: [-731, 15.7, 70] }, { reward: 'heal', at: [-740, 15.9, 76] },
        // By the last turn in the hall and on the way back past the hoist.
        { reward: 'ammo', at: [-715, 10.17, 127.5] }, { reward: 'ammo', at: [-736, 15.62, 86] },
      ],
      population: [
        { id: 'gunners', kind: 'camp', at: [-730, 15.5, 73], count: [4, 5, 6, 7], units: ['engineer', 'engineer', 'manAtArms', 'sergeant'], pose: 'work' },
        { id: 'powdermen', kind: 'guard', pastime: true, at: 'wagons', count: [5, 6, 7, 9], units: ['levy', 'engineer', 'spearman', 'levy'], pose: 'work' },
        { id: 'campmen', kind: 'camp', pastime: true, at: 'camp', count: [7, 9, 11, 13], units: ['levy', 'levy', 'priest', 'spearman'], contingent: 'pilgrims' },
        { id: 'feet', kind: 'guard', pastime: true, at: 'watch', count: [3, 4, 5, 6], units: ['manAtArms', 'crossbowman'] },
        { id: 'walkers', kind: 'patrol', pastime: true, at: 'walk', count: [3, 4, 5, 6], units: ['manAtArms', 'levy', 'crossbowman'] },
      ],
      pressure: { limit: 6, rest: [24, 34], mix: crew, mobs: false, goals: ['hold', 'burn', 'kill'], things: { hold: 'hoist', burn: 'gun' } },
      beats: [
        ...works,
        // What there is to do just now. While the barrel comes round by itself nobody can turn anything, and the old goal still said so.
        alive('goal', (c) => {
          const { objective } = host(c).s;
          if (objective?.id !== 'gun') return;
          const at = gunGoal(c);
          objective.goal = at === null ? 'Get clear' : at === 'hoist' ? 'Turn the cannon around' : at === 'fuse' ? 'Light the fuse' : 'Guard the hoist';
          objective.target = at && [...areas[at].center];
        }),
        ...wave('first', 3, 'encino', forging, ['knight', 'manAtArms', 'manAtArms', 'engineer'], ['levy', 'spearman', 'levy', 'engineer']),
        ...wave('second', 12, 'scienceLot', printing, ['crossbowman', 'crossbowman', 'pavise', 'looter'], ['levy', 'crossbowman', 'levy']),
        ...wave('third', 23, 'walk', forging, ['porter', 'knight', 'levy', 'levy'], ['porter', 'levy', 'levy'], true),
        // What the store would have given them comes last, when the barrel is almost round.
        { id: 'fourth', when: (c) => since(c, 'gun/first') > 31 && !fired(c) && stored(c), actions: [{ send: ['firePot', 'siphoneer', 'levy'], from: 'encino' }] },
      ],
      nudge: idle,
      done: (c) => since(c, 'gun/hits') > 5.5,
    },
    {
      id: 'learned',
      goal: 'Run for the lamp',
      // Every act may use these streets. Only the gun makes them the way home.
      enter: 'done',
      region: ['road', 'lawn'],
      beacon: 'inside',
      breath: 8,
      arrive: [{ weather: 'clear', hour: 17.1 }, { person: 'classmate', to: 'inside', pace: 'run' }, { reward: 'ammo', at: 'bend' }, { reward: 'heal', at: 'comanche' }, cue('door/lamp')],
      population: [
        { id: 'bendmen', kind: 'guard', pastime: true, at: 'bend', count: [3, 4, 5, 6], units: ['looter', 'levy', 'looter'], contingent: 'redBoar' },
        { id: 'roadmen', kind: 'patrol', pastime: true, at: 'comanche', count: [4, 5, 6, 7], units: ['looter', 'manAtArms', 'looter', 'levy'], contingent: 'redBoar' },
      ],
      cars: ['pickup'],
      pressure: { limit: 9, rest: [10, 18], mix: learned },
      beats: [
        ...works,
        { id: 'pots', when: (c) => stored(c) && !!c.near('comanche', 30), actions: [{ send: ['firePot', 'firePot', 'levy'], from: 'lower' }] },
        { id: 'printed', when: (c) => printing(c) && !!c.near('bend', 30), actions: [{ send: ['looter', 'looter', 'looter', 'sergeant'], from: 'comanche', contingent: 'redBoar' }] },
        { id: 'close', when: (c) => !!c.near('door', 16) && (calm(c), true), actions: [{ director: false }] },
      ],
      nudge: idle,
      done: (c) => {
        if (c.id !== 'learned' || !c.inside('inside')) return false;
        const student = c.person('classmate');
        // Somebody reaches the lamp, the others make it to the porch.
        // They needn't all stand on the same patch beside the table.
        const [x, y, z] = areas.door.center;
        return !!student && !student.down && inside(areas.inside, ...student.position) &&
          c.players.every(p => p.health <= 0 || Math.hypot(p.position[0] - x, p.position[1] - y, p.position[2] - z) < 16);
      },
    },
    {
      id: 'last',
      // One second between the last step and the ending, so that nobody dies while it plays.
      enter: 'done',
      region: ['inside'],
      beacon: () => null,
      quiet: true,
      arrive: [{ director: false }],
      beats: [alive('peace', (c) => peace(c, areas.door.center, 30))],
      done: (c) => c.id === 'last' && c.elapsed > 0.8,
    },
  ],
} satisfies Mission;
