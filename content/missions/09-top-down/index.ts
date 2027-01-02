import { siege } from './siege.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState } from '../../../src/shared/types.ts';
import { fit } from '../../../src/shared/stride.ts';
import { LENA, VAN, CAUGHT, SHAFT, AWAY, BACK, areas, piles, building, clearance, course, ladders, levels, nineLeaves, OPEN, spot, start, starts, START_YAW, structures, TO, floorOf, inTower } from './places.ts';
import { brace, drops, fell, finale, follow, highest, linger, living, lowest, occupied, standing } from './tower.ts';
import { MOMENT, lean, leaning, settled, split } from './lean.ts';
import { cloth, clothGoal, hanging, helper, ROLLS, rolls } from './cloth.ts';
import { banner, ROUND, roundGoal, signing, climbers, curious, dazed, empty, guard, hospital, rubble, run, runners, sewers } from './people.ts';
import { open } from './floors.ts';
import { forget, host, mark, since } from '../06-home-court/host.ts';
import { lines, voices } from './lines.ts';
import { calm, voiced } from './voice.ts';
import { CHAIR, life, things } from './life.ts';
import { door, doorGoal, heard, mast, opened, roofGoal, hush, sleepers, spoken, talk as aboveTalk } from './above.ts';
import { arrived, BALES, cut, lift, liftGoal, liftTalk, loaded, LOADING, LOADS, NEAR, riding } from './shaft.ts';
import { crate, edge, waits } from './crate.ts';
import { delivered, drive, driveGoal, driveTalk, post, strays } from './drive.ts';
import { alone, archive, bearers, belowTalk, carried, COT, resumes, empties, fetch, lastGoal, leaves, light, pact, ROPES, sawsDone, sawsGoal, BEAM, beam, FRAME, wardDone, wardGoal, windlass } from './below.ts';
import set from './set.json' with { type: 'json' };

// You use their engines. They throw at whatever hangs red. See PLAN.md, and tower.ts, cloth.ts and people.ts for how.
type C = MissionContext;
/** When the bottom of the tower gives way, in seconds of the last act. */
const FALLS = 9;
const cue = (signal: string): Action => ({ signal });
/** Not an event: something that lives while its act runs. */
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });
/** Whoever is still falling has not arrived anywhere. */
const landed = (p: PlayerState) => !!p.stunt || p.stance !== 'air' && Math.abs(p.velocity[1]) < 3;
/** One of them has his feet on a floor under this one, or hangs on a net. */
const below = (c: C, level: number) => standing(c).some((p) => landed(p) && floorOf(p) < level);
/** The same, and he has not come back up for a while. A fall is no decision. */
const stays = (c: C, level: number, seconds = 25) => {
  if (!below(c, level)) return forget(c, 'below/' + level), false;
  mark(c, 'below/' + level);
  return since(c, 'below/' + level) > seconds;
};
/** For whoever has fallen past eight: the top of the hill stairs. */
const back = (c: C) => (!settled(c) && lowest(c) < 8 ? spot(8, 1.1, 0.6) : null);
/** Follow the nearest stair one landing at a time. The direct line to
 * the knock on nine cuts through a missing corner of the roof. */
function knocking(c: C): Vec3 | string {
  const returnTo = back(c);
  if (returnTo) return returnTo;
  const p = standing(c).sort((a, b) => a.position[1] - b.position[1])[0];
  if (!p) return 'door';
  const [x, height, z] = p.position;
  const [across] = inTower(x, z), stair = across < -3 ? -7.1 : 1.1;
  for (const floor of [11, 10, 9]) {
    const landing = levels[floor - 1], rise = (levels[floor] - landing) / 2;
    if (height > landing + rise + 0.35) return spot(floor, stair + 0.95, -7.4, rise);
    if (height > landing + 0.35) return spot(floor, stair - 0.95, 1.5);
  }
  return 'door';
}
/** Far enough away, or beside the van, which stands just at that distance. */
const atVan = (p: PlayerState) => Math.hypot(p.position[0] - areas.van.center[0], p.position[2] - areas.van.center[2]) < 9;
/** Follow the open side of the podium. The van is uphill and behind
 * two walls from the lobby. A split party needs the exit of the one still in. */
export function wayOutside(c: C): Vec3 | null {
  const p = standing(c).filter(p => !outside(c, p)).sort((a, b) => b.position[1] - a.position[1])[0];
  if (!p) return null;
  const [x, y] = inTower(p.position[0], p.position[2]);
  if (x < -18) return spot(1, -54, 5, -1);
  if ((floorOf(p) >= 3 || x >= 19) && y < 15) {
    if (x < 7 && y > 1) return spot(3, 8, 4.6);
    if (x < 12 && Math.abs(y + 0.6) > 2) return spot(3, 8, -0.6);
    if (x < 33) return spot(3, 34, -4);
    if (x < 39) return spot(3, 40.6, -4);
    return areas.van.center;
  }
  return y < 18 ? spot(1, -3.3, 20) : y < 29 ? areas.steps.center : areas.clear.center;
}
/** Once out, he stays out while he waits for the others, unless he goes back to it. */
function outside(c: C, p: PlayerState) {
  const far = clearance(p.position[0], p.position[2]), k = 'out/' + p.id;
  if (far < BACK) forget(c, k);
  else if (landed(p) && (atVan(p) || far > AWAY)) mark(c, k);
  return c.counters[k] !== undefined;
}
const near = (p: PlayerState, metres: number) => clearance(p.position[0], p.position[2]) < metres;
/** Has he turned round to it? */
const turned = (p: PlayerState) => {
  const [x, , z] = areas.nine.center, dx = x - p.position[0], dz = z - p.position[2];
  return (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / Math.hypot(dx, dz) > 0.5;
};
/** It falls when all of them are out and one of them sees it: on stopping at the van, on turning round, or after standing about long enough. After forty seconds outside it falls wherever they are. */
function seen(c: C) {
  if (!standing(c).length || living(c).some(p => !outside(c, p))) {
    forget(c, 'outside');
    // Nobody left within the collapse footprint. Don't wait for a friend
    // who stopped just short of the old 25 m line.
    if (c.id !== 'out' || occupied(c, 6) || !standing(c).some(p => outside(c, p))) {
      forget(c, 'out/clear');
      return false;
    }
    mark(c, 'out/clear');
    return since(c, 'out/clear') > 8;
  }
  mark(c, 'outside');
  return since(c, 'outside') > 40 || standing(c).some((p) => (atVan(p) && Math.hypot(p.velocity[0], p.velocity[2]) < fit(3)) || (near(p, 60) && turned(p)) || (near(p, 45) && since(c, 'outside') > 10));
}
/** Said once in the whole mission, whichever act it happens in. */
const once = (id: string, when: (c: C) => boolean, actions: Action[], gap = 0): Beat => ({ id: 'say/' + id, when: (c) => c.counters['said/' + id] === undefined && when(c) && c.tick - host(c).s.acts.lastBeat >= gap * 30 && mark(c, 'said/' + id), actions });

const ropes: Encounter[] = [
  { id: 'ropes', contingent: 'guild', units: ['climber', 'engineer', 'climber'] },
  { id: 'watch', contingent: 'guild', units: ['manAtArms', 'levy', 'spearman'] },
  { id: 'fire', contingent: 'guild', units: ['firePot', 'levy', 'engineer'] },
];
const stairs: Encounter[] = [
  { id: 'breach', contingent: 'guild', units: ['sapper', 'manAtArms', 'levy', 'engineer'] },
  { id: 'shields', contingent: 'guild', units: ['pavise', 'crossbowman', 'levy'] },
  ...ropes,
];
const engine = (at: string): Action => ({ spawn: { at, unit: 'trebuchet', pose: 'work', group: 'engines', fixed: true } });
/** Twenty men in three rows, facing the front steps. */
const block = (x: number, y: number, group: string, unit: 'manAtArms' | 'spearman' | 'levy'): Action => ({ spawn: { at: spot(1, x, y, -2.4), unit, count: 20, yaw: TO.back, pose: 'guard', group, fixed: true, wakes: 'seen' } });

/** The tower does what it does in every act, and so do the people in it. */
const tower: Beat[] = [
  alive('brace', brace),
  alive('dressing', open),
  alive('drops', drops),
  alive('follow', follow),
  alive('lean', lean),
  alive('linger', linger),
  alive('cloth', cloth),
  alive('curious', curious),
  alive('climbers', climbers),
  alive('banner', banner),
  // Open the physical door before the guard can acknowledge a rescue.
  // On the frame the bar frees it, both conditions can become true.
  alive('door', door),
  alive('guard', guard),
  alive('helper', helper),
  alive('hospital', hospital),
  alive('rubble', rubble),
  alive('runners', runners),
  alive('stitchers', sewers),
  alive('life', life),
  // What makes the way longer than its stairs: above.ts, shaft.ts and below.ts.
  alive('mast', mast), alive('siege', siege), alive('hush', hush), alive('sleepers', sleepers), alive('crate', crate), alive('above', aboveTalk),
  alive('lift', lift), alive('liftTalk', liftTalk),
  alive('light', light), alive('fetch', fetch), alive('archive', archive), alive('beam', beam), alive('bearers', bearers), alive('belowTalk', belowTalk),
  alive('empty', (c) => { if (c.tick % 30 === 1) empty(c); }),
];
/** What they say about it, wherever they are when it happens. */
const talk: Beat[] = [
  once('see', (c) => since(c, 'warn/0') > 1.6 && since(c, 'warn/0') < 25 && c.id === 'roof' && calm(c, 1) && (since(c, 'mast/down') < 0 || since(c, 'said/mast') > 0), [lines.see]),
  // Who is waiting for them down there, and for whom. As soon as nobody else is talking.
  once('called', (c) => since(c, 'radio/answered') > 5 && highest(c) > 8 && !c.counters['guard/found'] && calm(c, 2), [lines.called]),
  once('late-call', (c) => !c.used('answer') && highest(c) < 11 && c.id !== 'roof' && calm(c), [cue('radio/calls'), lines.after]),
  once('quiet', (c) => c.near('nineEast', 40) !== undefined && highest(c) >= 9 && lowest(c) === 9 && !c.counters['guard/found'] && calm(c, 3) && (since(c, 'door/heard') < 0 || since(c, 'said/bar') > 0), [lines.quiet]),
  once('desks', (c) => !split(c) && !waits(c) && !settled(c) && !signing(c) && !!c.near('eightA', 4.5) && calm(c), [lines.desks]),
  once('groan', (c) => leaning(c) > 1.3, [lines.groan]),
  // Not into the fall, and after their own first words behind it.
  once('pulled', (c) => since(c, 'mason/up') >= 0 && since(c, 'lean/rest') > 7, [lines.pulled], 3),
  once('slide', (c) => leaning(c) > 5, [lines.slide]),
  once('jump', (c) => leaning(c) > 9 && since(c, 'lean/back') < 0, [lines.jump]),
  once('alive', (c) => since(c, 'lean/rest') > 1.5, [lines.alive]),
  // While he does his round, or after it, but never on top of what he has just said. It is the quiet floor.
  once('coffee', (c) => since(c, 'guard/signs') > 5 && since(c, 'guard/signs') < 40 && !split(c) && !!c.near(c.person('guard')?.position ?? 'book', 9) && calm(c, 4), [cue('guard/thermos'), lines.coffee]),
  once('sister', (c) => since(c, 'guard/follows') > 1 && since(c, 'guard/follows') < 30 && leaning(c) < 0 && (c.counters['said/called'] !== undefined || c.counters['said/late-call'] !== undefined) && calm(c, 1), [lines.sister]),
  once('horn', (c) => since(c, 'cloth/horn') > 0.2, [lines.horn]),
  once('again', (c) => c.counters['cloth/times'] === 1 && since(c, 'cloth/done') > 2 && !hanging(c) && calm(c, 0), [lines.again]),
  once('slower', (c) => c.counters['cloth/times'] === 1 && since(c, 'cloth/hung') > 3 && since(c, 'cloth/hung') < 9 && since(c, 'cloth/done') > 5 && calm(c, 0), [lines.slower]),
  once('torn', (c) => since(c, 'cloth/torn') > 0.3, [lines.torn]),
  once('sling', (c) => !c.used('sling') && !!c.near('sixWindow', 4) && !!c.looks('engineHill', 120) && calm(c, 2), [lines.sling]),
  once('cut', (c) => c.used('sling'), [cue('sling/cut'), lines.cut]),
];
/** Somebody has gone out of the house, whatever he was asked in there. */
const away: Beat = { id: 'away', when: leaves, actions: [{ goto: 'out' }] };
const always = [...tower, ...talk, alive('dazed', dazed)];

export default {
  // Nobody rings in there: half of the way down is somebody holding his breath.
  phone: false,
  /* An oak of the town, 86 cm thick, came up through the landing of the bridge where the stair to the hill begins, and filled half of it. */ felled: [[spot(3, 39.36, -3.62)[0], spot(3, 39.36, -3.62)[2]]],
  id: '09-top-down', supplies: 'army', voices, day: 7, contingent: 'guild', start, starts, yaw: START_YAW, areas, set: set as unknown as Mission['set'], structures, course, ladders,
  objectives: [],
  setup: [
    { weather: 'overcast', hour: 9.2 }, { collapse: building, panels: OPEN }, cue('roof/wind'), cue('roof/flags'),
    engine('engineWest'), engine('engineSouth'), engine('engineHill'),
    // Nine blocks of twenty. The first three are what a cloth over the front takes away.
    block(-10, 41, 'front', 'manAtArms'), block(-3.3, 43, 'front', 'spearman'), block(5, 40, 'front', 'manAtArms'),
    block(-13, 52, 'ranks', 'spearman'), block(-3, 53, 'ranks', 'levy'), block(7, 52, 'ranks', 'manAtArms'),
    block(-13, 62, 'ranks', 'levy'), block(-3, 63, 'ranks', 'spearman'), block(7, 62, 'ranks', 'levy'),
    { person: 'guard', kind: 'neighbour', at: 'post' },
    { person: 'sister', kind: 'neighbour', at: LENA },
    { vehicle: 'suburban', at: 'van', yaw: VAN.yaw, tag: 'van' },
    ...['hang', 'mast', 'answer', 'stay', 'beam', 'bar', 'door', 'lamp', 'post', 'hook', 'brake', 'crate', ...Object.keys(ROUND).map((k) => 'round/' + k), ...LOADS, ...ROPES.map((_, k) => 'rope' + k)].map((id) => ({ setProp: id, active: false })),
    ...things.map(({ id }) => ({ setProp: id, active: false })),
    // Beside the chair on top of the plant box, for whoever climbs up there.
    { reward: 'huntingRifle', at: spot(12, CHAIR.at[0] + 0.7, CHAIR.at[1], CHAIR.up) },
    { reward: 'ammo', at: 'viewing' }, { reward: 'heal', at: 'conference' },
    // Not on eight: whoever crosses the gap there should look back, and not at the floor.
    { reward: 'ammo', at: spot(7, 4.2, 4.2) }, { reward: 'grenadeLauncher', at: spot(7, 6.2, 9) },
    { reward: 'ammo', at: spot(4, -10, 3.4) }, { reward: 'ammo', at: spot(4, 4, 4) }, { reward: 'heal', at: spot(4, -3, 3.2) },
    { reward: 'heal', at: spot(3, 3.6, 3.8) }, { reward: 'heal', at: spot(3, -8, 3.6) },
    // The crew is already visible through the archive windows on the way down.
    ...[-1, 1].map((side): Action => ({ spawn: { unit: 'engineer', at: windlass(1.4 * side), group: 'windlass', fixed: true, passive: true, pose: 'work', yaw: TO.back } })),
    { reward: 'ammo', at: 'lobbyStair' }, { reward: 'heal', at: 'counter' },
  ],
  props: [
    ...things,
    { id: 'radio', at: spot(12, 3.6, 4.95, 1.1), via: 'use', radius: 2.4, says: 'Use the radio', work: 1.4, actions: [cue('radio/on')] },
    { id: 'mast', at: spot(12, 1.1, -5.4, 3.7), via: 'use', radius: 2, says: 'Raise the mast', work: 3.6, actions: [cue('mast/up')] },
    { id: 'stay', at: spot(12, 1.1, -5.4, 3.7), via: 'use', radius: 2, says: 'Brace the mast', work: 2, actions: [cue('mast/held')] },
    { id: 'answer', at: spot(12, 3.6, 4.95, 1.1), via: 'use', radius: 2.4, says: 'Answer', work: 0.8, actions: [cue('radio/answer')] },
    { id: 'bar', at: spot(10, 1.7, 4.9, 0.7), via: 'use', radius: 1.9, says: 'Take the bar', actions: [cue('bar/taken')] },
    // The lamp on their chest, for whoever has it to himself. crate.ts
    { id: 'crate', says: 'Take the lamp', at: spot(10, -6.1, -2, 0.02), via: 'use', radius: 1.9, work: 0.5, actions: [] },
    { id: 'door', at: spot(9, -5.1, -10.2, 1.1), via: 'use', radius: 2, says: 'Pry open', work: 1.2, actions: [] },
    // Nothing anybody can use: as long as it is active that door is shut (sim/structures.ts).
    { id: 'nineShut', at: spot(9, -5.42, -10.68, 1.1), via: 'shot', radius: 0.01, actions: [] },
    ...LOADS.map((id, k) => ({ id, says: 'Pull the bale', at: spot(5, ...BALES[k], 0.02), via: 'use' as const, radius: 2, heavy: { to: spot(5, ...LOADING), within: NEAR }, actions: [cue('lift/' + id), { piece: 'bale' + k, do: 'start' as const }] })),
    // His last round, and whoever would like to do some of it for him. people.ts
    ...([['pane', spot(9, -3.6, 11.2, 0.9)], ['book', areas.book.center]] as const).map(([k, at]) => ({ id: 'round/' + k, at: [at[0], levels[8] + 0.9, at[2]] as Vec3, via: 'use' as const, radius: 1.9, work: 1, says: k === 'pane' ? 'Check the window' : 'Sign the book', actions: [] })),
    { id: 'lamp', at: spot(3, 2.6, 4.2, 1.1), via: 'use', radius: 2.4, says: 'Light the lamp', work: 2, actions: [cue('ward/light')] },
    { id: 'post', at: spot(3, ...FRAME, 0.9), via: 'use', radius: 2, says: 'Brace the post', hold: { open: [cue('ward/post')], shut: [cue('ward/slips')], lasts: 1, wedge: 2 }, actions: [] },
    { id: 'brake', at: spot(5, -3, -3.15, 1.1), via: 'use', radius: 2.3, says: 'Release the brake', work: 1.2, actions: [cue('lift/brake')] },
    { id: 'hook', at: spot(5, SHAFT.x, SHAFT.middle + 0.35, 0.9 - CAUGHT), via: 'use', radius: 2.2, says: 'Free the hook', work: 1.5, actions: [cue('lift/hook')] },
    ...ROPES.map((at, k) => ({ id: 'rope' + k, at: spot(2, ...at, 0.8), via: 'use' as const, radius: 1.8, work: 1, says: 'Cut rope', actions: [cue('two/rope/' + k)] })),
    { id: 'beam', at: spot(2, ...BEAM, 1.1), via: 'use', radius: 2.2, says: 'Lift the beam', work: 1.5, actions: [cue('two/beam')] },
    { id: 'hang', at: spot(6, 0, 11, 1.3), via: 'use', radius: 2.7, says: 'Hang the cloth out', work: 0.8, actions: [] },
    ...ROLLS.map((id, i) => ({ id, at: rolls[i], via: 'use' as const, radius: 2.2, says: 'Take red cloth', actions: [] })),
    ...piles.filter((p) => !p.holds).map(({ id, level, x }) => ({ id: 'pile' + level, at: spot(level, x, -1.3, 0.9), via: 'use' as const, radius: 2.4, work: 1.5, says: 'Pull clear', actions: [{ collapse: id }] })),
    { id: 'sling', at: 'engineHill', via: 'shot', radius: 3, actions: [{ group: 'engines', pose: 'flee' }] },
  ],
  // Whoever loses no health is pressed twice as soon, by those who are there already, and one warned shot or throw comes from the side. See src/sim/second.ts.
  second: { from: 1, pause: 12, bows: 0, men: 2, lean: 2 },
  acts: voiced([
    {
      id: 'roof',
      goal: 'Reach the radio',
      region: ['crown'],
      beacon: roofGoal,
      arrive: [cue('film/roof')],
      population: [
        { id: 'feast', kind: 'camp', at: spot(11, -3, 7), count: [6, 7, 9, 12], units: ['levy', 'engineer', 'spearman', 'manAtArms'], pose: 'eat' },
        { id: 'servers', kind: 'guard', pastime: true, at: spot(11, 8.6, 0), count: [3, 3, 4, 5], units: ['manAtArms', 'levy'] },
      ],
      pressure: { limit: 7, mobs: false, specials: false, every: [16, 24], mix: ropes, second: { from: 1, pause: 10, bows: 0, men: 2, lean: 2 } },
      beats: [
        ...always,
        { id: 'crackle', when: (c) => c.elapsed > 9 && !c.used('radio') && !c.used('answer'), gap: 1, actions: [cue('radio/calls')] },
        { id: 'called', when: (c) => since(c, 'radio/answered') > 0.6, actions: [lines.call] },
        { id: 'climbs', when: (c) => since(c, 'fell/0') > 3, actions: [{ send: ['climber', 'climber', 'levy'], from: 'roofB' }] },
        // While one of them holds the mast, the others hold the roof.
        { id: 'climbs2', when: (c) => c.work('mast') > 0.2 || c.used('mast'), actions: [{ send: ['climber', 'levy', 'climber', 'manAtArms'], from: 'gap' }] },
      ],
      // A stone can fall while we still need the ladder. Do not send
      // anyone down just after asking them to climb up to the aerial.
      nudge: (c) => {
        if (lowest(c) <= 11 || c.prop('mast')?.active || c.prop('stay')?.active) return;
        if (c.prop('radio')?.active || c.prop('answer')?.active) return [lines.idleRadio];
        if (c.used('answer')) return [lines.idleRoof];
      },
      settle: [{ setProp: 'radio', active: false }, { setProp: 'mast', active: false }, { setProp: 'answer', active: false }, { setProp: 'stay', active: false }],
      done: (c) => spoken(c) || stays(c, 11, 15) || (fell(c, 2) && below(c, 11)),
    },
    {
      id: 'knocking',
      goal: 'Follow the knocking down',
      region: ['upper'],
      beacon: knocking,
      arrive: [cue('nine/knock')],
      population: [
        { id: 'sleepers', kind: 'camp', at: spot(10, -2.4, 3), count: [5, 6, 8, 9], units: ['levy', 'engineer', 'sapper', 'levy'], pose: 'sit', calm: true },
        { id: 'dressed', kind: 'guard', pastime: true, at: spot(10, 6.4, -9.6), count: [2, 3, 3, 4], units: ['climber', 'manAtArms'] },
        { id: 'desks', kind: 'guard', at: spot(8, -9, 5), count: [6, 7, 9, 11], units: ['manAtArms', 'crossbowman', 'levy', 'engineer'], pose: 'work' },
      ],
      pressure: { limit: 8, mobs: false, specials: false, every: [16, 24], rest: [18, 30], mix: stairs.filter(o => !ropes.includes(o)) },
      beats: [
        ...always,
        { id: 'after', when: (c) => c.elapsed > 4 && c.used('answer') && highest(c) > 10, actions: [{ send: ['climber', 'manAtArms', 'levy', 'climber'], from: 'eleven' }] },
        // Not as a beat that comes again and again: each of those counted as getting on, and whoever stood there was never told where to go.
        alive('knock', (c) => { if (!c.counters['guard/found'] && Math.round(c.elapsed * 30) % 210 === 1) c.act(cue('nine/knock')); }),
        { id: 'who', gap: 3, when: (c) => (c.elapsed > 13 || highest(c) < 11) && calm(c), actions: [lines.knock] },
        { id: 'lamps', when: (c) => lowest(c) <= 10, actions: [cue('ten/lamps')] },
      ],
      // The desks belong to the next stop. From eight, go back up to nine.
      nudge: (c) => opened(c) ? [] : [lines.idleKnock],
      settle: [],
      done: heard,
    },
    {
      // Nine, which nobody ever used. Not a sound but the two of them talking through a door, and then up again, past the sleepers.
      id: 'door',
      resumeAt: areas.door.center,
      goal: 'Open the knocking door',
      region: ['upper'],
      enter: 'done',
      quiet: true,
      beacon: (c) => back(c) ?? doorGoal(c),
      beats: always,
      nudge: (c) => opened(c) ? [] : [c.used('bar') ? lines.idleKnock : lines.bar],
      // Whoever begins further on finds it open, its leaves against the wall: it stood shut in every later act.
      settle: [cue('nine/quiet'), { setProp: 'nineShut', active: false }, ...nineLeaves.map(({ id }): Action => ({ piece: id, do: 'done' }))],
      done: (c) => !!c.counters['guard/found'],
    },
    {
      // From nine into the room on eight that has no way on. lean.ts leads on from here, or past it if somebody is below already.
      id: 'down',
      // The next goal is the red floor, and it is on the screen as soon as he comes along. people.ts
      goal: 'Walk his last round',
      region: ['upper'],
      enter: 'done',
      // He will not go before he has signed off. Those who will not wait for that go on.
      beacon: (c) => back(c) ?? (signing(c) ? roundGoal(c) : edge(c) ?? 'leans'),
      breath: 26,
      quiet: true,
      beats: always,
      nudge: (c) => (signing(c) || waits(c) || (c.counters['said/desks'] !== undefined && since(c, 'said/desks') < 40) ? undefined : [lines.desks]),
      settle: [cue('nine/quiet')],
      done: () => false,
    },
    {
      // Entered from lean.ts, once they are all in the room and the floors above are down, and left from there as well.
      id: 'lean',
      region: ['upper'],
      enter: 'done',
      quiet: true,
      // Once it falls there is nothing left to reach. Let them watch without calling them back to the lip.
      beacon: (c) => since(c, 'lean/goes') >= 0 ? null : across(c),
      beats: always,
      settle: [],
      done: () => false,
      big: MOMENT,
    },
    {
      id: 'cloth',
      goal: 'Reach the red floor',
      region: ['red'],
      // The first of them who goes down does not take the others off the ninth floor.
      enter: 'done',
      // Half of the house has just gone past the window. Whoever is left on seven looks after it as well.
      breath: 30,
      beacon: clothGoal,
      arrive: [cue('five/glow')],
      population: [
        { id: 'racks', kind: 'guard', at: spot(7, 4, -11), count: [3, 4, 5, 6], units: ['engineer', 'levy', 'levy'], pose: 'guard', calm: true, yaw: TO.ponds },
        { id: 'papers', kind: 'looters', pastime: true, at: spot(6, 7.6, 4.8), count: [5, 6, 7, 9], units: ['levy', 'engineer', 'crossbowman'] },
        { id: 'sewers', kind: 'camp', at: spot(5, -3, 3.2), count: [6, 6, 7, 8], units: ['levy', 'engineer', 'levy', 'sergeant'], pose: 'work', calm: true },
        { id: 'stores', kind: 'guard', pastime: true, at: spot(4, -9, 3.6), count: [3, 4, 5, 6], units: ['manAtArms', 'crossbowman', 'levy'] },
      ],
      pressure: { limit: 9, mobs: false, specials: false, every: [14, 22], rest: [18, 28], mix: stairs },
      beats: [
        ...always,
        { id: 'sewers', when: (c) => lowest(c) <= 5 && !!c.near('five', 14) && mark(c, 'five/seen'), actions: [cue('five/seen'), lines.red] },
        { id: 'watch', gap: 8, when: (c) => since(c, 'five/seen') > 14, actions: [{ send: ['manAtArms', 'levy', 'spearman', 'levy'], from: 'four' }] },
        // The second time somebody down there has understood, and sends men to pull it in.
        { id: 'pull-in', when: (c) => c.counters['cloth/times'] === 1 && since(c, 'cloth/hung') > 1 && since(c, 'cloth/hung') < 9, actions: [{ send: ['manAtArms', 'climber', 'spearman', 'levy', 'levy'], from: 'four', horn: true }] },
      ],
      nudge: () => [lines.idleRed],
      settle: [],
      done: (c) => cut(c) || stays(c, 4, 8),
    },
    {
      // What three stones have done to the stairs. shaft.ts
      id: 'lift',
      // The previous beacon follows the descent from eight. A fresh
      // start needs the floor where the rolls are actually loaded.
      resumeAt: areas.loom.center,
      goal: 'Load the lift',
      region: ['red'],
      enter: 'done',
      beacon: liftGoal,
      pressure: { limit: 6, mobs: false, specials: false, every: [16, 24], rest: [18, 28], mix: ropes },
      // Whoever comes after them down the stairs does not wait for room: shaft.ts.
      beats: always,
      nudge: (c) => (riding(c) || loaded(c) ? undefined : [lines.idleLift]),
      settle: [],
      done: (c) => arrived(c) || (!riding(c) && c.counters['lift/ready'] === undefined && stays(c, 4, 6)),
    },
    {
      id: 'ward',
      resumeAt: spot(3, ...LOADING),
      goal: 'Reach the hospital',
      region: ['low'],
      enter: 'done',
      quiet: true,
      beacon: wardGoal,
      arrive: [{ director: true }, { weaponsLowered: true }],
      population: [
        { id: 'wounded', kind: 'camp', at: spot(3, -5.6, 3.2), count: [6, 7, 8, 9], units: ['levy', 'spearman', 'levy'], pose: 'sit', calm: true },
        { id: 'wounded', kind: 'guard', at: spot(3, 2.6, 3.4), count: [1, 1, 1, 1], units: ['surgeon'], pose: 'work', calm: true },
        { id: 'bridge', kind: 'guard', at: spot(3, 28, -2), count: [6, 7, 8, 10], units: ['crossbowman', 'crossbowman', 'pavise'] },
        { id: 'saws', kind: 'guard', at: spot(2, -2, 5), count: [4, 5, 6, 7], units: ['engineer', 'sapper', 'engineer'], pose: 'work', calm: true },
        { id: 'mess', kind: 'camp', at: spot(1, -15, 14), count: 6, units: ['levy', 'engineer', 'levy'], pose: 'eat', calm: true },
        { id: 'pondmen', kind: 'patrol', pastime: true, at: 'pond', count: [3, 3, 4, 5], units: ['spearman', 'levy'] },
      ],
      beats: [...always, away, alive('alone', alone)],
      nudge: (c) => [c.used('lamp') ? (since(c, 'ward/moved') < 0 ? lines.crackStill : lines.ropes) : lines.lamp].filter((l) => l !== lines.ropes || since(c, 'said/ropes') > 25),
      settle: [],
      done: wardDone,
    },
    {
      // The saws are under the beds. Between the shelves, while they saw, nobody hears a step. below.ts
      id: 'saws',
      goal: 'Cut ropes behind shelves',
      region: ['low'],
      enter: 'done',
      quiet: true,
      beacon: sawsGoal,
      beats: [...always, away, alive('alone', alone), { id: 'saws', gap: 2, when: (c) => since(c, 'two/seen') > 0.5 && c.counters['said/saws'] === undefined, actions: [lines.saws] }],
      nudge: () => [lines.idleSaws],
      settle: [],
      done: sawsDone,
    },
    {
      id: 'last',
      resumeAt: spot(3, COT[0] + 3, COT[1] + 1),
      goal: 'Find the last man',
      region: ['low'],
      enter: 'done',
      quiet: true,
      // "Find the last man", while he hung over the player's shoulder.
      beacon: (c) => {
        const o = host(c).s.objective;
        if (o?.id === 'last') o.goal = c.person('last')?.mode === 'carry' ? 'Carry him out' : 'Find the last man';
        return lastGoal(c);
      },
      beats: [
        alive('resumes', (c) => resumes(c)), ...always, away, alive('empties', empties), alive('alone', alone), alive('post', (c) => { if (pact(c)) post(c); }), alive('driveTalk', driveTalk),
        // There is nobody left to carry, or nobody who would let them.
        { id: 'nobody', when: (c) => since(c, 'ward/shot') >= 0 || since(c, 'pact/broken') > 1 || (c.elapsed > 1 && !pact(c)), actions: [{ goto: 'out' }] },
      ],
      // Not once he is on somebody's back.
      nudge: (c) => (c.person('last')?.mode === 'carry' ? undefined : [lines.last]),
      settle: [],
      done: carried,
    },
    {
      // Back down the hill, through the middle of them, with their own man in the back. drive.ts
      id: 'drive',
      goal: 'Drive him down',
      region: ['low', 'around'],
      enter: 'done',
      quiet: true,
      beacon: driveGoal,
      arrive: [{ director: false }],
      beats: [
        alive('resumes', (c) => resumes(c, true)), ...always, alive('drive', drive), alive('driveTalk', driveTalk),
        // Behind them the engines go on. There is nobody left in it.
        { id: 'stones', once: false, gap: 0, when: (c) => c.elapsed > 6 && Math.floor(c.elapsed * 30) % 390 === 0, actions: [cue('stone/loose'), cue('stone/hit')] },
        { id: 'walk', when: strays, actions: [{ goto: 'out' }] },
        // The van can arrive without everyone. The last player still needs the exit
        // objective while they are under the tower, where finale cannot bring it down.
        { id: 'behind', when: (c) => delivered(c) && occupied(c, 6), actions: [{ goto: 'out' }] },
        { id: 'there', when: (c) => delivered(c) && !occupied(c, 6), actions: [{ goto: 'look' }] },
      ],
      nudge: (c) => (c.vehicle('van')?.occupants.length ? undefined : [lines.idleDrive]),
      settle: [],
      done: () => false,
    },
    {
      id: 'out',
      // Whoever comes here on foot comes from the hospital, where the truce has broken. The van, which the act before points at, stands nowhere for somebody who begins here: he began on the roof.
      resumeAt: spot(3, COT[0] + 3, COT[1] + 1),
      goal: 'Get everyone clear',
      region: ['low', 'around'],
      enter: 'done',
      beacon: wayOutside,
      arrive: [{ director: true }],
      pressure: { limit: 9, mobs: false, every: [14, 22], rest: [18, 28], mix: stairs },
      beats: [
        ...always,
        { id: 'van', when: (c) => c.elapsed > 1.5, actions: [lines.van] },
        alive('horn', (c) => { if (Math.round(c.elapsed * 30) % 330 !== 1) return; if ((c.vehicle('van')?.health ?? 0) > 0) c.act(cue('van/horn')); c.act(cue('cars/horns')); }),
        { id: 'pillars', when: (c) => lowest(c) === 1 && c.elapsed > 6, actions: [cue('lobby/pillars')] },
        // Outside, and not far enough.
        { id: 'further', gap: 3, when: (c) => living(c).length > 0 && living(c).every((p) => !outside(c, p) && clearance(p.position[0], p.position[2]) > 1) && (run(c, 'front', 'ranks'), true), actions: [cue('ranks/look-up'), lines.further] },
        // Out, and still running.
        { id: 'turn', when: (c) => since(c, 'outside') > 3, actions: [lines.turn] },
      ],
      nudge: (c) => (highest(c) > 3 ? [lines.van] : [lines.idleOut]),
      settle: [],
      // Up there with somebody on their back they have not finished, however far away from it they stand.
      done: (c) => c.id !== 'last' && c.id !== 'drive' && seen(c),
    },
    {
      id: 'look',
      // On a fresh game the exit beacon points *inside* the tower, at
      // the next door. The last camera is on the far side of the car park.
      resumeAt: areas.clear.center,
      region: ['around'],
      enter: 'done',
      quiet: true,
      beacon: (c) => {
        // Someone can still step back into danger after skipping the film.
        const inside = occupied(c, 6), objective = host(c).s.objective;
        if (objective?.id === 'look') objective.goal = inside ? 'Get everyone clear' : undefined;
        return inside ? wayOutside(c) : null;
      },
      // The scene runs over the last nineteen seconds and goes dark when the building is down. src/client/stage/film/scenes/top-down.ts
      arrive: [{ director: false }, cue('look/back')],
      beats: [
        // Not in the very tick they are sent away: a film does not begin while somebody stands beside the player with an axe.
        { id: 'film', gap: 0, when: (c) => c.elapsed > 0.2, actions: [cue('film/down')] },
        alive('drops', drops),
        { id: 'clear', when: (c) => c.elapsed > 4 && occupied(c, 6), actions: [lines.van] },
        alive('fall', (c) => {
          run(c, 'front', 'ranks', 'bridge');
          runners(c);
          if (c.elapsed < 0.2) for (const id of armed(c)) c.retire(id);
          finale(c, FALLS);
        }),
        { id: 'last', when: (c) => c.elapsed > FALLS - 6.2, actions: [cue('stone/loose')] },
        { id: 'lasthit', when: (c) => c.elapsed > FALLS - 3.8, actions: [cue('stone/hit'), cue('kellam/warn/6')] },
        { id: 'dust', when: (c) => since(c, 'fell/6') > 1.6, actions: [cue('dust/over')] },
        { id: 'paper', when: (c) => since(c, 'fell/6') > 4.6, actions: [cue('dust/paper')] },
      ],
      done: (c) => c.id === 'look' && fell(c, 6) && since(c, 'fell/6') > 10.2,
    },
  ]),
} satisfies Mission;

/** While it leans: up to the boards that crack, as soon as they are gone well over the gap, and in the end to where one sees it go. */
// Never further from the torn edge than it has to be, also for whoever is across before the others: the way there is the way he looks.
const across = (c: C) => (since(c, 'lean/split') < 0 ? 'boards' : since(c, 'mason/hangs') >= 0 && since(c, 'mason/up') < 0 ? 'rim' : 'edge');
/** Whoever of theirs is still after them close by gives up. */
function armed(c: C) {
  const g = host(c), v = g.s.army.view, ids: number[] = [];
  g.s.missiles.length = 0;
  for (let i = 0; i < v.count; i++) {
    if (!(g.s.army.hp[i] > 0) || v.engine[i] || v.pose[i] || g.s.army.passive[i]) continue;
    if (living(c).some((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 60)) ids.push(v.id[i]);
  }
  return ids;
}
