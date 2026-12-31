import { toWorld } from '../../../src/shared/course.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { Act, Action, Beat, Big, MissionContext } from '../../../src/sim/mission.ts';
import { anim } from '../../../src/sim/state.ts';
import { inside } from '../../../src/sim/region.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { along, alarmed, own, slot, step as paces, wayTo } from './ears.ts';
import { things, walks } from './life.ts';
import { apart, readers, wayDown } from './door.ts';
import { DOWN } from './places.ts';
import { at, CANE, CANE_IN, CANE_ON, DESK, DOMINO, fireAreas, FIVE, FOUR, HOLE, inWell, LEADS, ROWS, SEVEN, SHEET, SIX, STANDS, T } from './well.ts';

// The big moment: the fire climbs. After the library in The Name of the Rose; row 12 of docs/SETPIECES.md, and NOTES.md for what is
// from where. One of the scribes has not slept for nine nights. His head sinks, his elbow moves the candle, and over it hang the pages
// of the whole week to dry. It would have happened without anybody there. Then everybody in this house does what he does every night,
// for the first time loudly: the two carriers carry, the sleeper sleeps, and the blind man goes where he sees as well as anybody else.
//
// The engine moves the floors, the shelves and whoever slides on the banner (well.ts). This file moves the people, sees to it that nobody
// misses it, and that all who live here come out of it alive.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const say = (speaker: string, line: string) => ({ speaker, line });
export const words = {
  fire: say('scribe', 'Fire. Fire! FIRE!'),
  books: say('scribe', 'Leave the ink! Take the books!'),
  shut: say('mohit', 'Not that way. Not that way!'),
  middle: say('dhruv', 'Back from the edge!'),
  cloth: say('raghav', 'The banner! Hold on to the banner!'),
  hand: say('archivist', 'Hands on shoulders. Follow my cane.'),
  jump: say('archivist', 'I hear the porters. Jump!'),
  caught: say('porter', 'We have you! Forty books are heavier!'),
};

const box = (u: number, v: number, y: number, half: Vec3, pull = 0.85, wider = 5, back = 0.4) => ({ at: at(u, v, y), half, pull, wider, back });
export const climbs: Big = {
  place: 'scribes',
  late: STANDS.list,
  steps: [
    // A pen stops. It has not heard anybody.
    { id: 'nods', matters: box(-9.2, -5.6, SEVEN + 1.4, [1.6, 1.4, 1.4], 0.9, 0), stand: STANDS.list, men: 'busy', actions: [cue('fire/nods')] },
    // A week of pages on a line, and the flame walks along it, over their heads, to the only door.
    { id: 'line', after: 4.2, when: minds, atMost: 12, matters: { on: 'spark', at: [0, 0, 0], half: [0.9, 1, 0.9], pull: 1, wider: 4 }, stand: STANDS.list, men: 'busy', actions: [cue('fire/line'), words.fire] },
    { id: 'beam', after: 3, place: 'doorway', when: (c) => passed(c) && minds(c), atMost: 12, matters: box(-19.5, -11.2, SEVEN + 1.8, [1.4, 2.1, 2.8], 1), stand: STANDS.door, late: STANDS.door, behind: 'west', men: 'busy', actions: [cue('fire/beam'), { piece: 'beam', do: 'start', in: 1 }] },
    { id: 'spark', after: 4.2, when: minds, atMost: 12, matters: { on: 'spark', at: [0, 0, 0], half: [1.4, 1.3, 1.4], pull: 1, wider: 4 }, stand: STANDS.door, late: STANDS.door, behind: 'scribes', men: 'busy', actions: [cue('fire/out'), { piece: 'shut', do: 'start', in: 1 }, words.shut] },
    // The middle of the house, with everything on it that they have finished.
    { id: 'far', after: 3.4, place: 'brink', when: minds, atMost: 12, lost: 9, matters: box(0.9, 2, SEVEN + 1.3, [2.2, 2.3, 3.6], 1, 6), stand: STANDS.brink, late: STANDS.brink, behind: 'passage', men: 'busy', actions: [cue('fire/far'), { piece: 'far7', do: 'start' }, ...['stack0', 'stack1', 'stack2'].map((piece): Action => ({ piece, do: 'start' })), { piece: 'far6', do: 'start', in: T.far + T.six }, { piece: 'far5', do: 'start', in: T.far + T.five }] },
    { id: 'banner', after: 5, when: minds, atMost: 9, matters: box(0.9, -5.6, SEVEN + 1.5, [1.5, 1.7, 1.4], 1, 6), stand: STANDS.brink, late: STANDS.brink, men: 'busy', actions: [cue('fire/near'), { piece: 'near7', do: 'start' }, { piece: 'near6', do: 'start', in: T.near + T.six }, { piece: 'near5', do: 'start', in: T.near + T.five }, words.cloth] },
    // Past three floors, and at each of them the shelves come over the edge.
    { id: 'slide', after: 2.4, when: (c) => sliding(c, 'cloth'), atMost: 10, matters: box(0.4, 3.4, SIX - 1, [2.2, 5.6, 9], 1, 9, 0.6), men: 'busy', actions: [cue('fire/slide')] },
    { id: 'smoke', after: 1, when: arrives, atMost: 3.4, matters: { on: 'cane', at: [0, 1.1, 0.4], half: [1, 1.1, 1.6], pull: 1, wider: 2 }, stand: STANDS.five, late: STANDS.five, men: 'busy', actions: [cue('fire/smoke'), { piece: 'cane', do: 'start' }, words.hand] },
    { id: 'rows', after: 5.4, place: 'corner', when: minds, atMost: 12, matters: box(-8, 16, FIVE + 1.4, [2.6, 1.5, 1.6], 1, 5), stand: STANDS.corner, late: STANDS.corner, behind: 'landed', men: 'busy', actions: [cue('fire/rows'), ...ROWS.map((_, k): Action => ({ piece: 'row' + k, do: 'start', in: DOMINO * k }))] },
    { id: 'cane', after: 4.4, when: minds, atMost: 12, matters: { on: 'cane', at: [0, 1.1, 0], half: [1.1, 1.1, 1.1], pull: 1, wider: 2 }, late: STANDS.between, men: 'busy', actions: [cue('fire/cane'), { piece: 'cane', do: 'then' }] },
    // Four metres and forty, onto a cloth that two men hold who have never dropped anything.
    { id: 'sheet', after: 2, place: 'ledge', atMost: 14, matters: { at: at(1, 3.5, FOUR + 5), half: [1.8, 2.1, 1.7], pull: 1, wider: 6, back: 0.4 }, stand: STANDS.ledge, late: STANDS.ledge, men: 'busy', actions: [cue('fire/sheet'), words.jump] },
    { id: 'bell', after: 1, when: (c) => down(c, FOUR), atMost: 14, matters: box(0.6, -1.4, FOUR + 2, [2.2, 2, 3], 1, 6, 0.6), stand: STANDS.four, late: STANDS.four, men: 'busy', actions: [cue('fire/bell'), { piece: 'roof', do: 'start', in: 0.9 }] },
    { id: 'pages', after: 5.5, when: minds, atMost: 9.5, matters: box(0.6, 0.4, FOUR + 2, [2.4, 2, 3.4], 0.9, 8, 0.8), stand: STANDS.four, late: STANDS.four, men: 'busy', actions: [cue('fire/pages')], lasts: 9 },
  ],
};
const order = climbs.steps.map((s) => s.id);
/** How far it has come: 0 while it waits, 1 for the first step, and beyond the last once it is over. */
function reached(c: C) { return c.big === 'over' ? order.length + 1 : order.indexOf(c.big) + 1; }
const past = (c: C, id: string) => reached(c) > order.indexOf(id);

/**
 * Each of them has had it before his eyes for more than half of the time so far, and for most of a second at least. Every step waits for that, for a
 * while: whoever throws his mouse about, lies on the floor or stands two rooms further back has not seen it yet. One who had was enough before.
 */
const ROOMS = new Set(['smoke', 'far', 'beam']), SHARE = 0.56;
function minds(c: C) {
  const n = c.counters, all = c.players.filter((p) => p.stance !== 'dead');
  return all.length > 0 && all.every((p) => (n['fire/saw/' + p.id] ?? 0) >= 20 && n['fire/saw/' + p.id] > SHARE * n['fire/of']);
}
function watched(c: C) {
  const course = host(c).world.course!, step = climbs.steps[reached(c) - 1], n = c.counters;
  if (n['fire/step'] !== reached(c)) {
    n['fire/step'] = reached(c);
    n['fire/of'] = 0;
    for (const p of c.players) n['fire/saw/' + p.id] = 0;
  }
  if (!step) return;
  n['fire/of']++;
  const { matters } = step, w = host(c).world, to = matters.on ? toWorld(course.pose(course.piece(matters.on), host(c).s.time), [0, 0, 0]) : (matters.at as Vec3);
  for (const p of c.players) {
    if (!(p.health > 0) || p.stance === 'downed' || (ROOMS.has(step.id) && w.covered(p.position[0], p.position[1] + 1.6, p.position[2], to[0], to[1] + 0.6, to[2]))) continue;
    const x = to[0] - p.position[0], z = to[2] - p.position[2], d = Math.hypot(x, z);
    // The middle of the picture, not the corner of an eye.
    if (d < 0.5 || (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / d > 0.76) n['fire/saw/' + p.id]++;
  }
}

// ---- Players
const crew = (c: C) => c.players.filter((p) => p.health > 0);
const swept = (c: C, p: PlayerState, line?: string) => p.stunt?.kind === 'swept' && (!line || host(c).world.course!.def.lines![p.stunt.on].id === line);
const sliding = (c: C, line: string) => crew(c).some((p) => swept(c, p, line));
const landed = (p: PlayerState) => !p.stunt && p.stance !== 'air' && Math.abs(p.velocity[1]) < 2;
const level = (p: PlayerState, y: number) => Math.abs(p.position[1] - y) < 1;
const down = (c: C, y: number) => crew(c).every((p) => landed(p) && level(p, y));
/** All are on floor 5, or the first has stood there for a moment and the others are on their way. He has the hole behind him, and what happens there he does not see. */
function arrives(c: C) {
  const { counters } = c, first = crew(c).some((p) => landed(p) && level(p, FIVE));
  counters['fire/first'] = first ? (counters['fire/first'] ?? 0) + 1 : 0;
  return down(c, FIVE) || (counters['fire/first'] > 20 && crew(c).every((p) => swept(c, p, 'cloth') || level(p, FIVE)));
}
/** Among the others again, in the blink of an eye. */
function haul(c: C, p: PlayerState, to: Vec3, look: Vec3) {
  const g = host(c);
  p.position = [...to];
  p.velocity = [0, 0, 0];
  p.stance = 'stand';
  p.motion = newMotion();
  delete p.stunt;
  p.yaw = g.s.kit[g.s.players.indexOf(p)].frame.yaw = Math.atan2(to[0] - look[0], to[2] - look[2]);
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}
/** An order to sweep counts 0.4 s later. Where he will be by then. */
const soon = (p: PlayerState): Vec3 => [p.position[0] + p.velocity[0] * 0.4, p.position[1] + (p.stance === 'air' ? p.velocity[1] * 0.4 - 0.8 : 0), p.position[2] + p.velocity[2] * 0.4];
function take(c: C, p: PlayerState, line: 'cloth' | 'jump') {
  const key = `fire/${line}/${p.id}`;
  if (p.stunt || since(c, key) >= 0 && since(c, key) < 0.7) return;
  c.counters[key] = c.tick;
  c.act({ sweep: line, near: soon(p), radius: p.position[1] < (line === 'cloth' ? SEVEN : FIVE) - 0.5 ? 4 : 1.6 });
  c.act(cue(`fire/${line}`));
}
/** Heat. It drives him on, and it never kills him. */
function burns(c: C, p: PlayerState, from: Vec3) {
  if (c.tick % 15 || p.stunt || p.health <= 40) return;
  p.health = Math.max(40, p.health - 5);
  host(c).events.push({ type: 'playerHurt', player: p.id, from, amount: 5 });
}
/** Seconds this one has not gone a step while the others go. */
function rests(c: C, p: PlayerState) {
  const key = 'fire/rests/' + p.id;
  c.counters[key] = Math.hypot(p.velocity[0], p.velocity[2]) < 0.6 && !p.stunt ? (c.counters[key] ?? 0) + 1 : 0;
  return c.counters[key] / 30;
}
/** Whoever stands there and stares is taken by the sleeve. */
function pulled(c: C, p: PlayerState, i: number, u: number, v: number) {
  const idle = rests(c, p), t = (key: string) => since(c, 'fire/' + key), y = p.position[1];
  const to = (list: Vec3[], look: Vec3) => { haul(c, p, list[i % list.length], look); c.counters['fire/rests/' + p.id] = 0; };
  if (Math.abs(y - SEVEN) < 1) {
    if (c.big === 'nods' && v < -9.4) to(STANDS.list, DESK);
    if (c.big === 'beam' && t('beam') < 1 && (u < -18.4 || (v > -7.6 && idle > 0.3))) to(STANDS.door, at(-19.6, -11.2, SEVEN));
    if (c.big === 'spark' && t('out') > 0.3 && idle > 0.3 && v > -8) to(STANDS.door, at(-6, -10.6, SEVEN));
    if (c.big === 'spark' && t('out') > 3 && idle > 1 && u < -6) to(STANDS.brink, at(0.9, 3, SEVEN));
    if (c.big === 'far' && t('far') > 0.4 && idle > 0.3 && u < -6) to(STANDS.brink, at(0.9, 3, SEVEN));
  } else if (c.big === 'smoke' && level(p, FIVE)) {
    if (v < 6) to(STANDS.five, at(-2, 17, FIVE));
    if (v < 12.4 && idle > 1 && t('smoke') > 3.4) to(STANDS.corner, at(-9, 15.6, FIVE));
  } else if (c.big === 'sheet' && level(p, FIVE)) {
    if (v > 6 && t('sheet') > 0.4) to(STANDS.ledge, SHEET);
  } else if (c.big === 'cane' && level(p, FIVE)) {
    if (v > 13 && u > -6.4 && idle > 0.6) to(STANDS.between, at(-7.6, 2, FIVE));
    else if (v > 5 && idle > 0.6 && t('cane') > 3.2) to(STANDS.ledge, SHEET);
  }
}
function players(c: C) {
  const n = reached(c), is = (id: string) => c.big === id, t = (key: string) => since(c, 'fire/' + key);
  crew(c).forEach((p, i) => {
    pulled(c, p, i, ...inWell(p.position));
    const [u, v] = inWell(p.position), y = p.position[1], over = u > HOLE.west && u < HOLE.east && v > HOLE.north && v < HOLE.south;
    if (past(c, 'far') && !past(c, 'banner') && !past(c, 'slide')) {
      // Ahead of it, on the field that goes. Somebody has him by the collar.
      if (y < SEVEN - 1.2 || (v > HOLE.north + 0.2 && u > HOLE.west - 0.2 && !p.stunt)) haul(c, p, STANDS.brink[i % 4], at(0.9, 3, SEVEN));
    } else if (past(c, 'banner') && !past(c, 'smoke') && y > FIVE + 1.4) {
      // Whoever runs at it has it. Whoever falls gets hold of it. And under whoever does neither the last of the floor goes.
      const late = is('slide') && t('slide') > 0.6 + 0.35 * i, near = t('near') > (minds(c) ? 1.9 : 5) && level(p, SEVEN) && v > HOLE.north - 1.1 && u > -2.6 && u < 4.2;
      if (near || late || (over && y < SEVEN - 0.6)) take(c, p, 'cloth');
    } else if (past(c, 'smoke') && !past(c, 'sheet')) {
      if (y < FIVE - 1.2) haul(c, p, (is('cane') ? STANDS.ledge : STANDS.five)[i % 4], at(-3, 14, FIVE));
    } else if (past(c, 'sheet') && !past(c, 'pages') && y > FOUR + 1.4) {
      const near = t('sheet') > 2 && level(p, FIVE) && u > -2.9 && u < 0 && v > 0.8 && v < 5.4, late = level(p, FIVE) && t('sheet') > (c.counters['fire/rests/' + p.id] > 30 ? 2.6 : 7) + 0.6 * i;
      if (near || (over && y < FIVE - 0.4)) take(c, p, 'jump');
      else if (late && !p.stunt) { haul(c, p, STANDS.ledge[0], SHEET); take(c, p, 'jump'); }
    }
    if (n > order.indexOf('spark') + 1 && level(p, SEVEN) && u < -9 && t('out') > 5) burns(c, p, at(u - 3, v, y));
    if (past(c, 'cane') && level(p, FIVE) && v > 13 && t('cane') > 6.5) burns(c, p, at(u, v + 3, y));
  });
}

// ---- Those who live here
interface One { i: number; group: string }
const alive = (c: C, group: string): One[] => {
  const a = host(c).s.army, k = a.groups.indexOf(group), out: One[] = [];
  if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push({ i, group });
  return out;
};
const master = (c: C): One[] => { const him = c.boss('archivist'), i = him ? host(c).s.army.view.id.indexOf(him.id) : -1; return i >= 0 && host(c).s.army.hp[i] > 0 ? [{ i, group: 'archivist' }] : []; };
/** Hand on shoulder. If somebody has killed the blind man, a novice goes in front with his handbell, and knows it almost as well. */
const chain = (c: C): One[] => [...master(c), ...alive(c, 'novice/0'), ...alive(c, 'life/sleeper/0'), ...alive(c, 'copyists'), ...alive(c, 'novice/1')];
/** The two with the chest. If one of them is dead, whoever comes by. */
const holders = (c: C): One[] => {
  const all = ['life/chest/0', 'life/chest/1', 'life/exam/0', 'life/chess/0', 'monk/reader', 'monk/rounds', 'monk/ink', 'monk/ringer', 'life/priest/0', 'monk/atlas', 'monk/tongues'].flatMap((id) => alive(c, id));
  // Once two have the sheet it is those two. Nobody comes out of nothing into the place of a dead man.
  return c.counters['fire/holds'] ? all.filter(({ i }) => c.counters['fire/holds/' + host(c).s.army.view.id[i]] !== undefined) : all.slice(0, 2);
};
/** Everybody keeps the number he got first, by his id. When one of them dies the others stay where they are, and nobody moves up into his place. */
function numbered(c: C, key: string, list: One[]): (One & { k: number })[] {
  const n = c.counters, { id } = host(c).s.army.view;
  return list.map((o) => {
    const mine = `${key}/${id[o.i]}`;
    if (n[mine] === undefined) { n[mine] = n[key] ?? 0; n[key] = n[mine] + 1; }
    return { ...o, k: n[mine] };
  });
}
const keep = (c: C) => [...chain(c), ...holders(c), ...alive(c, 'life/novice/0')];
function stands(c: C, i: number, to: Vec3, how: keyof typeof anim, looks?: Vec3) {
  const g = host(c), v = g.s.army.view, a = anim[how];
  own(c, i);
  v.pose[i] = 3;
  [v.x[i], v.z[i]] = [to[0], to[2]];
  const y = g.world.groundHeight(to[0], to[2], to[1] + 0.6);
  v.y[i] = Math.abs(y - to[1]) < 1 ? y : to[1];
  if (v.anim[i] !== a) { v.anim[i] = a; v.phase[i] = 0; }
  v.phase[i] = (v.phase[i] + 0.02) % 1;
  if (looks) v.yaw[i] = Math.atan2(to[0] - looks[0], to[2] - looks[2]);
}
const length = (way: Vec3[]) => way.slice(1).reduce((n, p, k) => n + Math.hypot(p[0] - way[k][0], p[2] - way[k][2]), 0);
const HEAD = length(CANE.slice(0, 2)), IN = length(CANE_IN), ON = length(CANE_ON), ALL = length(CANE);
/** How far the first of them has come, in metres of his way. The pieces `cane` moves by the same numbers. */
function led(c: C) {
  const course = host(c).world.course!, k = course.piece('cane'), start = course.state.starts[k], second = course.state.thens[k], g = host(c);
  const a = start ? Math.min(IN, Math.max(0, ((second ? Math.min(second, g.s.time) : g.s.time) - start) / 30) * 1.9) : 0, b = second ? Math.min(ON, Math.max(0, (g.s.time - second) / 30) * LEADS) : 0;
  const out = since(c, 'fire/gone');
  return HEAD + a + b + (out > 0 ? out * 3.4 : 0);
}
const STAIR: Vec3 = [-430.5, FIVE, 12];
// The fifth night he still counted. His pen has stopped, and now his head goes.
function scribes(c: C) {
  if (past(c, 'line') || !past(c, 'nods')) return;
  const v = host(c).s.army.view, tired = nodding(c);
  if (tired) { v.anim[tired.i] = anim.pray; v.phase[tired.i] = Math.min(0.9, Math.max(0, since(c, 'fire/nods')) / 3); }
}
/** Whoever sits nearest to the way out has the last desk, and the longest day. */
const nodding = (c: C) => { const v = host(c).s.army.view, far = ({ i }: One) => Math.hypot(v.x[i] - DESK[0], v.z[i] - DESK[2]); return alive(c, 'copyists').sort((a, b) => far(a) - far(b))[0]; };
/** All who came up here have gone by, before the beam comes down. */
export const passed = (c: C) => alive(c, 'copyists').every(({ i }) => { const v = host(c).s.army.view; return v.y[i] < SEVEN - 1 || inWell([v.x[i], v.y[i], v.z[i]])[0] < -22; });

function blindLeads(c: C) {
  if (!past(c, 'line') || since(c, 'fire/home') >= 0) return;
  // He waits at the edge until the last of them has heard where to go. Then he goes on with his own.
  if (past(c, 'sheet') && since(c, 'fire/sheet') > 1.4) mark(c, 'fire/gone');
  const smoke = past(c, 'smoke'), d = smoke ? led(c) : HEAD, v = host(c).s.army.view, on = d < HEAD + IN + ON - 0.05 || since(c, 'fire/gone') >= 0, all = chain(c);
  // Whoever has come to the end of it goes on towards the stair. They waited there for the last one, all in the same spot.
  const way = [...CANE, ...wayTo(c, CANE[CANE.length - 1], STAIR).slice(1)];
  const ranks = numbered(c, 'fire/runs', alive(c, 'copyists'));
  all.forEach(({ i }, k) => {
    const n = c.counters, key = 'fire/behind/' + v.id[i];
    own(c, i);
    v.pose[i] = 3;
    // They have the whole flight down the well to form up. Keep running from
    // the stair if the first player reaches the smoke before the last reader.
    if (n[key] === undefined) {
      const rank = ranks.find((o) => o.i === i)?.k;
      const t = since(c, 'fire/line') - (rank === undefined ? 0 : 0.4 + 0.25 * rank);
      if (t < 0) { stands(c, i, [v.x[i], v.y[i], v.z[i]], 'shout'); return; }
      if (n[key + '/x'] === undefined) {
        [n[key + '/x'], n[key + '/y'], n[key + '/z']] = [v.x[i], v.y[i], v.z[i]];
        n[key + '/rank'] = k;
      }
      const from: Vec3 = [n[key + '/x'], n[key + '/y'], n[key + '/z']];
      const offset = 1.05 * n[key + '/rank'], meet = along(CANE, HEAD - offset).at;
      const route = rank === undefined ? wayTo(c, from, meet) : [...wayTo(c, from, STAIR), ...wayTo(c, STAIR, meet)];
      if (!paces(c, i, [...route, meet], t * 5.6, true)) return;
      n[key] = d - HEAD + offset;
    }
    // One step behind the other. When one falls, close up walking.
    const behind = n[key], close = Math.max(-0.04, Math.min(0.04, 1.05 * k - behind)), place = along(way, Math.max(0, d - behind - close));
    n[key] = behind + close;
    [v.x[i], v.y[i], v.z[i]] = place.at;
    if (!smoke) { v.anim[i] = anim.cower; return; }
    if (!place.end) v.yaw[i] = place.yaw;
    if (!on && k === 0) v.yaw[i] = Math.atan2(place.at[0] - SHEET[0], place.at[2] - SHEET[2]);
    v.anim[i] = !on && k === 0 ? anim.point : on || Math.abs(close) > 0.001 ? anim.walk : anim.cower;
    v.phase[i] = ((c.tick + k * 7) / 26) % 1;
  });
  if (!smoke) return;
  // The jump and the line of readers can move at different speeds.
  // Let the ceiling go only once the last shoulders are clear of it.
  if (past(c, 'sheet') && (past(c, 'pages') || all.every(({ i }) => inWell([v.x[i], v.y[i], v.z[i]])[1] < -1.5)) && mark(c, 'fire/gap')) {
    c.act({ piece: 'gap5', do: 'start' });
  }
  // Iron on concrete, left, right. All week it meant: stand still. Now it means: this way.
  if (all.length && c.tick % 17 === 0) c.act(cue(master(c).length ? 'fire/taps' : 'fire/rings'));
  if (d - 1.05 * all.length > ALL || past(c, 'pages')) home(c);
}
function carriers(c: C) {
  if (!past(c, 'line')) return;
  // At the first shout run to the edge of the well. Wait outside the
  // falling floors, then carry the sheet under the jump from opposite sides.
  const clear = past(c, 'smoke'), pair = numbered(c, 'fire/holds', holders(c));
  let ready = true;
  for (const { i, k } of pair) {
    const to = at(1 + (k ? 1.9 : -1.75), clear ? 3.8 : 10, FOUR);
    if (walks(c, i, 'fire/porter/' + k, to, 3.2)) stands(c, i, to, past(c, 'pages') ? 'kneel' : 'brace', SHEET);
    else ready = false;
  }
  if (clear && ready && mark(c, 'fire/spread')) c.act(cue('fire/spread'));
  if (sliding(c, 'jump') && mark(c, 'fire/caught')) c.act(words.caught);
}

// ---- Outside. They sit in the grass with what they have carried out, and count each other.
/** Where they sit: two loose rows round the bags, a good step apart. Drawn by 12-fire.ts once the soldiers are gone. */
/** Two of them would sit in the low brick wall that runs through the grass there. */
const BESIDE: Record<number, Vec3> = { 1: [-334.5, -4, 38.8], 7: [-337.7, -4, 36.4] };
export const SEATS: Vec3[] = Array.from({ length: 14 }, (_, k) => { const a = -1.5 + 0.5 * (k % 7) + (k > 6 ? 0.25 : 0), r = k > 6 ? 7 : 4.9; return BESIDE[k] ?? [-336 + r * Math.cos(a), -4, 42 + r * Math.sin(a)]; });
export const BAGS: Vec3 = [-336.2, -4, 42.4];
function home(c: C) {
  if (!mark(c, 'fire/home')) return;
  c.act(cue('fire/home'));
  // Reserve the seats now. Only those still alive at the reading change hands.
  numbered(c, 'fire/seat', chain(c));
}
/** Once they are down there, and in every act after it. */
function camp(c: C) {
  if (since(c, 'fire/home') < 0) return;
  const g = host(c), ground = (p: Vec3): Vec3 => [p[0], g.world.groundHeight(p[0], p[2], -2), p[2]], middle: Vec3 = BAGS;
  // He stands with his face to it. He is the only one who hears which shelf it is.
  numbered(c, 'fire/seat', chain(c)).forEach(({ i, group, k }) => { stands(c, i, ground(SEATS[k % SEATS.length]), group === 'archivist' ? 'spot' : 'idle', group === 'archivist' ? [-400, 0, 30] : middle); if (group !== 'archivist') g.s.army.view.pose[i] = 1; });
  if (past(c, 'pages') || c.id !== 'fire') numbered(c, 'fire/holds', holders(c)).forEach(({ i, k }) => {
    // They still have the last chest to fetch. Nobody has told them to stop.
    if (c.id === 'fire' && !past(c, 'over')) return;
    stands(c, i, ground([-338.6, -4, 46.4 + 1.6 * k]), 'kneel', ground([-338.6, -4, 47.2]));
  });
}
/** Books came in through this slot for a week, and he took each for a gift. Now they go out through it, all of them, one at a time. */
const OUT = 12, INSIDE: Vec3 = [-394.2, 3.18, 29.9], OUTSIDE: Vec3 = [-394.4, 3.18, 32.3], GRASS: Vec3 = [-337.4, -4, 42.6];
function slotted(c: C) {
  const n = c.counters, t = since(c, 'fire'), him = alive(c, 'life/novice/0')[0], given = Math.min(OUT, Math.floor(Math.max(0, t - 8) / 4)), her = c.person('returns');
  if (him) { if (given < OUT) stands(c, him.i, INSIDE, 'operate', OUTSIDE); else c.retire(host(c).s.army.view.id[him.i], true); }
  if (him && given > (n['fire/slot'] ?? 0)) { n['fire/slot'] = given; c.act(cue('fire/slot/' + given)); }
  if (mark(c, 'fire/her')) { if (!her) c.act({ person: 'returns', kind: 'neighbour', at: OUTSIDE }); else her.position = [...OUTSIDE]; c.act({ person: 'returns', mode: 'wait' }); }
  if ((given >= OUT || !him) && mark(c, 'fire/bag')) c.act({ person: 'returns', to: GRASS, pace: 'walk' });
}

// ---- Four who read aloud, and one who has always known when one can go
const LOBBY: Vec3[] = [[-407.5, 3.18, 62.5], [-406.2, 3.18, 63.4], [-407, 3.18, 64.4], [-405.4, 3.18, 62.2]], WATCH: Vec3 = [-409.2, 3.18, 61.6];
/** He holds up his hand on the stair, for the last time, and waves. None of them is on any floor that burns. */
function students(c: C) {
  const readers = [0, 1, 2, 3].map((k) => c.person('reader/' + k));
  if (mark(c, 'fire/readers')) {
    if (!c.counters.readers) { c.counters.readers = 1; c.act({ signal: 'readers/free' }); }
    for (let k = 0; k < 4; k++) if (readers[k]) c.act({ person: 'reader/' + k, to: [STAIR[0] + 1.2 * (k % 2), STAIR[1], STAIR[2] + 1.2 * (k >> 1)], pace: 'run' });
  }
  // Down the corner stairs while nobody looks. They have practised it on the wall for a week.
  if (since(c, 'fire/readers') > 3 && !past(c, 'pages') || since(c, 'fire/done') >= 0) readers.forEach((h, k) => {
    if (!h || c.counters['fire/reader/' + k] !== undefined || seen(c, h.position) && since(c, 'fire/readers') < 14 && c.id === 'fire') return;
    mark(c, 'fire/reader/' + k);
    h.position = [...LOBBY[k]];
    c.act({ person: 'reader/' + k, mode: 'wait' });
  });
  const boy = c.person('tally');
  if (boy && !seen(c, boy.position) && mark(c, 'fire/tally')) { boy.position = [...WATCH]; c.act({ person: 'tally', mode: 'wait' }); }
  if (c.id !== 'fire' && c.near('lobby', 9) && mark(c, 'fire/follow')) [...readers, boy].forEach((h) => { if (h) c.act({ person: h.id, mode: 'follow' }); });
}
const seen = (c: C, [x, y, z]: ArrayLike<number> & Iterable<number>) => c.players.some((p) => Math.abs(p.position[1] - y) < 3 && Math.hypot(p.position[0] - x, p.position[2] - z) < 26);
/** Everybody else drops what he does and is outside before anybody comes by. Whoever is seen is seen running. */
function flight(c: C) {
  if (c.tick % 5) return;
  const g = host(c), a = g.s.army, v = a.view, mine = new Set(keep(c).map((o) => o.i)), away: number[] = [];
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || mine.has(i)) continue;
    if (!seen(c, [v.x[i], v.y[i], v.z[i]]) || since(c, 'fire/line') > 9) away.push(v.id[i]);
    else { a.passive[i] = 1; a.wind[i] = 0; a.panic[i] = Math.max(a.panic[i], 60); }
  }
  for (const id of away) c.retire(id);
}

// ---- All of it
/** What nobody can use any more, or needs. */
const props = ['rope', 'silence', ...things.map((q) => q.id)];
function begins(c: C) {
  if (!mark(c, 'fire')) return;
  // Whoever starts here has just taken the list, and does not stand in the grass.
  if (c.id === 'fire' && !crew(c).some((p) => inside(fireAreas.upstairs, ...p.position))) crew(c).forEach((p, i) => haul(c, p, STANDS.list[i % 4], DESK));
  // Whoever was after them has something else to do now, and so has the boy with the horn.
  mark(c, 'boy');
  if (alarmed(c)) delete c.counters.alarm;
  c.act({ director: false });
  for (const id of props) if (c.prop(id)?.active) c.act({ setProp: id, active: false });
  // Whoever has never been on four has not met the four students. They are there all the same.
  readers(c);
  // The author's way down, from floor 4 on.
  c.counters.down = DOWN.findIndex((p) => p[1] < FOUR + 1);
}
/** It waits until somebody stands before the scribe, and "Out" sends them all away from him. So nobody waits for ever: once the
 * room has been empty for a moment everybody is there again, wherever he has run to, and it begins. */
const EMPTY = 1.6;
function gathers(c: C) {
  const { counters } = c;
  if (c.big || c.id !== 'fire') return;
  const up = crew(c), here = up.some((p) => inside(fireAreas.scribes, ...p.position));
  counters['fire/empty/t'] = here || !up.length ? 0 : (counters['fire/empty/t'] ?? 0) + 1;
  if (counters['fire/empty/t'] < EMPTY * 30) return;
  counters['fire/empty/t'] = 0;
  up.forEach((p, i) => haul(c, p, STANDS.list[i % 4], DESK));
}
/** Every tick of the act. */
export function fire(c: C) {
  begins(c);
  gathers(c);
  const o = host(c).s.objective;
  if (o?.id === 'fire') o.goal = c.big === 'banner' ? 'Grab the banner'
    : ['smoke', 'rows'].includes(c.big) ? 'Follow the cane'
    : c.big === 'cane' || c.big === 'sheet' ? 'Jump onto the sheet' : undefined;
  if (past(c, 'line') && mark(c, 'fire/lit')) c.act({ piece: 'spark', do: 'start' });
  if (past(c, 'spark') && mark(c, 'fire/goes')) c.act({ piece: 'spark', do: 'then' });
  const { counters } = c;
  for (const s of climbs.steps) if (past(c, s.id)) mark(c, 'fire/' + KEYS[s.id]);
  for (const { i } of keep(c)) own(c, i);
  if (past(c, 'line')) flight(c);
  scribes(c);
  blindLeads(c);
  carriers(c);
  camp(c);
  slotted(c);
  students(c);
  watched(c);
  if (c.big && c.big !== 'over') players(c);
  if (past(c, 'line') && since(c, 'fire/line') > 3 && mark(c, 'said/books')) c.act(words.books);
  if (past(c, 'far') && since(c, 'fire/far') > 3.4 && mark(c, 'said/middle')) c.act(words.middle);
  if (c.big === 'over') { home(c); counters['fire/done'] ??= c.tick; }
}
const KEYS: Record<string, string> = Object.fromEntries(climbs.steps.map((s) => [s.id, s.id === 'spark' ? 'out' : s.id === 'banner' ? 'near' : s.id]));
/** Every tick of the acts after it. Whoever starts there finds the house as the fire has left it. */
export function ashes(c: C) {
  if (mark(c, 'fire/done')) {
    begins(c);
    c.act(cue('fire/pages'));
    home(c);
  }
  // The fire can end while somebody is still in view on a lower
  // landing. Leave him on his way out until the corner hides him.
  if (c.id !== 'names' && mark(c, 'fire/empty')) {
    const mine = new Set(keep(c).map((o) => o.i)), a = host(c).s.army;
    for (let i = 0; i < a.view.count; i++) {
      if (a.hp[i] > 0 && !a.exiting[i] && !mine.has(i)) c.retire(a.view.id[i]);
    }
  }
  camp(c);
  slotted(c);
  students(c);
  if (c.id === 'names') apart(c);
}

/** Where one has to go now. */
export function wayFire(c: C): Vec3 {
  const piece = (id: string) => { const course = host(c).world.course!; return toWorld(course.pose(course.piece(id), host(c).s.time), [0, 0, 0]); };
  if (!c.big || c.big === 'nods') return STANDS.list[0];
  if (!past(c, 'beam')) return at(-15.6, -10.4, SEVEN);
  if (!past(c, 'spark')) return at(-14, -11.4, SEVEN);
  if (!past(c, 'banner')) return STANDS.brink[0];
  if (!past(c, 'smoke')) return at(0.8, -7.6, SEVEN);
  if (!past(c, 'sheet')) return past(c, 'cane') && led(c) > HEAD + IN + ON - 1.5 ? STANDS.ledge[0] : piece('cane');
  return past(c, 'bell') ? STANDS.four[0] : at(-1.7, 2.9, FIVE);
}
/** What lies or is missing afterwards, for whoever starts behind it. */
const FALLEN = ['far7', 'far6', 'far5', 'near7', 'near6', 'near5', ...ROWS.map((_, k) => 'row' + k), 'beam', 'shut', 'gap5'];
/** Behind the fire: away from the well, along floor 4 to the corner stair in the south, which leads to the side door. Whoever has already come further down is not sent back up. */
export function wayOut(c: C): Vec3 {
  const p = crew(c)[0]?.position;
  // The sheet lands on four. Do not send anyone back to six because they skipped a stair landing.
  if (p) {
    const next = DOWN.findIndex(([, height]) => height <= p[1] + 0.45);
    if (next >= 0) c.counters.down = Math.max(c.counters.down ?? 0, next);
  }
  return wayDown(c);
}
/** `house` puts everybody in his place. It runs once here, for a game that begins in this act or behind it. */
export const peopled = (house: Beat): Beat => ({ id: 'peopled', when: (c) => { if (since(c, 'fire') < 0) house.when(c); return false; }, actions: [] });
export const act = (house: Beat) => ({
  id: 'fire',
  goal: 'Leave the gallery',
  region: ['high', 'low', 'quad', 'terrace'],
  enter: 'done',
  quiet: true,
  beacon: wayFire,
  arrive: [{ setProp: 'list', active: false }],
  beats: [peopled(house), { id: 'fire', when: (c: C) => { fire(c); return false; }, actions: [] }],
  big: climbs,
  settle: [cue('fire/line'), cue('fire/far'), cue('fire/bell'), ...FALLEN.map((piece): Action => ({ piece, do: 'start' }))],
  done: (c: C) => c.id === 'fire' && c.big === 'over',
}) satisfies Act;
