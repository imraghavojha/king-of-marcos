import type { Action, Encounter, Group, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, bars, building, gaps, ON_THE_WAY_HOME, rooms, seats, start, structures } from './places.ts';
import { aboard, bus, readyToLeave, cast, marks, depart, evening, everybody, freed, next, onBoards, onstage, stopped, ties } from './show.ts';
import { RACKS, WORN, costume, loud } from './wardrobe.ts';
import { death, fall } from './big.ts';
import { passed, queueUp } from './call.ts';
import { handles, peopled, tables } from './life.ts';
import { over, pool, real, whisper } from './scenes.ts';
import { hint, hits, silenced, target } from './fight.ts';
import { corner } from './walk.ts';
import { stagePoint } from './machines.ts';
import { course, PROMPT } from './sets.ts';
import { lines, voices } from './lines.ts';
import set from './set.json' with { type: 'json' };

// A theatre on an island, and a play about how you died. Get the four off the stage and across the water, any way you like.
// See PLAN.md and plan.png. The evening itself is in show.ts.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const enable = (setProp: string, active = true): Action => ({ setProp, active });
/** Runs the evening in whatever act this is. A beat's condition is asked every tick, so this one never comes true. */
const always = { id: 'evening', when: (c: C) => (evening(c), false), actions: [] };
/** All acts populate at load. These same people stay through wardrobe, inspection and the play. */
const HOUSE: Group[] = [
    { id: 'lobby', kind: 'guard', pastime: true, at: areas.boxOffice.center, count: [2, 2, 3, 3], units: ['manAtArms', 'levy'] },
    { id: 'carpenters', kind: 'stragglers', pastime: true, at: areas.shop.center, count: 1, units: ['engineer'], pose: 'sit' },
    { id: 'lampCrew', kind: 'guard', at: areas.booth.center, count: 2, units: ['engineer', 'levy'], pose: 'work' },
    // Beside the west partition, leaving the dock and the ramp free for the inspection.
    { id: 'wings', kind: 'guard', pastime: true, at: [137.9, -35.29, 254.2], count: [2, 2, 3, 4], units: ['sergeant', 'manAtArms'] },
    { id: 'props', kind: 'stragglers', pastime: true, at: areas.dockEast.center, count: 1, units: ['levy'] },
    { id: 'studio', kind: 'camp', pastime: true, at: areas.studio.center, count: [3, 4, 5, 6], pose: 'eat' },
];
/** At the foot of the stage, behind the west wing. */
const wings = 'dockWest';
/** Where an act begins that is entered by itself. The goals lead round corners from wherever somebody stands, and nobody stands anywhere yet:
 * the line is on the dock and not on the two sides of the solid costume rail, the play is on the boards. */
const LINE = areas.dockWest.center, BOARDS = areas.lectern.center;
/** The light. While there is none, where he reads. */
const light = (c: C) => {
  if (real(c)) return null;
  const spot = pool(c);
  if (c.players.some(onBoards)) return spot;
  return corner(c, spot ?? areas.lectern.center);
};
function wardrobe(c: C) {
  const worn = costume(c), o = host(c).s.objective;
  if (o?.id === 'wardrobe') o.goal = worn ? 'Join the backstage line' : 'Find a costume';
  return corner(c, worn ? areas.dockWest.center : areas.dressingA.center);
}
const outOfDoors = (c: C) => c.players.some((p) => p.health > 0) && c.players.every((p) => p.health <= 0 || Math.hypot(p.position[0] - 147, p.position[2] - 259.5) > 25);
/** Somebody is out on the causeway or at the doors: the way home has begun. */
const leaving = (c: C) => c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - 147, p.position[2] - 259.5) > 25);
const household: Encounter[] = [
  { id: 'ushers', contingent: 'household', units: ['manAtArms', 'levy', 'levy', 'spearman'] },
  { id: 'watch', contingent: 'household', units: ['sergeant', 'spearman', 'spearman', 'crossbowman'] },
  { id: 'stagehands', contingent: 'guild', units: ['engineer', 'hookman', 'levy', 'levy'] },
  { id: 'devout', contingent: 'pilgrims', units: ['penitent', 'levy', 'penitent'] },
];
const chase: Encounter[] = [
  ...household,
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry'] },
  { id: 'hounds', contingent: 'orsola', units: ['dog', 'dog', 'spearman'] },
  { id: 'guard', contingent: 'household', units: ['knight', 'manAtArms', 'manAtArms', 'drummer'] },
];

export default {
  id: '08-command-performance', supplies: 'lean', voices, day: 6, contingent: 'household', start, yaw: -1.42, areas, course: { ...course, pieces: [...course.pieces!, ...tables] }, set: set as unknown as Mission['set'], structures, objectives: [],
  felled: ON_THE_WAY_HOME,
  // Whoever is on the stage plays on, and the house stays in its seats until the play tells it otherwise.
  unmoved: ['company', 'extras', 'herald/company', 'seats*', 'life/*', 'inspector'],
  setup: [
    { weather: 'clear', hour: 17.65 },
    { collapse: building, panels: gaps },
    { collapse: building, panels: [PROMPT.slab], alone: true },
    { vehicle: 'bus', at: 'busStop', yaw: 1.6, tag: 'bus' },
    ...seats.map((at, i): Action => ({ spawn: { at, unit: 'levy', pose: 'spectate', group: 'seats' + [0, 1, 1, 2, 1, 3][i % 6], yaw: 0.145, fixed: true } })),
    { spawn: { at: 'lectern', unit: 'boss', boss: 'herald', pose: 'talk', group: 'herald' } },
    ...cast.map((person, i): Action => ({ person, kind: 'neighbour', at: marks([141.6, -33.67, 254.35], i), hideAt: rooms[i] })),
    ...peopled,
    { person: 'driver', kind: 'neighbour', at: [144.5, -36.32, 321.2] },
    ...['weight', 'spot', 'mark', 'mark2', 'bolt', 'thrown', ...WORN.map((w) => 'worn/' + w)].map((id) => enable(id, false)),
    { reward: 'ammo', at: 'gantryWest' }, { reward: 'heal', at: 'dressingA' }, { reward: 'ammo', at: 'shop' }, { reward: 'heal', at: 'wingL' }, { reward: 'ammo', at: 'wingR' }, { reward: 'heal', at: 'catwalkEast' },
    // One small box behind each flat, one beside the west trap and
    // one below the boards, before the rail with the ropes. Open from the start, even if the play goes on.
    { reward: 'ammo', at: [141.5, -33.67, 257] }, { reward: 'ammo', at: [138.1, -35.29, 257.35] },
    { reward: 'ammo', at: [148, -33.67, 254] }, { reward: 'ammo', at: [143, -33.67, 254] },
    // Both sides of the last doors, before anybody commits to the causeway.
    { reward: 'ammo', at: [140.14, -35.29, 275.3] }, { reward: 'ammo', at: [148, -35.29, 274] },
    { reward: 'ammo', at: 'northBank' }, { reward: 'heal', at: 'southBank' }, { reward: 'ammo', at: 'southBank' },
  ],
  props: [
    // Everything that hangs, turns, drops or opens. All of it works from the first minute.
    ...[0, 1, 2].map((n) => ({ id: 'fly/' + n, at: 'bar' + n, via: 'shot' as const, radius: 1.2, actions: [{ collapse: building, panels: [bars[n]] }, cue('fly/fall' + n)] })),
    { id: 'rig/swing', says: 'Swing bridge', at: 'swingRope', via: 'use', radius: 3, repeat: true, actions: [enable('rig/swing', false), cue('rig/swung')] },
    { id: 'rig/deck', says: 'Turn stage', at: 'crank', via: 'use', radius: 3, repeat: true, actions: [enable('rig/deck', false), cue('rig/turned')] },
    { id: 'rig/weight', says: 'Drop weight', at: 'weightRope', via: 'use', radius: 2.2, repeat: true, actions: [enable('rig/weight', false)] },
    { id: 'lever', says: 'Open trapdoor', at: 'lever', via: 'use', radius: 2.6, repeat: true, actions: [enable('lever', false)] },
    ...ties.map((id, i) => ({ id, at: stagePoint(4 * (i - 1), 3, 5), via: 'shot' as const, radius: 0.55, actions: [cue('tie/cut')] })),
    { id: 'board', says: 'Kill the lights', at: 'dimmer', via: 'use', radius: 2.4, actions: [cue('booth/dark')] },
    // Getting dressed takes a moment, and one can change one's mind.
    ...RACKS.map(({ part, at }) => ({ id: 'coat/' + part, at, via: 'use' as const, radius: 2.2, repeat: true, work: 0.7, says: 'Change costume', actions: [] })),
    ...handles,
    // Not targets. They carry the light, the falling weight and the middle of the play to the client.
    { id: 'spot', at: 'lectern', via: 'shot', radius: 0.001, repeat: true, actions: [] },
    { id: 'weight', at: 'lectern', via: 'shot', radius: 0.001, repeat: true, actions: [] },
    { id: 'mark', at: 'lectern', via: 'shot', radius: 0.001, repeat: true, actions: [] },
    // Held, it keeps the flap shut that his company comes through. Alone one jams it with a broom, which takes a while.
    { id: 'bolt', at: 'bolt', via: 'use', radius: 2, says: 'Jam the flap', hold: { open: [{ piece: 'flap', do: 'open' }], shut: [{ piece: 'flap', do: 'shut' }], lasts: 3, wedge: 2.5 }, actions: [{ piece: 'flap', do: 'open' }, enable('bolt', false)] },
    { id: 'mark2', at: 'lectern', via: 'shot', radius: 0.001, repeat: true, actions: [] },
    ...WORN.map((w) => ({ id: 'worn/' + w, at: 'lectern', via: 'shot' as const, radius: 0.001, repeat: true, actions: [] })),
    { id: 'thrown', at: 'lectern', via: 'shot', radius: 0.001, repeat: true, actions: [] },
  ],
  acts: [
    {
      id: 'queue', goal: 'Reach the theatre', region: ['pond'], beacon: (c) => corner(c, areas.lobby.center), quiet: true,
      arrive: [cue('film/playbill'), cue('play/drum')],
      population: [
        { id: 'guests', kind: 'patrol', pastime: true, at: 'westBank', count: [3, 4, 5, 6], units: ['levy'], route: ['westBank', 'westBridge', 'forecourt'] },
        { id: 'late', kind: 'stragglers', pastime: true, at: 'forecourt', count: [2, 3, 3, 4], units: ['levy'], pose: 'talk' },
        { id: 'ushersWest', kind: 'guard', pastime: true, at: areas.westDoor.center, count: 2, units: ['manAtArms', 'levy'], yaw: 1.4 },
        { id: 'ushersNorth', kind: 'guard', pastime: true, at: areas.northDoor.center, count: 2, units: ['levy', 'spearman'], yaw: 0 },
        { id: 'ushersSouth', kind: 'stragglers', pastime: true, at: areas.southDoor.center, count: 2, units: ['levy'], yaw: Math.PI },
        { id: 'ushersEast', kind: 'guard', pastime: true, at: areas.eastDoor.center, count: 2, units: ['manAtArms', 'levy'], yaw: -1.6 },
        { id: 'camp', kind: 'camp', pastime: true, at: 'northBank', count: [5, 7, 9, 10] },
        { id: 'mounts', kind: 'horses', at: [126, -35.8, 192], count: 2 },
        { id: 'carters', kind: 'camp', pastime: true, at: 'eastBank', count: [4, 5, 6, 7], units: ['engineer', 'levy', 'porter', 'levy'], pose: 'work' },
        { id: 'fishers', kind: 'stragglers', at: [118, -35.7, 316], count: 2, units: ['levy'] },
        // The same way round, half a lap apart, so that they never meet.
        { id: 'round', kind: 'patrol', pastime: true, at: 'southBank', count: [3, 4, 4, 5], route: ['southBank', 'eastBank', 'northBank', 'westBank'], units: ['sergeant', 'spearman', 'levy'] },
        { id: 'roundNorth', kind: 'patrol', pastime: true, at: 'northBank', count: [3, 4, 4, 5], route: ['northBank', 'westBank', 'southBank', 'eastBank'], units: ['sergeant', 'spearman', 'levy'] },
      ],
      beats: [
        always,
        { id: 'bill', when: (c) => !!c.near([94, -34.6, 267.6], 5), actions: [cue('moment/playbill'), lines.bill] },
        { id: 'laugh', gap: 5, when: (c) => c.elapsed > 14, actions: [cue('house/laugh'), lines.laugh] },
        { id: 'raised', when: (c) => c.seen || c.noise > 30, actions: [{ director: true }] },
      ],
      pressure: { limit: 8, rest: [25, 40], mix: household },
      nudge: () => [cue('house/laugh'), lines.idleOutside],
      done: (c) => c.inside('theatre'),
    },
    {
      id: 'wardrobe', goal: 'Find a costume', region: ['pond'], beacon: wardrobe, quiet: true,
      population: HOUSE,
      beats: [
        always,
        { id: 'laugh', gap: 6, once: false, when: (c) => !stopped(c) && ((c.tick / 30) % 23) < 1, actions: [cue('house/laugh')] },
        { id: 'places', gap: 1.5, when: (c) => costume(c) && !loud(c), actions: [cue('stage/calls'), lines.places] },
      ],
      pressure: { limit: 12, rest: [20, 35], mix: household },
      nudge: (c) => [costume(c) ? lines.places : lines.idleWardrobe],
      // In a costume and at the stairs, or on that stage in whatever they have on.
      done: (c) => stopped(c) || c.players.some(onBoards) || (costume(c) && !!c.near(wings, 3.2)),
    },
    {
      id: 'call', resumeAt: LINE, goal: 'Stand in line', region: ['pond'], enter: 'done', beacon: queueUp, quiet: true,
      beats: [always], pressure: { limit: 12, rest: [20, 35], mix: household },
      nudge: (c) => c.near('dockWest', 4) || passed(c) ? [] : [lines.places],
      done: (c) => passed(c) || (c.id === 'call' && loud(c)),
    },
    {
      id: 'play', goal: 'Take their places', region: ['pond'], beacon: (c) => { const actor = onstage(c); return c.id === 'play' && actor && !c.players.some(onBoards) ? corner(c, actor) : actor; }, quiet: true,
      beats: [
        always,
        { id: 'us', when: (c) => !!c.looks([146.4, -32.6, 258], 26), actions: [cue('moment/play'), lines.us] },
        { id: 'laugh', gap: 6, once: false, when: (c) => !stopped(c) && ((c.tick / 30) % 41) < 1, actions: [cue('house/laugh')] },
        { id: 'lever', when: (c) => !!c.near('lever', 3) && !stopped(c), actions: [lines.trapdoor] },
      ],
      pressure: { limit: 12, rest: [20, 35], mix: household },
      nudge: () => [lines.idlePlay],
      done: freed,
    },
    {
      id: 'storm', resumeAt: BOARDS, goal: 'Follow the prompter’s cues', region: ['pond'], enter: 'done', beacon: light, quiet: true,
      beats: [always], pressure: { limit: 6, mix: household }, nudge: (c) => [whisper(c)],
      done: (c) => over(c, 'storm'),
    },
    {
      id: 'wood', resumeAt: BOARDS, goal: 'Follow the prompter’s cues', region: ['pond'], enter: 'done', beacon: light, quiet: true,
      beats: [always], pressure: { limit: 6, mix: household }, nudge: (c) => [whisper(c)],
      done: (c) => over(c, 'wood'),
    },
    {
      id: 'battle', resumeAt: BOARDS, goal: 'Follow the prompter’s cues', region: ['pond'], enter: 'done', beacon: light, quiet: true,
      beats: [always], pressure: { limit: 6, mix: household }, nudge: (c) => [whisper(c)],
      done: (c) => over(c, 'battle'),
    },
    {
      // Louder, he says, and somebody brings the real ones.
      id: 'swords', resumeAt: BOARDS, goal: 'Fight with real swords', region: ['pond'], enter: 'done', beacon: light, quiet: true,
      arrive: [{ reward: 'ammo', at: 'apron' }, { reward: 'heal', at: 'trapWest' }],
      beats: [always], pressure: { limit: 13, mix: household }, nudge: (c) => [whisper(c)],
      done: (c) => over(c, 'swords'),
    },
    {
      id: 'death', resumeAt: BOARDS, goal: 'Play the last scene', region: ['pond'], enter: 'done', beacon: light, quiet: true, big: death,
      beats: [always], pressure: { limit: 4, mix: household }, nudge: () => [lines.idleScene],
      // Its own act has to say so: this is asked during every act before it as well.
      done: (c) => c.id === 'death' && c.big === 'over',
    },
    {
      // Quiet, as in the scenes: his company is the whole army tonight. While the director lets people breathe nobody grows bold, and he did so for most of this fight.
      // Only on an act start. The lectern belongs to the Herald and his staff.
      id: 'herald', resumeAt: stagePoint(-2.4, 2.5), goal: 'Silence the Herald', region: ['pond'], quiet: true,
      beacon: target,
      // This act begins when the last of them is free. The campaign remembers it by this signal.
      arrive: [cue('actors/rope'), { reward: 'ammo', at: 'apron' }, { reward: 'heal', at: 'trapWest' }],
      beats: [
        always,
        { id: 'fire', when: (c) => hits(c) > 1, actions: [cue('house/torches')] },
        { id: 'bus', gap: 4, when: (c) => outOfDoors(c), actions: [cue('bus/horn')] },
      ],
      pressure: { limit: 13, mix: household },
      nudge: (c) => [hint(c)],
      done: (c) => silenced(c),
    },
    {
      id: 'fall', goal: 'Stay in the light', region: ['pond'], enter: 'done', beacon: light, quiet: true, big: fall,
      arrive: [cue('moment/fire')],
      beats: [always], pressure: { limit: 4, mix: household }, nudge: () => [lines.burns],
      done: (c) => c.id === 'fall' && c.big === 'over',
    },
    {
      id: 'bridge', resumeAt: BOARDS, goal: 'Reach the bus', region: ['pond'], beacon: next, quiet: true,
      // No director: it fills the whole shore, and forty men came to one causeway. The post, the riders and the dogs are all there is.
      // A causeway two metres wide, with crossbows at the far end. They look at whoever makes noise, and there is water on both sides.
      population: [{ id: 'post', kind: 'guard', at: 'post', count: [2, 4, 5, 6], units: ['crossbowman', 'pavise', 'crossbowman', 'pavise', 'crossbowman', 'pavise'], yaw: 0 }],
      // The play is over: no rope and no lever does anything now, so none of them asks to be pulled.
      arrive: [...['rig/swing', 'rig/deck', 'rig/weight', 'lever'].map((id) => enable(id, false)), cue('bus/horn'), { band: 'post', plan: 'nest' }, { reward: 'bottle', at: 'southDoor' }, { reward: 'heal', at: 'southDoor' }],
      pressure: { limit: 11, rest: [14, 22], every: [12, 18], mix: chase, mobs: false },
      beats: [
        always,
        // The actors are still in the dressing room. Outside, the bus
        // horn is audible, but the driver waits for their answer.
        { id: 'inside', gap: 3, when: (c) => c.elapsed > 4 && c.counters.called === undefined, actions: [lines.inside] },
        { id: 'bus', gap: 4, when: (c) => since(c, 'called') > 4 && !everybody(c), actions: [lines.bus] },
        { id: 'postCrew', when: (c) => !!c.near('southDoor', 7) && c.alive('post') > 0 && c.players.length > 1, actions: [cue('post/seen'), lines.post] },
        { id: 'postAlone', when: (c) => !!c.near('southDoor', 7) && c.alive('post') > 0 && c.players.length < 2, actions: [cue('post/seen'), lines.postAlone] },
        // The house is behind them. Whoever falls on the causeway begins again at this door and not on the stage: one crew walked the whole way out four times.
        { id: 'half', gap: 0, when: (c) => !!c.near('southDoor', 6) && [0, 1, 2, 3].every((i) => c.counters['out/' + i] !== undefined || c.counters['aboard/' + i] !== undefined), actions: [{ checkpoint: true }] },
        // One lance after the other. Two at once and whoever is out in front has no answer to the second.
        { id: 'riders', when: (c) => leaving(c) && (mark(c, 'riders/at'), true), actions: [{ send: ['cavalry'], from: 'northBank', contingent: 'orsola', horn: true }] },
        // Dogs, for whoever runs ahead. One gets rid of them with a friend, or with his back to the rail. One pack, and one more for every two friends.
        { id: 'hounds', when: (c) => since(c, 'riders/at') > 1, actions: [{ send: ['dog', 'dog', 'spearman'], from: 'forecourt', contingent: 'orsola' }] },
        { id: 'hounds2', when: (c) => c.players.length > 1 && since(c, 'riders/at') > 2.5, actions: [{ send: ['dog', 'dog', 'manAtArms', 'levy'], from: 'eastDoor', contingent: 'orsola' }] },
        { id: 'hounds3', when: (c) => c.players.length > 2 && since(c, 'riders/at') > 4, actions: [{ send: ['dog', 'dog', 'manAtArms', 'crossbowman'], from: 'forecourt', contingent: 'orsola' }] },
        { id: 'rider2', when: (c) => since(c, 'riders/at') > 14, actions: [{ send: ['cavalry'], from: 'northBank', contingent: 'orsola' }] },
        { id: 'horn', once: false, when: (c) => c.elapsed % 17 > 15, actions: [cue('bus/horn')] },
        { id: 'spare', when: (c) => c.elapsed > 1 && !bus(c), actions: [{ vehicle: 'bus', at: 'spare', yaw: 1.7, tag: 'second' }, lines.spare] },
      ],
      nudge: (c) => c.counters.called !== undefined && !everybody(c) && mark(c, 'said/idleBridge') ? [cue('bus/horn'), lines.idleBridge] : [],
      done: readyToLeave,
    },
    {
      id: 'page', resumeAt: areas.busStop.center, region: ['pond'], beacon: () => null, quiet: true,
      // The closing shot cuts inside the bus before depart seats anyone or clears the bank.
      // This shot ends in black, so nearby enemies cannot delay it.
      arrive: [{ director: false }, cue('film/page')],
      beats: [
        { id: 'goes', when: (c) => (depart(c), false), actions: [] },
        { id: 'last', when: (c) => aboard(c, 1) && c.elapsed > 7.4, actions: [lines.last] },
        { id: 'torn', when: (c) => aboard(c, 1) && c.elapsed > 10.2, actions: [lines.torn] },
      ],
      done: (c) => c.id === 'page' && c.elapsed > 14,
    },
  ],
} satisfies Mission;
