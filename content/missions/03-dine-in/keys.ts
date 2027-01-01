import { watched } from '../../../src/sim/entrance.ts';
import type { Game } from '../../../src/sim/index.ts';
import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, coldLine, counted, depthOf, GAP, HOOK, indoors, room } from './places.ts';
import { lines } from './lines.ts';
import { alive, flat, how, sits } from './table.ts';
import { beaten, staysBehind } from './boss.ts';
import { slotsOf, walk } from './ride.ts';
import { gather, loose } from './lane.ts';

// Her keys hang by the counter, in the hall they have eaten in. It is dark now, the sign lies in the soup, and everybody
// who could run has run out from under the roof. Three men sit where the wall is, with room for one between them. Then one
// comes through the hall with a lantern and counts heads, twice. In his light one does what the others do: sits, or keeps low
// and still. Out of it one can move. The first time he counts who is there, and goes on into the kitchen. The second time he
// stops behind the gap, and asks for the one who has not answered since the roof. Nobody was three. Now somebody can be.
// Or they slip out through the kitchen while he is busy with the row. Or they shoot.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** The way of the one with the lantern: where he stops, for how long, what he turns his light on, and what is said there. */
interface Stop { at: Vec3; stays: number; look: Vec3; says?: Action; /** In the kitchen he has his back to the hall. */ away?: boolean }
/** Metres across the hall: the aisle between the chairs and the benches. The sign lies in the gap between the tables, so there is one way to it: along the front wall behind the first chairs, `PASS` metres deep, where one man has room. */
const AISLE = 2.85, PASS = -9.04;
const ROUND: readonly Stop[] = [
  { at: room(0.4, -8.7), stays: 1, look: room(0.4, -3) },
  // He comes to a stop half a metre before a place, so this one lies beyond the aisle.
  { at: room(AISLE + 0.6, PASS), stays: 0, look: counted[0] },
  { at: room(AISLE, -6.4), stays: 1.4, look: counted[0], says: lines.countOne },
  { at: room(AISLE, -4.7), stays: 1.8, look: GAP, says: lines.countTwo },
  // To the end of the row, and a light on the hook.
  { at: room(AISLE, -3), stays: 0, look: GAP },
  { at: room(3.4, -1.6), stays: 1, look: HOOK },
  { at: room(0.1, 2.1), stays: 2.8, look: room(-3, 5.5), away: true },
  // Back the same way, and he stops right behind whoever sits there.
  { at: room(AISLE, -3), stays: 0, look: GAP },
  { at: room(AISLE, -4.1), stays: 99, look: GAP, says: lines.three },
];
const LAST = ROUND.length - 1;
/** The others keep the door, with a lamp each. With three or four guests one of them has a look along the wreck as well, to and fro. */
const DOOR: readonly Vec3[] = [room(-0.7, -8.1), room(0.5, -7.5), room(-1.7, -8.3)], WRECK: readonly Vec3[] = [room(-2.2, -7.5), room(-4, -4.6)];
const FRONT: Vec3 = room(0.4, -10.4), WITHIN: Vec3 = room(0.4, -8), OUTSIDE: Vec3 = room(0.4, -13.5);
/** Seconds after which they come, when everybody who can run is out, and after which she starts it without. */
const COMES = 6.2, WITHOUT = 100, LOOKS = 26, /** Metres of light round a lantern. */ LIGHT = 3.6, /** After he has told somebody to sit down. */ GRACE = 130,
  /** Metres from which he hears somebody run, and how fast that is. Seconds he holds his light that way. */ HEARS = 9, RUNS = 3.7, TURNS = 2.6;
export const keysProp: Prop = { id: 'keys', says: 'Take the keys', via: 'use', at: HOOK, radius: 2.1, work: 1.4, phase: 'nobody', actions: [] };
export const have = (c: C) => c.counters['keys/have'] !== undefined;
/** Across the hall. */
const across = (p: Vec3) => { const o = room(0, 0), e = room(1, 0); return (p[0] - o[0]) * (e[0] - o[0]) + (p[2] - o[2]) * (e[2] - o[2]); };
/** In the row, sitting or still, or low and still anywhere in here: in this light he is one of them. */
const among = (c: C, i: number) => { const p = c.players[i], pace = Math.hypot(p.velocity[0], p.velocity[2]), low = p.stance === 'crouch', row = flat(p.position, GAP) < 2.4; return p.health > 0 && Math.abs(p.position[1] - GAP[1]) < 1.2 && indoors(p.position) && (sits(p) || (row ? pace < (low ? 2.4 : 0.9) : low && pace < 0.5)); };
/** Is it him somebody would answer to if he asked for three? */
const inRow = (c: C, i: number) => among(c, i) && (sits(c.players[i]) || flat(c.players[i].position, GAP) < 2.4);
/** The marker: the hook, but not while there is a light on it. Then the gap in the row, and in the end the back door. */
export const wanted = (c: C) => (c.counters['party/gone'] !== undefined || c.counters['keys/seen'] !== undefined ? (have(c) ? areas.back.center : HOOK) : have(c) || c.counters['hook/lit'] ? GAP : HOOK);

const LIED = 1, FED = 2, ROBBED = 3;
/** What he makes of somebody who says that he is three. */
function his(c: C) {
  const { counters: n } = c;
  if ((n['tb/lies'] ?? 0) >= 2 || how(c) === 'drawn') return LIED;
  if (n['book/taken'] !== undefined) return ROBBED;
  return n.ate !== undefined || n['tray/his'] === 3 ? FED : 0;
}
/** How far to both sides of the door they may come from, along the front of the house, and how far apart two of them are at least. */
const ALONG = 34, APART = 1.2, /** This side of the pillars of the porch and beyond them. They stand on -11.8, and whoever walked along there hung on the first one. */ ROWS = [-11, -13];
/** They come along the front of the house, from where its wall begins: through the glass nobody sees them there. All of them, or nobody yet. */
export function besides(g: Game, count: number, now = false): Vec3[] {
  const w = g.world, took: Vec3[] = [], free = (p: Vec3) => { const y = w.groundHeight(p[0], p[2], p[1] + 0.6); return Math.abs(y - p[1]) < 0.5 && !w.blocked(p[0], y + 0.05, p[2], 0.34, 1.7) && took.every((q) => flat(p, q) >= APART); };
  const from = (p: Vec3) => Math.min(...g.s.players.map((q) => flat(q.position, p)));
  const spots: Vec3[] = [];
  for (let far = 0; far <= ALONG; far++) for (const side of far ? [-1, 1] : [1]) for (const depth of ROWS) spots.push(room(0.4 + side * far, depth));
  for (const p of spots) if (took.length < count && from(p) > 5 && free(p) && !watched(g, ...p)) took.push(p);
  if (took.length === count || !now) return took.length === count ? took : [];
  // Four of them stand out there and look every way. Then they come from as far off as there is, and not out of the ground before somebody.
  for (const p of spots.sort((a, b) => from(b) - from(a))) if (took.length < count && free(p)) took.push(p);
  return took;
}
export function keys(c: C) {
  if (c.id !== 'keys') return;
  const g = host(c), a = g.s.army, v = a.view, { counters: n } = c, t = c.elapsed;
  if (mark(c, 'keys/at')) {
    // Whoever begins here has not fought anybody: he sits there already, and she is on her way.
    if (mark(c, 'risen')) {
      mark(c, 'beaten');
      mark(c, 'cook/out');
      // Open the cold room as in the rescue before she looks for a route out.
      if (mark(c, 'cooler/out')) c.act(coldLine);
      c.act({ setProp: 'breakerPin', active: false });
      c.act({ setProp: 'boltShot', active: false });
    }
    // "Out, it is coming down." Whoever can still run does, and they do not come back for a while.
    c.act({ director: false });
    c.act({ setProp: 'keys', active: true });
    c.act(cue('hall/creaks'));
    c.act(lines.out);
  }
  // Each of them is there as soon as nobody looks at his place.
  counted.forEach((at, k) => {
    if (t < 20 && n['counted/' + k] === undefined && !c.sees(at, 40) && !c.near(at, t < 12 ? 6 : 3) && mark(c, 'counted/' + k)) c.act({ spawn: { unit: k === 1 ? 'spearman' : 'levy', at, group: 'counted', pose: 'sit', fixed: true, yaw: Math.atan2(at[0] - FRONT[0], at[2] - FRONT[2]), contingent: 'redBoar' } });
  });
  if (t > 2.4 && mark(c, 'said/keys')) c.act(lines.keys);
  // Whoever has not beaten him: he sits down now, because everybody else runs and his flour cannot.
  if (t > 1.4) staysBehind(c);
  front(c);
  if (c.used('keys') && mark(c, 'keys/have')) { c.act(cue('keys/have')); c.act({ setProp: 'keys', active: false }); }
  if (t > WITHOUT && !have(c) && mark(c, 'keys/have')) { c.act({ setProp: 'keys', active: false }); c.act(lines.without); }

  // They have had enough for today, and stay where they are whatever creaks.
  if (n['keys/seen'] === undefined) for (const i of slotsOf(c, 'counted')) { a.calm[i] = 1; if (!v.pose[i] && a.hp[i] >= a.max[i]) pose(g, i, 'sit'); }
  // ---- The lanterns
  // Not under a sign that is still on its way down: that is so where somebody begins with this act.
  const count = Math.min(4, 2 + c.players.length), places = t > COMES && n['party/at'] === undefined && c.tick % 5 === 0 ? besides(g, count, t > COMES + 20) : [];
  if (places.length === count && (!c.piece('sign') || since(c, 'sign/down') > 0.5) && mark(c, 'party/at')) {
    for (let k = 0; k < count; k++) c.act({ spawn: { unit: k ? 'levy' : 'sergeant', at: places[k], group: 'party', pose: 'patrol', fixed: true, contingent: 'redBoar' } });
    c.act(cue('party/at'));
    c.act({ course: 'gap', open: true });
    if (alive(c).some((p) => indoors(p.position))) c.act(lines.sit);
  }
  if (n['party/at'] === undefined || n['keys/seen'] !== undefined || n['party/gone'] !== undefined) return;
  const party = slotsOf(c, 'party'), leave = since(c, 'party/leaves'), at = (i: number): Vec3 => [v.x[i], v.y[i], v.z[i]];
  if (c.melee() || g.events.some((e) => e.type === 'shot' || e.type === 'explosion') || !party.length || party.some((i) => a.hp[i] < a.max[i])) return seen(c);
  // In the light, and not doing what the others do.
  let eyes = false;
  for (const i of party) c.players.forEach((p, j) => { if (p.health > 0 && leave < 0 && indoors(p.position, 0.4) && !among(c, j) && lit(c, at(i), p)) eyes = true; });
  n['party/eyes'] = eyes ? (n['party/eyes'] ?? 0) + 1 : Math.min(n['party/eyes'] ?? 0, Math.max(0, (n['party/eyes'] ?? 0) - 1));
  if (n['party/eyes'] > LOOKS) {
    // Once he only takes somebody for a man who does not do as he is told.
    if (mark(c, 'party/warned')) { n['party/eyes'] = -GRACE; c.act(lines.sitDown); c.act(cue('party/warned')); }
    // Once more the one with the sacks speaks up, and has the light on himself for a while. Not for somebody who has lied to him.
    else if (beaten(c) && his(c) !== LIED && mark(c, 'party/vouched')) { n['party/eyes'] = -GRACE; c.act(word(his(c))); c.act(cue('party/vouched')); }
    else return seen(c);
  }
  walks(c, party, leave);
  if (n['party/answer'] !== undefined) answered(c, party, leave);
}
/** Does this lantern shine on him? */
const lit = (c: C, at: Vec3, p: C['players'][number]) => flat(p.position, at) < LIGHT && !host(c).world.covered(at[0], at[1] + 1.35, at[2], p.position[0], p.position[1] + (p.stance === 'crouch' ? 0.8 : 1.3), p.position[2]);
/** From the aisle to the door: along the front wall again. */
const back = (at: Vec3): Vec3 => (across(at) < 1.1 ? WITHIN : depthOf(at) > PASS + 0.07 ? room(AISLE, PASS - 0.4) : room(0.4, PASS));
/** The one with the lantern goes his round, twice past the row. The others stand at the door. */
function walks(c: C, party: number[], leave: number) {
  const g = host(c), v = g.s.army.view, { counters: n } = c, leg = n['round/at'] ?? 0;
  for (const [k, i] of party.entries()) {
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], d = depthOf(at), first = !k;
    if (leave >= 0) { walk(c, i, leave < k * 1.1 ? at : d > -9.3 && Math.abs(across(at) - 0.4) > 0.6 ? back(at) : OUTSIDE, 1.9, GAP, anim.idle); continue; }
    // Through the door one after the other: whoever is behind waits beside it, one on each side, until the one before him is through.
    if (d < -9.2 && k && depthOf([v.x[party[k - 1]], 0, v.z[party[k - 1]]]) < -8.6) { walk(c, i, room(0.4 + (k % 2 ? 2 : -2), -11 - 1.2 * Math.floor((k - 1) / 2)), 1.6, GAP, anim.idle); continue; }
    if (d < -9.2) { walk(c, i, Math.abs(across(at) - 0.4) > 0.55 ? room(0.4, Math.min(-10.6, d)) : WITHIN, Math.abs(across(at) - 0.4) > 3 ? 2.8 : 1.9, GAP, anim.idle); continue; }
    if (!first) {
      const looks = n['party/looks'] !== undefined, strolls = k === 1 && c.players.length > 2;
      walk(c, i, looks && k === 1 ? WRECK[1] : strolls ? WRECK[Math.floor(Math.max(0, since(c, 'party/in')) / 5.5) % 2] : DOOR[(k - 1) % DOOR.length], 1.6, strolls ? room(-1, -4) : HOOK, anim.idle);
      continue;
    }
    if (mark(c, 'party/in')) { c.act(cue('party/in')); c.act(lines.whoLives); }
    lamp(c, i, at);
    // Somebody runs in the dark: he stops, and holds the light that way.
    const heard = c.players.find((p) => p.health > 0 && indoors(p.position) && Math.hypot(p.velocity[0], p.velocity[2]) > RUNS && flat(p.position, at) < HEARS && !lit(c, at, p));
    if (heard && since(c, 'party/answer') < 0 && !(since(c, 'party/hears') >= 0 && since(c, 'party/hears') < 6)) { n['party/hears'] = c.tick; [n['hears/x'], n['hears/z']] = [heard.position[0], heard.position[2]]; c.act(cue('party/hears')); }
    const turns = since(c, 'party/hears'), told = since(c, 'party/warned'), vouched = since(c, 'party/vouched'), him: Vec3 = [n['beaten/x'] ?? at[0], at[1], n['beaten/z'] ?? at[2]];
    if (turns >= 0 && turns < TURNS) { const to: Vec3 = [n['hears/x'], at[1], n['hears/z']]; walk(c, i, flat(at, to) > 3 ? to : at, 1.5, to, anim.brace); continue; }
    // He waits until it has been done. Then he turns to the one who has spoken.
    if (told >= 0 && told < 2.4) { const who = near(c, at); walk(c, i, at, 1, who, anim.brace); continue; }
    if (vouched >= 0 && vouched < 4) { walk(c, i, flat(at, him) > 2.4 && indoors(at, -0.5) ? him : at, 1.5, him, anim.brace); continue; }
    if (n['party/looks'] !== undefined) { walk(c, i, room(0.2, 2.4), 1.9, room(-3, 5.5), anim.idle); continue; }
    const stop = ROUND[leg], far = walk(c, i, stop.at, 1.6, stop.look, anim.brace);
    n['round/on'] = (n['round/on'] ?? 0) + 1;
    // There, or as near as the wreck lets him.
    if (far < 0.6 || n['round/on'] > 240) { if (mark(c, 'round/' + leg)) { c.act(cue('round/' + leg)); if (stop.says) c.act(stop.says); } if (leg < LAST && since(c, 'round/' + leg) > stop.stays) { n['round/at'] = leg + 1; n['round/on'] = 0; } }
  }
  if (since(c, 'round/' + LAST) > ASKS && n['party/answer'] === undefined) answer(c);
}
/** Seconds nobody answers him. Whoever moves now is seen by everybody. */
const ASKS = 2.8;
const near = (c: C, at: Vec3) => alive(c).map((p) => p.position).sort((x, y) => flat(x, at) - flat(y, at))[0] ?? GAP;
/** For the marker: is there a light on the hook, or nearly? In the kitchen he has his back to it. */
function lamp(c: C, i: number, at: Vec3) {
  const far = flat(at, HOOK), was = c.counters['hook/lit'];
  c.counters['hook/lit'] = far < (was ? 5.4 : 4.6) && !ROUND[c.counters['round/at'] ?? 0].away ? 1 : 0;
}
function answer(c: C) {
  const { counters: n } = c, sat = c.players.filter((_, i) => inRow(c, i)).length;
  mark(c, 'party/answer');
  n['party/sat'] = sat;
  if (sat) { c.act(lines.isThree); c.act(cue('party/three')); }
  else { n['party/looks'] = c.tick; c.act(lines.nobodyThree); }
}
const word = (what: number) => (what === LIED ? lines.notThree : what === FED ? lines.hisThree : what === ROBBED ? lines.noBook : lines.hisSilence);
function answered(c: C, party: number[], leave: number) {
  const g = host(c), v = g.s.army.view, { counters: n } = c, after = since(c, 'party/answer');
  const said = (key: string, when: number, ...what: Action[]) => { if (after >= when && mark(c, 'party/' + key)) for (const x of what) c.act(x); };
  if (n['party/sat']) {
    // He sits right beside them, and he can count. What he says about it depends on what kind of guests they were.
    const mind = beaten(c) ? his(c) : 0;
    // He does not say the same thing twice.
    if (beaten(c)) said('his', 1.8, n['party/vouched'] !== undefined ? lines.hisSilence : word(mind), cue('his/word'));
    if (mind === LIED) { if (after > 4.6) seen(c); return; }
    said('four', 5, lines.countFour);
    const more = n['party/sat'] > 1;
    if (more) said('five', 6.4, lines.isFive);
    said('good', more ? 8 : 6.8, more ? lines.tooMany : lines.oursOnly);
    // His word is good enough for the men at her van as well.
    if (mind === FED && after > 9 && mark(c, 'party/called')) { c.act({ group: 'posted', pose: 'flee' }); c.act(lines.called); }
    if (after > (more ? 11.4 : 10.2)) mark(c, 'party/leaves');
  } else if (after > 8) { delete n['party/looks']; if (mark(c, 'party/leaves')) c.act(lines.nobody); }
  if (leave > 9 || (leave > 1 && party.every((i) => depthOf([v.x[i], v.y[i], v.z[i]]) < -9))) { if (mark(c, 'party/gone')) c.act(cue('party/gone')); }
}
/** Whoever is under that roof runs out by the nearer door. The rest stand where they are, and nobody wants to be the first to go in. */
function front(c: C) {
  const v = host(c).s.army.view, late: number[] = [];
  gather(c, true);
  for (const i of [...slotsOf(c, 'house'), ...loose(c)]) {
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], x = across(at) - 0.4, d = depthOf(at), back = d > 0.4,
      // Each has a place of his own out there, beyond the way along the house: on it the lanterns come, and could not get past them.
      own = room(0.4 + (x < 0 ? -1 : 1) * (5 + (i % 4) * 1.2), back ? 11.5 + (i % 3) * 1.2 : -15.2 - (i % 3) * 1.2), way = (Math.abs(x) < 4 && Math.abs(d) < 14) || (Math.abs(d) > 10.4 && flat(at, own) < 6), near = Math.min(...alive(c).map((p) => flat(p.position, at)));
    if (!indoors(at, 0.8) && !way) { walk(c, i, at, 1, areas.guests.center, anim.brace); continue; }
    // Two doors and forty men. Whoever has not got through by then is gone as soon as nobody looks at him, and until then he goes on.
    if (c.elapsed > (near > 6 ? 3 : 6) && !watched(host(c), ...at)) { late.push(v.id[i]); continue; }
    const door = back ? 9.6 : -9.6, out = Math.abs(d) > 10.4;
    walk(c, i, out ? own : Math.abs(x) > 0.5 && Math.abs(d) > 7.5 ? room(0.4, d) : room(0.4, door * 1.2), 4.8, areas.guests.center, anim.brace);
  }
  for (const id of late) c.retire(id);
}
function seen(c: C) {
  c.act({ course: 'gap', open: false });
  const a = host(c).s.army;
  mark(c, 'keys/seen');
  c.act(cue('party/seen'));
  c.act(lines.notOurs);
  for (const i of slotsOf(c, 'party')) a.passive[i] = 0;
  c.act({ group: 'party', pose: 'join' });
}
const left = (c: C) => alive(c).length > 0 && alive(c).every((p) => !indoors(p.position, 0.6));
export function keysDone(c: C) {
  const done = c.id === 'keys' && have(c) && finished(c);
  // Nobody sits down there again.
  if (done) c.act({ course: 'gap', open: false });
  return done;
}
function finished(c: C) {
  const { counters: n } = c;
  if (n['keys/seen'] !== undefined) return since(c, 'keys/seen') > 1.5;
  if (n['party/gone'] !== undefined) return true;
  // Gone before anybody had counted. They will find an open back door.
  if (left(c) && since(c, 'keys/have') > 0.5) { mark(c, 'keys/early'); return true; }
  return false;
}
