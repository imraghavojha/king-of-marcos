import type { Action, Beat, Encounter, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { areas, avenue, bay, beside, delivery, deliveryYaw, camp, campYaw, company, eaters, fires, HEAD, indoors, ladders, looted, mourner, riggers, room, start, starts, stock, stoveGap } from './places.ts';
import { aftermath, cook, free, hush, lesson, melt, net, now, outdoors, rude, scatter, strays, truce, usher, van, inHerWay } from './hall.ts';
import { soaped } from './soaped.ts';
import { lampProp, moths, mothSpawns } from './moths.ts';
import { fooled, loud, unseen } from './lane.ts';
import { have, keys, keysDone, keysProp, wanted } from './keys.ts';
import { atBolt, stores } from './boss.ts';
import { atWash, base, boarded, dark, firstPost, from, heading, hide, hopeful, lull, lit, locked, mare, plugProp, ride, rideOver, waiting, washOver } from './ride.ts';
import { boy, boyDone, ours, push, pushing, pushProp } from './boy.ts';
import { BOWLS, bowlProps, cleared, grief, kitchen, kitchenHint, served, servedAll, where } from './kitchen.ts';
import { handles, kindness, life, peopled } from './life.ts';
import { askRound, covered, how, manners, over, roundDone, ruined, sits, spoons } from './table.ts';
import { course, propUp, signTick, T } from './sign.ts';
import { keepFires } from '../02-toll-road/fires.ts';
import { fromAfar, watched } from '../../../src/sim/entrance.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cold, fires4, first, warden, warmProps } from './fires.ts';
import { burnt, choreProps, idle } from './chores.ts';
import { lines, voices } from './lines.ts';
import { voiced } from './voice.ts';
import set from './set.json' with { type: 'json' };

// Supper with a man who counts. NOTES.md says how it holds together: table.ts is the supper, sign.ts what ends it, boss.ts
// the Quartermaster afterwards, hall.ts the camp around it, the cook and the net.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const alive = (id: string, tick: (c: C) => void): Beat => ({ id, when: (c) => (tick(c), false), actions: [] });
const men = (unit: UnitId, at: string, count: number, group: string, pose: 'eat' | 'work' | 'talk' | 'guard' | 'sit', yaw?: number): Action => ({
  spawn: { unit, at, count, group, pose, yaw, fixed: true },
});
const send = (units: UnitId[], from: string, group = 'hunt', horn = false): Action => ({ send: units, from, group, horn, contingent: units[0] === 'cavalry' ? 'orsola' : 'redBoar' });

const house: Encounter[] = [
  // Each group has one idea. The first cuts through what stands in the way, the second comes from above.
  { id: 'cutters', contingent: 'redBoar', units: ['looter', 'manAtArms', 'looter'] },
  { id: 'ladder', contingent: 'guild', units: ['climber', 'climber', 'levy'] },
  { id: 'carts', contingent: 'redBoar', units: ['porter', 'levy', 'levy'] },
  { id: 'wall', contingent: 'redBoar', units: ['pavise', 'pavise', 'crossbowman', 'crossbowman'] },
];
const lane: Encounter[] = [
  ...house,
  { id: 'hooks', contingent: 'redBoar', units: ['hookman', 'levy', 'crossbowman'] },
  { id: 'riders', contingent: 'orsola', units: ['cavalry', 'cavalry'] },
];

/** Lives in every act: nobody has to do any of it in this order. */
const always: Beat[] = [
  alive('truce', truce), alive('after', aftermath), alive('sign', signTick), alive('props', propUp), alive('stores', stores), alive('cook', cook), alive('van', van), alive('locked', locked), alive('strays', strays), alive('mourner', grief), alive('boy', boy), alive('push', push), alive('now', now), alive('life', life), alive('warm', fires4),
  alive('fires', (c) => { if (!['hide', 'home'].includes(c.id)) keepFires(c, fires); }),
];
/** One file of the company for each player, one after the other. The others have eaten with you. */
function files(c: C) {
  const n = c.counters.files ?? 0, want = Math.min(c.players.length, 4);
  if (n < want && loud(c) > 2 + n * 10) { c.counters.files = n + 1; c.act({ group: 'company' + n, pose: 'join' }); }
}
/** The table with everybody at it. In the metres of the frame in sign.ts: across, up, towards the street. */
const TABLE = { on: 'board', at: [-1.5, 1, 4.9] as Vec3, half: [2.7, 1.5, 3.8] as Vec3, pull: 0.65, wider: 0, back: 0 };
/** From the hole in the roof down to where the table was: rain, and violet light. */
const HOLE = { on: 'board', at: [-0.4, 1.9, 5.8] as Vec3, half: [3.9, 1.8, 3.6] as Vec3 };
/** Not under it: by the counter, on the side towards the lane. */
const clear: Vec3[] = [room(3, -1.4), room(2.6, -3.2), room(1.9, -0.9), room(3, -5.2)];
/** Nobody gets to hear the questions that are left, so nobody has to see them begin: what he was looking at stays until the groan, and they go by in a blink. */
const broken = (c: C) => ruined(c) && since(c, 'tb/ended') > 1.1;
const seated = (c: C) => c.players.every((p) => p.health <= 0 || sits(p));
/** He sits, and you do not: the free bench. Then his face. */
const place = (c: C) => (c.big === 'seat' && !seated(c) ? 'seat' : c.big === '' || c.big === 'seat' ? 'booth' : over(c) ? 'counter' : 'bowls');

/** The violet sign, then the door, which stands open, and in at it. Whoever goes straight to the door is not sent back to the sign. */
function arriving(c: C) {
  // Whoever is there first. Friends who are still at a fire do not hold him up.
  const team = c.players.filter((q) => q.health > 0), { counters: n } = c, by = ([x, , z]: Vec3, far: number) => team.some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < far);
  if (!team.length || n.rude !== undefined) return 'porch';
  if (n['door/told'] === undefined) { const warm = first(c); if (warm) return warm; if (by(areas.neon.center, 16) || by(areas.porch.center, 16)) mark(c, 'neon/seen'); return n['neon/seen'] === undefined ? 'neon' : 'porch'; }
  return 'hall';
}
function surround(c: C) {
  const { ring, nets } = from(c), at = base(c);
  c.act({ spawn: { unit: 'cavalry', at: fromAfar(host(c), ring, at), group: 'ring', count: 2, pose: 'guard', yaw: Math.atan2(ring[0] - at[0], ring[2] - at[2]) } });
  if (nets[0] === areas.cook.center) {
    c.act({ group: 'nets', pose: 'join' });
    return;
  }
  for (const net of nets) c.act({ spawn: { unit: 'netter', at: fromAfar(host(c), net, at), group: 'nets', count: 2 } });
}
/** Two riders come from open street with room for both, where nobody looks. By name alone they were put into the dark house. Until there is such a place they are not there yet. */
function riders(c: C): boolean {
  const g = host(c), { land, world: w } = g, team = g.s.players.filter((p) => p.health > 0), free = (x: number, y: number, z: number) => !watched(g, x, y, z) && !w.blocked(x, y, z, 1.4, 2.7) && w.groundHeight(x, z, y + 30) < y + 0.5;
  // Asked again while the beat waits its turn: they are on their way.
  if (c.counters['riders/' + c.id] !== undefined) return true;
  if (!team.length) return false;
  let best = -1, least = 80;
  for (let t = 0; t < 40; t++) {
    const i = (Math.imul(c.tick + 1, 7919) + t * 104729) >>> 0, k = i % land.count, d = Math.min(...team.map((p) => Math.hypot(land.x[k] - p.position[0], land.z[k] - p.position[2])));
    if (land.acts[k] && d > 34 && d < least && free(land.x[k], land.y[k], land.z[k]) && free(land.x[k] + 2.6, land.y[k], land.z[k])) { best = k; least = d; }
  }
  if (best < 0) return false;
  const at: Vec3 = [land.x[best], land.y[best], land.z[best]], p = team[0].position, yaw = Math.atan2(at[0] - p[0], at[2] - p[2]);
  for (const x of [0, 2.6]) c.act({ spawn: { unit: 'cavalry', at: [at[0] + x, at[1], at[2]], group: 'hunt', contingent: 'orsola', pose: 'guard', fixed: true, yaw } });
  c.act({ group: 'hunt', pose: 'join' });
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'horn', at });
  return mark(c, 'riders/' + c.id);
}
/** Through a door, not only round the corner of the house. */
const entered = (c: C) => c.players.some((p) => p.health > 0 && indoors(p.position, -0.5) && Math.abs(p.position[1] - areas.hall.center[1]) < 2);
export default {
  id: '03-dine-in', supplies: 'army', voices,
  // Horses keep out of walls and columns with head and croup, and never squeeze through. See horse.ts.
  firmHorses: true,
  // He is a guest, and later somebody in a dark hall and under a car. Nobody rings.
  phone: false,
  day: 1,
  contingent: 'redBoar',
  set: set as unknown as Mission['set'],
  structures: [stock],
  start,
  starts,
  yaw: campYaw,
  approach(act, [x, , z]) {
    // Keep the first lit post and the lane in view coming out of the trees.
    if (act !== 'among' || x < 2725 || x > 2741 || Math.abs(z + 400) > 11) return null;
    return { at: [2705.5, -30.8, -383.3], pull: 0.4, wider: 4, back: 0 };
  },
  course,
  areas,
  ladders,
  objectives: [],
  setup: [
    { weather: 'rain', hour: 21.4 },
    { weaponsLowered: true, allowRaise: true },
    { setProp: 'boltShot', active: false },
    { vehicle: 'suburban', at: 'van', yaw: -0.6, tag: 'van' },
    { throttle: 'van', enabled: false },
    { person: 'cook', kind: 'neighbour', at: 'cooler' },
    // The camp. They have been told to let you through, and most of them have never seen you this close.
    men('levy', 'kettle', 4, 'mess', 'eat'),
    ...mothSpawns,
    men('levy', 'line', 16, 'hungry', 'guard'),
    // One in seven will not forget which side he is on. The others came for soup.
    ...avenue.map(({ at, yaw }, i): Action => ({ spawn: { unit: i % 7 === 3 ? 'spearman' : i % 11 === 5 ? 'priest' : 'levy', at, yaw, group: i % 7 === 3 ? 'pikes' : 'mess', pose: i % 5 === 0 ? 'eat' : 'spectate', fixed: true, contingent: i % 3 ? 'redBoar' : 'pilgrims' } })),
    men('engineer', 'brazier', 5, 'mess', 'work'),
    men('levy', 'awl', 1, 'tailor', 'work'),
    men('levy', 'flood', 18, 'mess', 'talk'),
    men('levy', 'fire', 14, 'mess', 'sit'),
    men('levy', 'hill', 20, 'mess', 'talk'),
    // A company that was told to stand and wait, and stands and waits.
    ...company.map(({ at, yaw, n }): Action => ({ spawn: { unit: n % 8 === 0 ? 'sergeant' : 'spearman', at, yaw, group: 'company' + (n >> 3), pose: 'guard', fixed: true } })),
    // The men on the roof. The sign goes to the king.
    ...riggers.map((at, i): Action => ({ spawn: { unit: 'engineer', at, yaw: campYaw + Math.PI, group: 'riggers', pose: 'work', fixed: true, contingent: i % 2 ? 'guild' : 'redBoar' } })),
    men('levy', 'station', 6, 'mess', 'sit'),
    men('manAtArms', 'canvas', 5, 'guard', 'guard'),
    men('manAtArms', 'strip', 4, 'guard', 'guard'),
    { spawn: { unit: 'crossbowman', at: 'vent', group: 'roofmen', count: 2, yaw: campYaw, pose: 'guard', fixed: true } },
    looted, stoveGap,
    ...[-2.6, 2.6].map((x): Action => ({ spawn: { unit: 'manAtArms', at: room(x, -11.6), group: 'door', yaw: campYaw + Math.PI, pose: 'guard', fixed: true } })),
    ...eaters.map((at, i): Action => ({ spawn: { unit: i % 3 === 1 ? 'spearman' : 'manAtArms', at, yaw: Math.atan2(at[0] - HEAD[0], at[2] - HEAD[2]), group: 'eater' + i, pose: 'eat', fixed: true } })),
    { spawn: { unit: 'spearman', at: mourner, group: 'mourner', yaw: campYaw + Math.PI / 2, pose: 'sit', fixed: true } },
    { vehicle: 'sedan', at: delivery, yaw: deliveryYaw, tag: 'delivery' },
    ...peopled,
    { throttle: 'delivery', enabled: false },
    warden,
    ...cleared, ...cold, ...idle,
    { reward: 'doubleBarrel', at: room(1.2, 2.6) },
    { reward: 'heal', at: room(-1, 3) },
    { reward: 'ammo', at: room(1.5, 6.4) },
    { reward: 'propane', at: room(3.2, 11.6) },
    { reward: 'brick', at: room(-7.6, 11) },
    { reward: 'ammo', at: { ...areas.roof }.center },
    { reward: 'heal', at: 'window' },
    { reward: 'ammo', at: 'speaker' },
    // Beside the far end of the wash, there even if they skip hiding.
    { reward: 'ammo', at: [2342, -28.45, -356] },
    // The three camp posts close in on the horn. They do not materialise
    // beside the player at the end of the truce.
    ...['cook', 'kettle', 'queue'].map((at): Action => ({ spawn: { unit: 'netter', at, group: 'nets', count: at === 'cook' ? 2 : 1, pose: 'guard' } })),
    // The mounted detail already guards the back road when the horn calls.
    { spawn: { unit: 'cavalry', at: 'behind', group: 'fetch', count: 2, pose: 'guard', contingent: 'orsola', fixed: true } },
  ],
  props: [
    ...bowlProps, ...warmProps, ...choreProps,
    { id: 'sole', says: 'Lend a hand', via: 'use', at: 'cobbler', radius: 2.7, work: 3, actions: [lines.gift, cue('camp/awl')] },
    // Everybody who has eaten here is in it.
    { id: 'book', says: 'Take his book', via: 'use', at: 'book', radius: 1.7, work: 3.5, actions: [] },
    { id: 'breakerPin', via: 'use', at: 'ice', radius: 2.4, work: 3.5, says: 'Pull the bolt', actions: [cue('cooler/unpin')] },
    // The same bolt, for whoever would rather shoot at it.
    { id: 'boltShot', via: 'shot', at: room(-5.53, 6.62, 0.8), radius: 0.4, actions: [cue('cooler/unpin')] },
    { id: 'cutBand', at: 'stack', via: 'shot', radius: 0.65, actions: [] },
    { id: 'pullChain', says: 'Pull the chain', at: 'chain', via: 'use', radius: 2.4, actions: [] },
    { id: 'shootLatch', at: 'latch', via: 'shot', radius: 0.62, actions: [] },
    ...handles, plugProp, pushProp, keysProp, lampProp,
  ],
  // Whoever loses no health is pressed twice as soon, by those who are there already, and one warned shot or throw comes from the side. See src/sim/second.ts.
  second: { from: 1, pause: 12, bows: 0, men: 2, lean: 2 },
  acts: voiced([
    {
      id: 'among',
      goal: 'Go in to supper',
      region: camp,
      beacon: arriving,
      quiet: true,
      pace: 'walk',
      arrive: [cue('film/soup'), { setProp: 'book', active: false }],
      pressure: { limit: 8, rest: [18, 28], mix: house, mobs: false, specials: false },
      beats: [
        ...always,
        alive('lesson', lesson), alive('moths', moths),
        { id: 'thanks', gap: 4, when: (c) => !rude(c) && !!c.near('line', 11), actions: [lines.thanks] },
        { id: 'sole', gap: 4, when: (c) => !rude(c) && !!c.near('cobbler', 7), actions: [lines.sole] },
        // They look up. Then they look at each other.
        { id: 'look', when: (c) => !rude(c) && !!c.near('fire', 16), actions: [cue('camp/shadow')] },
        { id: 'ropes', gap: 4, when: (c) => !rude(c) && !!c.near('neon', 30), actions: [lines.ropes, cue('roof/heave')] },
        { id: 'hums', gap: 5, when: (c) => !rude(c) && !!c.near('neon', 13), actions: [lines.neon] },
        { id: 'riders', when: (c) => since(c, 'rude') > 6 && riders(c), actions: [] },
        { id: 'more', when: (c) => since(c, 'rude') > 22, actions: [send(['spearman', 'levy', 'levy', 'crossbowman', 'levy'], 'line')] },
      ],
      nudge: (c) => {
        if (rude(c)) return [lines.rude];
        return since(c, 'door/told') < 0 ? [lines.idleCamp] : [];
      },
      // The front door, the back door, the hatch: he does not mind which.
      done: entered,
    },
    {
      // The guests carry the supper before they eat it. What they hear on the way, he asks for at the table.
      id: 'kitchen',
      goal: 'Carry the bowls',
      region: ['indoors', 'top', ...camp],
      enter: 'done',
      beacon: where,
      quiet: true,
      pace: 'walk',
      // He stands three steps from the bolt, and it is loud. During supper somebody can.
      arrive: [cue('kitchen/open'), { setProp: 'breakerPin', active: false }, { setProp: 'pullChain', active: false }],
      beats: [
        ...always,
        alive('kitchen', kitchen), alive('moths', moths),
        { id: 'hands', gap: 2, when: (c) => c.counters['said/his'] !== undefined && since(c, 'said/his') > 2, actions: [lines.hands] },
      ],
      nudge: kitchenHint,
      done: servedAll,
    },
    {
      id: 'supper',
      region: ['indoors', 'top', ...camp],
      enter: 'done',
      beacon: place,
      quiet: true,
      pace: 'walk',
      arrive: [cue('supper/laid'), ...cleared, ...idle, { setProp: 'breakerPin', active: true }, { setProp: 'pullChain', active: true }],
      big: {
        // Anywhere in the house. Whoever stops in the doorway or in the kitchen is asked from the table all the same: nobody is put on a bench.
        place: 'indoors',
        late: beside,
        steps: [
          { id: 'seat', matters: TABLE, truce: true, drawn: 'groan', stand: beside, men: 'busy', actions: [cue('ledger/open')] },
          { id: 'count', after: 1.5, when: (c) => ruined(c) || seated(c), atMost: 15, matters: TABLE, truce: true, drawn: 'groan', stand: beside, men: 'busy' },
          // Somebody wants something. It has nothing to do with them, and they are asked.
          { id: 'boy', after: 0.1, when: (c) => broken(c) || (roundDone(c, 0) && !covered(c)), atMost: 60, matters: TABLE, truce: true, drawn: 'groan', stand: beside, men: 'busy' },
          { id: 'knock', after: 0.1, when: (c) => broken(c) || boyDone(c), atMost: 45, behind: 'cabinets', matters: TABLE, truce: true, drawn: 'groan', stand: beside, men: 'busy' },
          { id: 'terms', after: 0.1, when: (c) => broken(c) || (roundDone(c, 2) && !covered(c)), atMost: 60, behind: 'back_rooms', matters: TABLE, truce: true, drawn: 'groan', stand: beside, men: 'busy' },
          // Whatever it was, the men on the roof have let go.
          { id: 'groan', after: 0.1, when: (c) => ruined(c) && since(c, 'tb/ended') > (how(c) === 'refused' ? 2.6 : 1.2), atMost: 22, behind: 'doorsteps', late: clear, stand: clear, matters: { on: 'board', at: [-1, 2.1, 5], half: [3, 1.7, 3.4], pull: 0.8, wider: 6, back: 0 }, men: 'busy' },
          { id: 'roof', after: 1, when: (c) => c.piece('sign') > T.roof, behind: 'doorsteps', late: clear, stand: clear, matters: { ...HOLE, pull: 0.7, wider: 6, back: 0 }, men: 'busy' },
          { id: 'through', after: 0.5, behind: 'windows', late: clear, stand: clear, when: (c) => c.piece('sign') > T.through, matters: { ...HOLE, pull: 0.7, wider: 6, back: 0 }, men: 'busy' },
          { id: 'down', after: 1, when: (c) => c.piece('sign') > T.tears, matters: { ...HOLE, pull: 0.6, wider: 6, back: 0 }, men: 'busy', stand: clear },
          { id: 'look back', after: 3, late: clear, matters: { ...HOLE, pull: 0.5, wider: 4, back: 0 }, men: 'busy', lasts: 4 },
        ],
      },
      beats: [
        ...always,
        alive('hush', (c) => { if (c.big !== '') { if (mark(c, 'tb/since')) c.counters['tb/next'] = c.tick + 90; hush(c); } }),
        alive('usher', usher),
        alive('manners', manners),
        alive('round', (c) => { const r = ['count', 'boy', 'knock', 'terms'].indexOf(c.big); if (r >= 0) askRound(c, r); if (ruined(c)) mark(c, 'tb/ended'); }),
        { id: 'laid', when: (c) => {
          if (c.big !== 'seat' || since(c, 'tb/since') <= 0.4) return false;
          if (rude(c)) c.act(lines.seatRude);
          else if (c.used('pennies')) c.act(lines.pennies);
          else if (!served(c, 'his')) c.act(c.inside('hall') ? lines.seat : lines.seatBack);
          else if (burnt(c)) c.act(lines.seatBurnt);
          else if (c.counters.spilt) c.act(lines.seatSpilt);
          else c.act(BOWLS.every(id => served(c, id)) ? lines.seatServed : lines.seat);
          return true;
        }, actions: [] },
        { id: 'bang', when: (c) => c.big === 'knock' && !ruined(c), actions: [cue('cooler/bang')] },
        { id: 'bang2', once: false, when: (c) => c.big === 'knock' && !ruined(c) && c.elapsed % 11 > 9.6, actions: [cue('cooler/bang')] },
        // Dust in the soup. He brushes it off the page and says nothing.
        { id: 'dust1', when: (c) => (c.big === 'count' || c.big === 'boy' || c.big === 'knock') && since(c, 'sat') > 12, actions: [cue('roof/dust'), cue('roof/heave')] },
        { id: 'dust2', when: (c) => (c.big === 'knock' || c.big === 'boy' || c.big === 'terms') && since(c, 'sat') > 26, actions: [cue('roof/dust2')] },
        // Bread for whoever is at home. He has been told, or he has guessed.
        { id: 'wrap', when: (c) => c.big === 'terms' && !ruined(c) && mark(c, 'wrapped'), actions: [cue('meal/wrap')] },
        { id: 'refused2', when: (c) => how(c) === 'refused' && since(c, 'tb/ended') > 2.4, actions: [lines.refused2] },
      ],
      // Not while they are still counted, with everybody's hands down: the fight and its goal begin together.
      done: (c) => (c.big === 'over' && (c.counters.risen !== undefined || since(c, 'truce/end') > 36)) || (c.id === 'supper' && over(c) && c.big === '' && since(c, 'truce/end') > 20),
    },
    {
      id: 'house',
      goal: 'Free the cook',
      arrive: [{ setProp: 'boltShot', active: true }],
      region: ['indoors', 'top', ...camp],
      enter: 'done',
      beacon: (c) => (free(c) ? 'back' : inHerWay(c) ?? 'ice'),
      population: [
        { id: 'pans', kind: 'looters', pastime: true, at: 'prep', count: [2, 3, 3, 4], units: ['looter', 'levy'], contingent: 'redBoar' },
        { id: 'yard', kind: 'patrol', pastime: true, at: 'behind', count: [3, 3, 4, 5], units: ['levy', 'porter', 'levy'] },
      ],
      // The house has only just come down. For a while nobody comes in to look.
      breath: 5,
      pressure: { limit: 9, rest: [16, 26], mix: house },
      beats: [
        ...always,
        alive('bolt', atBolt),
        // They do not queue at a door. The windows on both sides of it go first, then the long one on the lane.
        { id: 'windows', when: (c) => c.elapsed > 8, actions: [{ collapse: 1965, panels: [229, 230] }] },
        { id: 'sides', when: (c) => c.elapsed > 16, actions: [{ collapse: 1965, panels: [208, 211] }] },
        { id: 'bang', once: false, when: (c) => c.counters['cooler/out'] === undefined && c.elapsed % 4 > 3, actions: [cue('cooler/bang')] },
        // She calls, and it comes from there.
        { id: 'calls', once: false, when: (c) => c.counters['cooler/out'] === undefined && c.work('breakerPin') < 0.02 && c.elapsed % 15 > 2.5 && c.elapsed % 15 < 4, actions: [lines.bolt] },
        { id: 'cold', gap: 3, when: (c) => c.counters['cooler/out'] === undefined && c.work('breakerPin') < 0.02 && c.elapsed > 22, actions: [lines.cold] },
        // Whoever has listened to the speaker knows how it goes.
        { id: 'knack', when: (c) => c.counters['knows/bolt'] !== undefined && !free(c) && c.work('breakerPin') > 0.02 && (c.counters['work/breakerPin'] += 1.5 * 30) > 0, actions: [cue('cooler/knack')] },
        { id: 'hold', when: (c) => !free(c) && c.counters.risen !== undefined && c.work('breakerPin') > 0.12 && (c.work('breakerPin') < 0.5 && c.counters['cooler/out'] === undefined && mark(c, 'said/hold') && c.act(lines.hold), true), actions: [send(['levy', 'manAtArms', 'levy', 'looter'], 'behind', 'hunt', true)] },
        { id: 'half', when: (c) => !free(c) && c.counters.risen !== undefined && c.work('breakerPin') > 0.55 && (c.counters['cooler/out'] === undefined && c.act(lines.half), true), actions: [] },
        { id: 'told', when: (c) => since(c, 'cook/out') > 3.5 && since(c, 'cook/out') < 30, actions: [lines.cook2] },
        // From above, now that there is a hole.
        { id: 'up', when: (c) => c.elapsed > 25, actions: [send(['climber', 'climber', 'climber'], 'behind')] },
        // Somebody who has not been given away sends them round the wrong side.
        { id: 'wrong', when: (c) => c.elapsed > 18 && !outdoors(c) && c.counters['wall/covered'] !== undefined, actions: [lines.wrongWay, cue('wall/points')] },
        // The men he sent to her van stand there.
        { id: 'posted', when: (c) => c.counters['van/watched'] !== undefined && c.elapsed > 1, actions: [{ spawn: { unit: 'manAtArms', at: 'van', group: 'posted', count: 3, pose: 'guard' } }] },
        { id: 'glass', when: (c) => c.elapsed > 34 && !outdoors(c) && c.counters['wall/covered'] === undefined, actions: [send(['sergeant', 'levy', 'manAtArms', 'levy', 'spearman'], 'strip', 'hunt', true), cue('kitchen/grate')] },
        { id: 'pots', when: (c) => c.inside('top') && c.elapsed > 30, actions: [send(['firePot', 'crossbowman'], 'line')] },
      ],
      nudge: (c) => {
        if (free(c)) return [lines.idleOut];
        const knows = c.counters['knows/bolt'] !== undefined || c.counters['said/hold'] !== undefined;
        return [knows ? lines.idleHouse : lines.cold, cue('cooler/bang')];
      },
      done: (c) => c.id === 'house' && free(c) && since(c, 'cook/out') > 2,
    },
    {
      // The hall they have eaten in, dark. He asks for a count again, and this time somebody can be three.
      id: 'keys',
      goal: 'Get her keys',
      region: ['indoors', 'top', ...camp],
      enter: 'done',
      beacon: wanted,
      quiet: true,
      beats: [...always, alive('keys', keys)],
      nudge: (c) => [have(c) ? lines.idleSit : lines.idleKeys],
      done: keysDone,
    },
    {
      id: 'lane',
      goal: 'Reach her van',
      region: ['road', 'indoors', 'top', ...camp],
      enter: 'done',
      beacon: (c) => (pushing(c) ? host(c).s.props.find((p) => p.id === 'push')!.position : unseen(c) ?? 'van'),
      // On the bank above the lane. The van stays in view on the way back.
      // One box where he comes out, or the whole way there is made with an empty gun.
      arrive: [{ director: false }, cue('lane/roll'), { reward: 'ammo', at: [2686, -33.37, -368] }, { reward: 'ammo', at: 'behind' }],
      population: [
        { id: 'pickets', kind: 'guard', pastime: true, at: 'station', count: [2, 3, 4, 5], units: ['spearman', 'levy'] },
      ],
      pressure: { limit: 6, rest: [22, 32], mix: lane },
      beats: [
        ...always,
        alive('fooled', fooled), alive('firstPost', firstPost),
        { id: 'walks', when: (c) => c.elapsed > 4.5 && loud(c) < 0 && free(c), actions: [lines.walks] },
        // The company knows its trade. As many files as there are of you, and the rest have eaten with you.
        alive('files', files),
        { id: 'friend', gap: 3, when: (c) => (c.counters.files ?? 0) < 4 && loud(c) > 5, actions: [lines.friend] },
        // What he was told, he uses. The hall is where the others are.
        { id: 'told', gap: 4, when: (c) => c.counters['tb/told'] === 1 && loud(c) > 8, actions: [lines.riders, cue('camp/riders')] },
        { id: 'paid', when: (c) => c.used('sole') && c.elapsed > 2, actions: [lines.paid, cue('cobbler/divert'), { group: 'hunt', pose: 'flee' }] },
        // Three men by the fire have been asked which way you went.
        { id: 'chase', when: (c) => loud(c) > 3 && !kindness(c) && riders(c), actions: [] },
        { id: 'shove', when: (c) => pushing(c) && !ours(c), actions: [lines.shove] },
        { id: 'shoveBoy', when: (c) => pushing(c) && ours(c), actions: [lines.shoveBoy] },
        // One thing at a time: it runs, take that one, and only then where to.
        { id: 'plan', when: (c) => !!c.vehicle('van')?.health && since(c, 'van/go') > 1.8, actions: [lines.van2, cue('delivery/lit')] },
        { id: 'where', when: (c) => !!c.vehicle('van')?.health && since(c, 'van/go') > 5.6, actions: [lines.van3] },
        { id: 'believed', gap: 2, when: (c) => c.counters['van/believed'] !== undefined && !!c.near('van', 9), actions: [lines.believed] },
        { id: 'roll', when: (c) => !!c.vehicle('van')?.health && c.elapsed > 105 && !pushing(c) && mark(c, 'van/go'), actions: [] },
        { id: 'lean', when: (c) => !!c.vehicle('van')?.health && !!c.near('van', 8) && c.counters['van/go'] === undefined && mark(c, 'push/at'), actions: [] },
      ],
      nudge: (c) => [pushing(c) ? lines.idlePush : lines.idleLane],
      // If it was destroyed, reach the van as usual and continue in the delivery car without her departure.
      done: (c) => c.id === 'lane' && (c.vehicle('van')?.health ? since(c, 'van/go') > 9
        : !!c.near('van', 8) || c.counters['push/at'] !== undefined || c.counters['van/go'] !== undefined || c.elapsed > 105),
    },
    {
      // She goes one way with the children, and whoever has the light goes the other.
      id: 'ride',
      goal: 'Take the taco car',
      region: ['streetEast', 'streetWest', 'washYard', 'road', ...camp],
      enter: 'done',
      beacon: heading,
      quiet: true,
      arrive: [{ director: false }, cue('delivery/lit')],
      beats: [
        alive('van', van), alive('now', now), alive('ride', ride), alive('strays', strays), alive('life', life),
        { id: 'car', when: (c) => c.elapsed > 8 && c.counters['ride/on'] === undefined, actions: [lines.idleRide] },
        { id: 'plug', when: (c) => !!c.vehicle('delivery')?.health && dark(c) && since(c, 'light/out') > 5, actions: [lines.idlePlug] },
        { id: 'lit', when: (c) => c.used('plug') && (lit(c), true), actions: [] },
      ],
      nudge: (c) => (atWash(c) || !c.vehicle('delivery')?.health ? [] : [dark(c) ? lines.idlePlug : boarded(c) ? lines.idleDrive : lines.idleRide]),
      done: rideOver,
    },
    {
      // Nobody has switched it off. The light goes through, and whoever wants to can get out where nobody sees it.
      id: 'wash',
      region: ['streetWest', 'washYard'],
      enter: 'done',
      beacon: heading,
      quiet: true,
      beats: [alive('van', van), alive('now', now), alive('ride', ride), alive('soaped', soaped), alive('life', life)],
      done: washOver,
    },
    {
      // Two come back for the lamp. Low and still under the roof, nobody is found.
      id: 'hide',
      // The act before has its goal where the car is, and for whoever begins here it still stands in the camp.
      resumeAt: bay(1.5, 2.4),
      goal: 'Stay low, under roof',
      region: ['road', 'streetEast', 'streetWest', 'washYard', ...camp],
      enter: 'done',
      beacon: waiting,
      quiet: true,
      arrive: [{ director: false }, cue('camp/silence')],
      beats: [alive('van', van), { id: 'melt', when: (c) => (c.elapsed > 0.05 ? (melt(c), true) : false), actions: [] }, alive('hide', hide), alive('mare', mare), alive('soaped', soaped), alive('scatter', scatter), alive('now', now)],
      done: (c) => c.id === 'hide' && (!atWash(c) || since(c, 'hide/over') > 1),
    },
    {
      // The camp has gone quiet, and then it is behind them as well. Mission 4 begins where this stops.
      id: 'home',
      goal: 'Wait for her here',
      region: ['road', 'streetEast', 'streetWest', 'washYard', ...camp],
      enter: 'done',
      beacon: waiting,
      quiet: true,
      arrive: [{ director: false }],
      beats: [
        alive('van', van),
        { id: 'melt', when: (c) => (c.elapsed > 0.05 ? (melt(c), true) : false), actions: [] },
        { id: 'quiet', when: (c) => c.elapsed > 2.5 && !hopeful(c), actions: [lines.quiet] },
        { id: 'promised', when: (c) => hopeful(c) && c.elapsed > lull(c) - 11, actions: [lines.promised] },
        // She has said that she would come. Two lights come round the corner, side by side, and get no louder.
        { id: 'lights', gap: 2.5, when: (c) => hopeful(c) && c.elapsed > lull(c) - 6 && mark(c, 'home/hers'), actions: [cue('home/lights'), lines.hers] },
        { id: 'not hers', when: (c) => hopeful(c) && c.elapsed > lull(c) + 3, actions: [lines.noHer] },
        { id: 'horn', when: (c) => c.elapsed > 5 + lull(c), actions: [cue('horn')] },
        { id: 'ring', when: (c) => c.elapsed > 6 + lull(c) && (surround(c), true), actions: [] },
        { id: 'said', when: (c) => c.elapsed > 9 + lull(c) && (c.act(c.counters.beaten !== undefined ? lines.truceSat : lines.truce), true), actions: [] },
        { id: 'nearer', when: (c) => c.elapsed > 15 + lull(c) && c.counters.caught === undefined && (c.act({ send: ['netter', 'manAtArms', 'netter'], from: from(c).more[0], group: 'nets2', contingent: 'redBoar' }), true), actions: [] },
        { id: 'close', when: (c) => c.elapsed > 24 + lull(c) && c.counters.caught === undefined && (c.act({ send: ['netter', 'netter', 'netter'], from: from(c).more[1], group: 'nets2', contingent: 'redBoar' }), true), actions: [{ group: 'ring', pose: 'join' }] },
        alive('mare', mare),
        alive('soaped', soaped),
        alive('scatter', scatter),
        alive('now', now),
        alive('net', net),
      ],
      done: (c) => c.id === 'home' && since(c, 'caught') > 6,
    },
  ]),
} satisfies Mission;
