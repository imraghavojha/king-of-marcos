import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, counted, depthOf, GAP, HOOK, indoors, room } from './places.ts';
import { lines } from './lines.ts';
import { alive, flat, how, sits } from './table.ts';
import { staysBehind } from './boss.ts';
import { slotsOf, walk } from './ride.ts';
import { behind, gather, loose } from './lane.ts';

// Her keys hang by the counter, in the hall they have eaten in. It is dark now, the sign lies in the soup, and everybody
// who could run has run out from under the roof. Three men sit where the wall is, with room for one between them. Then a
// party comes in with lanterns and has whoever is left count off. After the roof nobody was three. Now somebody can be.
// Or they are out through the kitchen before that, and are heard. Or they shoot.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Where the party stands, the first of them is the one who asks. */
const LANTERNS: readonly Vec3[] = [room(0.4, -5.2), room(-1.6, -7.4), room(0, 1.6), room(2, -7.2)];
const FRONT: Vec3 = room(0.4, -10.4), WITHIN: Vec3 = room(0.4, -8), OUTSIDE: Vec3 = room(0.4, -13.5);
/** Seconds after which they come, keys or no keys, and after which she starts it without. */
const PATIENCE = 26, WITHOUT = 100, LOOKS = 26, SEES = 6.5, /** After he has told somebody to sit down. */ GRACE = 130;
export const keysProp: Prop = { id: 'keys', via: 'use', at: HOOK, radius: 2.1, work: 1.4, phase: 'nobody', actions: [] };
export const have = (c: C) => c.counters['keys/have'] !== undefined;
/** Across the hall. */
const across = (p: Vec3) => { const o = room(0, 0), e = room(1, 0); return (p[0] - o[0]) * (e[0] - o[0]) + (p[2] - o[2]) * (e[2] - o[2]); };
const inside = (c: C) => since(c, 'party/in');
/** Low, or simply still, where the others sit: in this light he is one of them. */
const among = (c: C, i: number) => { const p = c.players[i], pace = Math.hypot(p.velocity[0], p.velocity[2]); return p.health > 0 && (sits(p) || flat(p.position, GAP) < 2.4 && pace < (p.stance === 'crouch' ? 2.4 : 0.9)); };
/** The marker: the hook, then the gap in the row, then the back door. */
export const wanted = (c: C) => (!have(c) ? HOOK : c.counters['party/gone'] === undefined && c.counters['keys/seen'] === undefined ? GAP : areas.back.center);

const LIED = 1, FED = 2, ROBBED = 3;
/** What he makes of somebody who says that he is three. */
function his(c: C) {
  const { counters: n } = c;
  if ((n['tb/lies'] ?? 0) >= 2 || how(c) === 'drawn') return LIED;
  if (n['book/taken'] !== undefined) return ROBBED;
  return n.ate !== undefined || n['tray/his'] === 3 ? FED : 0;
}
export function keys(c: C) {
  if (c.id !== 'keys') return;
  const g = host(c), a = g.s.army, v = a.view, { counters: n } = c, t = c.elapsed;
  if (mark(c, 'keys/at')) {
    // Whoever begins here has not fought anybody: he sits there already, and she is on her way.
    if (mark(c, 'risen')) { mark(c, 'beaten'); mark(c, 'cook/out'); mark(c, 'cooler/out'); c.act({ setProp: 'breakerPin', active: false }); c.act({ person: 'cook', to: 'van', pace: 'run' }); }
    // "Out, it is coming down." Whoever can still run does, and they do not come back for a while.
    c.act({ director: false });
    c.act({ setProp: 'keys', active: true });
    c.act(cue('hall/creaks'));
    c.act(lines.out);
    counted.forEach((at, k) => c.act({ spawn: { unit: k === 1 ? 'spearman' : 'levy', at, group: 'counted', pose: 'sit', fixed: true, yaw: Math.atan2(at[0] - FRONT[0], at[2] - FRONT[2]), contingent: 'redBoar' } }));
  }
  if (t > 2.4 && mark(c, 'said/keys')) c.act(lines.keys);
  // Whoever has not beaten him: he sits down now, because everybody else runs and his flour cannot.
  if (t > 1.4) staysBehind(c);
  front(c);
  if (c.used('keys') && mark(c, 'keys/have')) { c.act(cue('keys/have')); c.act({ setProp: 'keys', active: false }); }
  if (t > WITHOUT && !have(c) && mark(c, 'keys/have')) { c.act({ setProp: 'keys', active: false }); c.act(lines.without); }

  // They have had enough for today, and stay where they are whatever creaks.
  if (n['keys/seen'] === undefined) for (const i of slotsOf(c, 'counted')) { a.calm[i] = 1; if (!v.pose[i] && a.hp[i] >= a.max[i]) pose(g, i, 'sit'); }
  // ---- The lanterns
  if ((since(c, 'keys/have') > 1 || t > PATIENCE) && mark(c, 'party/at')) {
    const count = Math.min(LANTERNS.length, 2 + c.players.length);
    for (let k = 0; k < count; k++) c.act({ spawn: { unit: k ? 'levy' : 'sergeant', at: room(0.4, -11.8 - k * 1.1), group: 'party', pose: 'patrol', fixed: true, contingent: 'redBoar' } });
    c.act(cue('party/at'));
    c.act({ course: 'gap', open: true });
    if (alive(c).some((p) => indoors(p.position))) c.act(lines.sit);
  }
  if (n['party/at'] === undefined || n['keys/seen'] !== undefined) return;
  const party = slotsOf(c, 'party'), s = inside(c), leave = since(c, 'party/leaves');
  let eyes = false;
  for (const [k, i] of party.entries()) {
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], d = depthOf(at), to = leave >= 0 ? (leave < k * 1.1 ? at : d > -9 && Math.abs(across(at) - 0.4) > 0.6 ? WITHIN : OUTSIDE) : n['party/looks'] !== undefined ? room(0.2 - k * 0.8, 2.4 + k * 1.6) : d < -9.2 ? (Math.abs(across(at) - 0.4) > 0.35 ? room(0.4, Math.min(-10.6, d)) : WITHIN) : LANTERNS[k];
    walk(c, i, to, 1.9, k ? HOOK : GAP, anim.idle);
    if (!k && depthOf(at) > -8.5) mark(c, 'party/in');
    c.players.forEach((p, j) => { if (p.health > 0 && !among(c, j) && !n['party/sat'] && flat(p.position, at) < SEES && !g.world.covered(at[0], at[1] + 1.6, at[2], p.position[0], p.position[1] + (p.stance === 'crouch' ? 0.8 : 1.3), p.position[2])) eyes = true; });
  }
  n['party/eyes'] = eyes ? (n['party/eyes'] ?? 0) + 1 : Math.min(n['party/eyes'] ?? 0, Math.max(0, (n['party/eyes'] ?? 0) - 1));
  // Once he only takes somebody for a man who does not do as he is told.
  if (n['party/eyes'] > LOOKS && mark(c, 'party/warned')) { n['party/eyes'] = -GRACE; c.act(lines.sitDown); }
  if (n['party/eyes'] > LOOKS || c.melee() || g.events.some((e) => e.type === 'shot' || e.type === 'explosion') || party.some((i) => a.hp[i] < a.max[i])) return seen(c);
  // Somebody who has a wall to stand behind may be late. He asks when he is there, or when he has waited for long enough.
  if (since(c, 'party/at') > 14) mark(c, 'party/in');
  const at = (key: string, when: number, ...what: Action[]) => { if (s >= when && mark(c, 'party/' + key)) for (const x of what) c.act(x); };
  at('asks', 0.6, lines.whoLives);
  at('one', 2.6, lines.countOne);
  at('two', 3.7, lines.countTwo);
  at('three', 5.4, lines.three);
  const sat = c.players.map((_, i) => i).filter((i) => among(c, i));
  if (s > 6.4 && n['party/answer'] === undefined && (sat.length || s > 10)) {
    mark(c, 'party/answer');
    n['party/sat'] = sat.length;
    if (sat.length) { c.act(lines.isThree); c.act(cue('party/three')); }
    else { n['party/looks'] = c.tick; c.act(lines.nobodyThree); }
  }
  const after = since(c, 'party/answer'), said = (key: string, when: number, ...what: Action[]) => { if (after >= when && mark(c, 'party/' + key)) for (const x of what) c.act(x); };
  if (n['party/sat']) {
    // He sits right beside them, and he can count. What he says about it depends on what kind of guests they were.
    const word = his(c);
    said('his', 1.8, word === LIED ? lines.notThree : word === FED ? lines.hisThree : word === ROBBED ? lines.noBook : lines.hisSilence, cue('his/word'));
    if (word === LIED) { if (after > 4.6) seen(c); return; }
    said('four', 5, lines.countFour);
    const more = n['party/sat'] > 1;
    if (more) said('five', 6.4, lines.isFive);
    said('good', more ? 8 : 6.8, more ? lines.tooMany : lines.oursOnly);
    // His word is good enough for the men at her van as well.
    if (word === FED && after > 9 && mark(c, 'party/called')) { c.act({ group: 'posted', pose: 'flee' }); c.act(lines.called); }
    if (after > (more ? 11.4 : 10.2)) mark(c, 'party/leaves');
  } else if (after > 8) { delete n['party/looks']; if (mark(c, 'party/leaves')) c.act(lines.nobody); }
  if (leave > 9 || (leave > 1 && party.every((i) => depthOf([v.x[i], v.y[i], v.z[i]]) < -9))) { if (mark(c, 'party/gone')) c.act(cue('party/gone')); }
}
/** Whoever is under that roof runs out by the nearer door. The rest stand where they are, and nobody wants to be the first to go in. */
function front(c: C) {
  const v = host(c).s.army.view, late: number[] = [], ahead: number[] = [];
  gather(c, true);
  for (const i of [...slotsOf(c, 'house'), ...loose(c)]) {
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], x = across(at) - 0.4, d = depthOf(at), way = Math.abs(x) < 4 && Math.abs(d) < 14, near = Math.min(...alive(c).map((p) => flat(p.position, at)));
    if (!indoors(at, 0.8) && !way) { walk(c, i, at, 1, areas.guests.center, anim.brace); continue; }
    // Two doors and forty men: whoever has not got through by then is not looked for in the dark.
    if (c.elapsed > (near > 6 ? 3 : 6)) { late.push(v.id[i]); continue; }
    if (behind(c, i, ahead)) continue;
    const back = d > 0.4, door = back ? 9.6 : -9.6, out = Math.abs(d) > 10.4;
    walk(c, i, out ? room(0.4 + (x < 0 ? -5 : 5), door * 1.2) : Math.abs(x) > 0.5 && Math.abs(d) > 7.5 ? room(0.4, d) : room(0.4, door * 1.2), 4.8, areas.guests.center, anim.brace);
    ahead.push(i);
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
