import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { areas, hall, start, starts, structures } from './places.ts';
import { aimed, bell, boiler, calm, doors, fired, forging, gun, impact, peace, printing, regroup, store, stored } from './works.ts';
import { course, crane, loadAt, ride } from './crane.ts';
import { bench, off, rule, things } from './bench.ts';
import { mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { life, lifeOff, lifeProps, lifeSetup } from './life.ts';

// Machines, not men. Every workshop that is left alone makes the next fight worse. See PLAN.md, and works.ts for the machines.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });
const free = (c: C) => c.used('chain');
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
  ...smiths,
];
/** They have learned to hold it the right way round. Not much more. */
const learned: Encounter[] = [
  { id: 'shots', contingent: 'redBoar', units: ['looter', 'looter', 'levy'] },
  { id: 'salvo', contingent: 'redBoar', units: ['looter', 'looter', 'looter', 'sergeant'] },
  { id: 'cover', contingent: 'redBoar', units: ['pavise', 'looter', 'levy'] },
];

/** The machines work in every act, so that they can be broken in any order. */
const works: Beat[] = [alive('crane', crane), alive('doors', doors), alive('bell', bell), alive('boiler', boiler), alive('store', store), alive('gun', gun), alive('impact', impact), alive('regroup', regroup), alive('bench', bench), alive('life', life)];
const after: Beat[] = [
  { id: 'boom', when: (c) => since(c, 'boiler/burst') > 1.6 && mark(c, 'said/boom'), actions: [lines.boom] },
  { id: 'gone', when: (c) => since(c, 'store/gone') > 2.6 && mark(c, 'said/gone'), actions: [lines.gone] },
  { id: 'printed', when: (c) => c.used('printers') && mark(c, 'said/printers'), actions: [lines.printers] },
];
/** One attack on the gun, `after` seconds after the chain began to run. With a workshop still working it is a worse one. */
const wave = (id: string, after: number, from: string, still: (c: C) => boolean, bad: UnitId[], good: UnitId[], horn = false): Beat[] =>
  [true, false].map((worse) => ({
    id: id + (worse ? '/worse' : ''),
    when: (c: C) => since(c, 'gun/first') > after && !fired(c) && still(c) === worse,
    actions: [{ send: worse ? bad : good, from, horn }],
  }));

export default {
  id: '14-office-hours',
  day: 13,
  contingent: 'guild',
  armedLooters: true,
  start,
  starts,
  yaw: 1.09,
  areas,
  structures,
  course,
  weapons: ['battleRifle', 'autoShotgun', 'knife'],
  objectives: [],
  setup: [
    { weather: 'overcast', hour: 16.5 },
    { person: 'classmate', kind: 'student', at: 'bench' },
    { spawn: { unit: 'siegeTower', at: 'watch', group: 'watch', passive: true } },
    { spawn: { unit: 'sergeant', at: [-651.6, -5.07, 222.4], count: 1, fixed: true, group: 'master', pose: 'talk', yaw: -0.65, wakes: 'hurt' } },
    { setProp: 'fuse', active: false },
    { setProp: 'aim', active: false },
    ...off,
    ...lifeOff, ...lifeSetup,
    { reward: 'heal', at: 'gallery2' },
    { reward: 'ammo', at: 'receiving' },
    { reward: 'grenadeLauncher', at: 'roof' },
    { reward: 'ammo', at: 'class3' },
    { reward: 'brick', at: [-752, -3.3, 293] },
    { reward: 'ammo', at: 'canteen' },
    { reward: 'ammo', at: [-797, 25, 283] },
    { reward: 'heal', at: 'glassStore' },
    { reward: 'brick', at: 'slope' },
    { reward: 'bottle', at: 'lounge' },
    { reward: 'ammo', at: 'slope' },
    { reward: 'heal', at: 'supple' },
  ],
  props: [
    { id: 'chain', at: [-650, -4, 220.4], via: 'use', radius: 2.4, work: 2.2, actions: [cue('chain/off')] },
    { id: 'printers', at: [-645.13, -4, 219.63], via: 'use', radius: 2.6, work: 1.2, actions: [cue('printers/dead')] },
    { id: 'bell', at: [-629.92, -3.8, 206.33], via: 'use', radius: 2.4, work: 1, actions: [cue('bell/off')] },
    { id: 'drums', at: [-713.5, 11.7, 155.3], via: 'shot', radius: 1, actions: [] },
    { id: 'tap', at: hall(1, 1.4, 1.1), via: 'use', radius: 2.4, work: 1.4, actions: [] },
    { id: 'hoist', at: [-738.6, 17, 79.6], via: 'use', radius: 2.4, work: 0.5, actions: [] },
    { id: 'fuse', at: [-735.6, 16.9, 72.4], via: 'use', radius: 2.2, work: 0.7, actions: [] },
    { id: 'aim', at: 'gun', via: 'shot', radius: 0.1, actions: [] },
    ...things,
    ...lifeProps,
  ],
  acts: [
    {
      id: 'site',
      goal: 'Up to the crane',
      // They have a routine. It goes on until somebody sees a stranger, or hears one.
      quiet: true,
      region: ['site', 'street', 'road'],
      beacon: (c) => (c.big === 'hook' ? [-787.3, 25, 266.35] : c.big ? null : 'top'),
      arrive: [cue('film/printer')],
      population: [
        { id: 'yardmen', kind: 'camp', at: 'yard', count: [4, 5, 6, 7], units: ['levy', 'engineer', 'spearman', 'levy'] },
        { id: 'gatemen', kind: 'patrol', at: 'northStreet', count: [3, 4, 5, 6], units: ['sergeant', 'spearman', 'crossbowman'] },
        { id: 'plans', kind: 'camp', at: 'canteen', count: [3, 3, 4, 5], units: ['engineer', 'manAtArms', 'engineer', 'levy'], pose: 'eat' },
        { id: 'sleepers', kind: 'stragglers', at: 'beds', count: 4 },
        { id: 'hoisters', kind: 'guard', at: 'hoistDeck', count: [2, 2, 3, 3], units: ['engineer', 'levy'], pose: 'work' },
        { id: 'boardmen', kind: 'patrol', at: 'boards', count: [2, 3, 3, 4], units: ['manAtArms', 'levy', 'crossbowman'] },
        { id: 'glaziers', kind: 'looters', at: 'glassStore', count: [2, 3, 4, 4], units: ['levy', 'engineer'] },
        { id: 'scaffolders', kind: 'guard', at: 'scaffold', count: [2, 2, 3, 3], units: ['spearman', 'levy'] },
        { id: 'carters', kind: 'patrol', at: 'carts', count: [4, 5, 6, 7], units: ['levy', 'engineer', 'levy'], route: ['carts', 'woodsEast', 'forecourt', 'carts', 'woodsWest'] },
        { id: 'door', kind: 'guard', at: 'forecourt', count: [3, 4, 5, 6], units: ['manAtArms', 'spearman', 'levy'] },
      ],
      pressure: { limit: 5, rest: [32, 48], mix: smiths, mobs: false },
      big: ride,
      beats: [
        ...works,
        { id: 'beat', once: false, when: (c) => forging(c) && c.elapsed % 2.4 > 2.2, actions: [cue('forge/hammer')] },
        { id: 'what', when: (c) => c.elapsed > 13.5, actions: [lines.hammer] },
        { id: 'barred', gap: 3.5, when: (c) => c.elapsed > 17, actions: [lines.barred] },
        { id: 'idea', gap: 3.5, when: (c) => c.elapsed > 21, actions: [lines.crane] },
        { id: 'awake', when: (c) => c.elapsed > 15 && (c.seen || c.noise > 22 || c.elapsed > 110), actions: [{ director: true }] },
        // Somebody has got into Ingram on foot after all and set the prisoner free. Then the mission is there.
        { id: 'opposite', when: (c) => c.big === '' && (c.used('chain') || (['hill', 'lawn'].some((a) => c.inside(a)) && stays(c))), actions: [{ goto: 'forge' }] },
      ],
      nudge: () => [lines.idleSite],
      done: (c) => c.id === 'site' && c.big === 'over',
    },
    {
      id: 'forge',
      goal: 'Break the chain',
      region: ['ingram', 'court', 'street', 'road'],
      beacon: (c) => (free(c) ? null : 'bench'),
      population: [
        { id: 'fire', kind: 'camp', at: 'forge', count: [4, 5, 6, 7], units: ['engineer', 'manAtArms', 'engineer', 'levy'], pose: 'work' },
        { id: 'racks', kind: 'guard', at: 'corridor', count: [2, 3, 3, 4], units: ['manAtArms', 'spearman'] },
        { id: 'printmen', kind: 'guard', at: 'printers', count: [2, 2, 3, 3], units: ['engineer', 'looter'], pose: 'work' },
        { id: 'goods', kind: 'looters', at: 'receiving', count: [2, 3, 4, 4], units: ['levy', 'looter'] },
        { id: 'class', kind: 'camp', at: 'class3', count: [5, 6, 7, 9], units: ['levy', 'priest', 'levy', 'engineer'], pose: 'sit', contingent: 'pilgrims' },
        { id: 'overlook', kind: 'guard', at: 'gallery3', count: [2, 2, 3, 4], units: ['crossbowman'] },
        { id: 'labs', kind: 'looters', at: 'lab2', count: [3, 3, 4, 5], units: ['firePot', 'engineer', 'levy'] },
        { id: 'sleepers', kind: 'stragglers', at: 'lounge', count: 3, contingent: 'pilgrims' },
        { id: 'courtmen', kind: 'patrol', at: 'court', count: [3, 4, 4, 5], units: ['manAtArms', 'crossbowman', 'levy'] },
        { id: 'bellmen', kind: 'guard', at: [-628.6, -5.07, 208.6], count: [1, 1, 2, 2], units: ['engineer'], pose: 'work' },
        { id: 'dockers', kind: 'guard', at: 'dock', count: [2, 3, 4, 4], units: ['levy', 'crossbowman'], pose: 'work' },
        { id: 'roofmen', kind: 'guard', at: 'roof', perch: true, count: [2, 2, 3, 3], units: ['crossbowman', 'levy'] },
      ],
      pressure: { limit: 9, rest: [24, 36], mix: smiths },
      big: rule,
      beats: [
        ...works,
        // The hammer rests while they talk.
        { id: 'beat', once: false, when: (c) => forging(c) && (c.big === '' || c.big === 'over') && c.elapsed % 2.4 > 2.2, actions: [cue('forge/hammer')] },
        { id: 'runs', when: (c) => since(c, 'bell/seen') > 0.6 && c.alive('bellmen') > 0, actions: [lines.bell] },
        { id: 'rung', when: (c) => since(c, 'bell/rung') > 1.4, actions: [lines.rung] },
        { id: 'heard', when: (c) => !free(c) && c.big === '' && !!c.near('bench', 26), actions: [lines.heard] },
        { id: 'seen', gap: 3, when: (c) => !free(c) && c.big === 'over' && !!c.near('bench', 11), actions: [lines.seen] },
        { id: 'quiet', when: (c) => c.used('bell'), actions: [cue('bell/off')] },
        ...after,
      ],
      nudge: () => [lines.idleForge],
      done: (c) => since(c, 'boiler/burst') > 3,
    },
    {
      id: 'store',
      goal: 'The yellow smoke',
      region: ['hill', 'road'],
      beacon: 'storeWindow',
      arrive: [cue('store/smoke')],
      population: [
        { id: 'chemists', kind: 'camp', at: 'drums', count: [5, 6, 7, 9], units: ['firePot', 'levy', 'engineer', 'levy'], pose: 'work' },
        { id: 'porters', kind: 'patrol', at: 'slope', count: [3, 4, 5, 6], units: ['levy', 'manAtArms', 'levy'], route: ['slope', 'drums', 'vista', 'slope'] },
        { id: 'high', kind: 'guard', at: 'supple', count: [2, 3, 4, 4], units: ['crossbowman', 'spearman'] },
        { id: 'tanks', kind: 'camp', at: 'store', count: [3, 4, 5, 6], units: ['engineer', 'levy', 'firePot'], pose: 'work' },
        { id: 'fumes', kind: 'stragglers', at: 'slope', count: 3 },
      ],
      pressure: { limit: 9, rest: [22, 34], mix: smiths },
      beats: [
        ...works,
        ...after,
        { id: 'with', when: (c) => c.elapsed > 0.3 && free(c), actions: [{ person: 'classmate', to: 'slope', pace: 'run' }] },
        { id: 'what', gap: 2, when: (c) => c.elapsed > 3 && free(c) && stored(c), actions: [lines.store] },
        { id: 'far', gap: 3, when: (c) => !!c.looks('storeWindow', 45) && stored(c) && free(c), actions: [lines.far] },
      ],
      nudge: () => [lines.idleStore],
      done: (c) => c.id === 'store' && since(c, 'store/gone') > 3.5,
    },
    {
      id: 'gun',
      goal: 'Turn it round',
      region: ['lawn', 'road'],
      beacon: (c) => (fired(c) ? null : c.prop('fuse')?.active && aimed(c) >= 0 && !c.prop('hoist')?.active && (c.counters['gun/runs'] ?? 0) === 0 ? 'fuse' : c.prop('hoist')?.active ? 'hoist' : 'gun'),
      // Whatever has happened below, by now she has got out on her own.
      arrive: [{ person: 'classmate', to: 'nook', pace: 'run' }, { setProp: 'chain', active: false }, { reward: 'ammo', at: 'nook' }, { reward: 'ammo', at: [-731, 15.7, 70] }, { reward: 'heal', at: [-740, 15.9, 76] }],
      population: [
        { id: 'gunners', kind: 'camp', at: [-730, 15.5, 73], count: [4, 5, 6, 7], units: ['engineer', 'engineer', 'manAtArms', 'sergeant'], pose: 'work' },
        { id: 'powdermen', kind: 'guard', at: 'wagons', count: [5, 6, 7, 9], units: ['levy', 'engineer', 'spearman', 'levy'], pose: 'work' },
        { id: 'campmen', kind: 'camp', at: 'camp', count: [7, 9, 11, 13], units: ['levy', 'levy', 'priest', 'spearman'], contingent: 'pilgrims' },
        { id: 'feet', kind: 'guard', at: 'watch', count: [3, 4, 5, 6], units: ['manAtArms', 'crossbowman'] },
        { id: 'walkers', kind: 'patrol', at: 'walk', count: [3, 4, 5, 6], units: ['manAtArms', 'levy', 'crossbowman'] },
      ],
      pressure: { limit: 6, rest: [24, 34], mix: crew, mobs: false, goals: ['hold', 'burn', 'kill'], things: { hold: 'hoist', burn: 'gun' } },
      beats: [
        ...works,
        ...after,
        { id: 'see', when: (c) => !!c.looks([-734, 17.6, 76], 80), actions: [lines.gun] },
        { id: 'how', gap: 3, when: (c) => !!c.near('gun', 34) && !fired(c), actions: [lines.hoist] },
        ...wave('first', 3, 'encino', forging, ['knight', 'manAtArms', 'manAtArms', 'engineer'], ['levy', 'spearman', 'levy', 'engineer']),
        ...wave('second', 12, 'scienceLot', printing, ['crossbowman', 'crossbowman', 'pavise', 'looter'], ['levy', 'crossbowman', 'levy']),
        ...wave('third', 23, 'walk', forging, ['porter', 'knight', 'levy', 'levy'], ['porter', 'levy', 'levy'], true),
        // What the store would have given them comes last, when the barrel is almost round.
        { id: 'fourth', when: (c) => since(c, 'gun/first') > 31 && !fired(c) && stored(c), actions: [{ send: ['firePot', 'siphoneer', 'levy'], from: 'encino' }] },
      ],
      nudge: () => [lines.idleGun],
      done: (c) => since(c, 'gun/hits') > 5.5,
    },
    {
      id: 'learned',
      goal: 'McCoy, the lamp',
      // Every act may use these streets. Only the gun makes them the way home.
      enter: 'done',
      region: ['road', 'lawn'],
      beacon: 'inside',
      breath: 8,
      arrive: [{ weather: 'clear', hour: 17.1 }, { person: 'classmate', to: 'inside', pace: 'run' }, { reward: 'ammo', at: 'bend' }, { reward: 'heal', at: 'comanche' }, cue('door/lamp')],
      population: [
        { id: 'bendmen', kind: 'guard', at: 'bend', count: [3, 4, 5, 6], units: ['looter', 'levy', 'looter'], contingent: 'redBoar' },
        { id: 'roadmen', kind: 'patrol', at: 'comanche', count: [4, 5, 6, 7], units: ['looter', 'manAtArms', 'looter', 'levy'], contingent: 'redBoar' },
        { id: 'lastmen', kind: 'guard', at: 'lower', count: [3, 4, 5, 6], units: ['looter', 'pavise', 'levy'], contingent: 'redBoar' },
      ],
      cars: ['pickup'],
      pressure: { limit: 9, rest: [10, 18], mix: learned },
      beats: [
        ...works,
        { id: 'where', when: (c) => c.elapsed > 2, actions: [lines.door] },
        { id: 'pots', when: (c) => stored(c) && !!c.near('comanche', 30), actions: [{ send: ['firePot', 'firePot', 'levy'], from: 'lower' }] },
        { id: 'printed', when: (c) => printing(c) && !!c.near('bend', 30), actions: [{ send: ['looter', 'looter', 'looter', 'sergeant'], from: 'comanche', contingent: 'redBoar' }] },
        { id: 'bang', gap: 2, when: (c) => c.elapsed > 9 && c.seen, actions: [lines.shot] },
        { id: 'eyes', gap: 7, when: (c) => c.elapsed > 18 && c.seen, actions: [lines.bad] },
        { id: 'close', when: (c) => !!c.near('door', 16) && (calm(c), true), actions: [{ director: false }] },
      ],
      nudge: () => [lines.idleRoad],
      done: (c) => c.id === 'learned' && c.inside('inside'),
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
