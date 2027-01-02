import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since, user } from '../06-home-court/host.ts';
import { flat, heal, nearest, on, pressed, up, violence } from '../06-home-court/small.ts';
import { anim } from '../../../src/sim/state.ts';
import { fit } from '../../../src/shared/stride.ts';
import { bang, cast, doing, engage, hurt, leave, one, rise, seats, seen, towards, type Step } from '../10-epiphany/cast.ts';
import { slots } from './night.ts';

// Life in the last mission: ten small things that go on whether anybody looks or not. NOTES.md says what they are about. Nobody here
// begins a fight, nothing here is needed, and nothing waits for a player. Rounds are counted from the tick alone, and everything that
// happened is a signal, `life/<id>/<what>`, so the simulation, the picture and whoever joins late agree without a word being sent.
type C = MissionContext;
export const IDS = ['shirts', 'laces', 'english', 'relief', 'lesson', 'chess', 'receipts', 'birds', 'dog', 'phones'] as const;
export type Id = (typeof IDS)[number];

// ---- Where. All of it is measured on the real ground, and all of it can be left again.
/** The camp behind the wall. */
export const BOARD: Vec3 = [-353.4, -3.7, 39.6], EMBERS: Vec3 = [-349.5, -3.7, 45], LINE: Vec3 = [-355.6, -3.7, 37.2];
export const BENCH: Vec3 = [-360.4, -3.7, 30], CORNER: Vec3 = [-350.4, -3.7, 29];
/** Derrick, below: English for newcomers. Derrick, above: the town in relief. */
export const DESK: Vec3 = [-323, -7.24, 1.4], CHAIR: Vec3 = [-323, -7.24, 0.1], DOORWAY: Vec3 = [-324, -7.24, -0.4];
export const TABLE: Vec3 = [-308.3, -3.01, -21.9], SIDES: Vec3[] = [[-313.5, -3.59, -21.4], [-313.2, -3.59, -17.9], [-303.2, -3.59, -17.9], [-302.6, -3.59, -21.4]], HINT: Vec3 = [-312.6, -3.59, -18.6];
/** The last trench before the hill, behind Comal, where nobody has to pass. */
export const SLATE: Vec3 = [-147.6, -8.95, -29], TEACHER: Vec3 = [-148.5, -9, -27.9], PUPILS: Vec3[] = [[-151.2, -9.1, -30.2], [-151.2, -9.1, -28.6], [-152.7, -9.05, -30.2], [-152.7, -9.05, -28.6]];
export const FREE: Vec3[] = [[-151.2, -9.05, -27], [-152.7, -9.05, -27]];
/** Between the lines, south of Evans, and the other one's post. */
export const GAME: Vec3 = [-246, -9.55, 87.1], POST: Vec3 = [-226.6, -10.75, 92], STOOL: Vec3 = [-244.9, -9.62, 87.4];
/** The corner of the board where he makes his move. What he sits on is solid, nobody stands in it. */
export const AT_BOARD: Vec3 = [-245.6, -9.6, 88.05];
/** Old Main: the end of the hall, a look-out over the roof, the upper corridor. */
export const COUNTER: Vec3 = [-20.4, 0.02, -7.5], CLERK: Vec3 = [-20.2, 0.02, -6.7], SWORDS: Vec3 = [-18.7, 0.02, -7.6];
export const LOOKOUT: Vec3 = [-22.9, 18.1, 2.4], BREAD: Vec3 = [-22.6, 18.1, 3.1], HATCH: Vec3 = [-23.5, 18.1, 1.1];
export const BESIDE: Vec3[] = [[-17.4, 4.97, -8.7], [-12.4, 4.97, -9.4], [-7, 4.97, -10]], LEADS: Vec3[] = [[-19.8, 4.97, -8.4], [-21, 4.97, -6], [-21, 4.97, -1.4], [-24.6, 4.97, -0.9]];
export const FOUND: Vec3 = [-19.4, 4.97, -6.3];

/** Seconds of one round. */
export const ROUND: Record<Id, number> = { shirts: 36, laces: 32, english: 34, relief: 44, lesson: 40, chess: 60, receipts: 36, birds: 30, dog: 40, phones: 20 };
/** Second of the present round, and how many there have been. `tick / 30` on both sides. */
export const turn = (id: Id, seconds: number): [t: number, n: number] => { const s = seconds + IDS.indexOf(id) * 7; return [s % ROUND[id], Math.floor(s / ROUND[id])]; };
const TABLE_ACTS: Record<Id, readonly string[]> = {
  shirts: ['wall', 'quad'], laces: ['wall', 'quad'], english: ['wall', 'quad'], relief: ['wall', 'quad'], lesson: ['wall', 'quad'],
  chess: ['wall', 'quad'], receipts: ['king'], birds: ['king'], dog: ['king'], phones: ['class'],
};
export const goesOn = (id: Id, act: string | undefined) => TABLE_ACTS[id].includes(act ?? '');

const group = (id: Id) => 'life/' + id;
const men: [Id, Parameters<typeof one>[1], Vec3, Vec3][] = [
  ['english', 'levy', CHAIR, DESK], ['relief', 'engineer', SIDES[2], TABLE],
  ['lesson', 'levy', TEACHER, PUPILS[1]], ['lesson', 'levy', PUPILS[0], SLATE], ['lesson', 'spearman', PUPILS[1], SLATE], ['lesson', 'penitent', PUPILS[2], SLATE], ['lesson', 'levy', PUPILS[3], SLATE],
  ['chess', 'crossbowman', POST, GAME], ['receipts', 'levy', CLERK, COUNTER], ['birds', 'penitent', LOOKOUT, BREAD], ['dog', 'dog', BESIDE[0], BESIDE[1]],
];
/** The number of the house is that of this build. The test says so when it changes. Those of its panels are kept, see quad-derrick/places.test.ts. */
export const DOORS = { collapse: 82, panels: [126, 903] };
export const lifeSetup: Action[] = [
  ...men.map(([id, unit, at, to]) => one(group(id), unit, at, Math.atan2(at[0] - to[0], at[2] - to[2]))),
  // Derrick is a school this evening: its south door and its east door stand open.
  DOORS,
  ...IDS.filter((id) => !goesOn(id, 'wall')).map((id): Action => ({ setProp: group(id), active: false })),
];
const tools: Record<Id, [at: Vec3, radius: number, work?: number]> = {
  shirts: [BOARD, 1.9, 0.6], laces: [BENCH, 2, 0.6], english: [DESK, 1.7, 0.4], relief: [HINT, 2, 0.6], lesson: [FREE[0], 1.8, 0.4], chess: [GAME, 1.9, 0.5],
  receipts: [COUNTER, 1.7, 0.6], birds: [BREAD, 1.8, 0.4], dog: [BESIDE[0], 2, 0.5], phones: [FOUND, 1.6, 0.3],
};
const SAYS: Record<Id, string> = { shirts: 'Hold the sleeves', laces: 'Tie his laces', english: 'Sit down', relief: 'Ask him', lesson: 'Sit down', chess: 'Move a piece', receipts: 'Get a receipt', birds: 'Take the bread', dog: 'Stroke the dog', phones: 'Give a phone back' };
const prop = (id: string, says: string, [x, y, z]: Vec3, radius: number, work?: number) => ({ id, says, at: [x, y + 0.8, z] as Vec3, via: 'use' as const, radius, work, repeat: true, actions: [] as Action[] });
/** At the height of a hand: what lies flat on the ground is behind the ground for the engine. */
export const lifeProps = [...IDS.map((id) => prop(group(id), SAYS[id], tools[id][0], tools[id][1], tools[id][2])), prop('life/lesson/2', SAYS.lesson, FREE[1], 1.2, 0.4)];

// ---- What all of them share
const key = (id: Id, what: string) => `life/${id}/${what}`;
/** It happened now. Said again, it happened again. */
const cue = (c: C, id: Id, what: string) => { c.counters[key(id, what)] = c.tick; c.act({ signal: key(id, what) }); };
const ago = (c: C, id: Id, what: string) => since(c, key(id, what));
const had = (c: C, id: Id, what: string) => c.counters[key(id, what)] !== undefined;
/** Once, and true only then. */
const first = (c: C, id: Id, what: string) => { if (had(c, id, what)) return false; cue(c, id, what); return true; };
const within = (c: C, id: Id, what: string, seconds: number) => { const t = ago(c, id, what); return t >= 0 && t < seconds; };
/** Behind the wall everybody shoots, over their heads. Only what goes off in their ears counts once the night has begun. */
const loud = (c: C, at: Vec3) => violence(c, at, c.counters.lamps === undefined ? 14 : 4.5);
/** The men of one situation belong to this file until they are up. */
const mine = (c: C, id: Id) => {
  if (mark(c, key(id, c.id + '/on'))) engage(c, group(id));
  // A noise far off would send them back to where they stood when they heard it, against their own steps. What matters to them reaches them through `broken`.
  const { s } = host(c), own = s.lures.length ? cast(c, group(id)) : [];
  if (own.length && s.lures.some((l) => own.includes(l.slot))) s.lures = s.lures.filter((l) => !own.includes(l.slot));
};
/** The k-th man of a group does what his list says for this second. Whoever has arrived lets himself be pushed a little, and does not run on the spot. */
function play(c: C, who: string, k: number, steps: readonly Step[], t: number, pace?: number) {
  const i = slots(c, who)[k], a = host(c).s.army, v = a.view;
  if (i === undefined || a.hp[i] <= 0 || !v.pose[i] || a.stun[i] || a.vy[i]) return;
  let now = steps[0], at = steps[0][2];
  for (const s of steps) { if (s[0] > t) break; now = s; at = s[2] ?? at; }
  if (!at || arrived(c, i, at) || towards(c, i, at, pace, seats(steps, at))) doing(c, i, now[1], now[3]);
}
const arrived = (c: C, i: number, at: Vec3) => { const v = host(c).s.army.view; return v.anim[i] !== anim.walk && v.anim[i] !== anim.run && flat([v.x[i], 0, v.z[i]], at) < 0.45; };
/** They heard it, or felt it. */
const broken = (c: C, id: Id, at: Vec3, metres: number) => bang(c, at, metres) || hurt(c, group(id));

// ---- 1 The shirts. She had the towels of eleven rooms. Classes begin at eight, and nobody goes in what they wore at the wall.
function shirts(c: C) {
  if (loud(c, BOARD) && !within(c, 'shirts', 'spoiled', 9)) cue(c, 'shirts', 'spoiled');
  if (pressed(c, group('shirts')) && first(c, 'shirts', 'used')) c.act({ give: 'heal', by: group('shirts'), at: [BOARD[0] - 1.4, BOARD[1] + 0.1, BOARD[2] - 0.8] });
  on(c, group('shirts'), !had(c, 'shirts', 'used') && !within(c, 'shirts', 'spoiled', 9));
}

// ---- 2 The laces. He was a jailer, and a prisoner taught him. Now it is his turn.
function laces(c: C) {
  const [t] = turn('laces', c.tick / 30), busy = within(c, 'laces', 'spoiled', 14);
  if (!busy && loud(c, BENCH)) cue(c, 'laces', 'spoiled');
  if (pressed(c, group('laces')) && first(c, 'laces', 'used')) c.act({ reward: 'bottle', at: [BENCH[0] + 0.9, BENCH[1] + 0.1, BENCH[2] + 0.9] });
  if (!busy && !had(c, 'laces', 'used') && t > 22 && t < 22.05 && up(c).some((p) => flat(p.position, BENCH) < 11) && first(c, 'laces', 'said')) c.act({ speaker: 'neighbour', line: 'Under, then pull. No. Your other left.' });
  on(c, group('laces'), !busy && !had(c, 'laces', 'used'));
}

// ---- 3 English for newcomers. He has been in this room since the first night, and learns what one says when one is found.
const LEARNS: Step[] = [[0, 'sit', CHAIR, DESK], [9, 'talk', CHAIR, DESK], [15, 'stand', DOORWAY, [-326, -7, -4]], [18, 'salute', DOORWAY, [-326, -7, -4]], [21, 'talk', DOORWAY, [-326, -7, -4]], [26, 'sit', CHAIR, DESK]];
function english(c: C) {
  const id = 'english', who = group(id);
  mine(c, id);
  if (!had(c, id, 'used') && !had(c, id, 'spoiled')) {
    if (broken(c, id, CHAIR, 13)) { cue(c, id, 'spoiled'); rise(c, who); }
    // Whoever sits down opposite is the first who has.
    else if (pressed(c, who)) { cue(c, id, 'used'); c.act({ give: 'ammo', by: who, at: [DESK[0], DESK[1] + 0.1, DESK[2] + 0.9] }); }
    else {
      const p = seen(c, [CHAIR[0], CHAIR[1] + 1.2, CHAIR[2]], 7);
      if (p && !had(c, id, 'met')) cue(c, id, 'met');
      if (p) play(c, who, 0, [[0, 'stand', DOORWAY, p.position], [3, ago(c, id, 'met') % 9 < 3 ? 'salute' : 'talk', DOORWAY, p.position]], ago(c, id, 'met'));
      else play(c, who, 0, LEARNS, turn(id, c.tick / 30)[0]);
    }
  } else if (had(c, id, 'used')) {
    if (ago(c, id, 'used') < 9) play(c, who, 0, [[0, 'sit', CHAIR, DESK], [3, 'talk', CHAIR, DESK], [7, 'stand', CHAIR, DOORWAY]], ago(c, id, 'used'));
    // He leaves his helmet, and goes to see whether it works.
    else if (!broken(c, id, CHAIR, 13)) leave(c, who, [DOORWAY, [-325.6, -7.24, -3], [-322, -7.24, -3.2]], 1.4);
    else rise(c, who);
  }
  on(c, who, !had(c, id, 'used') && !had(c, id, 'spoiled'));
}

/** Round the table to the side where their own wall lies, and not over it. */
const round = (c: C, who: string) => { const v = host(c).s.army.view, i = cast(c, who)[0]; return i !== undefined && v.x[i] > -312.4 && v.z[i] < -18.1 ? SIDES[2] : SIDES[1]; };
// ---- 4 The town in relief. He built the dam, and it went the way he had said. Now he counts what is left, and knows where their own wall is weak.
function relief(c: C) {
  const id = 'relief', who = group(id), [t] = turn(id, c.tick / 30), k = Math.min(5, Math.floor(t / 7.4)), at = SIDES[k < 4 ? k : 6 - k];
  mine(c, id);
  if (!had(c, id, 'used') && !had(c, id, 'spoiled')) {
    if (broken(c, id, TABLE, 15)) { cue(c, id, 'spoiled'); rise(c, who); }
    else if (pressed(c, who)) { cue(c, id, 'used'); c.act({ reward: 'dynamite', at: [HINT[0] - 0.5, HINT[1] + 0.1, HINT[2] + 0.9] }); }
    else play(c, who, 0, [[0, t % 7.4 < 5 ? 'work' : 'stand', at, TABLE]], t);
  } else if (had(c, id, 'used')) {
    if (ago(c, id, 'used') < 10) play(c, who, 0, [[0, 'point', round(c, who), TABLE], [6, 'stand', round(c, who), TABLE]], ago(c, id, 'used'), 2.2);
    else if (!broken(c, id, TABLE, 15)) leave(c, who, [[-318, -3.59, -19.2], [-318.4, -3.59, -26]], 1.5);
    else rise(c, who);
  }
  on(c, who, !had(c, id, 'used') && !had(c, id, 'spoiled'));
}

// ---- 5 The chairs in the last trench. The clerk could not read. Somebody taught him, and he has not stopped since.
function lesson(c: C) {
  const id = 'lesson', who = group(id), [t, n] = turn(id, c.tick / 30), up4 = n % 4;
  mine(c, id);
  const over = had(c, id, 'spoiled'), sat = ago(c, id, 'used'), done = sat > 18;
  if (!over && !done) {
    if (broken(c, id, PUPILS[1], 16)) {
      cue(c, id, 'spoiled');
      // Four put up their hands no longer. The fifth has nothing but a piece of chalk.
      slots(c, who).forEach((i, k) => { if (host(c).s.army.hp[i] > 0) { if (k) rise(c, who, i); else pose(host(c), i, 'flee'); } });
      c.act({ setProp: 'life/lesson/2', active: false });
      return on(c, who, false);
    }
    for (const [k, name] of [who, 'life/lesson/2'].entries()) if (pressed(c, name)) {
      if (!had(c, id, 'used')) cue(c, id, 'used');
      if (first(c, id, 'sat' + k)) { on(c, name, false); if (had(c, id, 'sat0') && had(c, id, 'sat1')) heal(c, FREE[0], 5, 40); }
    }
    const guest = nearest(c, TEACHER), here = !!guest && flat(guest.position, TEACHER) < 12 && !!seen(c, [TEACHER[0], TEACHER[1] + 1.4, TEACHER[2]], 12);
    if (here) first(c, id, 'met');
    // He points at the chairs that are free. That is all.
    if (within(c, id, 'met', 4) && guest) play(c, who, 0, [[0, 'point', TEACHER, FREE[0]]], 0);
    else play(c, who, 0, [[0, 'work', [SLATE[0] - 0.5, SLATE[1], SLATE[2] + 0.2], SLATE], [13, 'point', TEACHER, SLATE], [20, 'stand', TEACHER, SLATE], [33, 'cheer', TEACHER, PUPILS[up4]], [36, 'stand', TEACHER, PUPILS[1]]], t);
    for (let k = 0; k < 4; k++) play(c, who, k + 1, k === up4 ? [[0, 'sit', PUPILS[k], SLATE], [13, 'talk', PUPILS[k], SLATE], [20, 'work', [SLATE[0] - 0.6, SLATE[1], SLATE[2] - 0.5], SLATE], [33, 'sit', PUPILS[k], SLATE]] : [[0, 'sit', PUPILS[k], SLATE], [13, 'talk', PUPILS[k], SLATE], [20, 'sit', PUPILS[k], SLATE]], t);
  } else if (!over) {
    // The lesson is over. What they brought stays under the chairs.
    if (first(c, id, 'ends')) { c.act({ reward: 'ammo', at: [PUPILS[1][0] + 0.8, PUPILS[1][1] + 0.1, PUPILS[1][2]] }); }
    // Whoever is out of sight has gone, and that is no harm done to him.
    const { hp, max } = host(c).s.army;
    if (bang(c, PUPILS[1], 16) || slots(c, who).some((i) => hp[i] > 0 && hp[i] < max[i])) rise(c, who);
    else if (sat > 20) leave(c, who, [[-154.5, -9, -31], [-163, -10.2, -39], [-186, -13, -36]], 2.5);
  }
  on(c, who, !over && !done && !had(c, id, 'sat0'));
  on(c, 'life/lesson/2', !over && !done && !had(c, id, 'sat1'));
}

// ---- 6 The game. Night after night, one move each. Since yesterday nobody has come from the other side.
/** What he does for as long as nobody moves for the missing one. */
const WAITS: Step[] = [[0, 'stand', POST, GAME], [18, 'stand', AT_BOARD, GAME], [44, 'stand', POST, GAME]];
export const MOVES = 3;
function chess(c: C) {
  const id = 'chess', who = group(id), k = c.counters;
  mine(c, id);
  const over = had(c, id, 'spoiled'), moves = k['life/chess/n'] ?? 0, open = (k['life/chess/open'] ?? 0) > 0, i = cast(c, who)[0];
  if (!over && !had(c, id, 'mate')) {
    if (broken(c, id, GAME, 15) || broken(c, id, POST, 10)) { cue(c, id, 'spoiled'); rise(c, who); }
    else if (pressed(c, who) && !open && moves < MOVES) { k['life/chess/n'] = moves + 1; k['life/chess/open'] = 1; cue(c, id, 'used'); cue(c, id, 'move/' + moves); }
    else if (open && i !== undefined) {
      // He has seen it from over there.
      if (!arrived(c, i, AT_BOARD) && !towards(c, i, AT_BOARD, 3.4)) delete k['life/chess/there'];
      else {
        k['life/chess/there'] ??= c.tick;
        const t = since(c, 'life/chess/there');
        doing(c, i, t < 2.5 ? 'stand' : 'work', GAME);
        if (t > 4) { delete k['life/chess/there']; k['life/chess/open'] = 0; cue(c, id, moves >= MOVES ? 'mate' : 'answer/' + (moves - 1)); if (moves >= MOVES) c.act({ reward: 'heal', at: [GAME[0], GAME[1] + 0.1, GAME[2] - 1] }); }
      }
    } else if (moves && i !== undefined) play(c, who, 0, [[0, 'sit', STOOL, GAME]], 0);
    else play(c, who, 0, WAITS, turn(id, c.tick / 30)[0]);
  } else if (!over) {
    // He lays his king down, and has no reason left to be here.
    if (broken(c, id, GAME, 15)) rise(c, who);
    else if (ago(c, id, 'mate') < 4) play(c, who, 0, [[0, 'salute', AT_BOARD, GAME]], 0);
    else leave(c, who, [[-230, -10.7, 95.6], [-214, -11.4, 97]], 1.6);
  }
  on(c, who, !over && !open && !had(c, id, 'mate') && moves < MOVES && i !== undefined);
}

// ---- 7 Receipts. On the bridge he wrote one for every toll. Now everybody who hands in a sword gets one, so that he can have it back.
function receipts(c: C) {
  const id = 'receipts', who = group(id), busy = within(c, id, 'spoiled', 14);
  mine(c, id);
  first(c, id, 'opens');
  if (!cast(c, who).length) { if (hurt(c, who)) first(c, id, 'ends'); return on(c, who, false); }
  if (!busy && bang(c, COUNTER, 15)) cue(c, id, 'spoiled');
  if (pressed(c, who) && first(c, id, 'used')) c.act({ give: 'heal', by: who, at: [COUNTER[0] + 0.1, COUNTER[1] + 0.1, COUNTER[2] - 0.9] });
  const t = turn(id, c.tick / 30)[0] % 12;
  // A page takes him nine seconds now. It took him twenty two.
  play(c, who, 0, busy ? [[0, 'duck', CLERK, COUNTER]] : within(c, id, 'used', 7) ? [[0, 'work', CLERK, COUNTER]] : [[0, 'work', CLERK, COUNTER], [9, 'point', CLERK, SWORDS]], t);
  on(c, who, !busy && !had(c, id, 'used'));
}

// ---- 8 Five birds. They followed him along the lake for a crust. The way home is open, and they do not let him go.
function birds(c: C) {
  const id = 'birds', who = group(id);
  mine(c, id);
  const free = had(c, id, 'used') || had(c, id, 'spoiled'), t = turn(id, c.tick / 30)[0];
  if (!free) {
    if (broken(c, id, LOOKOUT, 24)) cue(c, id, 'spoiled');
    else if (pressed(c, who)) { const p = user(c, who) ?? nearest(c, BREAD); cue(c, id, 'used'); if (p) c.act({ signal: key(id, 'with/' + p.id) }); }
    else play(c, who, 0, [[0, 'kneel', LOOKOUT, BREAD], [8, 'stand', LOOKOUT, HATCH], [11, 'cheer', LOOKOUT, [-22, 18, 8]], [14, 'stand', HATCH, [-10, 23, -10]], [21, 'stand', LOOKOUT, BREAD], [25, 'kneel', LOOKOUT, BREAD]], t);
  } else if (Math.max(ago(c, id, 'used'), ago(c, id, 'spoiled')) < 7) play(c, who, 0, [[0, had(c, id, 'used') ? 'pray' : 'stand', LOOKOUT, BREAD]], 0);
  else if (cast(c, who).length) {
    const [i] = cast(c, who);
    if (towards(c, i, HATCH, 1.1)) c.retire(host(c).s.army.view.id[i], true);
  }
  // Alone, with whoever has the bread, they can still be frightened away.
  if (had(c, id, 'used') && !had(c, id, 'spoiled') && host(c).events.some((e) => e.type === 'shot' || e.type === 'explosion')) cue(c, id, 'spoiled');
  on(c, who, !free);
}

// ---- 9 The dog. They tied him up, and he came back. He does not ask whose wounded these are.
/** Where he lies at this second of his round. */
export const beside = (t: number) => (t < 12 ? 0 : t < 22 ? 1 : t < 32 ? 2 : 1);
const UNDER: Vec3 = [-20.6, 4.97, -5.4];
function dog(c: C) {
  const id = 'dog', who = group(id), g = host(c), a = g.s.army;
  mine(c, id);
  const [i] = cast(c, who), busy = within(c, id, 'spoiled', 14);
  if (i === undefined) return on(c, who, false);
  if (bang(c, [a.view.x[i], 0, a.view.z[i]], 16) || a.hp[i] < a.max[i]) { if (!busy) cue(c, id, 'spoiled'); a.hp[i] = a.max[i]; }
  if (pressed(c, who)) first(c, id, 'used');
  const run = (to: Vec3, pace: number) => { if (arrived(c, i, to) || towards(c, i, to, pace)) { doing(c, i, 'sit'); return true; } return false; };
  if (busy) run(UNDER, 5);
  else if (had(c, id, 'used')) {
    // He knows the way everybody goes who does not come back down, and waits at the foot of it.
    const leg = c.counters['life/dog/leg'] ?? 0;
    if (run(LEADS[Math.min(leg, LEADS.length - 1)], 4.2)) { if (leg < LEADS.length) c.counters['life/dog/leg'] = leg + 1; else first(c, id, 'waits'); }
  } else {
    const at = BESIDE[beside(turn(id, c.tick / 30)[0])], p = c.prop(who);
    run(at, 2.6);
    if (p && flat(p.position, at) > 0.5) c.act({ moveProp: who, at: [at[0], at[1] + 0.8, at[2]] });
  }
  on(c, who, !busy && !had(c, id, 'used'));
}

// ---- 10 Phones. The toll took them, and men knelt when they rang. One table in the corridor, and each finds somebody.
export const PHONES = 8;
/** How many are gone, and since when the last. */
function phones(c: C) {
  const id = 'phones', k = c.counters, n = k['life/phones/n'] ?? 0, t = turn(id, c.tick / 30)[0], busy = within(c, id, 'spoiled', 9);
  // The corridor is empty while the film before it runs.
  if (k.empty === undefined) return on(c, group(id), false);
  first(c, id, 'opens');
  const give = () => { k['life/phones/n'] = n + 1; cue(c, id, 'given'); c.act({ signal: key(id, 'given/' + n) }); };
  if (!busy && up(c).some((p) => flat(p.position, FOUND) < 1.25 && Math.hypot(p.velocity[0], p.velocity[2]) > fit(2.6))) cue(c, id, 'spoiled');
  else if (pressed(c, group(id)) && n < PHONES) { first(c, id, 'used'); give(); }
  else if (!busy && n < PHONES - 2 && t >= 12 && t < 12 + 1 / 30 && !within(c, id, 'given', 5)) give();
  on(c, group(id), !busy && n < PHONES && !within(c, id, 'given', 4));
}

const parts: Record<Id, (c: C) => void> = { shirts, laces, english, relief, lesson, chess, receipts, birds, dog, phones };
/** Their stockade is down. Whoever is still about on the Quad goes home, and whoever took up arms runs. Nobody follows anybody up the hill. */
function home(c: C, id: Id) {
  if (c.tick % 10 || !goesOn(id, 'quad')) return;
  const g = host(c), { hp, view: v } = g.s.army;
  for (const i of slots(c, group(id))) {
    if (hp[i] <= 0) continue;
    if (up(c).every((p) => flat(p.position, [v.x[i], 0, v.z[i]]) > 45)) c.retire(v.id[i]);
    else if (!v.pose[i]) pose(g, i, 'flee');
  }
}
/** One call in every act. What does not go on in this one can not be used either. */
export function life(c: C) {
  for (const id of IDS) {
    if (goesOn(id, c.id) && !c.big) parts[id](c);
    else {
      on(c, group(id), false);
      if (id === 'lesson') on(c, 'life/lesson/2', false);
      // Between the wall and the Quad they stay: they are needed again there, and their boards and chairs were offered without them.
      if (c.id !== 'wall' && c.id !== 'breach') home(c, id);
    }
  }
}
