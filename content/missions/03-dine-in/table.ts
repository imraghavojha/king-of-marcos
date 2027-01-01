import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { Button as B, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { depthOf, eaters, HEAD, indoors, room } from './places.ts';
import { lines, questions, type Ask } from './lines.ts';
import { talks } from './voice.ts';

// Supper. He asks, and the answer is what somebody does: a nod, a shake of the head, where the eyes go, where the hands
// are, whether the bowl gets empty, whether anybody is still on the bench. Eight men eat around it. Every spoon that is
// down is one step nearer the end, and one more man who will fight. All memory is in the saved counters.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
export const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const alive = (c: C) => c.players.filter((p) => p.health > 0);
// A seat is only for this tick's cues. Saved answers and portions belong to the
// guest, including when a replacement uses the same network id.
const guest = (c: C, i: number) => {
  const id = c.players[i].id, version = host(c).slotVersion(id);
  return version ? `${id}/${version}` : String(id);
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** He reads aloud at this pace, and people need a moment more. */
const spoken = (a: Action) => ('line' in a ? 0.9 + a.line.length * 0.05 : 0);

// ---- A head that moves
const YES = 1, NO = 2;
/** How far a head has to swing, down and up, or left and right, and in how many seconds. */
const NOD = 0.12, SHAKE = 0.17, BRISK = 0.85;
/** A nod is down and up again. A shake goes there, back, and there. Looking at the bowl or at a friend is neither. */
export function gestures(c: C) {
  const { counters: n } = c;
  c.players.forEach((p, seat) => {
    const i = guest(c, seat);
    // Walking, the point somebody looks at jumps about. That is not an answer.
    if (Math.hypot(p.velocity[0], p.velocity[2]) > 0.8) { for (const axis of ['p', 'y']) { delete n[`head/${axis}${i}/edge`]; n[`head/${axis}${i}/dir`] = n[`head/${axis}${i}/n`] = 0; } return; }
    for (const [axis, value, size, swings, means] of [['p', p.pitch, NOD, 2, YES], ['y', p.yaw, SHAKE, 3, NO]] as const) {
      const key = `head/${axis}${i}/`, last = n[key + 'edge'] ?? value, dir = n[key + 'dir'] ?? 0, off = wrap(value - last);
      if (n[key + 'edge'] === undefined) n[key + 'edge'] = value;
      if (dir && Math.sign(off) === dir) n[key + 'edge'] = value;
      else if (Math.abs(off) > size) {
        // The head has turned round. The old swing counts if it was a quick one.
        const quick = c.tick - (n[key + 'at'] ?? -999) < BRISK * 30;
        n[key + 'n'] = quick ? (n[key + 'n'] ?? 0) + 1 : 1;
        n[key + 'at'] = c.tick;
        n[key + 'dir'] = Math.sign(off);
        n[key + 'edge'] = value;
        if (n[key + 'n'] >= swings) { n[key + 'n'] = 0; n[`head/${i}`] = means; n[`head/${i}/at`] = c.tick; }
      }
    }
  });
}
/** What this player's head has said since then. */
export function said(c: C, i: number, after: number) {
  const key = 'head/' + guest(c, i);
  return (c.counters[key + '/at'] ?? -1) >= after ? c.counters[key] : 0;
}

// ---- Who sits, and what he sees
/** On a bench, between it and the table. */
export const sits = (p: PlayerState) => p.stunt?.kind === 'squeeze';
const atTable = (p: PlayerState) => sits(p) || flat(p.position, room(-1.55, -5)) < 4.2;
const eyes = (p: PlayerState) => { const [x, , z] = HEAD, at = p.position, d = Math.hypot(x - at[0], z - at[2]); return d < 0.8 || Math.abs(wrap(Math.atan2(at[0] - x, at[2] - z) - p.yaw)) < 0.5; };
/** While he writes he does not see anything at all. Everybody can see that he writes. */
export const writes = (c: C) => (c.counters['tb/writes'] ?? 0) > c.tick;

/** Somebody has said that the missing one is washing hands, and he has believed it so far. */
export const covered = (c: C) => (c.counters['tb/covered'] ?? 0) > c.tick;

// ---- The spoons
export const spoons = (c: C) => c.counters.spoons ?? 0;
function uneasy(c: C, by: number) {
  // Somebody has turned a bowl over for one who is not coming back. He has been told.
  c.counters.unease = Math.max((c.counters['bowls/turned'] === undefined ? 0 : -1) - (c.counters.credit ?? 0), Math.min(eaters.length + 0.5, (c.counters.unease ?? 0) + by));
}
/** Something that speaks for them: from here on he is one spoon more patient. */
export function credit(c: C) { c.counters.credit = (c.counters.credit ?? 0) + 1; uneasy(c, -1); }
function room8(c: C) {
  const want = Math.min(eaters.length, Math.max(0, Math.floor(c.counters.unease ?? 0))), n = spoons(c);
  if (want === n || c.tick - (c.counters['spoon/at'] ?? -99) < 12) return;
  // One at a time, so that each of them can be heard.
  c.counters.spoons = n + Math.sign(want - n);
  c.counters['spoon/at'] = c.tick;
  if (want > n) { c.act({ group: 'eater' + n, pose: 'guard' }); c.act(cue('spoon/down')); }
  else { c.act({ group: 'eater' + (n - 1), pose: 'eat' }); c.act(cue('spoon/up')); }
  c.act(cue('spoons/' + c.counters.spoons));
}

// ---- What he asks, whom, and in which round
/** Rounds of questions: before the knocking, the boy, after the knocking, and the price. Alone he asks one person everything. */
export function plan(n: number, knows: { van?: number; wall?: number } = {}): [Ask, number][][] {
  // Whoever carried a bowl was told something. He asks the one who carried it about his man, and somebody else about her van.
  return [
    [['loaded', 0], n > 1 ? ['all', 1] : ['road', 0], ...(n > 2 ? [['road', 2] as [Ask, number]] : []), ...(n > 3 ? [['order', 3] as [Ask, number]] : []), ...(knows.wall === undefined ? [] : [['eaten', knows.wall] as [Ask, number]])],
    [['boy', -1]],
    [knows.van === undefined ? ['heard', n - 1] : ['van', (knows.van + 1) % n], ...(n > 1 ? [] : [['all', 0] as [Ask, number]]), ['others', 0], ...(n > 3 ? [['lead', 0] as [Ask, number]] : [])],
    [['terms', -1]],
  ];
}
export const ruined = (c: C) => c.counters['tb/end'] !== undefined;
export const roundDone = (c: C, r: number) => (c.counters['tb/round'] ?? 0) > r;
/** drawn, spoons, deal, refused, silent, slipped, late: how it ended. */
export const ENDS = ['drawn', 'spoons', 'deal', 'refused', 'silent', 'slipped', 'late'] as const;
export type How = (typeof ENDS)[number];
export const how = (c: C): How | '' => ENDS[(c.counters['tb/end'] ?? 0) - 1] ?? '';
export function finish(c: C, way: How) {
  if (ruined(c)) return;
  c.counters['tb/end'] = ENDS.indexOf(way) + 1;
  c.act(cue('supper/' + way));
}

/** Two people have told him two things, or one person has. */
function against(c: C, topic: string, i: number, says: number) {
  const { counters: n } = c, key = 'claim/' + topic, was = n[key];
  const id = c.players[i].id, version = host(c).slotVersion(id);
  if (was === undefined) {
    n[key] = says;
    n[key + '/by'] = id;
    n[key + '/version'] = version;
    return false;
  }
  if (was === says || !mark(c, key + '/caught')) return false;
  uneasy(c, 2.4);
  n['tb/told'] = 1;
  c.act(n[key + '/by'] === id && (n[key + '/version'] ?? 0) === version ? lines.self : lines.apart);
  return true;
}
/** Somebody has answered, or has not. */
function answer(c: C, ask: Ask, i: number, says: number) {
  const { counters: n } = c, q = questions[ask], p = c.players[i], lie = (says === NO && (ask === 'road' || ask === 'heard')) || (ask === 'loaded' && says !== 0 && (says === YES) !== (p.ammo > 0));
  let line = says === YES ? q.yes : says === NO ? q.no : q.none, caught = false;
  if (ask === 'boy') { mark(c, says === YES ? 'boy/ours' : 'boy/theirs'); if (says === YES) uneasy(c, 1); }
  else if (says === 0) uneasy(c, 0.8);
  else if (lie) uneasy(c, 2);
  else uneasy(c, -1);
  if (says) {
    n['tb/' + (lie ? 'lies' : 'words')] = (n['tb/' + (lie ? 'lies' : 'words')] ?? 0) + 1;
    // "Nobody else" and "somebody is waiting": he only has to compare.
    if (ask === 'all') caught = against(c, 'more', i, says === NO ? 1 : 0);
    if (ask === 'others') { if (says === YES) n['tb/told'] = 1; caught = against(c, 'more', i, says === YES ? 1 : 0); }
    if (ask === 'order' || ask === 'lead') caught = against(c, 'lead', i, says === YES ? 1 : 0);
  }
  // He has no way of knowing. It costs nothing now, and he will act on it.
  if (ask === 'eaten') mark(c, says === YES ? 'wall/covered' : 'wall/betrayed');
  if (ask === 'van') {
    // Somebody he has caught twice has nothing left to be believed with.
    const doubts = says === NO && (n['tb/lies'] ?? 0) >= 2;
    if (doubts) line = lines.doubt;
    mark(c, says === NO && !doubts ? 'van/believed' : 'van/watched');
  }
  if (ask === 'absent') { if (says === YES) n['tb/covered'] = c.tick + 16 * 30; else uneasy(c, 1); }
  if (ask === 'terms') { finish(c, says === YES ? 'deal' : says === NO ? 'refused' : 'silent'); if (says === NO && spoons(c) > 5) line = lines.silence; }
  if (!caught) c.act(line);
  // One of them has been told that this would come, and it was the truth. He counts that as well.
  const ready = !!says && !lie && !caught && n['hint/' + ask] !== undefined && mark(c, `hint/${ask}/used`), first = ready && mark(c, 'said/ready');
  if (ready) credit(c);
  if (first) c.act(lines.ready);
  c.act(cue('answer/' + (says === YES ? 'yes' : says === NO ? 'no' : 'none')));
  // He writes it down, and as long as he writes he sees nothing.
  n['tb/writes'] = c.tick + Math.round((spoken(line) * 0.55 + 3.2) * 30);
  n['tb/next'] = c.tick + Math.round((spoken(line) + (first ? spoken(lines.ready) : 0) + 1.6) * 30);
  if (ask !== 'terms') c.act(cue('ledger/tally'));
  n['tb/said'] = c.tick;
  delete n['tb/ask'];
}

const ASKS = Object.keys(questions) as Ask[];
function put(c: C, ask: Ask, to: number) {
  const { counters: n } = c, one = to < 0 ? 0 : Math.min(to, c.players.length - 1);
  n['tb/ask'] = ASKS.indexOf(ask) + 1;
  n['tb/to'] = to < 0 ? -1 : c.players[one].health > 0 ? one : Math.max(0, c.players.findIndex((p) => p.health > 0));
  if (to >= 0) {
    n['tb/guest'] = c.players[n['tb/to']].id;
    n['tb/version'] = host(c).slotVersion(n['tb/guest']);
  }
  n['tb/asked'] = c.tick;
  n['tb/away'] = 0;
  delete n['tb/writes'];
  c.act(cue('ask/' + (to < 0 ? 'all' : n['tb/to'])));
  c.act(questions[ask].ask);
}
/** One round. True when everything in it has been asked. */
export function askRound(c: C, r: number) {
  const { counters: n } = c;
  if (ruined(c) || (n['tb/round'] ?? 0) !== r || (r === 1 && !(since(c, 'boy/said') > 2.8))) return;
  if (n['tb/ask']) {
    const ask = ASKS[n['tb/ask'] - 1];
    // A departure can move the guest to another seat, or leave his seat empty.
    if (n['tb/to'] >= 0) {
      const seat = c.players.findIndex(p => p.id === n['tb/guest'] && p.health > 0 && host(c).slotVersion(p.id) === (n['tb/version'] ?? 0));
      if (seat < 0) {
        const standing = c.players.findIndex(p => p.health > 0);
        if (standing >= 0) put(c, ask, standing);
        return;
      }
      if (seat !== n['tb/to']) {
        n['tb/to'] = seat;
        c.act(cue('ask/' + seat));
      }
    }
    const t = since(c, 'tb/asked'), talk = spoken(questions[ask].ask), to = n['tb/to'], from = n['tb/asked'] + Math.round(talk * 0.55 * 30);
    // Eyes. He asks a face.
    if (to >= 0 && t > talk * 0.6 && !eyes(c.players[to])) n['tb/away']++;
    if (n['tb/away'] > 75 && to >= 0 && mark(c, 'tb/eyes/' + guest(c, to))) { uneasy(c, 0.8); c.act(lines.eyes); }
    for (let i = 0; i < c.players.length; i++) {
      if ((to >= 0 && i !== to) || c.players[i].health <= 0) continue;
      const says = said(c, i, from);
      if (says) return answer(c, ask, i, says);
    }
    // A full mouth is a reason to wait. Once.
    const last = to >= 0 ? since(c, 'ate/' + guest(c, to)) : -1, chews = last >= 0 && last < 4 ? 3 : 0;
    if (t > talk + (ask === 'terms' ? 7 : 4.4) + chews) answer(c, ask, Math.max(0, to), 0);
    return;
  }
  // Nobody asks into a sentence. And between an answer and the next question he looks at the bowls once.
  if (talks(c)) return;
  if (r < 3 && since(c, 'ate') < 0 && since(c, 'sat') > 11 && since(c, 'tb/said') >= 0 && n['said/eat'] === undefined) { if (since(c, 'tb/said') > 4.2) { mark(c, 'said/eat'); c.act(lines.eat); n['tb/next'] = c.tick + Math.round((spoken(lines.eat) + 1.4) * 30); } return; }
  if ((n['tb/next'] ?? 0) > c.tick || (!r && since(c, 'sat') < 2 && since(c, 'tb/since') < 15)) return;
  // Somebody is not in his place, and he can count to four.
  const away = c.players.findIndex((p, i) => p.health > 0 && !atTable(p) && c.players.some((q, k) => k !== i && sits(q)));
  if (away >= 0 && c.players.length > 1 && !covered(c) && mark(c, 'tb/absent')) return put(c, 'absent', c.players.findIndex((q, k) => k !== away && sits(q)));
  const server = (id: 'cold' | 'wall') => {
    if (n[id + '/told'] === undefined) return;
    const key = 'tray/' + id, carrier = n[key + '/carrier'];
    if (carrier === undefined) return n[key + '/by'] ?? 0;
    const seat = c.players.findIndex(p => p.id === carrier && host(c).slotVersion(carrier) === (n[key + '/version'] ?? 0));
    return seat < 0 ? undefined : seat;
  };
  const list = plan(c.players.length, { van: server('cold'), wall: server('wall') })[r], k = n['tb/q' + r] ?? 0;
  if (k >= list.length) { n['tb/round'] = r + 1; return; }
  n['tb/q' + r] = k + 1;
  put(c, ...list[k]);
}

/** Everything that goes on at the table whoever is being asked. */
export function manners(c: C) {
  const g = host(c), { counters: n } = c, guests = alive(c), sees = !writes(c);
  if (c.id !== 'supper' || c.big === '' || c.big === 'over' || since(c, 'truce/end') >= 0) return;
  gestures(c);
  // Time alone makes them stop, one every fourteen seconds, whatever anybody says.
  if (c.big !== 'boy') uneasy(c, 1 / 420);
  c.players.forEach((p, i) => {
    if (p.health <= 0) return;
    const who = guest(c, i), frame = g.s.kit[i].frame, pressed = !!(frame.buttons & B.use), was = n['use/' + who];
    n['use/' + who] = pressed ? 1 : 0;
    if (sits(p)) {
      mark(c, 'sat/' + who);
      mark(c, 'sat');
      // The bowl. Four spoonfuls, and one of his men goes on eating too.
      if (pressed && !was && (n['bites/' + who] ?? 0) < 4 && !(since(c, 'ate/' + who) >= 0 && since(c, 'ate/' + who) < 2)) {
        n['bites/' + who] = (n['bites/' + who] ?? 0) + 1;
        n['ate/' + who] = c.tick;
        p.health = Math.min(100, p.health + 8);
        uneasy(c, -0.9 / Math.sqrt(c.players.length));
        c.act(cue('bowl/' + i));
        if (mark(c, 'ate')) { c.act(cue('guards/eat')); if (!n['tb/ask']) c.act(lines.bread); }
      }
    }
    // A hand that goes under the table. Everybody sees it, unless he is writing.
    if ((p.reaching ?? 0) > 0.35 && sees) { if (!(since(c, 'hand/' + who) >= 0 && since(c, 'hand/' + who) < 3)) { n['hand/' + who] = c.tick; uneasy(c, 1.5); c.act(cue('hand/' + i)); if (mark(c, 'said/hand')) c.act(lines.hand); } }
    // On his feet, and somewhere he has no business.
    const out = !indoors(p.position, 0.6), gone = !atTable(p), kitchen = !out && depthOf(p.position) > -0.9;
    if (n['sat/' + who] === undefined && since(c, 'tb/since') < 14) return;
    if (!gone) n['off/' + who] = 0;
    if (gone && !out && sees && !covered(c)) {
      n['off/' + who] = (n['off/' + who] ?? 0) + 1;
      uneasy(c, kitchen ? 1 / 90 : 1 / 130);
      if (n['off/' + who] === 20 && !n['tb/ask'] && !(since(c, 'said/off') < 9 && since(c, 'said/off') >= 0)) { n['said/off'] = c.tick; c.act(lines.stands); }
      // In his kitchen, and nobody has said why. It costs a little every two and a half seconds that he stays.
      // With somebody else at the table he asks first.
      const asks = c.players.length > 1 && (n['tb/absent'] === undefined || n['tb/ask'] === ASKS.indexOf('absent') + 1) && c.players.some(sits);
      if (kitchen && !asks && n['off/' + who] > 75) { n['off/' + who] = 0; uneasy(c, 0.5); c.act(lines.kitchen); }
    }
    // Out of the door: he calls, and every time it costs more. Nobody is fetched. If he stays out there supper is soon over.
    if (out) {
      n['out/' + who] = (n['out/' + who] ?? 0) + 1;
      if (n['out/' + who] === 12) c.act(lines.stay);
      if (n['out/' + who] > 75) { n['out/' + who] = 0; uneasy(c, 2.5); c.act(lines.stay); }
    } else n['out/' + who] = 0;
  });
  room8(c);
  if (!guests.length) return;
  if (spoons(c) >= eaters.length) { finish(c, 'spoons'); }
}
/** Puts somebody where the story has taken him. His own machine shows it as a blink. */
export function bring(c: C, i: number, at: Vec3, look: Vec3) {
  const g = host(c), p = g.s.players[i];
  p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.5), at[2]];
  p.velocity = [0, 0, 0];
  delete p.stunt;
  p.stance = 'stand';
  p.netTicks = 0;
  p.yaw = g.s.kit[i].frame.yaw = Math.atan2(at[0] - look[0], at[2] - look[2]);
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}

/** Whoever draws, runs out of spoons, says yes or says nothing: the men on the roof let go. */
export const over = (c: C) => c.counters['truce/end'] !== undefined;
export function endSupper(c: C, otherwise: How) {
  finish(c, otherwise);
  if (!mark(c, 'truce/end')) return;
  const way = how(c);
  c.counters['truce/ours'] = way === 'drawn' || way === 'slipped' || way === 'deal' ? 1 : 0;
  c.act(cue(c.counters['truce/ours'] ? 'truce/broken' : 'truce/over'));
  c.act({ pace: 'run' });
  if (way === 'drawn') c.act(lines.drawn);
  if (way === 'spoons') c.act(lines.silence);
  if (way === 'slipped') c.act(lines.slipped);
}
