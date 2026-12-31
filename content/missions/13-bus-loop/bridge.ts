import { toWorld, type Block, type CourseDef, type Key } from '../../../src/shared/course.ts';
import type { Action, Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import { Button, type UnitId, type Vec3 } from '../../../src/shared/types.ts';
import { withinVehicle } from '../../../src/shared/vehicle.ts';
import { hidden } from '../../../src/sim/director.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { contact, reel } from '../../../src/sim/body.ts';
import { kickAway, topple } from '../../../src/sim/kick.ts';
import { lines } from './lines.ts';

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
  // The fighting floor, and the bridge: nine metres of oak without a rail,
  wood([0, TOP - 0.15, 0], [2.35, 0.15, 2.65]), wood([0, TOP - 0.15, -7.05], [1.9, 0.15, 4.5], { torn: ['z0'] }),
  // but for one shield on its right side at the end: nobody is caught there, so nobody steps off it beside the wall.
  wood([1.84, TOP + 0.52, -9.25], [0.06, 0.52, 1.4]),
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
/** Seconds into its fall at which it hangs still for a moment. The sounds of the rest are counted from there (`tower/falls` in told.ts). It stays like that until everybody stands on the roof again (`home`). */
const HANGS = 4.8;
/** Metres along the edge, from the right side of the bridge to the side wall at 18.4: there the end of the parapet stands on, broken but as high as it was. Nobody is caught
 * so near the bridge, so nobody may fall there. Solid in places.ts, and stone.ts leaves the stones in it where they are. */
export const RUIN = [17, 18.4] as const;
export const course: CourseDef = {
  pit: -30,
  pieces: [
    { id: 'roller', at: WAY[0], yaw: HEADING[0], blocks, keys: roll, cues: [6, 22, 38, 54, 68, ROLL - 6].map((t) => ({ t, what: 'creak' as const, at: [0, 6, 0] as Vec3, energy: 0.5 })) },
    {
      id: 'keep', at: SHORT, yaw: YAW, blocks,
      // All of it at the sides. Whatever stands on the line from the deck to the eye stops people, and fills the picture.
      // And nothing behind the eye or beside it: there the lens is when he turns round to run, and between the posts nothing slides off.
      loose: [{ model: 'barrel', at: [1.55, TOP, -6.1], half: [0.3, 0.45, 0.3], grip: 0.14 }, { model: 'barrel', at: [-1.55, TOP, -4.5], half: [0.3, 0.45, 0.3], grip: 0.17 }, { model: 'crate', at: [1.5, TOP, -4.4], half: [0.35, 0.35, 0.35], grip: 0.16 }, { model: 'barrel', at: [-1.55, TOP, -7.4], half: [0.3, 0.45, 0.3], grip: 0.13 }],
      keys: [{ t: 0.5, move: [0, 0, 0] }, { t: 1.9, move: RAM, ease: 'fall' }],
      cues: [{ t: 0, what: 'creak', at: [0, 8, 0], energy: 0.7 }, { t: 1.9, what: 'hit', at: [0, TOP, -11], energy: 0.9 }],
      then: {
        keys: [lean(0.7, 0.05, 'fall'), lean(2.7, 0.085, 'linear'), lean(3.4, 0.2, 'fall'), lean(HANGS - 0.4, 0.26, 'linear'), lean(HANGS + 0.5, 0.26, 'linear'), lean(6.2, 0.39, 'fall'), lean(7.4, 0.5, 'linear'), lean(9.8, 1.52, 'fall')],
        cues: [
          { t: 0.7, what: 'crack', at: [0, TOP, -2.6], energy: 0.5 }, { t: 1.8, what: 'creak', at: [0, 8, 0], energy: 0.7 }, { t: 3.4, what: 'hit', at: [0, TOP, -10], energy: 0.7 }, { t: 4.6, what: 'crack', at: [0, 5, 0], energy: 0.6 },
          { t: 6.2, what: 'hit', at: [1.8, TOP, -8], energy: 0.9 }, { t: 8.2, what: 'crack', at: [0, 9, 0], energy: 0.9 }, { t: 9.8, what: 'break', at: [2, 11, 0], energy: 1 },
        ],
      },
    },
  ],
  // What is left of the parapet after the bridge has come down on it. Whoever slides past it can catch it, and somebody has not gone to the bus yet.
  // The bridge covers 13.1 to 16.9 of it while it lies there, and more to the right as it tips. Nobody is held or comes up within 1.2 m of it, so beside
  // its right side, where the parapet stands again at 18.4, nobody is caught until it is gone.
  edges: [{ id: 'lip', a: edge(8.1, 0.04), b: edge(18.3, 0.04), out: [0.71, -0.704], hand: 'lee', reach: 2.4, climbs: 4, clear: 1.2, shut: true }],
};

// ---- The simulation's side
export const rolled = (c: C) => c.piece('roller') >= ROLL;
export const down = (c: C) => c.counters['tower/down'] !== undefined;
/**
 * What one walks on in the garage, and what carries it, holds. A column of it falls after a dozen hits, and the crew's own rounds that go
 * past the men on its lowest storey are enough: with four players the front of all three decks came down before the tower was there. The
 * wall was gone then, the marker hung in the air, and nobody could go on. Walls, windows and parapets break as everywhere.
 */
function holds(c: C) {
  const w = host(c).world;
  for (let i = 0; i < w.boxes.length; i++) {
    const { panel: { kind, center: [px, y, pz] } } = w.boxes[i], x = px + 600, z = pz + 36.1, a = -0.704 * x - 0.71 * z, o = 0.71 * x - 0.704 * z;
    if ((kind === 'column' || kind === 'floor' || kind === 'stair') && w.hp[i] > 0 && y > 13.5 && y < 25.5 && a > -27 && a < 71 && o > -42 && o < 2) w.hp[i] = 1e6;
  }
}
/** The second tower is the same one, standing: it takes the first one's place in a tick in which nobody can be on it. */
export function tower(c: C) {
  const state = host(c).world.course!.state, keep = 1;
  if (mark(c, 'garage/holds')) holds(c);
  if (mark(c, 'keep/hidden') && !state.gone.includes(keep)) state.gone.push(keep);
  if (rolled(c) && mark(c, 'keep/stands')) {
    state.gone = state.gone.filter((i) => i !== keep);
    state.gone.push(0);
    c.act({ signal: 'tower/here' });
  }
  if (c.id === 'tower' && mark(c, 'decks/clear')) clearDecks(c, 16);
  // The stairs burn. Nobody comes up behind them while they look at the tower.
  if ((['street', 'comes', 'rams', 'tips', 'falls'].includes(c.big) || (c.id === 'tower' && c.big === '' && upright(c).length)) && c.tick % 20 === 0) clearDecks(c, 11);
  // Whoever was quick has not earned a minute of waiting. It is behind the trees on the corner then, and nobody sees the step.
  // Never tick 0 or before: that would mean it has not begun, for somebody who starts the game in this act.
  if (c.id === 'tower' && c.piece('roller') > 0 && c.piece('roller') < ROLL - 24 && mark(c, 'roller/hurried')) state.starts[0] = Math.max(1, c.tick - Math.round((ROLL - 24) * 30));
  // The driver keeps the bus alive until it leaves. After that it can burn.
  if (!down(c)) for (const tag of ['coach', 'second']) { const bus = c.vehicle(tag); if (bus) bus.health = Math.max(bus.health, 900); }
  // It is not going anywhere while that stands in the road, and the driver does not get up for anybody. Nor while people are still being
  // fetched: with everybody in the line the mark is the bus, so whoever came to it took the wheel and left it behind the brick house.
  if (c.id === 'tower' || c.id === 'queue') {
    const g = host(c);
    for (const tag of ['coach', 'second']) {
      const bus = c.vehicle(tag);
      if (!bus) continue;
      // So nobody is offered the wheel. He who tries it all the same stays where he stands, and the driver answers him.
      c.counters['shut/' + bus.id] = c.tick + 2;
      g.s.players.forEach((p, i) => {
        const [x, y, z] = p.position, inside = p.vehicle === bus.id, tries = p.vehicle === null && p.health > 0 && !p.use && bus.health > 0 && (g.s.kit[i].frame.buttons & Button.use) > 0 && Math.abs(y - bus.position[1]) < 1.55 && withinVehicle(bus, x, z, 1.6);
        if (inside) {
          exit(g, p);
          // One tick at the wheel is one step on the pedal. Whoever tried again and again walked the bus up the drive, eighty metres in two minutes.
          bus.speed = 0;
          bus.velocity = [0, 0, 0];
        }
        if (!inside && !tries) return;
        if (c.id === 'queue') { if (mark(c, 'said/waits')) c.act(lines.idleQueue); }
        else if (mark(c, 'said/seat')) c.act(lines.seat);
      });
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
  if (c.big === 'rams') quake(c);
  // Before that the parapet stands on it, and nobody can take hold of the floor behind it.
  if (since(c, 'big/rammed') >= 0 && state.shut.includes('lip')) c.act({ course: 'lip', open: true });
  waits(c);
  makeRoom(c);
  // While somebody hangs on the edge or climbs back over it, nobody watches a tower. It hangs too, and its beams creak.
  if (c.big === 'taut') mark(c, 'taut/began');
  // At the end of the bridge the player turns all the way round. Give the
  // shoulder view time to follow him before looking back at the falling roof.
  if (state.gaze && (c.big === 'tips' || c.big === 'falls')) {
    // During a lift his shoulders cross the edge before his feet are back
    // on the roof. He can still lose his grip and drop below the lip again.
    if (c.big === 'tips' && home(c) && upright(c).some((p) => !p.stunt)) mark(c, 'bridge/return');
    if (c.big === 'falls') mark(c, 'bridge/turn');
    const t = since(c, c.big === 'tips' ? 'bridge/return' : 'bridge/turn');
    // Ease out while he is finishing his turn, and back in over twelve ticks.
    const ease = (s: number) => { const x = Math.min(1, Math.max(0, s / 0.4)); return x * x * (3 - 2 * x); };
    state.gaze.pull = c.big === 'tips' ? 1 - ease(t) + ease(t - 3) : ease(t - 1.1);
  }
  if (c.big === 'tips') {
    const { starts, thens } = state;
    // Both, so that what stands loose on it waits too.
    if (thens[keep] && (host(c).s.time - thens[keep]) / 30 >= HANGS) { starts[keep]++; thens[keep]++; }
    c.counters['roof/home'] = home(c) && upright(c).every((p) => faces(p, SHORT)) ? (c.counters['roof/home'] ?? 0) + 1 : 0;
  }
  // Lying on the ground nobody sees over a wall. The street waits until somebody has stood there for a while.
  if (c.big === 'street') mark(c, 'street/began');
  if (c.big === 'street') for (const p of upright(c)) if (faces(p, STREET)) c.counters['street/looked/' + p.id] = (c.counters['street/looked/' + p.id] ?? 0) + 1;
  // Known before the first of them swings up in front of the wall.
  if (c.counters['ladders/up'] === undefined && c.players.length > 1 && mark(c, 'ladders/both')) c.act({ signal: 'ladders/both' });
  if (c.big === 'across' && mark(c, 'bridge/first')) {
    mark(c, 'winch/turns');
    mark(c, 'ladders/up');
    LADDERS.forEach(({ id }, i) => { if (raised(c, i)) c.act({ setProp: id, active: true }); });
  }
  // The ladders go with the men on them, by hand or when the tower does.
  if (c.big === 'falls' && mark(c, 'ladders/gone')) for (const { id } of LADDERS) c.act({ setProp: id, active: false });
  crewed(c);
  hold(c);
  climbers(c);
  winch(c);
  const goal = host(c).s.objective;
  if (goal?.id === 'tower' && c.big) {
    if (c.big === 'across') goal.goal = c.prop('eye')?.active ? 'Attach the cable' : 'Stop the winch';
    else if (c.big === 'taut' || c.big === 'tips') goal.goal = 'Back across the bridge';
    else goal.goal = '';
  }
  // Lee's petrol. It never reaches anybody: the fire is for the eye, and for the light. stage/siege/inferno.ts draws it.
  if (c.big === 'across' && since(c, 'bridge/first') > BURNS && mark(c, 'tower/burns')) for (const act of [{ signal: 'tower/burns' }, lines.fire]) c.act(act);
  waves(c);
  if ((c.big === 'falls' || c.big === 'look back' || c.big === 'over') && mark(c, 'tower/down')) c.act({ signal: 'tower/falls' });
}
/**
 * Who else holds the wall. Two who stay near whoever looks over it, never within a step of where he stands: at the wall, behind the
 * sandbags once the bridge has come down on it, and at the wall again to see it go. And one who cannot walk and lies where it will come down.
 * `SAFE` lies three metres from everything one takes with the same key: beside him it lifts him again, and not the ammunition.
 */
export const WATCH: Vec3[][] = [
  [edge(9.7, -1.1), edge(7.4, -12.5), edge(9.8, -2.6)],
  [edge(-0.9, -1.1), edge(5.9, -12.5), edge(7.9, -2.3)],
];
export const HURT: Vec3 = edge(11.7, -2.4), SAFE: Vec3 = edge(3, -9);
const LEE: Action = { person: 'lee', kind: 'student', at: [-615.8, 24.91, -36.9] };
const keepers: Action[] = [...WATCH.map((at, i): Action => ({ person: 'wall' + i, kind: 'neighbour', at: at[0] })), { person: 'wallHurt', kind: 'wounded', at: HURT }];
/** The edge is visible from below throughout the queue. The watch has
 * already taken up its posts while the crew is still inside the mall. */
export function posts(c: C, soon: boolean) {
  if (c.id === 'rain') {
    if (!mark(c, 'watch/roof')) return;
    for (const a of keepers) if ('person' in a && a.person !== 'wallHurt' && mark(c, 'post/' + a.person)) c.act(a);
    return;
  }
  if (c.id !== 'tower' && !(c.id === 'queue' && soon && c.tick % 5 === 0)) return;
  const g = host(c);
  for (const a of [LEE, ...keepers]) {
    if (!('person' in a) || !('at' in a) || typeof a.at === 'string' || c.counters['post/' + a.person] !== undefined) continue;
    // Whoever is wounded is there only when he can be helped.
    if (c.id !== 'tower' && (a.person === 'wallHurt' || !hidden(g, ...(a.at as Vec3)))) continue;
    mark(c, 'post/' + a.person);
    c.act(a);
  }
}
const borne = (c: C) => c.players.find((p) => p.health > 0 && (p.carrying === 'wallHurt' || p.dragging === 'wallHurt'));
/** He has him on his back, or is on the way back to the wall. The bridge does not come down on somebody who is in the middle of the roof because he helped. */
const busy = (c: C) => (borne(c) ? since(c, 'hurt/lifted') < 15 : since(c, 'hurt/safe') >= 0 && since(c, 'hurt/safe') < 4.5);
/** Where he has to go, or to be fetched from, while the towers come. Null once he lies far enough from the wall, or it is too late to begin. */
export function errand(c: C): Vec3 | null {
  if (c.big !== 'comes' || since(c, 'hurt/safe') >= 0 || !c.person('wallHurt')) return null;
  return borne(c) ? SAFE : HURT;
}
function hold(c: C) {
  if (c.id !== 'tower') return;
  const at = c.big === 'falls' || c.big === 'look back' || c.big === 'over' ? 2 : c.big === '' || c.big === 'street' || c.big === 'comes' ? 0 : 1;
  if (at > (c.counters['wall/at'] ?? 0)) {
    c.counters['wall/at'] = at;
    WATCH.forEach((spots, i) => { if (c.person('wall' + i)) c.act({ person: 'wall' + i, to: spots[at], pace: 'run' }); });
  }
  const p = borne(c), hurt = c.person('wallHurt');
  if (!hurt || since(c, 'hurt/safe') >= 0) return;
  if (p) mark(c, 'hurt/lifted');
  const there = since(c, 'hurt/lifted') >= 0 && Math.hypot(hurt.position[0] - SAFE[0], hurt.position[2] - SAFE[2]) < 1.8, late = at > 0 && !p, fight = c.big === 'across';
  if (!there && !late && !fight) return;
  // Put down as soon as he is there, or when the first of them come over the bridge: nobody has to look for a key then.
  mark(c, 'hurt/safe');
  if (p?.carrying) c.act({ person: 'wallHurt', mode: 'drop' });
  if (p?.dragging) delete p.dragging;
  // From now on he sits up and nobody can lift him again. In a fight the key would take him and not the ammunition. The kind keeps his clothes.
  hurt.kind = 'prisoner';
  hurt.mode = 'hide';
  hurt.hideAt = [...hurt.position];
  if (!there) c.act({ person: 'wallHurt', to: SAFE, pace: 'run' });
  c.act({ signal: 'hurt/safe' });
}
const OURS = ['bridgemen', 'outside', 'nest', 'winch', 'ladder', 'bridge/waits'];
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
  const w = host(c).world;
  // Its left side comes down on the joint at 13.15: the piece beside it goes too, 7.9 to 18.4 m in all.
  // Alone: in the plan of the garage the side wall of the gap at 18.4 leans on it, and fell with it, so that the roof was open there for another five metres.
  for (const [x, y, z] of [edge(15.8, 0, 25.3), edge(10.5, 0, 25.3)]) for (const j of w.around(x, z, 3.4)) {
    const { panel, owner, b } = w.boxes[j];
    if (panel.kind === 'wall' && owner === j && w.hp[j] > 0 && Math.hypot(panel.center[0] - x, panel.center[1] - y, panel.center[2] - z) < 1.2) c.act({ collapse: b, panels: [j - w.panelBase(b)!], alone: true });
  }
}

// ---- What makes it a fight: two ladders beside the bridge, and a man at a winch who takes the eye away
/** Metres along the parapet. Left of the bridge both of them, because on its right the roof has a gap. */
export const LADDERS = [{ id: 'ladderFar', a: 1.5 }, { id: 'ladderNear', a: 7.5 }] as const;
/** The winch on the fighting floor, the man at it, and how far up he has wound the eye. */
export const WINCH: Vec3 = [-1.6, TOP, 0.35], WINDER: Vec3 = [-0.85, TOP, 0.35], WOUND = 15;
/** Their feet, and where they come over. */
export const ladderFoot = (i: number): Vec3 => edge(LADDERS[i].a, 2.6, 13.5);
/** Somebody who is alone gets one ladder. The second was the same thing over again, with the hook already in his hand. */
const raised = (c: C, i: number) => c.counters['ladders/both'] !== undefined || LADDERS[i].id === 'ladderNear';
export const ladderUp = (c: C, i: number) => since(c, 'ladders/up') >= 0 && raised(c, i) && !c.used(LADDERS[i].id);
const onRung = (i: number, y: number) => edge(LADDERS[i].a, 2.9 - (y - 13.5) * Math.tan(0.194), y);
/** One man after another over the parapet, as long as the ladder stands. */
function climbers(c: C) {
  const t = since(c, 'ladders/up');
  if (t < 0) return;
  const g = host(c), { army } = g.s, v = army.view, code = army.groups.indexOf('ladder');
  // The army takes him up to the lip, then over it on the last seven ticks.
  // Keep his boots on the outside of the inclined rungs all the way up.
  if (code >= 0) for (let k = 0; k < v.count; k++) {
    if (army.group[k] !== code || !(army.hp[k] > 0) || army.climb[k] <= 7) continue;
    const along = -0.704 * (v.x[k] + 600) - 0.71 * (v.z[k] + 36.1), i = along < 4.5 ? 0 : 1;
    if (c.counters['ladders/gone'] !== undefined || !ladderUp(c, i)) {
      army.climb[k] = 0;
      topple(g, k, 0.71, -0.704, 3.5);
      continue;
    }
    const [x, , z] = onRung(i, v.y[k]);
    // placed: horizontal position follows the inclined rung at the height reached by the army climb.
    v.x[k] = x; v.z[k] = z;
  }
  if (!['across', 'taut'].includes(c.big)) return;
  const most = 3 + Math.min(3, c.players.length);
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
    // A delayed row must not send its whole queue onto the same rung.
    if (c.tick - (c.counters['ladder/last/' + i] ?? -Infinity) < 93) return;
    const k = v.count, foot = onRung(i, 13.5), over = edge(a, -1.5);
    // A late player in the street can see the first rung. From the roof a
    // horizontal look across the bridge cannot see the ground directly below.
    if (c.sees(foot, 60) && c.players.some(p => {
      const drop = p.position[1] - foot[1] - 0.5;
      return Math.atan2(drop, 2.6 + Math.hypot(p.position[0] - foot[0], p.position[2] - foot[2])) < Math.abs(p.pitch) + 0.8;
    })) return;
    if (g.world.blocked(...foot, 0.28, 1.66)) return;
    c.act({ spawn: { unit: n % 3 === 1 ? 'manAtArms' : 'levy', at: foot, yaw: YAW, count: 1, group: 'ladder', contingent: 'guild', fixed: true } });
    if (v.count === k) return;
    c.counters['ladder/last/' + i] = c.tick;
    c.counters['climbed/' + i] = n + 1;
    if (mark(c, 'said/ladders')) c.act(lines.ladders);
    // Six seconds from the first rung to the parapet, then over it.
    v.y[k] = foot[1];
    army.climb[k] = 180 + 7;
    [army.aimX[k], army.aimY[k], army.aimZ[k]] = [over[0], 26.05, over[2]];
  });
}
/** As long as he turns it, the eye hangs out of reach under the roof. He tires, so nobody has to shoot him. */
function winch(c: C) {
  if (c.big !== 'across' || since(c, 'winch/turns') < 0 || c.counters['winch/free'] !== undefined) return;
  if (since(c, 'winch/turns') < 2.5 || (c.remaining('winch') > 0 && since(c, 'winch/turns') < 12)) return;
  mark(c, 'winch/free');
  c.act({ signal: 'winch/free' });
  c.act({ setProp: 'eye', active: true });
  c.act(lines.hook);
}
/** The second wave comes out from under the roof, and does not stop at the end of the bridge. */
function waves(c: C) {
  if (c.big !== 'across' || since(c, 'bridge/first') < 0) return;
  const next = (id: string, after: number, left: number) => since(c, 'bridge/first') > after && c.remaining('bridgemen') <= left && mark(c, id);
  if (next('bridge/second', 5, 3) || (since(c, 'bridge/first') > 16 && mark(c, 'bridge/second'))) c.act({ signal: 'bridge/more' });
  if (c.players.length > 2 && since(c, 'bridge/second') > 9) next('bridge/third', 20, 3);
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
// ---- Who comes with it. All of them were set down on it before the players' eyes, ten metres away, at the moment they were needed.
interface Hand { unit: UnitId; /** Metres of the tower. */ at: Vec3; turn: number; group: string; /** From then on he may do what he likes. */ goes(c: C): boolean; /** Not before this: there is no room yet. */ room?(c: C): boolean }
type Rank = readonly [UnitId, number, number, string?];
const hands = (ranks: Rank[], goes: Hand['goes'], room?: Hand['room']) => ranks.map(([unit, x, z, group]): Hand => ({ unit, at: [x, TOP + 0.05, z], turn: 0, group: group ?? 'bridgemen', goes, room }));
const CREW: Hand[] = [
  // They stand on it before it comes down. In front two with shields, between and behind them the one with the hook for the parapet.
  ...hands([['pavise', -0.75, -9.5], ['pavise', 0.75, -9.5], ['engineer', 0, -8.5], ['manAtArms', -0.8, -7.2], ['spearman', 0.8, -7], ['levy', -0.6, -5.5], ['levy', 0.75, -5.1], ['sergeant', -0.9, -1.4], ['levy', 1.65, -8.1, 'outside'], ['levy', -1.65, -6.2, 'outside']], (c) => since(c, 'big/rammed') >= 0),
  // Two bowmen under the roof. They have the first word, from where it stands.
  ...[-1.2, 1.2].map((x): Hand => ({ unit: 'crossbowman', at: [x, 15.4, -1.8], turn: 0, group: 'nest', goes: (c) => c.big === 'comes' && rolled(c) || since(c, 'big/rammed') >= 0 })),
  { unit: 'engineer', at: WINDER, turn: Math.PI / 2, group: 'winch', goes: (c) => since(c, 'bridge/first') >= 0 },
  ...hands([['crossbowman', 1.2, 1.2]], (c) => since(c, 'bridge/first') >= 0),
  // The second wave, under the roof behind them. The third comes up when that has gone.
  ...hands([['manAtArms', -0.1, -2.2], ['spearman', 0.8, -2.1], ['levy', 0, -1.3], ['manAtArms', 0.9, -1.1], ['levy', -0.3, -0.4], ['levy', 0.8, 0.3], ['sergeant', 0.1, 1.1]], (c) => since(c, 'bridge/second') >= 0),
  ...hands([['spearman', -0.7, -1.8], ['manAtArms', 0.7, -1.6], ['levy', 0, -0.8], ['levy', 0.8, 0.1], ['levy', -0.3, 0.8], ['manAtArms', 0.4, 1.5]], (c) => since(c, 'bridge/third') >= 0, (c) => c.players.length > 2 && since(c, 'bridge/second') > 3),
];
/** Seconds before it stands at the garage: it comes round the corner then, behind the trees. */
const BOARDS = 23.8, WAITS = 'bridge/waits';
/** They ride on it from where nobody sees them get on, and stand there until it is their turn. */
function crewed(c: C) {
  const g = host(c), a = g.s.army, v = a.view, n = c.counters;
  if (c.id !== 'tower' || down(c) || c.piece('roller') < ROLL - BOARDS) return;
  const course = g.world.course!, on = course.pose(course.piece(rolled(c) ? 'keep' : 'roller')), [x0, , z0] = toWorld(on, [0, 0, 0]), [x1, , z1] = toWorld(on, [0, 0, 1]), heading = Math.atan2(x1 - x0, z1 - z0);
  CREW.forEach((hand, k) => {
    const key = 'crew/' + k, goes = hand.goes(c);
    if (n[key] === undefined) {
      if (hand.room && !hand.room(c)) return;
      const at = toWorld(on, hand.at), late = goes || (c.big === 'rams' && k < 10);
      if (!late && !hidden(g, ...at) && c.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 62)) return;
      const before = v.count;
      c.act({ spawn: { unit: hand.unit, at, yaw: heading + hand.turn, count: 1, fixed: true, group: goes ? hand.group : WAITS, contingent: 'guild' } });
      if (v.count === before) return;
      n[key] = v.id[v.count - 1];
      if (goes) n[key + '/goes'] = c.tick;
    }
    if (n[key + '/goes'] !== undefined) return;
    const i = v.id.indexOf(n[key]);
    if (i < 0 || !(a.hp[i] > 0)) return;
    // Whoever is hit, or has a player beside him, does not wait to be asked.
    if (goes || a.hp[i] < a.max[i] || c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 3.4)) {
      mark(c, key + '/goes');
      let code = a.groups.indexOf(hand.group);
      if (code < 0) code = a.groups.push(hand.group) - 1;
      a.group[i] = code;
      a.stun[i] = 0;
      pose(g, i, 'join');
      return;
    }
    // The bridge strikes the stone and all of them stagger. That passes, also for somebody who only stands there.
    if (a.stun[i]) { a.stun[i]--; return; }
    if (v.pose[i] !== 3) pose(g, i, 'guard');
    a.passive[i] = a.calm[i] = 1;
    a.wind[i] = 0;
    v.yaw[i] = heading + hand.turn;
  });
}
/** Its head, with the fire under the roof. The parapet hides the bridge itself until it comes through it. */
const HEAD = { on: 'keep', at: [0, 16, 0] as Vec3, half: [2.6, 4.1, 2.9] as Vec3, pull: 1, wider: 3 };
/** Nobody of the living stands on it any more. */
const off = (c: C) => c.players.every((p) => p.health <= 0 || p.stunt !== undefined || (p.position[0] - DOCK[0]) * 0.71 + (p.position[2] - DOCK[2]) * -0.704 < -10.4);

/** After a lift Lee pushes off his knee, then takes one walking step into the roof.
 * Never start across a drop, into cover or into another player. A second rescue takes precedence (heave cancels the errand). */
function makeRoom(c: C) {
  const lee = c.person('lee'), key = 'lee/lifting';
  if (lee?.grip !== undefined) {
    if (c.players.some((p) => p.id === lee.grip && p.stunt?.kind === 'lift')) c.counters[key] = c.tick;
    return;
  }
  const age = c.tick - c.counters[key];
  if (!(age >= 6)) return;
  delete c.counters[key];
  if (!lee || age > 6 || lee.mode !== 'wait' || c.players.some((p) => p.stunt?.kind === 'hang')) return;
  const { world, s } = host(c), [x, y, z] = lee.position, e = world.course!.edge(0);
  if (s.errands.lee) return;
  for (let i = 1; i <= 7; i++) {
    const a = x - e.ox * i / 10, b = z - e.oz * i / 10;
    if (Math.abs(world.groundHeight(a, b, y + 0.6) - y) > 0.08 || world.blocked(a, y + 0.02, b, 0.32, 1.7)) return;
    if (c.players.some((p) => Math.abs(p.position[1] - y) < 1.6 && Math.hypot(p.position[0] - a, p.position[2] - b) < 0.6)) return;
  }
  s.errands.lee = { way: [x, y, z, x - e.ox * 0.65, y, z - e.oz * 0.65], done: 0, run: false, pace: 1.2 };
}
/** Somebody runs along the bridge, or nobody is on it any more and one of them looks back at the tower. */
const gives = (c: C) => (off(c) ? since(c, 'taut/began') > 2.5 && (upright(c).some((p) => faces(p, SHORT)) || since(c, 'taut/began') > 4.5) : c.players.some((p) => p.health > 0 && faces(p, edge(15, 2.6))));
/** Below the lip or on the way up over it. The deck itself is before the lens then, and hides the tower. */
const OVER_EDGE = new Set(['hang', 'pull', 'held', 'lift']);
/** Nothing of it begins to move while somebody hangs on the edge or is drawn up: not the tipping, and not the fall after it has hung there. */
function waits(c: C) {
  const g = host(c), { starts, thens } = g.world.course!.state, at = (g.s.time - thens[1]) / 30;
  if (thens[1] && c.big !== '' && (at < 0.1 || (c.big === 'falls' && at >= HANGS && at < HANGS + 0.1)) && c.players.some((p) => p.health > 0 && p.stunt && OVER_EDGE.has(p.stunt.kind))) { starts[1]++; thens[1]++; }
}
/** Everybody alive is off the bridge and stands on the deck, a step inside the wall. Whoever still stands on the end of the bridge would turn round to get down while it falls. */
const home = (c: C) => off(c) && c.players.every((p) => p.health <= 0 || (p.stunt !== undefined && !OVER_EDGE.has(p.stunt.kind)) || (p.position[1] > 24.3 && p.position[1] < 25.4 && p.stance !== 'mantle' && 0.71 * (p.position[0] + 600) - 0.704 * (p.position[2] + 36.1) < -0.9));
/** At the wall, right of where the bridge will come down. From here one looks straight down on all of them. */
export const WALL: Vec3 = edge(4, -1.5);
/**
 * `SIGN` lies just beyond the wall: whoever comes from the stairs looks at the street while he walks. While there is only the street, the
 * marker is where one stands and looks (`STANDS`), or somebody runs against the wall and turns away. `NEARER`: a few steps towards
 * the tower when it rams. `AFTER`: where they come off the bridge. The parapet is gone there,
 * and one sees how it goes. `OVER`: a few steps on, what is left of it. All before the wall, somebody jumped after the marker.
 */
/** `COMES`: the same sign, three metres nearer to where the bridge will come down, once the tower rolls. */
export const SIGN: Vec3 = edge(4, 2.5), COMES: Vec3 = edge(7, 2.5), STANDS: Vec3 = edge(4, -1), AFTER: Vec3 = edge(14, -2), NEARER: Vec3 = edge(10, -1.2), OVER: Vec3 = edge(17.5, -2);
const wall: Spot[] = [WALL, edge(5.6, -1.5), edge(2.4, -1.5), edge(7.2, -1.5)];
/** What there is to see from the wall: the street behind the tower, full of torches. */
const STREET = edge(5, 36, 20.5);
/** Those on the roof who can look at anything. */
const upright = (c: C) => c.players.filter((p) => p.health > 0 && p.stance !== 'downed' && p.position[1] > 24);
const faces = (p: { position: Vec3; yaw: number }, at: Vec3) => { const x = at[0] - p.position[0], z = at[2] - p.position[2]; return -Math.sin(p.yaw) * x - Math.cos(p.yaw) * z > 0.75 * Math.hypot(x, z); };
/** Everybody on the roof has had the street before him for two and a half seconds, and for longer than he did not. Whoever turned away or was hit gets it after that. */
const looked = (c: C) => { const all = upright(c), age = since(c, 'street/began') * 30; return all.length > 0 && all.every((p) => (c.counters['street/looked/' + p.id] ?? 0) > Math.max(75, age * 0.55)); };
/** Seconds into 'across' at which somebody on the roof has had enough of that tower. */
const BURNS = 2.6;
/** The piece begins 0.4 s after it is told to, and stands in the stone 1.9 s later. Two ticks before that its end is at his shins. */
const HITS = 0.4 + 1.9 - 2 / 30;
/**
 * Eight tons of oak come through the wall and to a stop a metre in on the roof, as high as his shins. The whole deck jumps under everybody `REELS` metres round: he
 * catches himself for 0.6 s and most of a metre, and keeps his feet. Within `FELLS` metres nobody does, and he goes back from the wall, the nearer the faster, never
 * faster than the bridge itself, which has seven metres a second. (`throw: 'keep'` never meets him: thirty centimetres are a step to the engine, and it lifts him onto
 * the bridge.) His men get the same from `quake`.
 */
const STOPS = edge(15, 0), REELS = 12.3, FELLS = 6, SHOVE = 3.1, THROWS = 3;
export const STRIKES: Action[] = [
  // The deck shakes for 0.6 s even though an ordinary shove ends sooner.
  { throw: [-0.71 * SHOVE, 0, 0.704 * SHOVE], near: STOPS, radius: REELS, stands: true, lasts: 0.6, in: HITS },
  // It comes after the reeling in the same tick and adds to it, else that would strike him once more as he lies. Never as late as the stop itself: the bridge has him
  // on it by then, and its dead stop threw him twelve metres.
  { throw: [-0.71 * THROWS, 0, 0.704 * THROWS], near: STOPS, radius: FELLS, fades: true, still: 0.8, in: HITS },
];
/** Ticks in which the deck still takes the balance of a man on it. More than eight at once and army.ts shows him lying. */
const SWAYS = 11, STAGGERS = 8;
/** The same blow for his own men on the roof, none of whom it hurts. */
export function quake(c: C) {
  const past = Math.round(since(c, 'big/rammed') * 30);
  if (past < 0 || past >= SWAYS) return;
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    const x = v.x[i] - STOPS[0], z = v.z[i] - STOPS[2], far = Math.hypot(x, z);
    // Those on the tower itself have its own jerk (`crewed`).
    if (!(a.hp[i] > 0) || v.pose[i] || a.passive[i] || a.thrown[i] || a.climb[i] || far > REELS || Math.abs(v.y[i] - STOPS[1]) > 0.6 || 0.71 * x - 0.704 * z > 0.3) continue;
    if (!past && far < FELLS && topple(g, i, -0.71, 0.704, SHOVE + THROWS * (1 - far / FELLS))) continue;
    a.stun[i] = Math.max(a.stun[i], STAGGERS);
    a.wind[i] = 0;
    // One movement over the whole time: army.ts begins at eight ticks, so it would stand still in its middle while those are renewed.
    v.phase[i] = (past / SWAYS) * (1 - STAGGERS / 15);
    if (past) continue;
    a.vx[i] = -0.71 * SHOVE;
    a.vz[i] = 0.704 * SHOVE;
    contact(g, i, { what: 'stagger', cause: 'floor', push: [a.vx[i], 0.3, a.vz[i]], ticks: SWAYS + STAGGERS, metres: reel(SHOVE, SWAYS + STAGGERS) });
  }
}
export const bridge: Big = {
  // Not the whole edge: along the wall. Whoever goes up to it sees the street once in full, before anything else happens.
  place: 'wallside',
  late: deck,
  steps: [
    // Two hundred and fifty men with torches, twelve metres below. Nobody has to say a word.
    // To the right of the tower, which has already come up and hides whatever lies behind it. But not far: whoever looks at the tower from the wall begins it too.
    { id: 'street', late: wall, matters: { at: STREET, half: [10, 6, 10], pull: 0.9, wider: 6 }, stand: wall, men: 'busy', actions: [{ signal: 'tower/street' }] },
    // It stands there with its bridge in the air, and everybody can see where that will come down.
    { id: 'comes', after: 5.2, atMost: 10, when: looked, matters: HEAD, stand: deck, behind: 'below', men: 'busy', actions: [{ signal: 'tower/comes' }, lines.hurt, { reward: 'ammo', at: edge(13, -6.5) }, { reward: 'heal', at: edge(10.5, -7.5) }] },
    { id: 'rams', after: 3.4, atMost: 100, when: (c) => rolled(c) && !busy(c) && ((c.counters['comes/seen'] ?? 0) > 170 || since(c, 'keep/ready') > 17), faces: true, matters: { on: 'keep', at: [0, 14.6, -1], half: [2.6, 4.6, 4], pull: 1, wider: 4 }, stand: deck, men: 'busy', actions: [{ piece: 'keep', do: 'start' }, { signal: 'tower/bridge' }, ...STRIKES] },
    {
      id: 'across', after: 4.6, matters: { on: 'keep', at: [0, 15, 0], half: [2.5, 3, 2.8], pull: 0.7, wider: 4 }, stand: deck,
      actions: [
        { signal: 'bridge/men' }, { signal: 'winch/turns' }, { signal: 'ladders/up' }, lines.winch,
      ],
    },
    // They see what the cable is tied to. Nobody who is left on the bridge fights any more, or one looks at him and not at what the tower does.
    { id: 'taut', after: 3, atMost: 80, when: (c) => c.used('eye'), matters: { on: 'keep', at: [0, 14.2, -1], half: [2.3, 2.9, 3.4] }, stand: floor, late: floor, men: 'busy', actions: [{ setProp: 'eye', active: false }, { signal: 'hook/taut' }, lines.hooked, { group: 'bridgemen', pose: 'flee' }] },
    // Whoever falls off now is put back on the tower, not on the roof: it has to tip with somebody on it.
    // The cable holds, the wheels of the bus spin. It gives when somebody looks along the bridge, or as soon as he runs: at 2.4 s whoever
    // ran at once was over it, and it waited seven more, until he stood on the roof with his back to it and saw sky and houses.
    // Uphill, over what slides towards them, to where the deck begins.
    { id: 'tips', after: 1.3, when: gives, atMost: 9, matters: { on: 'keep', at: [0, 14, -6.6], half: [2.6, 2.5, 5], pull: 1, wider: 8 }, actions: [{ piece: 'keep', do: 'then' }, { signal: 'bridge/tips' }, { group: 'ladder', pose: 'flee' }] },
    // Whoever is slow to turn round needs twenty seconds to get off it, and is on it when it goes otherwise.
    { id: 'falls', after: HANGS + 0.4, atMost: 26, faces: true, actions: [{ reward: 'ammo', at: edge(15.5, -7) }], when: (c) => (c.counters['roof/home'] ?? 0) > 12, matters: { on: 'keep', at: [0, 15.2, 0], half: [2.6, 4.3, 2.9], pull: 0, wider: 2 }, stand: deck, men: 'flee' },
    // It lies on the ground at 4.6. Longer than this there is only an empty edge to see.
    { id: 'look back', after: 4.9, matters: { at: edge(20, 8, 27.5), half: [4, 5, 4], pull: 1, wider: 2 }, stand: deck, men: 'flee', lasts: 6, actions: [{ signal: 'tower/lands' }, lines.quiet] },
  ],
};
