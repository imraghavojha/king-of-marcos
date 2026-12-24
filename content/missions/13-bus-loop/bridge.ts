import type { Block, CourseDef, Key } from '../../../src/shared/course.ts';
import type { Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { kickAway } from '../../../src/sim/kick.ts';
import { lines } from './lines.ts';
import { hold, once, takes } from './voice.ts';

// Their siege tower, nineteen metres high, with its bridge held out in front of it like a boom. It rolls up the drive, drives the
// bridge into the top deck of the garage, and somebody has to go across, because the only place for the cable is on their side.
// Helm's Deep for the bridge, Children of Men for the bus. See PLAN.md.
type C = MissionContext;

/** The garage's edge: a metres along the parapet, o metres out over the drive. */
export const edge = (a: number, o: number, y = 24.91): Vec3 => [-600 - 0.704 * a + 0.71 * o, y, -36.1 - 0.71 * a - 0.704 * o];
const ROAD = 13.25, YAW = 2.352;
/** Where it stands when its bridge lies on the deck, and five metres before that. */
export const DOCK = edge(15, 10.6, ROAD), SHORT = edge(15, 15.6, ROAD);
/** Metres from the tower's foot as it stands docked: x along the deck, y up, -z towards the garage. */
export const aboard = (x: number, y: number, z: number): Vec3 => [DOCK[0] + x * Math.cos(YAW) + z * Math.sin(YAW), DOCK[1] + y, DOCK[2] - x * Math.sin(YAW) + z * Math.cos(YAW)];
const TOP = 11.95;

const wood = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at, half, look: 'none', surface: 'wood', ...more });
const both = [-1, 1];
const blocks: Block[] = [
  ...both.flatMap((x) => both.map((z) => wood([x * 2.05, 9.4, z * 2.35], [0.17, 9.4, 0.17]))),
  // Wet hides over boards on three sides. The fourth is open, so that one can see how it is held together.
  wood([0, 5.4, -2.5], [2.1, 4.9, 0.07]), ...both.map((x) => wood([x * 2.2, 6.2, 0], [2.3, 5.2, 0.07], { yaw: Math.PI / 2 })),
  ...[4, 8].map((y) => wood([0, y, 0], [2.1, 0.09, 2.3])), wood([0, 0.9, 0], [2.4, 0.22, 2.7]),
  // The fighting floor, and the bridge: nine metres of oak without a rail.
  wood([0, TOP - 0.15, 0], [2.35, 0.15, 2.65]), wood([0, TOP - 0.15, -7.05], [1.9, 0.15, 4.5], { torn: ['z0'] }),
  wood([0, TOP + 0.65, 2.55], [2.35, 0.65, 0.08]), ...both.map((x) => wood([x * 2.3, TOP + 0.45, 0.6], [1.9, 0.45, 0.07], { yaw: Math.PI / 2 })),
  // The beam with the iron eye. Over their heads one more floor for the bowmen, behind hides, and the roof.
  wood([0, TOP + 1.42, 2.4], [2.1, 0.12, 0.14]), wood([0, 15.2, 0], [2.5, 0.12, 2.8]),
  wood([0, 16.1, -2.7], [2.4, 0.8, 0.07]), wood([0, 16.1, 2.7], [2.4, 0.8, 0.07]), ...both.map((x) => wood([x * 2.4, 16.1, 0], [2.7, 0.8, 0.07], { yaw: Math.PI / 2 })),
  wood([0, 18.8, 0], [2.7, 0.1, 3]), wood([0, 20, 0], [0.09, 1.2, 0.09]),
];

// ---- The way there
const WAY: Vec3[] = [[-742, 10.8, -51], [-700, 9.95, -67], [-660, 10.2, -88], [-637, 10.2, -101], [-629, 10.5, -92], [-616, 12.2, -75], [-607, 12.9, -66], SHORT];
const HEADING = [-1.21, -1.15, -1.08, -1.75, -2.45, -2.43, -2.39, -2.41];
const SPEED = 2.35;
const roll: Key[] = [];
{
  let t = 0;
  for (let i = 1; i < WAY.length; i++) {
    t += Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][2] - WAY[i - 1][2]) / SPEED;
    roll.push({ t, move: [WAY[i][0] - WAY[0][0], WAY[i][1] - WAY[0][1], WAY[i][2] - WAY[0][2]], turn: [HEADING[i] - HEADING[0], 0, 0], ease: 'linear' });
  }
  // It turns on the spot, slowly, until the bridge points at the deck.
  roll.push({ t: t + 7, move: roll[roll.length - 1].move, turn: [YAW - 2 * Math.PI - HEADING[0], 0, 0] });
}
export const ROLL = roll[roll.length - 1].t;
/** The tower's place while it comes, for lights and for the players' eyes. */
export function rolling(t: number): Vec3 {
  let from: Key = { t: 0, move: [0, 0, 0] };
  for (const key of roll) {
    if (t < key.t) { const k = (t - from.t) / (key.t - from.t); return [0, 1, 2].map((n) => WAY[0][n] + from.move![n] + (key.move![n] - from.move![n]) * k) as Vec3; }
    from = key;
  }
  return [...SHORT];
}

// ---- And down. It goes over its right wheels, along the drive, away from the bus
const RAM: Vec3 = [DOCK[0] - SHORT[0], 0, DOCK[2] - SHORT[2]];
const lean = (t: number, angle: number, ease: Key['ease']): Key => {
  const x = 2.3 * (1 - Math.cos(angle)), y = 2.3 * Math.sin(angle);
  return { t, turn: [0, 0, -angle], move: [RAM[0] + x * Math.cos(YAW), y, RAM[2] - x * Math.sin(YAW)], ease };
};
export const course: CourseDef = {
  pit: -30,
  pieces: [
    { id: 'roller', at: WAY[0], yaw: HEADING[0], blocks, keys: roll, cues: [6, 22, 38, 54, 68, ROLL - 6].map((t) => ({ t, what: 'creak' as const, at: [0, 6, 0] as Vec3, energy: 0.5 })) },
    {
      id: 'keep', at: SHORT, yaw: YAW, blocks,
      // All of it at the sides. Whatever stands on the line from the deck to the eye stops people, and fills the picture.
      loose: [{ model: 'barrel', at: [1.85, TOP, 1.95], half: [0.3, 0.45, 0.3], grip: 0.14 }, { model: 'barrel', at: [-1.85, TOP, 1.95], half: [0.3, 0.45, 0.3], grip: 0.17 }, { model: 'crate', at: [1.5, TOP, -4.4], half: [0.35, 0.35, 0.35], grip: 0.16 }, { model: 'barrel', at: [-1.55, TOP, -7.4], half: [0.3, 0.45, 0.3], grip: 0.13 }],
      keys: [{ t: 0.5, move: [0, 0, 0] }, { t: 1.9, move: RAM, ease: 'fall' }],
      cues: [{ t: 0, what: 'creak', at: [0, 8, 0], energy: 0.7 }, { t: 1.9, what: 'hit', at: [0, TOP, -11], energy: 0.9 }],
      then: {
        keys: [lean(0.7, 0.05, 'fall'), lean(2.7, 0.085, 'linear'), lean(3.4, 0.2, 'fall'), lean(5.3, 0.26, 'linear'), lean(6.2, 0.43, 'fall'), lean(7.4, 0.5, 'linear'), lean(9.8, 1.52, 'fall')],
        cues: [
          { t: 0.7, what: 'crack', at: [0, TOP, -2.6], energy: 0.5 }, { t: 1.8, what: 'creak', at: [0, 8, 0], energy: 0.7 }, { t: 3.4, what: 'hit', at: [0, TOP, -10], energy: 0.7 }, { t: 4.6, what: 'crack', at: [0, 5, 0], energy: 0.6 },
          { t: 6.2, what: 'hit', at: [1.8, TOP, -8], energy: 0.9 }, { t: 8.2, what: 'crack', at: [0, 9, 0], energy: 0.9 }, { t: 9.8, what: 'break', at: [2, 11, 0], energy: 1 },
        ],
      },
    },
  ],
  // What is left of the parapet after the bridge has come down on it. Whoever slides past it can catch it, and somebody has not gone to the bus yet.
  edges: [{ id: 'lip', a: edge(12.6, 0.04), b: edge(18.6, 0.04), out: [0.71, -0.704], hand: 'lee', reach: 2.4 }],
};

// ---- The simulation's side
export const rolled = (c: C) => c.piece('roller') >= ROLL;
export const down = (c: C) => c.counters['tower/down'] !== undefined;
/** The second tower is the same one, standing: it takes the first one's place in a tick in which nobody can be on it. */
export function tower(c: C) {
  const state = host(c).world.course!.state, keep = 1;
  if (mark(c, 'keep/hidden') && !state.gone.includes(keep)) state.gone.push(keep);
  if (rolled(c) && mark(c, 'keep/stands')) {
    state.gone = state.gone.filter((i) => i !== keep);
    state.gone.push(0);
    c.act({ signal: 'tower/here' });
  }
  if (c.id === 'tower' && mark(c, 'decks/clear')) clearDecks(c, 16);
  // The stairs burn. Nobody comes up behind them while they look at the tower.
  if (['comes', 'rams', 'tips', 'falls'].includes(c.big) && c.tick % 20 === 0) clearDecks(c, 11);
  // Whoever was quick has not earned a minute of waiting. It is behind the trees on the corner then, and nobody sees the step.
  if (c.id === 'tower' && c.piece('roller') > 0 && c.piece('roller') < ROLL - 24 && mark(c, 'roller/hurried')) state.starts[0] = c.tick - Math.round((ROLL - 24) * 30);
  // The driver keeps the bus alive until it leaves. After that it can burn.
  if (!down(c)) for (const tag of ['coach', 'second']) { const bus = c.vehicle(tag); if (bus) bus.health = Math.max(bus.health, 900); }
  // It is not going anywhere while that stands in the road, and the driver does not get up for anybody.
  if (c.id === 'tower') {
    const g = host(c);
    for (const p of g.s.players) if (p.vehicle !== null && ['coach', 'second'].includes(g.s.vehicles[p.vehicle]?.tag ?? '')) {
      exit(g, p);
      mark(c, 'seat');
    }
  }
  // It has arrived, and somebody is up there.
  if (c.big === 'comes' && rolled(c)) mark(c, 'keep/ready');
  // It takes its time until somebody has had a good look at it.
  if (c.big === 'comes' && c.players.some((p) => { const x = SHORT[0] - p.position[0], z = SHORT[2] - p.position[2]; return p.health > 0 && (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / Math.hypot(x, z) > 0.86; })) c.counters['comes/seen'] = (c.counters['comes/seen'] ?? 0) + 1;
  if (c.big === 'rams' && since(c, 'big/rammed') < 0 && c.piece('keep') > 1.85) {
    mark(c, 'big/rammed');
    crush(c);
    overboard(c);
  }
  if (c.big === 'across' && mark(c, 'bridge/first')) {
    mark(c, 'winch/turns');
    mark(c, 'ladders/up');
    for (const { id } of LADDERS) c.act({ setProp: id, active: true });
  }
  // The ladders go with the men on them, by hand or when the tower does.
  if (c.big === 'falls' && mark(c, 'ladders/gone')) for (const { id } of LADDERS) c.act({ setProp: id, active: false });
  climbers(c);
  winch(c);
  voices(c);
  // Lee's petrol. It never reaches anybody: the fire is for the eye, and for the light. stage/siege/inferno.ts draws it.
  if (c.big === 'across' && since(c, 'bridge/first') > BURNS && mark(c, 'tower/burns')) c.act({ signal: 'tower/burns' });
  if (c.big === 'across' && since(c, 'tower/burns') >= 0 && since(c, 'tower/burns') < 4) once(c, 'fire', lines.fire, 4);
  waves(c);
  if ((c.big === 'falls' || c.big === 'look back' || c.big === 'over') && mark(c, 'tower/down')) c.act({ signal: 'tower/falls' });
}
/** What the steps of the bridge say themselves has the floor, and whatever goes on beside it waits until that has been said. */
function voices(c: C) {
  for (const [id, line] of [['comes', lines.bridge], ['across', lines.winch], ['taut', lines.hooked], ['look back', lines.quiet]] as const) if (c.big === id && mark(c, 'voice/' + id)) hold(c, takes(line.line) + 0.4);
  // The picture of this mission. Nobody says a word over it.
  // The street from above, and the fall, stand alone.
  if (c.big === 'street' && mark(c, 'voice/street')) hold(c, 4.2);
  if (c.big === 'falls' && mark(c, 'voice/falls')) hold(c, 5);
  if (since(c, 'seat') >= 0 && c.big === '') once(c, 'seat', lines.seat, 6);
  if (c.big !== 'across') return;
  if (since(c, 'climbed') >= 0 && LADDERS.some((_, i) => ladderUp(c, i))) once(c, 'ladders', lines.ladders, 8);
  // For as long as it hangs there and nobody has it.
  if (since(c, 'winch/free') >= 0) once(c, 'hook', lines.hook, 20);
}
const OURS = ['bridgemen', 'outside', 'nest', 'winch', 'ladder'];
/** They know where that bridge will come down, and have left the garage. Those nobody is near are simply gone: on a narrow stair men who run away are a cork. */
function clearDecks(c: C, near: number) {
  const { s } = host(c), v = s.army.view, gone: number[] = [];
  for (let i = 0; i < v.count; i++) {
    if (!(s.army.hp[i] > 0) || v.engine[i] || OURS.includes(s.army.groups[s.army.group[i]])) continue;
    const x = v.x[i] + 600, z = v.z[i] + 36.1, a = -0.704 * x - 0.71 * z, o = 0.71 * x - 0.704 * z;
    if (a > -24 && a < 48 && o > -46 && o < 3 && !c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < near)) gone.push(v.id[i]);
  }
  for (const id of gone) c.retire(id);
}
/** The parapet where the bridge comes down. By place: panel numbers change with every build of the garage. */
function crush(c: C) {
  const w = host(c).world, [x, y, z] = edge(15.8, 0, 25.3);
  for (const j of w.around(x, z, 3.4)) {
    const { panel, owner, b } = w.boxes[j];
    if (panel.kind === 'wall' && owner === j && w.hp[j] > 0 && Math.hypot(panel.center[0] - x, panel.center[1] - y, panel.center[2] - z) < 1.2) c.act({ collapse: b, panels: [j - w.panelBase(b)!] });
  }
}

// ---- What makes it a fight: two ladders beside the bridge, and a man at a winch who takes the eye away
/** Metres along the parapet. Left of the bridge both of them, because on its right the roof has a gap. */
export const LADDERS = [{ id: 'ladderFar', a: 1.5 }, { id: 'ladderNear', a: 7.5 }] as const;
/** The winch on the fighting floor, the man at it, and how far up he has wound the eye. */
export const WINCH: Vec3 = [-1.6, TOP, 0.35], WINDER: Vec3 = [-0.85, TOP, 0.35], WOUND = 15;
/** Their feet, and where they come over. */
export const ladderFoot = (i: number): Vec3 => edge(LADDERS[i].a, 2.6, 13.5);
export const ladderUp = (c: C, i: number) => since(c, 'ladders/up') >= 0 && !c.used(LADDERS[i].id);
/** One man after another over the parapet, as long as the ladder stands. */
function climbers(c: C) {
  const t = since(c, 'ladders/up');
  if (t < 0 || !['across', 'taut'].includes(c.big)) return;
  const most = 3 + Math.min(3, c.players.length), { army } = host(c).s, code = army.groups.indexOf('ladder');
  // Over the parapet head first, a few stumbling steps, and only then after somebody. Beside the wall he would turn round and look for another way.
  if (code >= 0) for (let i = 0; i < army.view.count; i++) {
    if (army.group[i] !== code || !(army.hp[i] > 0) || army.climb[i] || army.view.y[i] < 24.5) continue;
    if (army.view.y[i] < 25) army.vy[i] = 0;
    const o = 0.71 * (army.view.x[i] + 600) - 0.704 * (army.view.z[i] + 36.1);
    if (army.stun[i] > 2 || o < -3.6 || o > 0.4) continue;
    army.stun[i] = 7;
    // Or it counts as a fall of thirty metres when he stands again.
    army.vy[i] = 0;
    army.vx[i] = 0.71 * -4.4;
    army.vz[i] = -0.704 * -4.4;
  }
  LADDERS.forEach(({ a }, i) => {
    const n = c.counters['climbed/' + i] ?? 0;
    if (!ladderUp(c, i) || n >= most || t < 1.6 + i * 1.3 + n * 3.1 || c.remaining('ladder') > 5) return;
    c.counters['climbed/' + i] = n + 1;
    mark(c, 'climbed');
    c.act({ spawn: { unit: n % 3 === 1 ? 'manAtArms' : 'levy', at: edge(a, 0.55, 23.1), yaw: YAW, count: 1, group: 'ladder', contingent: 'guild' } });
    // He is on the last rungs, below the edge. One pull, and he comes over it.
    const k = army.view.count - 1, over = edge(a, -1.5);
    army.view.y[k] = 23.1;
    army.climb[k] = 18;
    [army.aimX[k], army.aimY[k], army.aimZ[k]] = [over[0], 26.05, over[2]];
  });
}
/** As long as he turns it, the eye hangs out of reach under the roof. He tires, so nobody has to shoot him. */
function winch(c: C) {
  if (c.big !== 'across' || since(c, 'winch/turns') < 0 || c.counters['winch/free'] !== undefined) return;
  if (since(c, 'winch/turns') < 2.5 || (c.remaining('winch') > 0 && since(c, 'winch/turns') < 28)) return;
  mark(c, 'winch/free');
  c.act({ signal: 'winch/free' });
  c.act({ setProp: 'eye', active: true });
}
/** The second wave comes out from under the roof, and does not stop at the end of the bridge. */
function waves(c: C) {
  if (c.big !== 'across' || since(c, 'bridge/first') < 0) return;
  const next = (id: string, after: number, left: number) => since(c, 'bridge/first') > after && c.remaining('bridgemen') <= left && mark(c, id);
  if (next('bridge/second', 5, 3) || (since(c, 'bridge/first') > 16 && mark(c, 'bridge/second'))) {
    for (const [u, x, z] of [['manAtArms', -0.7, -2.3], ['spearman', 0.7, -2.1], ['levy', 0, -1.4], ['manAtArms', 0.9, -1.1], ['levy', -0.4, -0.4], ['levy', 0.8, 0.4], ['sergeant', 0.1, 1.1]] as const) c.act(man(u, x, z, false));
    c.act({ signal: 'bridge/more' });
  }
  if (c.players.length > 2 && since(c, 'bridge/second') > 9 && next('bridge/third', 20, 3)) for (const [u, x, z] of [['spearman', -0.7, -1.8], ['manAtArms', 0.7, -1.6], ['levy', 0, -0.8], ['levy', 0.8, 0.1], ['levy', -0.3, 0.8], ['manAtArms', 0.4, 1.5]] as const) c.act(man(u, x, z, false));
}
/** Nobody ties the men on the outside down. When the bridge hits the stone, two of them go over its side. */
function overboard(c: C) {
  const g = host(c), a = g.s.army, b = a.view, code = a.groups.indexOf('outside');
  if (code < 0) return;
  for (let i = 0; i < b.count; i++) {
    if (a.group[i] !== code || !(a.hp[i] > 0)) continue;
    const x = (b.x[i] - DOCK[0]) * Math.cos(YAW) - (b.z[i] - DOCK[2]) * Math.sin(YAW), side = x > 0 ? 1 : -1;
    kickAway(g, g.s.players[0], i, side * Math.cos(YAW), -side * Math.sin(YAW));
  }
}

const deck: Spot[] = [edge(12, -5.5), edge(17, -7), edge(9.5, -6.5), edge(14.5, -8.5)];
const floor: Spot[] = [[-0.7, 1], [0.8, 1], [-0.8, -1], [0.8, -1]].map(([x, z]) => ({ on: 'keep', at: [x, TOP + 0.02, z] as Vec3 }));
const man = (unit: 'levy' | 'manAtArms' | 'spearman' | 'crossbowman' | 'sergeant' | 'pavise' | 'engineer', x: number, z: number, fixed = true, group = 'bridgemen', back = 0) => ({ spawn: { unit, at: aboard(x, TOP + 0.05, z + back), yaw: YAW, count: 1, fixed, group, contingent: 'guild' as const } });
type Rank = readonly [Parameters<typeof man>[0], number, number, string?];
/** They stand on it before it comes down. In front two with shields, between and behind them the one with the hook for the parapet. */
const first: Rank[] = [['pavise', -0.75, -9.5], ['pavise', 0.75, -9.5], ['engineer', 0, -8.5], ['manAtArms', -0.8, -7.2], ['spearman', 0.8, -7], ['levy', -0.6, -5.5], ['levy', 0.75, -5.1], ['sergeant', 0.9, -1.2], ['levy', 1.65, -8.1, 'outside'], ['levy', -1.65, -6.2, 'outside']];
/** Two bowmen under the roof. They have the first word, from where it stands. */
const nest = [-1.2, 1.2].map((x) => ({ spawn: { unit: 'crossbowman' as const, at: [SHORT[0] + x * Math.cos(YAW) - 1.8 * Math.sin(YAW), SHORT[1] + 15.4, SHORT[2] - x * Math.sin(YAW) - 1.8 * Math.cos(YAW)] as Vec3, yaw: YAW, count: 1, fixed: true, group: 'nest', contingent: 'guild' as const } }));
/** Its head, with the fire under the roof. The parapet hides the bridge itself until it comes through it. */
const HEAD = { on: 'keep', at: [0, 16, 0] as Vec3, half: [2.6, 4.1, 2.9] as Vec3, pull: 1, wider: 3 };
/** Nobody of the living stands on it any more. */
const off = (c: C) => c.players.every((p) => p.health <= 0 || p.stunt !== undefined || (p.position[0] - DOCK[0]) * 0.71 + (p.position[2] - DOCK[2]) * -0.704 < -10.4);

/** At the wall, left of where the bridge will come down. From here one looks straight down on all of them. */
export const WALL: Vec3 = edge(9, -1.5);
const wall: Spot[] = [WALL, edge(10.6, -1.5), edge(7.4, -1.5), edge(5.8, -1.5)];
/** Seconds into 'across' at which somebody on the roof has had enough of that tower. */
const BURNS = 2.6;
export const bridge: Big = {
  // Not the whole edge: the wall itself. Whoever goes up to it sees the street once in full, before anything else happens.
  // A place given as a point reaches six metres. This one lies in the air in front of the wall, so only its last three metres count.
  place: edge(9, 3),
  late: deck,
  steps: [
    // Two hundred and fifty men with torches, twelve metres below. Nobody has to say a word.
    { id: 'street', late: wall, matters: { at: edge(14, 32, 19.5), half: [9, 5, 9], pull: 0.9, wider: 6 }, stand: wall, men: 'busy', actions: [{ signal: 'tower/street' }] },
    // It stands there with its bridge in the air, and everybody can see where that will come down.
    { id: 'comes', after: 4.2, atMost: 9, matters: HEAD, stand: deck, behind: 'below', men: 'busy', actions: [{ signal: 'tower/comes' }, lines.bridge, { reward: 'ammo', at: edge(13, -6.5) }, { reward: 'heal', at: edge(10.5, -7.5) }, ...nest] },
    { id: 'rams', after: 3.4, atMost: 100, when: (c) => rolled(c) && ((c.counters['comes/seen'] ?? 0) > 170 || since(c, 'keep/ready') > 11), faces: true, matters: { on: 'keep', at: [0, 14.6, -1], half: [2.6, 4.6, 4], pull: 1, wider: 4 }, stand: deck, men: 'busy', actions: [{ piece: 'keep', do: 'start' }, { signal: 'tower/bridge' }, ...first.map(([u, x, z, group]) => man(u, x, z, true, group, 5))] },
    {
      id: 'across', after: 4.6, matters: { on: 'keep', at: [0, 15, 0], half: [2.5, 3, 2.8], pull: 0.7, wider: 4 }, stand: deck,
      actions: [
        { spawn: { unit: 'engineer', at: aboard(...WINDER), yaw: YAW + Math.PI / 2, count: 1, fixed: true, group: 'winch', contingent: 'guild' } }, man('crossbowman', 1.2, 1.2),
        { signal: 'bridge/men' }, { signal: 'winch/turns' }, { signal: 'ladders/up' }, lines.winch,
      ],
    },
    { id: 'taut', after: 3, atMost: 80, when: (c) => c.used('eye'), matters: { on: 'keep', at: [0, 14.2, -1], half: [2.3, 2.9, 3.4] }, stand: floor, late: floor, men: 'busy', actions: [{ setProp: 'eye', active: false }, { signal: 'hook/taut' }, lines.hooked] },
    // Whoever falls off now is put back on the tower, not on the roof: it has to tip with somebody on it.
    // The cable holds, the wheels of the bus spin. It gives when somebody looks along the bridge. Uphill, over what slides towards them, to where the deck begins.
    { id: 'tips', after: 2.4, faces: true, when: (c) => !off(c), atMost: 9, matters: { on: 'keep', at: [0, 14, -6.6], half: [2.6, 2.5, 5], pull: 1, wider: 8 }, actions: [{ piece: 'keep', do: 'then' }, { signal: 'bridge/tips' }, { group: 'ladder', pose: 'flee' }] },
    { id: 'falls', after: 3.4, atMost: 5.8, actions: [{ reward: 'ammo', at: edge(15.5, -7) }], when: off, matters: { on: 'keep', at: [0, 15.2, 0], half: [2.6, 4.3, 2.9], pull: 1, wider: 2 }, stand: deck, men: 'flee' },
    { id: 'look back', after: 5.2, matters: { at: edge(20, 8, 27.5), half: [4, 5, 4], pull: 1, wider: 2 }, stand: deck, men: 'flee', lasts: 6, actions: [{ signal: 'tower/lands' }, lines.quiet] },
  ],
};
