import { toWorld } from '../../../src/shared/course.ts';
import { turnTo } from '../../../src/sim/lure.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import type { Act, Action, Beat, Big, MissionContext } from '../../../src/sim/mission.ts';
import { anim } from '../../../src/sim/state.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { along, alarmed, own, slot, step as paces, stride, wayTo } from './ears.ts';
import { things, walks } from './life.ts';
import { LOBBY, readers, visits, wayDown } from './door.ts';
import { DOWN } from './places.ts';
import { at, CANE, CANE_IN, CANE_ON, DESK, DOMINO, FIVE, FOUR, HOLE, inWell, LEADS, ROWS, SEVEN, SHEET, SIX, STANDS, T } from './well.ts';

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
  fromHereAfter: 12,
  late: STANDS.list,
  steps: [
    // A pen stops. It has not heard anybody.
    { id: 'nods', matters: box(-9.2, -5.6, SEVEN + 1.4, [1.6, 1.4, 1.4], 0.9, 0), stand: STANDS.list, men: 'busy', actions: [cue('fire/nods')] },
    // A week of pages on a line, and the flame walks along it, over their heads, to the only door.
    { id: 'line', after: 4.2, when: minds, atMost: 12, matters: { on: 'spark', at: [0, 0, 0], half: [0.9, 1, 0.9], pull: 1, wider: 4 }, stand: STANDS.list, men: 'busy', actions: [cue('fire/line')] },
    { id: 'beam', after: 3, place: 'doorway', when: (c) => passed(c) && minds(c), atMost: 12, matters: box(-19.5, -11.2, SEVEN + 1.8, [1.4, 2.1, 2.8], 1), stand: STANDS.door, late: STANDS.door, behind: 'west', men: 'busy', actions: [cue('fire/beam')] },
    { id: 'spark', after: 4.2, when: minds, atMost: 12, matters: { on: 'spark', at: [0, 0, 0], half: [1.4, 1.3, 1.4], pull: 1, wider: 4 }, stand: STANDS.door, late: STANDS.door, behind: 'scribes', men: 'busy', actions: [cue('fire/out'), { piece: 'shut', do: 'start', in: 1 }, words.shut] },
    // The middle of the house, with everything on it that they have finished.
    { id: 'far', after: 3.4, place: 'brink', when: minds, atMost: 12, lost: 9, matters: box(0.9, 2, SEVEN + 1.3, [2.2, 2.3, 3.6], 1, 6), stand: STANDS.brink, late: STANDS.brink, behind: 'passage', men: 'busy', actions: [cue('fire/far'), { piece: 'far7', do: 'start' }, ...['stack0', 'stack1', 'stack2'].map((piece): Action => ({ piece, do: 'start' })), { piece: 'far6', do: 'start', in: T.far + T.six }, { piece: 'far5', do: 'start', in: T.far + T.five }] },
    { id: 'banner', after: 5, when: minds, atMost: 9, matters: box(0.9, -5.6, SEVEN + 1.5, [1.5, 1.7, 1.4], 1, 6), stand: STANDS.brink, late: STANDS.brink, men: 'busy', actions: [cue('fire/near'), { piece: 'near7', do: 'start' }, { piece: 'near6', do: 'start', in: T.near + T.six }, { piece: 'near5', do: 'start', in: T.near + T.five }, words.cloth] },
    // Past three floors, and at each of them the shelves come over the edge.
    { id: 'slide', after: 2.4, when: (c) => sliding(c, 'cloth'), atMost: 10, matters: box(0.4, 3.4, SIX - 1, [2.2, 5.6, 9], 1, 9, 0.6), men: 'busy', actions: [cue('fire/slide')] },
    { id: 'smoke', after: 1, when: arrives, atMost: 3.4, matters: { on: 'cane', at: [0, 1.1, 0.4], half: [1, 1.1, 1.6], pull: 1, wider: 2 }, stand: STANDS.five, late: STANDS.five, men: 'busy', actions: [cue('fire/smoke'), { piece: 'cane', do: 'start' }] },
    { id: 'rows', after: 5.4, place: 'corner', when: minds, atMost: 12, matters: box(-8, 16, FIVE + 1.4, [2.6, 1.5, 1.6], 1, 5), stand: STANDS.corner, late: STANDS.corner, behind: 'landed', men: 'busy', actions: [cue('fire/rows'), ...ROWS.map((_, k): Action => ({ piece: 'row' + k, do: 'start', in: DOMINO * k }))] },
    { id: 'cane', after: 4.4, when: minds, atMost: 12, matters: { on: 'cane', at: [0, 1.1, 0], half: [1.1, 1.1, 1.1], pull: 1, wider: 2 }, late: STANDS.between, men: 'busy', actions: [cue('fire/cane'), { piece: 'cane', do: 'then' }] },
    // Four metres and forty, onto a cloth that two men hold who have never dropped anything.
    { id: 'sheet', after: 2, place: 'ledge', atMost: 14, matters: { at: at(1, 3.5, FOUR + 5), half: [1.8, 2.1, 1.7], pull: 1, wider: 6, back: 0.4 }, stand: STANDS.ledge, late: STANDS.ledge, men: 'busy', actions: [cue('fire/sheet')] },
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
/** An order to sweep counts 0.4 s later. Where he will be by then. */
const soon = (p: PlayerState): Vec3 => [p.position[0] + p.velocity[0] * 0.4, p.position[1] + (p.stance === 'air' ? p.velocity[1] * 0.4 - 0.8 : 0), p.position[2] + p.velocity[2] * 0.4];
function take(c: C, p: PlayerState, line: 'cloth' | 'jump', sinks = 0) {
  const key = `fire/${line}/${p.id}`;
  // In a jump nobody can be told 0.4 s ahead to a hand's breadth: wider, and again at once. He flew past it.
  const flies = p.stance === 'air';
  if (p.stunt || since(c, key) >= 0 && since(c, key) < (flies ? 0.1 : 0.7)) return;
  c.counters[key] = c.tick;
  const [x, y, z] = soon(p);
  c.act({ sweep: line, near: [x, y - sinks, z], radius: sinks || flies ? 1.2 : 0.65 });
  c.act(cue(`fire/${line}`));
}
/** Heat. It drives him on, and it never kills him. */
function burns(c: C, p: PlayerState, from: Vec3) {
  if (c.tick % 15 || p.stunt || p.health <= 40) return;
  p.health = Math.max(40, p.health - 5);
  host(c).events.push({ type: 'playerHurt', player: p.id, from, amount: 5 });
}
/** From when it has unrolled, 1.6 s after it was let go, until they are all down. Whoever is pushed aside by the others takes it after them.
 * What carries him off comes 0.4 s after it is ordered. Ordered only when it hung, it came too late for whoever stepped over the edge in between. */
const hangs = (c: C) => past(c, 'banner') && since(c, 'fire/near') > 1.2 && !past(c, 'bell');
/** He has fallen past it, or come down a stair. What the others do next is no longer his way. */
const strayed = (c: C, p: PlayerState) => past(c, 'banner') && !past(c, 'bell') && !p.stunt && !level(p, SEVEN) && !level(p, FIVE) && p.stance !== 'air';
/** Whom the marker of all and the words go by: the first who is still on the way of the house. */
const leads = (c: C) => crew(c).find((p) => !strayed(c, p)) ?? crew(c)[0];
// Catch the cloth only at the lip and moving into the opening. A missed drop leaves the stairs.
function players(c: C) {
  const n = reached(c), t = (key: string) => since(c, 'fire/' + key);
  crew(c).forEach((p) => {
    const [u, v] = inWell(p.position), [x, z] = inWell(soon(p)), y = p.position[1];
    // The cloth runs under the toes at its top. A player who reached it
    // and stopped before it unfurled is already in contact when it opens.
    const touching = Math.abs(v - HOLE.north) < 0.4 && Math.abs(u - 0.8) < 0.98 && z >= v - 0.02;
    // The strip behind the edge sags for 0.9 s before it tears off. Whoever stands on it then, or steps on it, rode it down to four: he goes onto the cloth as well.
    if (past(c, 'banner') && t('near') > 0.7 && t('near') < 2 && u > HOLE.west && u < HOLE.east && z > HOLE.north && v < HOLE.north + 3 && y > SEVEN - 1.3 && y < SEVEN + 0.4)
      take(c, p, 'cloth', 0.4);
    if (hangs(c) && level(p, SEVEN)
      // From both ends of the lip as well: whoever the others pushed there fell past it, an arm's length from the cloth.
      && u > HOLE.west && u < HOLE.east && Math.abs(v - HOLE.north) < 1.45 && (touching || z > v + 0.2) && x > HOLE.west - 0.1 && x < HOLE.east + 0.1)
      take(c, p, 'cloth');
    if (past(c, 'sheet') && !past(c, 'pages') && held(c) && level(p, FIVE)
      && Math.abs(v - 3) < 1.3 && Math.abs(u - HOLE.west) < 1.5 && x > u + 0.2 && Math.abs(z - 3) < 1.4)
      take(c, p, 'jump');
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
/** It takes two to hold a sheet. Without them nobody is told to jump, and the stair is left. */
const held = (c: C) => holders(c).length > 1;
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
  if (g.s.army.vy[i] < 0 || g.s.army.thrown[i]) return;
  own(c, i);
  v.pose[i] = 3;
  const here: Vec3 = [v.x[i], v.y[i], v.z[i]];
  // Only exchange an indoor mark for a camp seat once both are out of sight.
  // The first tick sets up a skipped act before the first picture is shown.
  if (c.tick > 1 && Math.hypot(to[0] - here[0], to[1] - here[1], to[2] - here[2]) > 0.1 && (!hidden(g, ...here) || !hidden(g, ...to))) {
    v.anim[i] = anim.idle;
    return;
  }
  [v.x[i], v.z[i]] = [to[0], to[2]];
  const y = g.world.groundHeight(to[0], to[2], to[1] + 0.6);
  v.y[i] = Math.abs(y - to[1]) < 1 ? y : to[1];
  if (v.anim[i] !== a) { v.anim[i] = a; v.phase[i] = 0; }
  v.phase[i] = (v.phase[i] + 0.02) % 1;
  if (looks) turnTo(g, i, Math.atan2(to[0] - looks[0], to[2] - looks[2]), 0.16);
  return true;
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
    // Once the stair loses contact, let the army finish the fall before
    // resuming this walk. A guard pose used to cancel gravity every tick.
    const a = host(c).s.army;
    if (a.vy[i] < 0 || a.thrown[i]) return;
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
      // A crowded turn must not send the next step across the stairwell.
      const distance = n[key + '/metres'] ?? 0, path = [...route, meet];
      const [x, , z] = along(path, distance).at;
      if (Math.hypot(x - v.x[i], z - v.z[i]) < 0.42) n[key + '/metres'] = distance + 5.5 / 30;
      if (!paces(c, i, path, n[key + '/metres'] ?? 0, true)) return;
      n[key] = d - HEAD + offset;
    }
    // One step behind the other. When one falls, close up walking.
    const behind = n[key], close = Math.max(-0.04, Math.min(0.04, 1.05 * k - behind)), place = along(way, Math.max(0, d - behind - close));
    n[key] = behind + close;
    const running = on && smoke;
    stride(c, i, place.at, running);
    if (!smoke) { v.anim[i] = anim.cower; return; }
    if (!on && k === 0) turnTo(host(c), i, Math.atan2(place.at[0] - SHEET[0], place.at[2] - SHEET[2]), 0.15);
    v.anim[i] = !on && k === 0 ? anim.point : running ? anim.run : Math.abs(close) > 0.001 ? anim.walk : anim.cower;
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
  if (clear && ready && pair.length > 1 && mark(c, 'fire/spread')) c.act(cue('fire/spread'));
  if (since(c, 'fire/spread') >= 0 && pair.length < 2 && mark(c, 'fire/drops')) c.act(cue('fire/drops'));
  if (held(c) && sliding(c, 'jump') && mark(c, 'fire/caught')) c.act(words.caught);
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
  numbered(c, 'fire/seat', chain(c)).forEach(({ i, group, k }) => { const seated = stands(c, i, ground(SEATS[k % SEATS.length]), group === 'archivist' ? 'spot' : 'idle', group === 'archivist' ? [-400, 0, 30] : middle); if (seated && group !== 'archivist') g.s.army.view.pose[i] = 1; });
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
  if (him) {
    if (given >= OUT) c.retire(host(c).s.army.view.id[him.i]);
    else if (walks(c, him.i, 'fire/slot', INSIDE)) stands(c, him.i, INSIDE, 'operate', OUTSIDE);
  }
  if (him && given > (n['fire/slot'] ?? 0)) { n['fire/slot'] = given; c.act(cue('fire/slot/' + given)); }
  if (mark(c, 'fire/her')) { if (!her) c.act({ person: 'returns', kind: 'neighbour', at: OUTSIDE }); else c.act({ person: 'returns', to: OUTSIDE, pace: 'run' }); }
  if ((given >= OUT || !him) && mark(c, 'fire/bag')) c.act({ person: 'returns', to: GRASS, pace: 'walk' });
}

// ---- Four who read aloud, and one who has always known when one can go
const WATCH: Vec3 = [-409.2, 3.18, 61.6];
/** He holds up his hand on the stair, for the last time, and waves. None of them is on any floor that burns. */
function students(c: C) {
  const readers = [0, 1, 2, 3].map((k) => c.person('reader/' + k));
  if (mark(c, 'fire/readers') && c.id === 'fire') {
    if (!c.counters.readers) { c.counters.readers = 1; c.act({ signal: 'readers/free' }); }
  }
  // They can be in the reading room or upstairs with the players. Take the
  // nearest stairs from there, leaving a stride between the four starts.
  readers.forEach((h, k) => {
    if (!h || c.id !== 'fire' || since(c, 'fire/readers') < k * 0.5 || c.counters['fire/reader/' + k] !== undefined) return;
    mark(c, 'fire/reader/' + k);
    c.act({ person: h.id, to: LOBBY[k], pace: 'run' });
  });
  const boy = c.person('tally');
  if (boy && mark(c, 'fire/tally')) c.act({ person: 'tally', to: WATCH, pace: 'run' });
  // Each has a place in the lobby. They run in order when the door opens.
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
// The door below waits for the act after it: pushed during the fire it rang only when that one began.
const props = ['rope', 'silence', 'exit', 'breakIn', ...things.map((q) => q.id)];
function begins(c: C) {
  if (!mark(c, 'fire')) return;
  // Whoever was after them has something else to do now, and so has the boy with the horn.
  mark(c, 'boy');
  if (alarmed(c)) delete c.counters.alarm;
  c.act({ director: false });
  for (const id of props) if (c.prop(id)?.active) c.act({ setProp: id, active: false });
  // Whoever has never been on four has not met the four students. They are there all the same.
  readers(c);
  c.counters.down = 0;
}
/** Every tick of the act. */
export function fire(c: C) {
  begins(c);
  const o = host(c).s.objective;
  const first = leads(c);
  const waits = hangs(c) && crew(c).some((p) => !p.stunt && level(p, SEVEN));
  if (o?.id === 'fire') o.goal = waits && ['banner', 'slide'].includes(c.big) ? 'Grab the banner' : !first ? undefined
    // On the cloth and in the air the last word holds. For those two seconds everybody was told to leave the gallery.
    : first.stunt ? o.goal
    : strayed(c, first) ? 'Down the south stairs'
    : c.big === 'banner' || c.big === 'slide' || (hangs(c) && level(first, SEVEN)) ? 'Grab the banner'
    : ['smoke', 'rows'].includes(c.big) ? 'Follow the cane'
    : c.big === 'cane' || c.big === 'sheet' ? (held(c) ? 'Jump onto the sheet' : 'Down the south stairs') : undefined;
  if (past(c, 'line') && mark(c, 'fire/lit')) c.act({ piece: 'spark', do: 'start' });
  if (past(c, 'spark') && mark(c, 'fire/goes')) c.act({ piece: 'spark', do: 'then' });
  const { counters } = c;
  visits(c);
  for (const s of climbs.steps) if (past(c, s.id)) mark(c, 'fire/' + KEYS[s.id]);
  // Let a party still crossing the doorway clear the falling timbers. The
  // fire continues even if someone stays under the beam for the entire beat.
  if (c.big === 'beam' && since(c, 'fire/beam') >= 1 && counters['fire/beamClear'] === undefined) {
    const under = crew(c).some((p) => {
      const [u, v] = inWell(p.position);
      return level(p, SEVEN) && Math.abs(u + 19.7) < 3 && Math.abs(v + 11.2) < 4.5;
    });
    if (!under && mark(c, 'fire/beamClear')) c.act({ piece: 'beam', do: 'start' });
  }
  const army = host(c).s.army;
  for (const { i } of keep(c)) if (army.vy[i] >= 0 && !army.thrown[i]) own(c, i);
  if (past(c, 'line')) flight(c);
  scribes(c);
  blindLeads(c);
  carriers(c);
  camp(c);
  slotted(c);
  students(c);
  watched(c);
  if (c.big && c.big !== 'over') players(c);
  // Only what somebody is left to say.
  const scribe = ['copyists', 'novice/0', 'novice/1'].some((id) => alive(c, id).length), old = master(c).length > 0;
  if (scribe && past(c, 'line') && mark(c, 'said/fire')) c.act(words.fire);
  // Said on five, where his cane is. Whoever has missed the banner and still stands on seven is told to take the banner, and one thing at a time.
  if (old && past(c, 'smoke') && crew(c).some((p) => level(p, FIVE)) && mark(c, 'said/hand')) c.act(words.hand);
  if (old && held(c) && past(c, 'sheet') && mark(c, 'said/jump')) c.act(words.jump);
  if (scribe && past(c, 'line') && since(c, 'fire/line') > 3 && mark(c, 'said/books')) c.act(words.books);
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
  // Now somebody can push it, and it rings at once.
  if (c.id === 'door' && mark(c, 'door/back') && c.counters['door/open'] === undefined && c.counters.pushed === undefined)
    for (const id of ['exit', 'breakIn']) c.act({ setProp: id, active: true });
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
}

/** Where he has to go now. The others may be a floor further. */
export function wayFire(c: C, p = leads(c)): Vec3 {
  const piece = (id: string) => { const course = host(c).world.course!; return toWorld(course.pose(course.piece(id), host(c).s.time), [0, 0, 0]); };
  if (!c.big || c.big === 'nods') return STANDS.list[0];
  if (!past(c, 'beam')) return at(-15.6, -10.4, SEVEN);
  if (!past(c, 'spark')) return at(-14, -11.4, SEVEN);
  if (past(c, 'bell') || (p && strayed(c, p)) || (past(c, 'sheet') && !held(c))) return wayOut(c, p);
  // On the cloth he looks to where it ends, and not back up.
  if (past(c, 'banner') && !past(c, 'smoke') && p?.stunt?.kind === 'swept') return STANDS.five[0];
  // Nobody is sent over the edge before there is something to hold on to.
  if (!past(c, 'banner') || (!hangs(c) && p && level(p, SEVEN))) return STANDS.brink[0];
  if (!past(c, 'smoke') || (p && level(p, SEVEN))) return at(0.8, HOLE.north + 0.4, SEVEN); // On the cloth itself: before the lip one stopped half a step short of it, and stood there.
  if (!past(c, 'sheet')) return past(c, 'cane') && led(c) > HEAD + IN + ON - 1.5 ? STANDS.ledge[0] : piece('cane');
  return at(-1.7, 2.9, FIVE);
}
/** What lies or is missing afterwards, for whoever starts behind it. */
const FALLEN = ['far7', 'far6', 'far5', 'near7', 'near6', 'near5', ...ROWS.map((_, k) => 'row' + k), 'beam', 'shut', 'gap5'];
/** Behind the fire: away from the well, along floor 4 to the corner stair in the south, which leads to the side door. Whoever has already come further down is not sent back up. */
export function wayOut(c: C, p = crew(c)[0]): Vec3 {
  const key = !p || p === crew(c)[0] ? 'down' : 'down/' + p.id;
  // The sheet lands on four. Do not send anyone back to six because they skipped a stair landing.
  if (p) {
    const next = DOWN.findIndex(([, height]) => height <= p.position[1] + 0.45);
    if (next >= 0) c.counters[key] = Math.max(c.counters[key] ?? 0, next);
  }
  return wayDown(c, p, key);
}
/** His own marker, as soon as he is somewhere else than the one the others go by. */
function wayOwn(c: C, p: PlayerState): Vec3 | undefined {
  const lead = leads(c);
  if (!lead || p === lead || !(p.health > 0) || !past(c, 'banner')) return;
  const [x, y, z] = wayFire(c, p), to = wayFire(c, lead);
  return Math.hypot(x - to[0], y - to[1], z - to[2]) > 0.5 ? [x, y, z] : undefined;
}
/** `house` puts everybody in his place. It runs once here, for a game that begins in this act or behind it. */
export const peopled = (house: Beat): Beat => ({ id: 'peopled', when: (c) => { if (since(c, 'fire') < 0) house.when(c); return false; }, actions: [] });
export const act = (house: Beat) => ({
  id: 'fire',
  resumeAt: STANDS.list[0],
  goal: 'Leave the gallery',
  region: ['high', 'low', 'quad', 'terrace'],
  enter: 'done',
  quiet: true,
  beacon: (c: C) => wayFire(c),
  mark: wayOwn,
  arrive: [{ setProp: 'list', active: false }],
  beats: [peopled(house), { id: 'fire', when: (c: C) => { fire(c); return false; }, actions: [] }],
  big: climbs,
  settle: [cue('fire/line'), cue('fire/far'), cue('fire/bell'), ...FALLEN.map((piece): Action => ({ piece, do: 'start' }))],
  done: (c: C) => c.id === 'fire' && c.big === 'over',
}) satisfies Act;
