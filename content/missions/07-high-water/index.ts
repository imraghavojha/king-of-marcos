import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import { crown } from './crown.ts';
import { marooned } from './marooned.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { across, AIDS, areas, BEHIND, BANK, dam as wall, ladders, look, PIN, start, starts, wedges } from './places.ts';
import { bed, column, head, turned } from './bed.ts';
import { broken, calm, closed, dam, loose, out, over } from './dam.ts';
import { braces, gathers, marches } from './mend.ts';
import { PLANKS } from './hands.ts';
import { begun, drives, hauls, next, own, pins } from './pins.ts';
import { BOTTLES, BUS, nests, PILE, POST, SAW, TOW } from './posts.ts';
import { BEATS, beaten, calls, drum, SKIN } from './drum.ts';
import { course } from './course.ts';
import './bands.ts';
import { big, moment, pointer } from './moment.ts';
import { life, people, SAWS, things } from './life.ts';
import { since } from '../06-home-court/host.ts';
import { COUNTER, KAYAK } from './shallows.ts';
import { edge } from './edge.ts';
import { room } from './room.ts';
import { boat, drained, heading, lake, landed, needsTow, truce } from './lake.ts';
import { spots, CLEARED } from './lakeside.ts';
import { lines, voices } from './lines.ts';
import set from './set.json' with { type: 'json' };

// The army drained a river to march in it. All of it is behind the road bridge. See PLAN.md.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Not an event: the men in the bed and the dam live in every act. */
const always: Beat = { id: 'river', when: (c) => (moment(c), pins(c), dam(c), crown(c), marooned(c), braces(c), gathers(c), drum(c), bed(c), life(c), lake(c), edge(c), room(c), false), actions: [] };

/**
 * Between the hut and the bed, where the company with the cloth has always come from. Counted from the hut it depends on the sample of the map which place out of sight
 * is the first, and with the tents solid it was one across the bridge, where he who carries the cloth stood at its railing.
 */
const HUT_LANE: Vec3 = [477, -41.1, 165];
const wet: Encounter[] = [
  { id: 'pickets', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy'] },
  { id: 'carriers', contingent: 'guild', units: ['engineer', 'levy', 'manAtArms', 'levy'] },
  { id: 'bolts', contingent: 'redBoar', units: ['pavise', 'crossbowman', 'crossbowman'], plan: 'bank' },
  { id: 'hooks', contingent: 'redBoar', units: ['hookman', 'manAtArms', 'levy'] },
  { id: 'devout', contingent: 'pilgrims', units: ['penitent', 'levy', 'penitent'] },
];
const alarm: Encounter[] = [
  ...wet.slice(1),
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry'] },
  { id: 'fire', contingent: 'guild', units: ['firePot', 'manAtArms', 'levy', 'levy'] },
  { id: 'braces', contingent: 'guild', units: ['engineer', 'engineer', 'manAtArms', 'sapper'] },
];
/** Whoever has run out to the east is led back along University Drive. A straight line would go through the arena, and whoever has dropped down behind it gets out at its north end. */
const back = (c: C) => {
  const up = c.players.filter((p) => p.health > 0), behind = ({ position: [x, , z] }: (typeof up)[number]) => x > 585 && x < 650 && z > 48 && z < 112;
  return !up.length || !up.every((p) => p.position[0] > 572) ? null : up.every(behind) ? BEHIND : areas.eastRoad.center;
};
const atDam = (c: C) => !!c.near('crown', 14) || !!c.near('foot', 7) || wedges.some((_, k) => c.work('wedge' + k) > 0 || out(c, k)) || begun(c);

export default {
  id: '07-high-water', supplies: 'army', voices,
  // A rider below the dam must clear the bank with his flank as well as his head.
  firmHorses: true,
  day: 5,
  contingent: 'guild',
  start,
  starts,
  yaw: look,
  // First one creeps past three hundred men, and then it has been in the river.
  phone: false,
  // The timber bridge has twelve men on it who want the boat. Under it there are three metres of water.
  under: [areas.deep],
  areas,
  set: set as unknown as Mission['set'],
  structures: [wall],
  felled: CLEARED,
  ladders,
  course,
  // The old crossing stood where they march now.
  heroSets: { 'river-center': { 'span-1': false, 'span-2': false, 'span-3': false, ramps: false } },
  objectives: [],
  setup: [
    // First, so that the men in the bed are soldiers 0 to 299. Both the hook and the stage count on it.
    ...column,
    // And then those with something else to do, for the same reason.
    ...people,
    { weather: 'storm', hour: 17.5 },
    { flood: closed },
    { setProp: 'pin', active: false },
    ...spots.map((s) => ({ setProp: 'save/' + s.id, active: false })),
    // Nobody needs it before the wall stands, and whoever tried it earlier had the whole act behind him without seeing it.
    { setProp: 'bigDrum', active: false },
    ...['lake/tent', 'lake/push', 'lake/tube', 'drift/rope0', 'drift/rope1', 'raft/hand', ...PLANKS.map((_, n) => 'raft/plank' + n)].map((setProp) => ({ setProp, active: false })),
    { person: 'ranger', kind: 'neighbour', at: 'hire' },
    { vehicle: 'bus', at: BUS.at, yaw: BUS.yaw, tag: BUS.tag },
    { vehicle: 'pickup', at: [470, -37.8, 246], yaw: 0.9, tag: 'truck' },
    { reward: 'heal', at: 'hire' },
    { reward: 'ammo', at: 'tablesEast' },
    { reward: 'ammo', at: 'tablesWest' },
    // Two ways up the dry bed, below the archers. The boxes on the
    // picnic tables and bridge deck are several metres overhead here.
    { reward: 'ammo', at: [476.5, -42.77, 120] },
    { reward: 'ammo', at: [468.5, -43.81, 120] },
    { reward: 'ammo', at: [464, -43.64, 52] },
    { reward: 'ammo', at: [471, -43.02, 54] },
    { reward: 'heal', at: 'stage' },
    { reward: 'heal', at: 'campWest' },
    { reward: 'dynamite', at: 'campEast' },
    // At both ends of the dam, where one climbs out of the river behind it. They lay on the road bridge: whoever stood hurt in the
    // river below had them three metres over his head, and never got to them.
    { reward: 'ammo', at: [475, -41.8, 48] },
    { reward: 'heal', at: [452.5, -41.7, 47] },
  ],
  props: [
    // Not a target. It says that the dam stands. See solid.ts in mission 6.
    { id: 'dam', at: [464.2, -46, 44.6] as [number, number, number], via: 'shot' as const, radius: 0.001, repeat: true, actions: [] },
    // Sawn through, dragged out, levered out. By hand the oak in the east takes ten seconds, in front of everybody. Nobody has to do it that way.
    ...wedges.map((at, k) => ({ id: 'wedge' + k, at, via: 'use' as const, radius: [3.4, 2.4, 3.4][k], work: [SAWS, 10, 6][k], says: ['Saw it through', 'Drag it out', 'Lever it out'][k], actions: [cue('wedge/out')] })),
    { id: 'plank', says: 'Pick up a plank', at: [PILE[0], PILE[1] + 0.55, PILE[2]], via: 'use' as const, radius: 2.2, repeat: true, each: 'plank/', actions: [] },
    { id: 'bigDrum', at: SKIN, via: 'use' as const, radius: 2.8, work: BEATS, says: 'Beat the drum', actions: [] },
    // Bare wood as thick as a leg, in the mud. It can only be worked once somebody stands there and everybody sees it.
    { id: 'pin', at: PIN, via: 'use' as const, radius: 2, work: 2.5, says: 'Pull the pin', actions: [cue('pin/out')] },
    // Hands over the side. Only from a boat, lake.ts.
    ...spots.map((s) => ({ id: 'save/' + s.id, says: s.says, at: [s.at[0], Math.min(s.at[1], -38.4), s.at[2]] as [number, number, number], via: 'use' as const, radius: 6.4, work: s.work, actions: [] })),
    // At the edge of the lake, edge.ts.
    { id: 'lake/push', says: 'Push the kayak', at: [KAYAK[0], -39, KAYAK[1]] as [number, number, number], via: 'use' as const, radius: 4.2, actions: [] },
    { id: 'lake/tube', says: 'Take a hot drink', at: [COUNTER[0], -36.9, COUNTER[1]] as [number, number, number], via: 'use' as const, radius: 2.4, actions: [{ give: 'heal' as const, by: 'lake/tube', at: [COUNTER[0] - 0.6, -38.1, COUNTER[1] - 1] as [number, number, number] }] },
    // On the door, tide.ts: somebody's wrist, and the planks that lie there.
    { id: 'raft/hand', says: 'Pull him up', at: [447, -38.8, 207] as [number, number, number], via: 'use' as const, radius: 2, work: 1.5, repeat: true, actions: [] },
    ...PLANKS.map((_, n) => ({ id: 'raft/plank' + n, says: 'Pass a plank', at: [447, -38.8, 207] as [number, number, number], via: 'use' as const, radius: 1.1, work: 0.6, actions: [] })),
    // The ropes of the pontoon at both ends of the bus, drift.ts.
    ...[0, 1].map((k) => ({ id: 'drift/rope' + k, at: [466, -39, 24 + 11 * k] as [number, number, number], via: 'use' as const, radius: 4.2, work: 1.5, says: 'Cut the rope', actions: [] })),
    { id: 'lake/tent', at: [470, -39.6, 160], via: 'use', radius: 3.4, work: 2.5, says: 'Pull the tent off', actions: [] },
    ...things,
  ],
  acts: [
    {
      id: 'rain',
      goal: 'Follow the drum',
      region: ['lawn'],
      beacon: (c) => back(c) ?? areas.edge.center,
      quiet: true,
      arrive: [cue('film/turtle'), cue('storm/gutters')],
      population: [
        { id: 'supper', kind: 'camp', pastime: true, at: areas.breezeway.center, count: [2, 5, 6, 7], contingent: 'pilgrims' },
        { id: 'hutmen', kind: 'stragglers', pastime: true, at: areas.hut.center, count: [2, 3, 3, 3], contingent: 'pilgrims' },
        { id: 'round', kind: 'patrol', pastime: true, at: areas.oaks.center, count: [2, 4, 4, 5], contingent: 'guild', units: ['sergeant', 'manAtArms', 'levy'] },
        { id: 'sleepers', kind: 'camp', at: areas.stage.center, count: [3, 5, 6, 7], contingent: 'pilgrims' },
      ],
      pressure: { limit: 7, rest: [25, 40], mix: wet },
      beats: [
        always,
        { id: 'who', when: (c) => c.elapsed > 15, actions: [lines.drum] },
        { id: 'awake', when: (c) => c.elapsed > 16 && (c.seen || c.noise > 20 || c.elapsed > 80 || !c.near(start, 48)), actions: [{ director: true }] },
        { id: 'ranger', gap: 2, when: (c) => !!c.near('hire', 6), actions: [lines.ranger] },
        { id: 'ranger2', gap: 4, when: (c) => !!c.near('hire', 6), actions: [lines.ranger2] },
      ],
      nudge: () => [lines.idleRain],
      done: (c) => c.id === 'rain' && !!c.near('edge', 9),
    },
    {
      id: 'bed',
      goal: 'Reach the road bridge',
      region: ['park', 'lawn', 'damhead'],
      beacon: (c) => back(c) ?? areas.crown.center,
      population: [
        { id: 'east', kind: 'camp', pastime: true, at: areas.campEast.center, count: [3, 4, 5, 6], contingent: 'guild', units: ['manAtArms', 'levy', 'engineer', 'levy'] },
        { id: 'under', kind: 'stragglers', pastime: true, at: areas.tablesEast.center, count: [2, 3, 3, 3], contingent: 'pilgrims' },
        { id: 'picnic', kind: 'camp', pastime: true, at: areas.tablesWest.center, count: [3, 5, 6, 7], contingent: 'redBoar', units: ['levy', 'crossbowman', 'levy', 'pavise'] },
        // At the edge of the west bank, and with two or more players at the edge of the east one as well.
        { id: 'boltsWest', kind: 'guard', at: areas.boltsWest.center, count: 3, contingent: 'redBoar', units: ['pavise', 'crossbowman', 'crossbowman'] },
        { id: 'boltsEast', kind: 'guard', at: areas.boltsEast.center, count: [0, 3, 3, 3], contingent: 'redBoar', units: ['pavise', 'crossbowman', 'crossbowman'] },
        { id: 'west', kind: 'camp', pastime: true, at: areas.campWest.center, count: [3, 6, 7, 9], units: ['bearer', 'levy', 'manAtArms', 'levy', 'spearman'], contingent: 'pilgrims' },
        { id: 'horses', kind: 'horses', at: areas.univ.center, count: [2, 2, 3, 4], contingent: 'orsola' },
        { id: 'south', kind: 'guard', pastime: true, at: areas.lowerBridge.center, count: [2, 3, 3, 4], units: ['crossbowman', 'manAtArms'], contingent: 'redBoar' },
        { id: 'upper', kind: 'guard', pastime: true, at: areas.upperBridge.center, count: [1, 2, 2, 3], units: ['hookman', 'levy'], contingent: 'redBoar' },
        { id: 'courts', kind: 'camp', pastime: true, at: areas.courts.center, count: [3, 6, 8, 10], units: ['sergeant', 'levy', 'manAtArms', 'levy', 'spearman', 'levy'], contingent: 'pilgrims' },
        { id: 'lawnmen', kind: 'patrol', pastime: true, at: areas.westLawn.center, count: [2, 4, 5, 6] },
        { id: 'gate', kind: 'guard', pastime: true, at: areas.roadEast.center, count: [2, 4, 5, 6], units: ['spearman', 'manAtArms', 'levy'] },
      ],
      // On the way along the east bank, where he goes anyway. All that lay on this side was behind him, and whoever came hurt from the lawn crept to the dam with an empty gun.
      arrive: [{ reward: 'heal', at: AIDS[0] }, { reward: 'ammo', at: AIDS[1] }],
      pressure: { limit: 6, rest: [40, 60], mix: wet },
      beats: [
        always,
        { id: 'where', when: (c) => !!c.near('edge', 16) || !!c.near('upperBridge', 9), actions: [lines.where] },
        { id: 'many', gap: 3, when: (c) => c.elapsed > 3 && !turned(c) && !!c.near('edge', 16) && c.counters.crush === undefined, actions: [lines.many] },
        { id: 'bridge', gap: 5, when: (c) => c.elapsed > 11, actions: [lines.bridge] },
        // Seen on the bank. A company comes up the big stairs behind its cloth, and somebody on the other side winds a crossbow.
        // They have seventy metres to go, so they set out as soon as he is seen: then the cloth is there when the first bolts have been shot.
        { id: 'cloth', when: (c) => c.elapsed > (c.players.length > 2 ? 3 : 6) && (c.seen || c.noise > 30) && !turned(c) && marches(c, 'cloth', ['bearer', 'manAtArms', 'spearman', 'levy', 'manAtArms', 'levy', 'spearman'], 'pilgrims', [HUT_LANE, 'hut', 'campEast', 'stairs']), actions: [] },
        { id: 'cloth2', when: (c) => c.players.length > 3 && c.elapsed > 6 && (c.seen || c.noise > 30) && !turned(c) && marches(c, 'cloth2', ['bearer', 'manAtArms', 'levy', 'spearman', 'levy'], 'guild', ['campWest', 'tablesWest', 'stage']), actions: [] },
        // They wake where they stand. Otherwise they would go and look what the noise was, and be on the wrong bank.
        ...(['boltsWest', 'boltsEast'] as const).map((band): Beat => ({ id: band, gap: 0, when: (c) => !!c.near(band, 56) && (c.elapsed > 9 || c.seen), actions: [{ band, plan: 'bank', goal: 'hold' }, { group: band, pose: 'join' }] })),
        { id: 'arms', gap: 2, when: (c) => c.counters.crush !== undefined, actions: [cue('bed/crush'), lines.crush] },
      ],
      nudge: () => [lines.idleBed],
      done: atDam,
    },
    {
      id: 'dam',
      goal: 'Break the dam open',
      // Begins at the dam, or with a wedge. Then all of it is theirs, so nobody is sent on for walking about.
      enter: 'done',
      region: ['damhead', 'lawn', 'park'],
      beacon: (c) => back(c) ?? next(c),
      mark: own,
      // Nobody is sent while nobody knows. What guards a pin is what stands at it.
      population: nests.map(({ id, at, count }) => ({ id, kind: 'guard' as const, at, count, units: ['crossbowman', 'manAtArms', 'crossbowman', 'pavise', 'crossbowman'] as const, contingent: 'redBoar' as const, yaw: Math.atan2(at[0] - wedges[2][0], at[2] - wedges[2][2]) })),
      arrive: [{ director: false }, ...BOTTLES.map((at) => ({ reward: 'bottle' as const, at }))],
      pressure: { limit: 5, rest: [30, 45], mix: alarm },
      beats: [
        always,
        // They stand on guard until then, and a plan is only for men who are awake.
        ...nests.map(({ id }): Beat => ({ id, gap: 0, when: (c) => c.elapsed > 0.5 && (id === 'nest' || c.players.length > 2), actions: [cue('fire/' + id), { band: id, plan: 'nest' }, { group: id, pose: 'join' }] })),
        { id: 'wedges', when: (c) => c.elapsed > 1 && !loose(c), actions: [lines.wedge] },
        { id: 'saw', gap: 1, when: (c) => c.work('wedge0') > 0 && !c.used('wedge0'), actions: [lines.saw] },
        { id: 'timber', gap: 2, when: (c) => !!c.near(PILE, 7) && !out(c, POST), actions: [lines.timber] },
        { id: 'bus', gap: 1, when: (c) => !!c.near(BUS.at, 7) && !out(c, TOW) && (c.vehicle(BUS.tag)?.health ?? 0) > 0, actions: [lines.bus] },
        { id: 'taut', gap: 0, when: (c) => c.counters['tow/taut'] !== undefined && !out(c, TOW) && !!drives(c), actions: [lines.taut] },
        { id: 'tow', gap: 0, when: (c) => since(c, 'tow/out') > 0.6 && !!c.vehicle(BUS.tag)?.occupants.length, actions: [lines.tow] },
        { id: 'leak', when: (c) => since(c, 'dam/leaks') > 1.2 && !loose(c), actions: [lines.first] },
        // The second one. The drum stops, and all of them turn round.
        { id: 'turned', when: (c) => since(c, 'dam/alarm') > 5 && !loose(c), actions: [lines.turned] },
        { id: 'between', when: (c) => c.players.length > 2 && since(c, 'dam/alarm') > 2 && !loose(c), actions: [{ send: ['cavalry', 'cavalry', 'cavalry'], from: 'campEast', contingent: 'orsola', horn: true }] },
        { id: 'near', when: (c) => since(c, 'dam/alarm') > 0 && head(c) < 16 && !loose(c), actions: [cue('bed/near')] },
      ],
      nudge: (c) => [c.players.some((p) => hauls(c, p.id)) ? lines.idlePost : out(c, SAW) && out(c, POST) && (c.vehicle(BUS.tag)?.health ?? 0) > 0 ? lines.idleBus : lines.idleDam],
      done: (c) => c.id === 'dam' && loose(c),
    },
    {
      id: 'drum',
      goal: 'Drum them off it',
      // It should have gone. Three hundred men lean on it, on top of the last pin.
      enter: 'done',
      region: ['damhead', 'lawn', 'park'],
      beacon: (c) => back(c) ?? SKIN,
      quiet: true,
      // The post in the west was there for the pins. Whoever beats a drum stands still, and has nobody to look for bolts.
      arrive: [{ director: false }, { setProp: 'bigDrum', active: true }, { group: 'nest', pose: 'flee' }],
      beats: [
        always,
        { id: 'stands', when: (c) => c.elapsed > 1.5 && !beaten(c), actions: [lines.second] },
        { id: 'press', gap: 2, when: (c) => c.elapsed > 6 && !beaten(c), actions: [lines.press] },
        { id: 'skin', gap: 2, when: (c) => !!c.near(SKIN, 22) && !beaten(c), actions: [lines.skin] },
        { id: 'turns', gap: 0, when: (c) => calls(c) && c.work('bigDrum') > 0.22, actions: [lines.files] },
        // One of them knows who beats that drum, and that it is not this one.
        { id: 'sergeant', gap: 0, when: (c) => c.work('bigDrum') > (c.players.length > 1 ? 0.4 : 0.25), actions: [{ send: ['sergeant', 'spearman', 'manAtArms', 'levy'], from: 'stairs', contingent: 'guild' }, lines.sergeant] },
        { id: 'sergeant2', gap: 0, when: (c) => c.players.length > 1 && c.work('bigDrum') > 0.5, actions: [{ send: ['manAtArms', 'levy'], from: 'stairs', contingent: 'guild' }] },
        { id: 'sergeant3', gap: 0, when: (c) => c.players.length > 2 && c.work('bigDrum') > 0.12, actions: [{ send: ['spearman', 'manAtArms', 'hookman', 'levy'], from: 'campWest', contingent: 'guild' }] },
      ],
      nudge: () => [lines.idleDrum],
      // It has been beaten. Whoever begins further on does not find it waiting for him.
      settle: [{ setProp: 'bigDrum', active: false }],
      done: (c) => c.id === 'drum' && beaten(c),
    },
    {
      id: 'water',
      goal: 'Pull the last pin',
      // It begins when there is room in the mud, and never by walking somewhere. Its big moment waits there.
      enter: 'done',
      region: ['damhead', 'lawn', 'park'],
      beacon: (c) => (c.big === '' || c.big === 'pin' ? back(c) : null) ?? pointer(c),
      quiet: true,
      arrive: [{ person: 'ranger', to: across(BANK + 2.4, -42, 0.9), pace: 'run' }],
      big,
      beats: [
        always,
        { id: 'pin', gap: 1, when: (c) => c.big === '' && c.elapsed > 2, actions: [lines.pin] },
        { id: 'run', when: (c) => c.big === 'run', actions: [lines.run] },
        { id: 'hand', when: (c) => c.big === 'bridge' && c.players.some((p) => p.stunt?.kind === 'held'), actions: [lines.hand] },
      ],
      nudge: (c) => (c.big === '' ? [lines.idlePin] : undefined),
      done: over,
    },
    {
      id: 'tide',
      goal: 'Stay above the water',
      // The river has gone by, and then it comes back. Wherever anybody is.
      enter: 'done',
      region: ['lawn', 'park', 'damhead', 'lakeside'],
      beacon: (c) => heading(c),
      quiet: true,
      arrive: [{ director: false }, { alert: false }, { weather: 'rain', hour: 17.54 }, cue('lake/rises')],
      beats: [
        always,
        { id: 'calm', when: (c) => (truce(c), false), actions: [] },
        { id: 'backs', when: (c) => c.elapsed > 4, actions: [lines.backs] },
        { id: 'rises', gap: 3, when: (c) => c.elapsed > 9, actions: [lines.rises] },
        { id: 'fish', gap: 2, when: (c) => since(c, 'lake/ride') > 9, actions: [lines.fish] },
      ],
      nudge: (c) => [c.counters['lake/ride'] === undefined && c.elapsed < 60 ? lines.idleDoor : lines.idleBoat],
      done: (c) => c.id === 'tide' && since(c, 'lake/boat') >= 0,
    },
    {
      id: 'lake',
      goal: 'Bring them ashore',
      enter: 'done',
      region: ['lawn', 'park', 'damhead', 'lakeside'],
      beacon: (c) => heading(c),
      quiet: true,
      arrive: [{ director: false }, { alert: false }],
      beats: [
        always,
        { id: 'calm', when: (c) => (truce(c), false), actions: [] },
        { id: 'glass', when: (c) => c.elapsed > 1.5, actions: [lines.glass] },
      ],
      nudge: () => [lines.idleLake],
      done: (c) => c.id === 'lake' && (landed(c) || since(c, 'lake/bus') >= 0),
    },
    {
      id: 'horse',
      goal: 'Save the horse too',
      // Once more round, for the others. This time she picks up one of their tents, and something that will not get in.
      enter: 'done',
      region: ['lawn', 'park', 'damhead', 'lakeside'],
      beacon: (c) => heading(c),
      quiet: true,
      arrive: [{ director: false }, { alert: false }],
      beats: [
        always,
        { id: 'calm', when: (c) => (truce(c), false), actions: [] },
        { id: 'horse', when: (c) => c.elapsed > 2 && needsTow(c), actions: [lines.horse] },
      ],
      nudge: (c) => [needsTow(c) ? lines.idleHorse : lines.idleLake],
      done: (c) => c.id === 'horse' && since(c, 'lake/bus') >= 0,
    },
    {
      id: 'drift',
      goal: 'Catch that bus',
      // It was a pin, and a car park, and now it is a boat with a driver.
      enter: 'done',
      region: ['lawn', 'park', 'damhead', 'lakeside'],
      beacon: (c) => heading(c),
      quiet: true,
      arrive: [{ director: false }, { alert: false }, cue('lake/horn')],
      beats: [
        always,
        { id: 'calm', when: (c) => (truce(c), false), actions: [] },
        { id: 'horn', when: (c) => c.elapsed > 1.5, actions: [lines.horn] },
        { id: 'drains', when: (c) => since(c, 'lake/jam') > 5, actions: [lines.drains] },
      ],
      nudge: (c) => {
        const leaving = since(c, 'lake/step');
        if (boat(c)?.throttleLocked || (leaving >= 0 && leaving < 2)) return;
        if (since(c, 'lake/jam') >= 0 || c.counters['lake/is/bus'] !== undefined) return;
        return [lines.idleBus2];
      },
      done: (c) => c.id === 'drift' && drained(c),
    },
    {
      id: 'after',
      // It begins when the water has gone by, wherever anybody is. Never by walking somewhere.
      enter: 'done',
      region: ['lawn', 'park'],
      beacon: () => null,
      quiet: true,
      breath: 40,
      arrive: [{ director: false }, { alert: false }, { weather: 'overcast', hour: 17.56 }, cue('storm/eases'), cue('rope/bank')],
      beats: [
        always,
        { id: 'calm', when: (c) => (calm(c), false), actions: [] },
        { id: 'quiet', when: (c) => c.elapsed > 3, actions: [cue('river/sound')] },
        { id: 'all', when: (c) => c.elapsed > 6, actions: [lines.boot] },
        // The third time in the same place: mud, straw, a boat on the grass, and everybody sits down.
        { id: 'kayaks', gap: 4, when: (c) => c.elapsed > 10, actions: [lines.kayaks] },
        // Said to somebody who stands with him, not across the whole park.
        { id: 'tomorrow', gap: 4, when: (c) => c.elapsed > 14 && !!c.person('angler') && !!c.near(c.person('angler')!.position, 12), actions: [lines.tomorrow] },
      ],
      done: (c) => c.id === 'after' && over(c) && broken(c) && c.elapsed > 19,
    },
  ],
} satisfies Mission;
