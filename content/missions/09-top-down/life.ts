import type { MissionContext } from '../../../src/sim/mission.ts';
import { lure } from '../../../src/sim/lure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import type { ANIMS } from '../../../src/shared/constants.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, flat, floorOf, inTower, levels, spot, TURN } from './places.ts';
import { stairs, run } from './people.ts';
import { settled, split } from './lean.ts';
import { lines } from './lines.ts';
import { calm } from './voice.ts';
import { highest, living, lowest, warned } from './tower.ts';

// Ten small things that go on in this tower whether anybody comes or not. docs/LIFE.md says what they are for, NOTES.md has a line
// for each. All of them can be walked past. src/client/stage/missions/09-life.ts draws what they have in their hands.
type C = MissionContext;
type At = [x: number, y: number];
type Doing = (typeof ANIMS)[number];
/** What one man does in one step: where, how, and what he looks at. `up`: he sits on something. */
type Do = [at: At, how: Doing, looks?: At, up?: number];
interface Play {
  id: string;
  level: number;
  /** The stage that takes this floor. */
  stage: number;
  men: UnitId[];
  /** Over and over. All of them take a step together, and whoever has to walk does that first. */
  loop: { for: number; men: Do[]; cue?: string }[];
}

// ---- Where things are, in tower metres. The stage reads them too.
/** Ten. Two pairs stand under two cots, and he has his eye on the second. */
export const BOOTS = { cot: [-4.35, 5.05] as At, other: [-8.9, 4.3] as At, sits: [-2, 3.6] as At, turns: [2.3, 3.6] as At };
export const CAKE: At = [-0.6, 8.9];
/** Nine, in the room the guard lives in. */
export const CANDLES: At = [-5.4, -13.9];
/** The way of the sweeper: from his door, against which it knocks because it used to be open, through between the stairs, up and down the hall, and back. */
export const SWEEPS: At[] = [[-5.4, -10.3], [-5.3, -9.5], [-3, -9.5], [-3, 1.4], [-10.4, 1.4], [-10.4, 2.6], [4.4, 2.6], [4.4, 3.9], [-10.4, 3.9], [-3, 3.9], [-3, -9.5], [-5.3, -9.5]];
export const PLUMB: At = [-8.2, 3];
/** On nine, on the desk in the room with the window he looks out of. */
export const PHONE: At = [-4.95, 8.9];
/** The window on the back of six, five and four that he hangs in front of. */
export const PANE: At = [0.675, -15.35];
export const COPIER = { at: [6.4, 3.2] as At, wall: [3.1, 4.7] as At };
export const COLUMNS: At[] = [[-5.2, 6.3], [2.4, 6.3]];
/** The long table with the pot stands beside the counter of the lobby, with its bench on the far side. At a slant it stood through it. */
export const MESS = { pot: [-19.6, 11.3] as At, bowl: [-15, 12.3] as At, stands: [-15, 11.2] as At };
/** On top of the plant box beside the radio. */
export const CHAIR = { at: [4.4, 6.6] as At, up: 2.27 };

const by = ([x, y]: At, dx: number, dy: number): At => [x + dx, y + dy];
const { cot, other, sits, turns } = BOOTS, { at: copier, wall } = COPIER, { pot, bowl, stands } = MESS;
/** Between the table the pot stands on and the counter. He used to kneel in the middle of the one, then of the other. */
const AT_POT = by(pot, 0.5, -0.8);
const foot = by(copier, -0.9, -0.7), glass = by(copier, -0.05, 0), top = 1.03;
export const plays: Play[] = [
  {
    // Whose they are is asleep. He holds his foot beside one, takes the other pair, walks up and down in it, and it pinches.
    id: 'boots', level: 10, stage: 3, men: ['levy'],
    loop: [
      { for: 4, men: [[other, 'kneel', by(other, 0, 1)]] }, { for: 1.4, men: [[other, 'idle', cot]] },
      { for: 4, men: [[by(cot, 0, -0.8), 'kneel', cot]], cue: 'boots/tried' }, { for: 1, men: [[by(cot, 0, -0.8), 'grab', cot]], cue: 'boots/taken' },
      { for: 5, men: [[sits, 'kneel', by(sits, 0, -1)]], cue: 'boots/on' }, { for: 1.6, men: [[turns, 'idle', by(turns, 1, 0)]] },
      { for: 4, men: [[sits, 'kneel', by(sits, 0, -1)]], cue: 'boots/off' }, { for: 3, men: [[by(cot, 0, -0.8), 'kneel', cot]], cue: 'boots/back' },
    ],
  },
  {
    // One sits on it, the other presses, light goes past, and a sheet comes out. They hang it up with the others.
    id: 'copier', level: 4, stage: 6, men: ['levy', 'engineer'],
    loop: [
      { for: 3, men: [[foot, 'idle', copier], [by(copier, -0.9, 0.4), 'operate', copier]] },
      { for: 3, men: [[glass, 'kneel', by(copier, -1, 0), top], [by(copier, -0.9, 0.4), 'point', copier]] },
      { for: 2.6, men: [[glass, 'kneel', by(copier, -1, 0), top], [by(copier, -0.9, 0.4), 'operate', copier]], cue: 'copier/flash' },
      { for: 3.4, men: [[foot, 'idle', by(copier, -0.9, 0.4)], [by(copier, -0.9, 0.4), 'kneel', copier]], cue: 'copier/sheet' },
      { for: 3.6, men: [[foot, 'flinch', by(copier, -0.9, 0.4)], [by(copier, -0.9, 0.4), 'cheer', by(copier, -0.9, -0.7)]] },
      { for: 3.6, men: [[by(wall, 0.9, -1.2), 'idle', wall], [by(wall, 0, -0.4), 'operate', wall]] },
      { for: 4.4, men: [[by(wall, 0.9, -1.2), 'pray', wall], [by(wall, -0.1, -1.3), 'idle', wall]], cue: 'copier/hung' },
    ],
  },
  {
    // An ear against the shore, a hand in the air, and every saw on the floor stops.
    id: 'listener', level: 2, stage: 6, men: ['sapper'],
    loop: COLUMNS.flatMap((at) => [
      { for: 3, men: [[by(at, 0, -0.7), 'kneel', at]] as Do[] }, { for: 5.4, men: [[by(at, 0, -0.7), 'shout', at]] as Do[], cue: 'two/listens' },
      { for: 5.5, men: [[by(at, 0.6, -1), 'idle', [-3, 4]]] as Do[], cue: 'two/goes-on' },
    ]),
  },
  {
    // Six men are eating. He fills a seventh bowl and carries it to the place with the helmet on it.
    id: 'bowl', level: 1, stage: 6, men: ['levy'],
    loop: [
      { for: 4, men: [[AT_POT, 'kneel', pot]] }, { for: 1.4, men: [[stands, 'grab', bowl]], cue: 'bowl/down' }, { for: 6, men: [[stands, 'pray', bowl]] },
      { for: 3, men: [[stands, 'idle', bowl]] }, { for: 1.2, men: [[stands, 'grab', bowl]], cue: 'bowl/up' }, { for: 3, men: [[AT_POT, 'operate', pot]] },
      { for: 9, men: [[by(pot, 1.1, -0.8), 'kneel', bowl]] },
    ],
  },
];

const PACE = 1.25 / 30;
export const near = (a: At, b: At) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const slot = (c: C, id: string, k: number) => {
  const a = host(c).s.army, code = a.groups.indexOf(`life/${id}/${k}`);
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code) return a.hp[i] > 0 ? i : -1;
  return -1;
};
/** Somebody on this floor who stands so near that he is seen, or who is shooting. */
function comes(c: C, level: number, at: At, reach: number) {
  const { world } = host(c), from = spot(level, ...at, 1.5);
  return living(c).find((p) => {
    if (floorOf(p) !== level) return false;
    const far = near(at, inTower(p.position[0], p.position[2]));
    return (far < 22 && c.posture(p.id) === 'fire') || (far < reach && !world.covered(p.position[0], p.position[1] + 1.4, p.position[2], ...from));
  });
}
const shoots = (c: C, level: number) => living(c).some((p) => floorOf(p) === level && c.posture(p.id) === 'fire');
/** He stays out of the fight: whatever the engine has woken him for, these men have something else to do. */
export function stay(c: C, i: number, how: Doing, step = 0.02) {
  const g = host(c), a = g.s.army, v = a.view;
  if (v.pose[i] !== 4 || !a.passive[i]) pose(g, i, 'work');
  a.calm[i] = 1;
  if (v.anim[i] !== anim[how]) v.phase[i] = 0;
  v.anim[i] = anim[how];
  v.phase[i] = (v.phase[i] + step) % 1;
}
export const turn = (c: C, i: number, to: At) => {
  const v = host(c).s.army.view, [x, y] = inTower(v.x[i], v.z[i]), [X, Z] = flat(...to);
  if (near([x, y], to) > 0.05) {
    const delta = Math.atan2(v.x[i] - X, v.z[i] - Z) - v.yaw[i];
    v.yaw[i] += Math.max(-0.16, Math.min(0.16, Math.atan2(Math.sin(delta), Math.cos(delta))));
  }
};
/** One pace towards it. True when he is there. */
export function walk(c: C, i: number, level: number, to: At) {
  const v = host(c).s.army.view, [x, y] = inTower(v.x[i], v.z[i]), d = near([x, y], to);
  if (d < 0.06) return true;
  const k = Math.min(1, PACE / d);
  stay(c, i, 'walk', 0.045);
  turn(c, i, to);
  const [X, Y, Z] = spot(level, x + (to[0] - x) * k, y + (to[1] - y) * k);
  [v.x[i], v.y[i], v.z[i]] = [X, Math.max(Y, v.y[i] - 0.09), Z];
  return false;
}

/** Puts them there while nobody can see it, and takes them through their steps. Gives back which step it is, and whether it has just begun. */
function perform(c: C, p: Play) {
  const n = c.counters, key = 'life/' + p.id;
  if (since(c, key) < 0) {
    // Two floors ahead. Whoever starts below never hears of it.
    if (highest(c) < p.level || lowest(c) > p.level + 2 || warned(c, p.stage) || (p.level < 9 && !settled(c)) || !mark(c, key)) return null;
    p.men.forEach((unit, k) => c.act({ spawn: { unit, at: spot(p.level, ...p.loop[0].men[k][0]), group: `${key}/${k}`, fixed: true, pose: 'work', yaw: TURN } }));
    n[key + '/step'] = 0;
    n[key + '/t'] = 0;
  }
  const men = p.men.map((_, k) => slot(c, p.id, k));
  if (men.some((i) => i < 0 || host(c).s.army.hp[i] < host(c).s.army.max[i])) mark(c, key + '/spoiled');
  return { key, men, step: n[key + '/step'], t: n[key + '/t'] };
}
function onward(c: C, p: Play, men: number[]) {
  const n = c.counters, key = 'life/' + p.id, { loop, level } = p, step = loop[n[key + '/step']];
  // Who has to walk first makes the others wait, a little early in what they are going to do.
  const there = step.men.map(([at, how, looks, up], k) => {
    const i = men[k];
    if (p.id === 'copier' && !k && overRim(c, i, !!up)) return false;
    if (!walk(c, i, level, at)) return false;
    stay(c, i, how);
    if (looks) turn(c, i, looks);
    const v = host(c).s.army.view, floor = levels[level - 1];
    v.y[i] = up ? Math.min(floor + up, v.y[i] + 0.09) : Math.max(floor, v.y[i] - 0.09);
    return true;
  });
  if (!there.every(Boolean)) return;
  if (n[key + '/t']++ === 0 && step.cue) c.act({ signal: step.cue });
  if (n[key + '/t'] < step.for * 30) return;
  n[key + '/t'] = 0;
  n[key + '/step'] = (n[key + '/step'] + 1) % loop.length;
  if (n[key + '/step'] === 0) n[key + '/round'] = (n[key + '/round'] ?? 0) + 1;
}
const play = (id: string) => plays.find((p) => p.id === id)!;
const where = (c: C, i: number): At => { const v = host(c).s.army.view; return inTower(v.x[i], v.z[i]); };
/** In front of him, at this height. */
const hand = (c: C, i: number, ahead: number, up: number): Vec3 => { const v = host(c).s.army.view; return [v.x[i] - ahead * Math.sin(v.yaw[i]), v.y[i] + up, v.z[i] - ahead * Math.cos(v.yaw[i])]; };
/**
 * A thing that has a place of its own and can be used while it is there. Only for somebody on its own floor, and never while the
 * tower splits: whatever can be used draws people, and nothing in here may draw them away from that.
 */
function lies(c: C, id: string, at: Vec3, active = true, once = false) {
  const q = host(c).s.props.find((q) => q.id === id);
  if (!q || c.used(id)) return;
  const on = active && draws(c, id);
  if (q.active !== on) c.act({ setProp: id, active: on });
  // Where it stands when nobody is near is nobody's business, but it must not stay in the air.
  if ((on || once || c.tick % 15 === 0) && q.position.some((v, k) => Math.abs(v - at[k]) > 0.004)) c.act({ moveProp: id, at });
}
const LEVEL: Record<string, number> = { pair: 10, cake: 10, candles: 9, sweeper: 9, plumb: 8, phone: 9, phoneShot: 9, cleaner: 6, copier: 4, shore: 2, bowl: 1 };
/** Upstairs it ends when the boards on eight are waiting for them, and on eight itself when the floor groans. */
const draws = (c: C, id: string) => (settled(c) || since(c, LEVEL[id] === 8 ? 'lean/groans' : 'lean/ready') < 0) && living(c).some((p) => floorOf(p) === LEVEL[id]);

/** Those of a group who have not noticed anything. */
export function unaware(c: C, group: string, visit: (i: number) => void) {
  const a = host(c).s.army, code = a.groups.indexOf(group);
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0 && a.view.pose[i]) visit(i);
}
/** A bite of something, for everybody who stands around it. */
function eats(c: C, at: Vec3) {
  for (const p of living(c)) if (p.stance !== 'downed' && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 3.2 && Math.abs(p.position[1] - at[1]) < 2) p.health = Math.min(100, p.health + 25);
}

// ---- Ten
function boots(c: C) {
  // His floor goes with the half: from then on he falls with it like everybody else there (swap() in lean.ts), and nobody poses him again in the air.
  if (split(c)) return;
  const p = play('boots'), q = perform(c, p);
  if (!q) return;
  const [i] = q.men, { key } = q, taken = q.step >= 4 && q.step <= 7 && !(q.step === 7 && q.t > 40);
  // `active` is only for the eye here: while he has them on nobody sees a pair standing anywhere.
  const worn = (q.step === 4 && q.t > 90) || q.step === 5 || (q.step === 6 && q.t < 60), held = taken && !worn;
  if (since(c, key + '/down') < 0) lies(c, 'pair', !taken ? spot(10, ...BOOTS.cot, 0.02) : i >= 0 && (q.step !== 4 || !q.t) && !(q.step === 6 && q.t) ? hand(c, i, 0.35, 0.8) : spot(10, ...by(sits, 0.3, -0.3), 0.02), !taken || held);
  if (i < 0) {
    if (since(c, key + '/caught') < 0 && mark(c, key + '/down') && taken) lies(c, 'pair', spot(10, ...by(sits, 0.3, -0.3), 0.02), true, true);
    return;
  }
  if (since(c, key + '/caught') < 0) {
    if (since(c, key + '/spoiled') < 0 && !comes(c, 10, where(c, i), 5.2)) {
      onward(c, p, q.men);
      return;
    }
    mark(c, key + '/caught');
    // He can hardly call the others: they are their boots. What he had out of their pockets stays where he was.
    c.act({ signal: taken ? 'boots/dropped' : 'boots/caught' });
    if (taken && mark(c, key + '/down')) lies(c, 'pair', spot(10, ...where(c, i), 0.02), true, true);
    c.act({ reward: 'ammo', at: spot(10, ...where(c, i), 0.05) });
  }
  if (since(c, key + '/caught') < 1) stay(c, i, 'flinch');
  else stairs(c, i, key + '/way', near(where(c, i), [-7.1, 1.7]) < near(where(c, i), [1.1, 1.7]) ? 1 : 0);
}
function cake(c: C) {
  lies(c, 'cake', spot(10, ...CAKE, 0.9), !warned(c, 3));
  if (c.used('cake') && mark(c, 'life/cake')) eats(c, spot(10, ...CAKE));
}

// ---- Nine
const SWEEP = 0.5 / 30;
const lap = SWEEPS.reduce((sum, a, k) => sum + near(a, SWEEPS[(k + 1) % SWEEPS.length]), 0);
export function sweeps(metres: number): At {
  let left = metres % lap;
  for (let k = 0; ; k = (k + 1) % SWEEPS.length) {
    const a = SWEEPS[k], b = SWEEPS[(k + 1) % SWEEPS.length], d = near(a, b);
    if (left <= d) return [a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d];
    left -= d;
  }
}
function sweeper(c: C) {
  const n = c.counters;
  if (warned(c, 3)) return lies(c, 'sweeper', spot(9, ...SWEEPS[0], 0.1), false);
  if (c.used('sweeper')) {
    // Whoever switches it off hears from the man it kept company, if he is there to see it.
    const q = host(c).s.props.find((q) => q.id === 'sweeper'), him = c.person('guard');
    if (mark(c, 'life/sweeper/off') && q && him && n['guard/found'] && Math.hypot(him.position[0] - q.position[0], him.position[2] - q.position[2]) < 14) c.act(lines.sweeper);
    return;
  }
  if (highest(c) < 9) return;
  // It turns away from feet, and tries again.
  const ahead = spot(9, ...sweeps((n['life/sweeper'] ?? 0) + 0.45));
  if (!living(c).some((p) => Math.abs(p.position[1] - ahead[1]) < 1 && Math.hypot(p.position[0] - ahead[0], p.position[2] - ahead[2]) < 0.5)) n['life/sweeper'] = (n['life/sweeper'] ?? 0) + SWEEP;
  else if (since(c, 'life/sweeper/bump') < 0 && mark(c, 'life/sweeper/bump')) c.act({ signal: 'sweeper/bump' });
  lies(c, 'sweeper', spot(9, ...sweeps(n['life/sweeper'] ?? 0), 0.1), true);
}
function candles(c: C) {
  lies(c, 'candles', spot(9, CANDLES[0], CANDLES[1] + 0.3, 0.9), !warned(c, 3));
  if (!c.used('candles') || !mark(c, 'life/candles')) return;
  const him = c.person('guard'), at = spot(9, ...CANDLES);
  if (him && c.counters['guard/found'] && Math.hypot(him.position[0] - at[0], him.position[2] - at[2]) < 14 && Math.abs(him.position[1] - at[1]) < 2) c.act(lines.candles);
}

// ---- Eight
function plumb(c: C) {
  lies(c, 'plumb', spot(8, ...PLUMB, 1), !split(c));
  // The bob is lead, and heavier than a brick.
  if (c.used('plumb') && mark(c, 'life/plumb')) c.act({ reward: 'brick', at: spot(8, ...PLUMB, 0.05) });
}

/** It rings while he does his last round, on a desk he walks past. It has never been for him. Answered or shot, it is quiet. Before it rings nobody can use it up. */
function phone(c: C) {
  const answered = c.used('phone'), shot = c.used('phoneShot'), gone = warned(c, 3), rings = since(c, 'guard/signs') - 3;
  lies(c, 'phone', spot(9, ...PHONE, 1), rings >= 0 && !gone && !shot);
  lies(c, 'phoneShot', spot(9, ...PHONE, 0.9), rings >= 0 && !gone && !answered);
  if (answered && mark(c, 'life/phone/answered')) c.act(lines.hold);
  if (answered || shot || gone || rings < 0 || since(c, 'guard/follows') > 6 || highest(c) < 9) return;
  if (rings % 7 < 1 / 31) c.act({ signal: 'phone/rings' });
  if (since(c, 'guard/pane') > 5 && since(c, 'guard/pane') < 25 && calm(c, 1) && mark(c, 'said/phone')) c.act(lines.phone);
}

// ---- Six, five and four, from outside
const DOWN = 0.55 / 30;
/** Height over the floor of the window he is at: high enough to look in over the sill. */
export const CRADLE = 0.32;
function cleaner(c: C) {
  const n = c.counters;
  // He has let himself down from the roof in time, and hangs in front of six when they come out of the worst of it.
  if (settled(c) && highest(c) >= 5 && mark(c, 'life/cleaner/comes')) c.act({ person: 'cleaner', kind: 'neighbour', at: spot(6, PANE[0], PANE[1] - 0.75, CRADLE) });
  const p = c.person('cleaner');
  if (!p || since(c, 'life/cleaner/home') >= 0) return;
  const low = lowest(c), gave = c.used('cleaner');
  n['life/cleaner'] ??= levels[5] + CRADLE;
  // Always one floor below whoever is highest up on the way down, because of what comes down behind them.
  const shy = since(c, 'life/cleaner/shy') >= 0, to = low >= 6 && !(gave && since(c, 'life/cleaner/gave') > 3) && !shy ? levels[5] : low >= 5 && !shy ? levels[3] : levels[2];
  const y = n['life/cleaner'], want = to + (to === levels[2] ? 0.05 : CRADLE);
  n['life/cleaner'] = Math.max(want, y - DOWN * (shy ? 2.4 : 1));
  const t = (c.tick / 30) % 26, wipes = y <= want + 0.01 && to !== levels[2];
  // Twenty seconds of glass, then a look inside. Half a head under the sill when somebody in there turns round.
  const [X, Y, Z] = spot(6, PANE[0] + (wipes && t < 19 ? 0.45 * Math.sin(t * 1.1) : 0), PANE[1] - 0.75);
  // The cradle, not his feet, bears him. Kneeling is a pose, not a
  // three-quarter metre drop through the board and back.
  p.position = [X, Y - levels[5] + n['life/cleaner'], Z];
  p.mode = 'wait';
  const at = spot(6, PANE[0], PANE[1] + 0.95, 1.2);
  lies(c, 'cleaner', at, highest(c) >= 6 && low <= 7 && wipes && to === levels[5]);
  if (gave && mark(c, 'life/cleaner/gave')) c.act({ give: 'heal', by: 'cleaner', at: spot(6, PANE[0] + 0.3, PANE[1] + 1.3, 0.05) });
  if (!shy && to === levels[5] && living(c).some((q) => floorOf(q) === 6 && c.posture(q.id) === 'fire' && near(PANE, inTower(q.position[0], q.position[2])) < 7) && mark(c, 'life/cleaner/shy')) c.act({ signal: 'six/lets-go' });
  // Once he is down he goes round the building, the long way, while nobody is looking, and is at the van before them.
  if (c.id === 'out' && y <= levels[2] + 0.06 && !c.sees(p.position, 70) && !c.near('van', 45) && mark(c, 'life/cleaner/home')) {
    const [x, , z] = areas.van.center, q: Vec3 = [x + 3.4, 0, z + 0.4];
    q[1] = host(c).world.groundHeight(q[0], q[2], areas.van.center[1] + 2);
    c.act({ person: 'cleaner', to: q, pace: 'run' });
  }
}

// ---- Four
/** Get his feet clear before sliding onto the glass. Walk the same path backwards
 * if startled, even halfway through the climb. Once down, leave his height to the stairs. */
function overRim(c: C, i: number, up: boolean) {
  const key = 'life/copier/climb', n = c.counters, step = n[key] ?? 0;
  if (up ? step === 38 : !step) return false;
  const t = n[key] = step + (up ? 1 : -1), lift = Math.min(1, t / 16);
  const across = 0.12 * lift + 0.88 * Math.max(0, (t - 16) / 22);
  const a = host(c).s.army, v = a.view;
  // Half a metre of his way has no floor under it. The fall the engine begins there added up from tick to tick, until he dropped to the carpet and was back on top in the next.
  a.vy[i] = 0;
  stay(c, i, 'climb', 1 / 38);
  turn(c, i, copier);
  // placed: the copier climbs the rim on the same 38 steps up and down, with his feet on the sill.
  [v.x[i], v.y[i], v.z[i]] = spot(4, foot[0] + (glass[0] - foot[0]) * across,
    foot[1] + (glass[1] - foot[1]) * across, top * lift * lift * (3 - 2 * lift));
  return true;
}

function copies(c: C) {
  const p = play('copier'), q = perform(c, p), n = c.counters, key = 'life/copier', at = spot(4, ...COPIER.at, 1.12);
  if (!q) return;
  const wild = since(c, key + '/seen') >= 0;
  lies(c, 'copier', at, wild && !warned(c, 6));
  // It works for anybody. The light and the noise of it bring whoever is on this floor and has not seen them yet.
  if (c.used('copier') && mark(c, key + '/pressed')) {
    c.act({ signal: 'copier/flash' });
    lure(host(c), spot(4, ...by(COPIER.at, -0.9, 0), 0.05), 17);
  }
  if (!wild) {
    if (since(c, key + '/spoiled') < 0 && !q.men.some((i) => comes(c, 4, where(c, i), 5))) {
      const before = n[key + '/round'] ?? 0;
      onward(c, p, q.men);
      // There is room for six of them.
      if ((n[key + '/round'] ?? 0) > before && before < 6) c.act({ signal: 'copier/sheet/' + before });
      return;
    }
    mark(c, key + '/seen');
    c.act({ signal: 'copier/caught' });
  }
  const t = since(c, key + '/seen');
  q.men.forEach((i, k) => {
    if (i < 0) return;
    // The one on top has to come down first.
    if (!k && overRim(c, i, false)) return;
    if (t < 0.8 + 0.7 * (1 - k)) return stay(c, i, k ? 'flinch' : 'getUp');
    stairs(c, i, `${key}/way${k}`, living(c).some((p) => near(inTower(p.position[0], p.position[2]), [1.1, 1.7]) < 6) ? 0 : 1, true);
  });
}

// ---- Two
function listener(c: C) {
  const p = play('listener'), q = perform(c, p), key = 'life/listener';
  if (!q) return;
  const [i] = q.men, runs = () => {
    c.act({ signal: 'two/runs' });
    run(c, 'saws', 'life/listener/0');
  };
  lies(c, 'shore', spot(2, ...COLUMNS[1], 1), !warned(c, 6) && since(c, key + '/over') < 0);
  if (since(c, key + '/over') >= 0) return;
  const still = q.step % 3 === 1 && q.t > 0;
  // The archive reads it: in the silence a shot is no alarm. It is the sound they have all been waiting for.
  c.counters['two/still'] = still && i >= 0 && since(c, key + '/spoiled') < 0 ? 1 : 0;
  // They have all been waiting for one sound. Any will do.
  if ((c.used('shore') || (still && i >= 0 && shoots(c, 2))) && mark(c, key + '/over')) return runs();
  if (i < 0 || since(c, key + '/spoiled') >= 0) {
    if (i >= 0 && mark(c, key + '/up')) pose(host(c), i, 'join');
    return;
  }
  // Somebody comes up behind him: not a sound, whoever you are.
  const guest = comes(c, 2, where(c, i), 4.5);
  if (guest && still) {
    if (mark(c, key + '/hush')) c.act({ signal: 'two/hush' });
    host(c).s.army.view.phase[i] += 0.01;
  }
  onward(c, p, q.men);
  if (guest && still) stay(c, i, 'point');
  if (guest && still) turn(c, i, inTower(guest.position[0], guest.position[2]));
  if (still) unaware(c, 'saws', (j) => { host(c).s.army.view.anim[j] = anim.idle; });
}

// ---- One
function seventh(c: C) {
  const p = play('bowl'), q = perform(c, p), key = 'life/bowl';
  if (!q) return;
  const [i] = q.men, down = q.step >= 1 && q.step <= 4 && !(q.step === 1 && q.t < 30) && !(q.step === 4 && q.t > 14);
  if (c.used('bowl') && mark(c, key + '/eaten')) {
    eats(c, spot(1, ...MESS.bowl));
    // Six men get up who would have let it be.
    c.act({ group: 'mess', pose: 'join' });
  }
  if (i < 0 || since(c, key + '/spoiled') >= 0) {
    if (i >= 0 && mark(c, key + '/up')) pose(host(c), i, 'join');
    // What he had in his hands is on the ground, and what stood there stands there.
    if (mark(c, key + '/dropped') && !down && i >= 0) lies(c, 'bowl', spot(1, ...where(c, i), 0.02), false, true);
    return;
  }
  if (since(c, key + '/eaten') >= 0) return;
  const at = where(c, i);
  lies(c, 'bowl', down ? spot(1, ...MESS.bowl, 0.62) : q.step < 1 || q.step > 5 ? spot(1, ...by(pot, 0.2, -0.1), 0.785) : hand(c, i, 0.42, 1.02), down);
  // He has a ladle. He ducks, and looks whether it is over, and it has to go on, because it gets cold.
  if (comes(c, 1, at, 4.6) && since(c, key + '/ducks') < 0) mark(c, key + '/ducks');
  const t = since(c, key + '/ducks');
  if (t >= 0 && t < 4) return stay(c, i, 'cower');
  onward(c, p, q.men);
}

/** All of it, every tick, in every act. */
export function life(c: C) {
  for (const q of host(c).s.props) if (q.active && q.id in LEVEL && !draws(c, q.id)) c.act({ setProp: q.id, active: false });
  boots(c);
  cake(c);
  sweeper(c);
  candles(c);
  plumb(c);
  phone(c);
  cleaner(c);
  copies(c);
  listener(c);
  seventh(c);
}
/** What of it can be used. Where most of them are is decided above. */
export const things = [
  { id: 'pair', at: spot(10, ...BOOTS.cot, 0.02), via: 'shot' as const, radius: 0.01, actions: [] },
  { id: 'cake', says: 'Eat the cake', at: spot(10, ...CAKE, 0.9), via: 'use' as const, radius: 1.9, actions: [{ signal: 'cake/cut' }] },
  { id: 'candles', says: 'Light the candles', at: spot(9, CANDLES[0], CANDLES[1] + 0.3, 0.9), via: 'use' as const, radius: 1.8, actions: [{ signal: 'candles/lit' }] },
  { id: 'sweeper', says: 'Switch it off', at: spot(9, ...SWEEPS[0], 0.1), via: 'use' as const, radius: 1.5, actions: [{ signal: 'sweeper/off' }] },
  { id: 'plumb', says: 'Cut the plumb line', at: spot(8, ...PLUMB, 1), via: 'use' as const, radius: 1.7, actions: [{ signal: 'plumb/cut' }] },
  { id: 'phone', says: 'Answer the phone', at: spot(9, ...PHONE, 1), via: 'use' as const, radius: 1.9, actions: [{ signal: 'phone/answered' }] },
  { id: 'phoneShot', at: spot(9, ...PHONE, 0.9), via: 'shot' as const, radius: 0.3, actions: [{ signal: 'phone/shot' }] },
  { id: 'cleaner', says: 'Open the window', at: spot(6, PANE[0], PANE[1] + 0.95, 1.2), via: 'use' as const, radius: 1.9, actions: [{ signal: 'six/window' }] },
  { id: 'copier', says: 'Make a copy', at: spot(4, ...COPIER.at, 1.12), via: 'use' as const, radius: 2, actions: [] },
  { id: 'shore', says: 'Knock on the post', at: spot(2, ...COLUMNS[1], 1), via: 'use' as const, radius: 1.8, work: 1, actions: [{ signal: 'two/shore' }] },
  { id: 'bowl', says: 'Eat the soup', at: spot(1, ...MESS.bowl, 0.62), via: 'use' as const, radius: 1.8, actions: [{ signal: 'bowl/eaten' }] },
];
