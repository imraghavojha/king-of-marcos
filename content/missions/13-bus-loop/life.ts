import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { lure } from '../../../src/sim/lure.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cast, dismiss, engage, hurt, leave, one, play, rise, seen, tell, towards, type Step } from '../10-epiphany/cast.ts';
import { anim } from '../../../src/sim/state.ts';
import { pauseOf, held, queued } from './crowd.ts';
import { ids } from './places.ts';
import { edge } from './bridge.ts';

// Ten small things that go on around the loop on the afternoon of January 10, whether anybody comes or not. See NOTES.md, "Life".
// The men in them are soldiers of the simulation. Whoever is no soldier is a prop that nobody can use: its place is in the
// save and in every snapshot, so that somebody who joins late finds them on the same step. All other memory is in the counters.
type C = MissionContext;
const by = ([x, y, z]: Vec3, dx: number, dz: number, dy = 0): Vec3 => [x + dx, y + dy, z + dz];
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Said again each time it happens. The last time is what the stage goes by. */
const again = (c: C, signal: string) => { c.counters[signal] = c.tick; c.act({ signal }); };
const over = (c: C, key: string) => c.counters[key] !== undefined;
/** Somebody who is no soldier takes a step towards a place. True when they are there. */
function walks(c: C, id: string, [X, , Z]: Vec3, pace: number): boolean {
  const p = c.prop(id)!, [x, y, z] = p.position, d = Math.hypot(X - x, Z - z);
  if (d < 0.05) return true;
  const k = Math.min(1, pace / 30 / d), nx = x + (X - x) * k, nz = z + (Z - z) * k;
  p.position = [nx, host(c).world.groundHeight(nx, nz, y + 0.7), nz];
  return false;
}
/** Along several points, one after another, remembered in a counter. */
function goes(c: C, id: string, way: readonly Vec3[], pace: number): boolean {
  const key = id + '/leg', leg = c.counters[key] ?? 0;
  if (leg >= way.length) return true;
  if (walks(c, id, way[leg], pace)) c.counters[key] = leg + 1;
  return false;
}
const offer = (c: C, id: string, active: boolean) => { if (c.prop(id)!.active !== active) c.act({ setProp: id, active }); };
/**
 * A shot within so many metres on the same storey, or something that bursts much closer than that. There is always something bursting
 * somewhere here, and always somebody shooting on the floor below.
 */
const loud = (c: C, at: Vec3, r: number) => host(c).events.some((e) => (e.type === 'shot' && flat(e.origin, at) < r && Math.abs(e.origin[1] - at[1] - 1.5) < 3) || (e.type === 'explosion' && flat(e.position, at) < Math.min(8, r) && Math.abs(e.position[1] - at[1]) < 4));
/** They lie flat, everybody in the line and whoever stands beside it. */
const low = (c: C) => { const t = since(c, 'volley'); return t >= 0 && t < 3 && over(c, 'said/down'); };

// ---- 1. The line at the kerb. The driver counts it, and there is one more than there should be. He counts it again.
/** Where the driver stands when he does not count: beside his door, at the front of the bus. */
export const DOOR: Vec3 = [-593.94, 13.4, -49.63];
/** Behind the eighteenth. */
export const LAST: Vec3 = [-565.3, 13.8, -31.7];
/** Along the bus, round the shelter and on beside them, to the end of the line. */
export const COUNTS: Vec3[] = [[-588.2, 13.5, -43.4], [-578.9, 13.8, -41], [-573, 13.8, -37.9], [-564.75, 13.8, -33]];
const BACK = [...COUNTS.slice(0, -1).reverse(), DOOR], BESIDE = COUNTS[3];
const TURN: Vec3 = [-571, 13.8, -24.5], RAN: Vec3[] = [[-560, 13.8, -36], [-553, 13.6, -44]];
const at = (c: C) => c.prop('tally')!.position[0];
function count(c: C) {
  const { counters } = c, came = ids.some((id) => queued(c, id)), t = since(c, 'count/came');
  if (came) mark(c, 'count/came');
  // The nineteenth. He sat behind the corner until there was a line to stand in. He ducks when they duck.
  const stands = came && cast(c, 'nineteen').some((i) => { const v = host(c).s.army.view; return flat([v.x[i], 0, v.z[i]], LAST) < 0.3; });
  offer(c, 'nineteenth', c.id === 'queue' && stands && !over(c, 'count/ran') && !c.used('nineteenth'));
  if (c.used('nineteenth') && mark(c, 'count/handed')) { c.act({ signal: 'count/handed' }); c.act({ give: 'ammo', by: 'nineteenth', at: by(LAST, 0.9, 0.7) }); }
  if (c.id === 'out') { if (cast(c, 'nineteen').length && !over(c, 'count/ran')) { tell(c, 'count/rides'); dismiss(c, 'nineteen'); } }
  else {
    if (!over(c, 'count/ran') && (hurt(c, 'nineteen') || (came && loud(c, LAST, 5)))) tell(c, 'count/ran');
    if (over(c, 'count/ran')) leave(c, 'nineteen', RAN, 4.6);
    else if (t < 5) play(c, 'nineteen', 0, [[0, 'sit', TURN, by(TURN, 3, -9)], [2.5, 'stand']], Math.max(0, t));
    else if (low(c)) play(c, 'nineteen', 0, [[0, 'duck']], 0);
    else {
      const looked = since(c, 'count/more');
      play(c, 'nineteen', 0, looked >= 0 && looked < 5 ? [[0, 'salute', LAST, BESIDE]] : [[0, 'stand', LAST, by(LAST, -9, -3.9)]], 0);
    }
  }
  // The driver. Out along the line, one finger for each, and back. Nobody counts under arrows.
  const leg = counters['count/leg'] ?? 0, walk = (way: Vec3[], pace: number) => goes(c, 'tally', way, pace) && (delete counters['tally/leg'], true);
  if (c.id !== 'queue') { if (leg && leg !== 9) { counters['count/leg'] = 9; delete counters['tally/leg']; } if (leg === 9 && walk(at(c) > COUNTS[1][0] ? BACK : BACK.slice(1), 4)) counters['count/leg'] = 0; return; }
  if (low(c)) return;
  if (!leg) {
    const home = since(c, 'count/home');
    if (t > 6 && (home < 0 || home > 15)) { counters['count/leg'] = 1; again(c, 'count/again'); }
  } else if (leg === 1) {
    if (walk(COUNTS, 1.15)) { counters['count/leg'] = 2; counters['count/end'] = c.tick; again(c, stands && !over(c, 'count/handed') ? 'count/more' : 'count/right'); }
  } else if (leg === 2) { if (since(c, 'count/end') > 6) counters['count/leg'] = 3; }
  else if (walk(BACK, 1.35)) { counters['count/leg'] = 0; again(c, 'count/home'); }
}

// ---- 2. The shelter at the bend. Somebody has waited for their own number since yesterday. This bus is not it.
/** The bench, the board on the shelter's wall with the number on it, and the kerb in front. */
export const BENCH: Vec3 = [-566.4, 13.8, -37.9], CARD: Vec3 = [-569, 14.9, -42], KERBSIDE: Vec3 = [-564.4, 13.8, -40.4];
/** Her feet when she has got up, in front of the bench. */
export const STOOD: Vec3 = by(BENCH, 0.62, -0.38);
/** Past the other bench and round the board, never through the glass behind her. */
const ABOARD: Vec3[] = [[-568.6, 13.8, -43.8], ...COUNTS.slice(0, 2).reverse(), by(DOOR, 0.5, 0.7)], HOME: Vec3[] = [[-561, 13.8, -37], [-553, 13.6, -44], [-547, 13.8, -50]];
/** Is she on the bench, or on her way up from it or down to it? */
export const seated = (at: ArrayLike<number>) => flat(at, BENCH) < 0.69;
/** Up from the bench or down on it: a third of a second over its edge, feet on the floor and not on the seat. True: done. */
function sit(c: C, down: boolean): boolean {
  const p = c.prop('waiter')!, [x, , z] = p.position, to = down ? BENCH : STOOD, d = flat(p.position, to);
  if (d < 0.01) return true;
  const k = Math.min(1, 0.075 / d);
  p.position = [x + (to[0] - x) * k, host(c).world.groundHeight(STOOD[0], STOOD[2], BENCH[1] + 0.5), z + (to[2] - z) * k];
  return false;
}
function number(c: C) {
  const on = seated(c.prop('waiter')!.position);
  const left = over(c, 'number/gone'), up = over(c, 'number/up');
  offer(c, 'card', c.id === 'queue' && !up && !left);
  if (c.used('card') && !up && !left) { tell(c, 'number/up'); return; }
  if (up) {
    if (over(c, 'number/aboard') || since(c, 'number/up') < 3) return;
    if (mark(c, 'number/thanks')) c.act({ reward: 'heal', at: by(BENCH, 0.5, -0.8) });
    if (c.id !== 'out' && on) { sit(c, false); return; }
    if (c.id === 'out' || goes(c, 'waiter', ABOARD, c.id === 'tower' ? 2.2 : 1.05)) tell(c, 'number/aboard');
    return;
  }
  if (left) { if (on) sit(c, false); else goes(c, 'waiter', HOME, 1.5); return; }
  const scare = since(c, 'number/ducks');
  if (loud(c, BENCH, 11) && (scare < 0 || scare > 9)) {
    // Once, twice. The third time it is enough, number or not.
    const n = (c.counters.scares = (c.counters.scares ?? 0) + 1);
    again(c, 'number/ducks');
    if (n > 2) tell(c, 'number/gone');
    return;
  }
  if (scare >= 0 && scare < 8) return;
  // Up, to the kerb, one look at the front of that bus, and back to the bench.
  const u = (since(c, 'life') % 44);
  const out = u > 22 && u < 34;
  if (on || (!out && flat(c.prop('waiter')!.position, STOOD) < 0.05)) sit(c, !out);
  else walks(c, 'waiter', out ? KERBSIDE : STOOD, 0.9);
}

// ---- 3. The parapet over the loop. Whoever used to sell the tickets here sees them bend their bows, and says so before it hurts.
/** Two places at the wall, and a saucepan on it. */
export const POSTS: Vec3[] = [edge(-4, -1.4, 21.29), edge(-9, -1.4, 21.29)], PAN: Vec3 = edge(-5.2, -0.75, 22.3);
const WARNING = 4.5;
function lookout(c: C) {
  const gone = over(c, 'look/leaves');
  const quiet = since(c, 'look/pan');
  if (c.id !== 'queue' && c.id !== 'rain') tell(c, 'look/leaves');
  if (gone) { offer(c, 'pan', false); goes(c, 'attendant', [edge(-11, -4, 21.29), edge(-13, -14, 21.29), edge(-13.5, -24, 21.29)], 3.4); return; }
  const shy = since(c, 'look/hides'), hides = shy >= 0 && shy < 40;
  if (loud(c, POSTS[0], 9) && !hides) { again(c, 'look/hides'); return; }
  // Everybody below who does not know yet that there is anybody turns round to a saucepan. It can be struck again after nine seconds.
  if (c.counters['pan/there'] && !c.prop('pan')!.active) { c.counters['pan/there'] = 0; again(c, 'look/pan'); lure(host(c), [PAN[0], 14.6, PAN[2]], 30); }
  else { const there = c.id === 'queue' && (quiet < 0 || quiet > 9); offer(c, 'pan', there); c.counters['pan/there'] = there ? 1 : 0; }
  if (hides) return;
  // The same clock as the arrows in crowd.ts, a little earlier.
  const age = since(c, 'volley'), due = pauseOf(c);
  if (c.id === 'queue' && c.big === '' && !held(c) && age >= due - WARNING && ids.some((id) => queued(c, id))) { const said = since(c, 'look/warns'); if (said < 0 || said > WARNING + 2) again(c, 'look/warns'); }
  walks(c, 'attendant', since(c, 'life') % 34 < 17 ? POSTS[0] : POSTS[1], 1.1);
}

// ---- 4. Matthews Street. There is nobody on it, and there will be nobody on it. The sign says wait.
/** The two kerbs, the post with the button, and the sign on the other side. */
export const NEAR: Vec3 = [-513, 8, -78], FAR: Vec3 = [-499, 7.4, -78], BUTTON: Vec3 = [-513.9, 9, -76.2], SIGN: Vec3 = [-498.2, 9.9, -80.2];
const WHITE = 10, RED = 34, OFF: Vec3[] = [[-499, 7.3, -92], [-502, 7.6, -112]];
const rank = (side: Vec3, k: number): Vec3 => by(side, side === NEAR ? -0.35 * (k > 0 ? 1 : 0) : 0.35 * (k > 0 ? 1 : 0), [-0.2, -1.2, 0.8][k]);
function crossing(c: C) {
  const { counters } = c, dark = over(c, 'cross/dark'), t = since(c, 'cross/white'), going = since(c, 'cross/done') > WHITE + 3;
  if (!over(c, 'cross/red')) again(c, 'cross/red');
  offer(c, 'sign', !dark);
  offer(c, 'button', !dark && !over(c, 'cross/pressed') && cast(c, 'cross').length > 0);
  if (c.used('sign') && !dark) tell(c, 'cross/dark');
  if (!dark && c.used('button') && mark(c, 'cross/pressed')) c.act({ signal: 'cross/pressed' });
  if (cast(c, 'cross').length && !over(c, 'cross/angry') && !going && (hurt(c, 'cross') || [0, 1].some((k) => loud(c, k ? FAR : NEAR, 20)))) tell(c, 'cross/angry');
  const white = !dark && t >= 0 && t < WHITE, red = since(c, 'cross/red'), angry = over(c, 'cross/angry');
  if (!dark && !white) {
    // The button works for anybody. It only takes its time with those who press it every nine seconds.
    const soon = over(c, 'cross/pressed') && !over(c, 'cross/done') ? 1.5 : angry && !over(c, 'cross/up') ? 6 : RED;
    if (t >= WHITE && red > t) { again(c, 'cross/red'); return; }
    if (red > soon) { again(c, 'cross/white'); counters['cross/side'] = 1 - (counters['cross/side'] ?? 0); if (over(c, 'cross/pressed')) mark(c, 'cross/done'); }
  }
  if (angry) {
    // At war with somebody on the other side of the road, and it is still red.
    if (white && mark(c, 'cross/up')) { rise(c, 'cross'); return; }
    if (dark && hurt(c, 'cross')) mark(c, 'cross/flee');
    if (over(c, 'cross/flee')) { leave(c, 'cross', OFF, 4); return; }
    const who = c.nearest(NEAR)?.position ?? SIGN, does: Step[] = [[0, 'shout', undefined, who], [2, 'point', undefined, SIGN], [4, 'shout', undefined, who]];
    cast(c, 'cross').forEach((_, k) => play(c, 'cross', k, k ? [[0, k === 1 ? 'salute' : 'point', undefined, k === 1 ? who : SIGN]] : does, since(c, 'cross/angry') % 6));
    return;
  }
  const side = counters['cross/side'] ? FAR : NEAR, other = side === NEAR ? FAR : NEAR;
  // Somebody has pressed it for them. Nobody has told them what to do when it works.
  if (going) { leave(c, 'cross', OFF, 2.3); return; }
  for (let k = 0; k < 3; k++) {
    const at = rank(side, k), looks = by(other, 0, 0.6 * k - 0.6);
    const waits: Step[] = k === 0 ? [[0, 'stand', at, looks], [5, 'work', undefined, side === NEAR ? BUTTON : SIGN], [6.4, 'stand', undefined, looks]] : k === 1 ? [[0, 'stand', at, looks]] : [[0, 'stand', at, looks], [6.6, 'point', undefined, looks], [8, 'stand', undefined, looks]];
    play(c, 'cross', k, waits, since(c, 'life') % 9, 1.75);
  }
}

// ---- 5. The ramp of the garage. The cook of the camp at the taco place has sent the cart: deck two, at five. It has been empty for a week.
export const FOOT: Vec3 = [-616.7, 14.21, -27.7], CREST: Vec3 = [-641, 17.67, -52.2];
const LONG = flat(FOOT, CREST), DOWN: Vec3[] = [FOOT, [-607, 14.05, -16.5], [-597, 14.05, -27]], AT_FOOT = 1.2;
/** What lies flat on the ground is behind the ground for the engine. The cart is offered at its handle. */
export const HAND = 0.9;
function soup(c: C) {
  const { counters } = c, pot = c.prop('soup')!, [i] = cast(c, 'porter'), v = host(c).s.army.view;
  offer(c, 'soup', c.id === 'queue' && !over(c, 'soup/rolls'));
  if (c.used('soup') && mark(c, 'soup/rolls')) c.act({ signal: 'soup/rolls' });
  if (over(c, 'soup/rolls')) {
    // Down it goes by itself, faster and faster, and whoever stands in its way sits down.
    if (!over(c, 'soup/crash')) {
      const left = counters['soup/left'] ?? Math.max(AT_FOOT, flat(pot.position, FOOT)), speed = (counters['soup/speed'] = Math.min(8, (counters['soup/speed'] ?? 0.6) + 2.2 / 30)), now = Math.max(0, left - speed / 30), k = now / LONG;
      counters['soup/left'] = now;
      const x = FOOT[0] + (CREST[0] - FOOT[0]) * k, z = FOOT[2] + (CREST[2] - FOOT[2]) * k;
      pot.position = [x, host(c).world.groundHeight(x, z, pot.position[1]) + HAND, z];
      const a = host(c).s.army;
      for (let j = 0; j < v.count; j++) if (a.hp[j] > 0 && !v.pose[j] && !v.engine[j] && !a.boss[j] && Math.abs(v.y[j] + HAND - pot.position[1]) < 1.5 && flat([v.x[j], 0, v.z[j]], pot.position) < 1.1) a.stun[j] = Math.max(a.stun[j], 45);
      if (!now) { tell(c, 'soup/crash'); lure(host(c), [...FOOT], 30); c.act({ reward: 'heal', at: by(FOOT, 0.9, 0.9) }); }
    }
    if (i !== undefined && !hurt(c, 'porter')) { if (since(c, 'soup/rolls') > 1) leave(c, 'porter', DOWN, over(c, 'soup/flees') ? 4 : 2.6); else play(c, 'porter', 0, [[0, 'shout', undefined, FOOT]], 0); }
    return;
  }
  if (i === undefined) return;
  if (!over(c, 'soup/flees') && (hurt(c, 'porter') || loud(c, [v.x[i], v.y[i], v.z[i]], 16))) tell(c, 'soup/flees');
  if (over(c, 'soup/flees')) { leave(c, 'porter', DOWN, 4); return; }
  // Somebody hungry. He takes the lid off, and there is nothing in it.
  if (seen(c, [v.x[i], v.y[i], v.z[i]], 4.5) && !over(c, 'soup/empty')) tell(c, 'soup/empty');
  const shows = since(c, 'soup/empty');
  if (shows >= 0 && shows < 4) { play(c, 'porter', 0, [[0, 'work', undefined, pot.position], [2, 'point', undefined, pot.position]], shows); return; }
  const leg = counters['soup/leg'] ?? 0, goal = leg === 1 || leg === 2 ? CREST : FOOT, waits = leg === 0 || leg === 2;
  if (waits) {
    counters['soup/since'] ??= c.tick;
    const t = since(c, 'soup/since');
    play(c, 'porter', 0, leg ? [[0, 'stand', undefined, by(CREST, -9, -9)], [2, 'shout', undefined, by(CREST, -9, -9)], [4, 'work', undefined, pot.position], [6, 'stand', undefined, by(CREST, 5, -9)]] : [[0, 'stand', undefined, by(FOOT, 9, 9)], [2, 'work', undefined, pot.position]], t);
    if (t > (leg ? 9 : 6)) { counters['soup/leg'] = (leg + 1) % 4; delete counters['soup/since']; again(c, leg ? 'soup/down' : 'soup/up'); }
    return;
  }
  if (towards(c, i, goal, 1.25)) counters['soup/leg'] = (leg + 1) % 4;
  else v.anim[i] = anim.carry;
  // The cart is always on the side he walks towards. It swings round when he turns.
  const dx = -Math.sin(v.yaw[i]), dz = -Math.cos(v.yaw[i]), x = pot.position[0] + (v.x[i] + dx * 1.15 - pot.position[0]) * 0.12, z = pot.position[2] + (v.z[i] + dz * 1.15 - pot.position[2]) * 0.12;
  pot.position = [x, host(c).world.groundHeight(x, z, v.y[i] + 0.7) + HAND, z];
}

// ---- 6. Four parking bays, one below the roof. Last night four people lived here, and took their shoes off at the white line.
export const BAYS: Vec3 = edge(2, -33, 21.29), KETTLE: Vec3 = edge(3.2, -32.4, 21.29), MAT: Vec3 = edge(-0.6, -30.6, 21.29);
function flatshare(c: C) {
  const there = c.id === 'queue' || c.id === 'rain';
  offer(c, 'kettle', there && !over(c, 'camp/tea') && !over(c, 'camp/spilt'));
  offer(c, 'mat', there && !over(c, 'camp/key'));
  if (c.used('kettle') && mark(c, 'camp/tea')) { c.act({ signal: 'camp/tea' }); c.act({ give: 'heal', by: 'kettle', at: by(KETTLE, 0.6, 0.2) }); }
  if (c.used('mat') && mark(c, 'camp/key')) { c.act({ signal: 'camp/key' }); c.act({ give: 'ammo', by: 'mat', at: edge(5.4, -36, 21.29) }); }
  if (!over(c, 'camp/tea') && loud(c, KETTLE, 7)) tell(c, 'camp/spilt');
  // On their way down they come past here, and nobody runs to a bus in socks.
  if ((c.counters['way/deck'] ?? 0) > 17) tell(c, 'camp/shoes');
}

// ---- 7. The deck below that. The lamps there go on when somebody moves. One man has found out that they see him.
export const LAMPS: Vec3[] = [0, 1, 2, 3].map((k) => edge(0 + 8 * k, -30, 17.67)), FUSE: Vec3 = edge(-7.5, -35.6, 18.9), GIFTS: Vec3 = edge(8, -33.4, 17.67);
/** How long a lamp burns after the last step below it. */
export const BURNS = 8;
const VERGE: Vec3[] = [edge(26, -31, 17.67), edge(38, -30, 17.67)];
const moving = (p: { velocity: Vec3 }) => Math.hypot(p.velocity[0], p.velocity[2]) > 0.6;
function lamps(c: C) {
  const { counters } = c, a = host(c).s.army, v = a.view, off = over(c, 'lamp/off'), [i] = cast(c, 'lamp');
  offer(c, 'fuse', c.id === 'queue' && !off);
  if (c.used('fuse') && !off) { tell(c, 'lamp/off'); return; }
  // For everybody alike: whoever walks here is seen from the stairs, and sees who walks here.
  const light = (k: number) => { const t = since(c, 'bay/' + k); if (!over(c, 'lamp/off') && (t < 0 || t > 1.5)) again(c, 'bay/' + k); };
  if (!off && c.tick % 6 === 0) LAMPS.forEach((at, k) => {
    const under = (x: number, y: number, z: number) => Math.abs(y - at[1]) < 1.8 && Math.hypot(x - at[0], z - at[2]) < 5;
    if (c.players.some((p) => p.health > 0 && moving(p) && under(...p.position))) { light(k); return; }
    for (let j = 0; j < v.count; j++) if (a.hp[j] > 0 && (v.anim[j] === anim.walk || v.anim[j] === anim.run) && under(v.x[j], v.y[j], v.z[j])) { light(k); return; }
  });
  if (i === undefined) return;
  if (!over(c, 'lamp/flees') && (hurt(c, 'lamp') || loud(c, [v.x[i], v.y[i], v.z[i]], 16))) tell(c, 'lamp/flees');
  if (over(c, 'lamp/flees')) { leave(c, 'lamp', VERGE, 4); return; }
  if (off) { if (since(c, 'lamp/off') < 3) play(c, 'lamp', 0, [[0, 'shout', undefined, FUSE]], 0); else leave(c, 'lamp', VERGE, 2); return; }
  const s = since(c, 'life'), k = Math.floor(s / 30) % 4, t = s % 30, at = LAMPS[k], guest = seen(c, [v.x[i], v.y[i], v.z[i]], 7);
  if (guest && !over(c, 'lamp/met')) tell(c, 'lamp/met');
  const met = since(c, 'lamp/met');
  if (met >= 0 && !over(c, 'lamp/both') && guest) {
    // First he points at it. Then nobody moves. If the other one can do that too, it goes out for both of them.
    counters['lamp/still'] = moving(guest) ? 0 : (counters['lamp/still'] ?? 0) + 1;
    if (counters['lamp/still'] > 30 * 10) { tell(c, 'lamp/both'); c.act({ reward: 'heal', at: by([v.x[i], v.y[i], v.z[i]], 0.6, 0.6) }); }
    play(c, 'lamp', 0, [[0, 'point', undefined, by(at, 0, 0, 3)], [2.5, 'salute', undefined, guest.position]], met);
    return;
  }
  const both = since(c, 'lamp/both');
  if (both >= 0 && both < 5) { play(c, 'lamp', 0, [[0, 'cheer']], 0); return; }
  play(c, 'lamp', 0, [[0, 'stand', at], [7, 'salute'], [17, 'cheer'], [19, 'pray'], [26, 'stand']], t);
  if (t >= 17 && t < 17.04) light(k);
}

// ---- 8. The hall on the second floor. Tomorrow they are to go by bus. Tonight they learn it, on six chairs.
export const CABIN: Vec3 = [-525, 9.56, -9];
/** Two and two, looking east. The last on the left is free. */
export const SEATS: Vec3[] = [[0, 0.6], [-1.15, -0.6], [-1.15, 0.6], [-2.3, -0.6], [-2.3, 0.6], [0, -0.6]].map(([x, z]) => by(CABIN, x, z));
export const FREE = SEATS[4], WHEEL: Vec3 = by(CABIN, 1.7, -0.6), STEP: Vec3 = by(CABIN, 1.3, 1.9);
/** Whoever talks stands beside the chair at the wheel: it has a body, and nobody stands in it. */
const STANDS = by(WHEEL, 0.1, 0.65);
const waiting = (k: number): Vec3 => by(STEP, 0.2, 0.9 + 0.8 * k), AHEAD: Vec3 = by(CABIN, 20, 0), DRILL = 52, MARCH: Vec3[] = [[-519, 9.56, -20], [-512, 9.56, -32], [-506, 9.56, -42]];
function drill(c: C) {
  const t = since(c, 'life') % DRILL, group = 'drill', stop = since(c, 'drill/stop');
  offer(c, 'seat', (c.id === 'rain' || c.id === 'queue') && !over(c, 'drill/guest') && !over(c, 'drill/stop') && cast(c, group).length === 5);
  if (!cast(c, group).length) return;
  if (stop < 0 && (hurt(c, group) || loud(c, CABIN, 20))) { tell(c, 'drill/stop'); return; }
  if (stop >= 0) {
    // They get off the way they have learnt it, one after another, whatever happens.
    if (stop < 7) { play(c, group, 0, [[0, 'shout', STANDS, CABIN], [1.5, 'point', undefined, STEP]], stop); for (let k = 0; k < 4; k++) play(c, group, k + 1, [[0, 'sit', undefined, AHEAD], [0.6 + 0.9 * k, 'stand', STEP, waiting(0)], [2.2 + 0.9 * k, 'stand', waiting(3 - k), AHEAD]], stop, 2.6); }
    else leave(c, group, MARCH, 3.6);
    return;
  }
  if (c.used('seat') && mark(c, 'drill/guest')) { c.act({ signal: 'drill/guest' }); c.act({ give: 'heal', by: 'seat', at: by(FREE, -0.8, 0.2) }); }
  const guest = seen(c, CABIN, 7);
  if (guest) tell(c, 'drill/met');
  const met = since(c, 'drill/met'), sat = since(c, 'drill/guest');
  // The driver. Whoever comes in is a passenger, and there is a seat left.
  if (sat >= 0 && sat < 4) play(c, group, 0, [[0, 'salute', STANDS, FREE]], 0);
  else if (met >= 0 && met < 4) play(c, group, 0, [[0, 'point', STANDS, FREE]], 0);
  else play(c, group, 0, [[0, 'point', STANDS, STEP], [13, 'sit', WHEEL, AHEAD], [36, 'point', STANDS, STEP]], t);
  // One curve to the left, one to the right. All of them lean into it on their seats, and whoever does not hold on has not understood it.
  for (let k = 0; k < 4; k++) play(c, group, k + 1, [[0, 'stand', waiting(k), STEP], [3 + 2 * k, 'stand', STEP, SEATS[k]], [4.6 + 2 * k, 'sit', SEATS[k], AHEAD], [21.5, 'sit', undefined, by(CABIN, 0, -9)], [24, 'sit', undefined, AHEAD], [28.5, 'sit', undefined, by(CABIN, 0, 9)], [31, 'sit', undefined, AHEAD], [35 + 2 * k, 'stand', STEP, waiting(k)], [37 + 2 * k, 'stand', waiting(k), STEP]], t);
}

// ---- 9. The way to the ballroom. They went in out of the rain and left their bags to keep their places.
export const CASES: Vec3[] = Array.from({ length: 11 }, (_, k): Vec3 => [-554.2 + 0.645 * k, 14.27, -16.5 - 0.54 * k]);
function luggage(c: C) {
  offer(c, 'case', (c.id === 'rain' || c.id === 'queue') && !over(c, 'cases/open'));
  if (c.used('case') && mark(c, 'cases/open')) { c.act({ signal: 'cases/open' }); c.act({ give: 'ammo', by: 'case', at: by(CASES[10], -0.7, 0) }); }
  if (loud(c, CASES[5], 7) && !over(c, 'cases/fall')) { tell(c, 'cases/fall'); lure(host(c), [...CASES[5]], 16); }
  // The nine have come past and taken theirs. Two are left, and nobody knows whose they are.
  if ((c.counters['way/ballroom'] ?? 0) > 38) tell(c, 'cases/taken');
}

// ---- 10. A stop on the way to Comanche. A priest has found the book of hours of this place, and it hangs in a glass case.
const ROAD: Vec3 = [-649.8, 7.1, 109.5], D: Vec3 = [0.756, 0, 0.655], N: Vec3 = [-0.655, 0, 0.756];
const spot = (along: number, back: number): Vec3 => [ROAD[0] + D[0] * along + N[0] * back, ROAD[1] + 0.28 * back, ROAD[2] + D[2] * along + N[2] * back];
export const STOP = spot(0, 0), HOURS: Vec3 = spot(-2.6, 1.2), KERB = [0, 1, 2, 3].map((k) => spot(-1.2 + 1 * k, 0.2)), PEWS = [0, 1, 2, 3].map((k) => spot(-1.4 + 0.75 * k, 2.2));
const UPROAD = spot(-30, -4), AFTER: Vec3[] = [spot(14, 1.5), spot(30, 2)];
function hours(c: C) {
  const t = since(c, 'life') % 46, group = 'hours', { counters } = c;
  offer(c, 'timetable', c.id === 'out' && !over(c, 'hours/torn') && !over(c, 'hours/flee') && cast(c, group).length > 0);
  if (!cast(c, group).length) return;
  if (!over(c, 'hours/flee') && (hurt(c, group) || loud(c, STOP, 15))) tell(c, 'hours/flee');
  const flees = since(c, 'hours/flee');
  if (flees >= 0) { if (flees < 2.2) for (let k = 0; k < 4; k++) play(c, group, k, [[0, 'duck']], 0); else leave(c, group, AFTER, 4.4); return; }
  if (c.used('timetable') && mark(c, 'hours/torn')) c.act({ signal: 'hours/torn' });
  const torn = since(c, 'hours/torn');
  if (torn >= 0) {
    // Without it nobody knows when. So they go after the bus.
    if (torn < 5) for (let k = 0; k < 4; k++) play(c, group, k, [[0, k ? 'stand' : 'shout', undefined, HOURS], [2.5, k === 2 ? 'point' : 'stand', undefined, spot(30, -4)]], torn);
    else leave(c, group, AFTER, 2.4);
    return;
  }
  const bus = c.id === 'out' ? c.vehicle('second') ?? c.vehicle('coach') : undefined, far = bus ? flat(bus.position, STOP) : 1e9;
  if (far < 45) tell(c, 'hours/comes');
  if (over(c, 'hours/comes') && !over(c, 'hours/went') && far < 13) counters['hours/passes'] = 1;
  if (counters['hours/passes'] && far > 24) tell(c, 'hours/went');
  const went = since(c, 'hours/went');
  if (over(c, 'hours/comes') && went < 0) {
    // It comes. All this time it has been true.
    for (let k = 0; k < 4; k++) play(c, group, k, [[0, far < 20 ? 'kneel' : k ? 'salute' : 'shout', KERB[k], bus!.position]], 0, 2.4);
    return;
  }
  if (went >= 0 && went < 9) { for (let k = 0; k < 4; k++) play(c, group, k, [[0, k ? 'cheer' : 'work', undefined, k ? spot(30, -4) : HOURS], [5, 'stand', undefined, spot(30, -4)]], went); return; }
  play(c, group, 0, [[0, 'work', spot(-2.4, 0.5), HOURS], [19, 'shout', undefined, PEWS[1]], [22, 'point', KERB[0], UPROAD], [37, 'stand', undefined, KERB[2]], [39, 'work', spot(-2.4, 0.5), HOURS]], t);
  for (let k = 1; k < 4; k++) play(c, group, k, [[0, k === 2 ? 'pray' : 'sit', PEWS[k], STOP], [20 + 0.4 * k, 'stand', KERB[k], UPROAD], [25, 'salute', undefined, UPROAD], [36, 'stand', undefined, KERB[0]], [38.5 + 0.4 * k, 'sit', PEWS[k], STOP]], t);
}

const SCENES: [group: string | null, does: (c: C) => void][] = [['nineteen', count], [null, number], [null, lookout], ['cross', crossing], ['porter', soup], [null, flatshare], ['lamp', lamps], ['drill', drill], [null, luggage], ['hours', hours]];
const OURS = new Set(SCENES.flatMap(([group]) => (group ? [group] : [])));
/** Somebody who is only drawn: a place in the world, and nothing to press. */
const person = (id: string, at: Vec3) => ({ id, at, via: 'use' as const, radius: 0.1, actions: [] as Action[] });
export const lifeProps = [
  person('tally', DOOR), person('waiter', BENCH), person('attendant', POSTS[0]),
  { id: 'nineteenth', says: 'Let him stay', at: by(LAST, 0, 0, 0.9), via: 'use' as const, radius: 2, work: 0.8, actions: [] as Action[] },
  { id: 'card', says: 'Hang up the number', at: CARD, via: 'use' as const, radius: 2.2, work: 0.6, actions: [] as Action[] },
  { id: 'pan', says: 'Bang the pan', at: PAN, via: 'use' as const, radius: 2.2, actions: [] as Action[] },
  { id: 'button', says: 'Press the button', at: BUTTON, via: 'use' as const, radius: 2, actions: [] as Action[] },
  { id: 'soup', says: 'Let the cart go', at: by(FOOT, -0.9, -0.9, HAND + 0.13), via: 'use' as const, radius: 2.2, work: 0.4, actions: [] as Action[] },
  { id: 'kettle', says: 'Drink', at: by(KETTLE, 0, 0, 0.6), via: 'use' as const, radius: 2, work: 1.2, actions: [] as Action[] },
  { id: 'mat', says: 'Lift the mat', at: by(MAT, 0, 0, 0.5), via: 'use' as const, radius: 1.8, actions: [] as Action[] },
  { id: 'fuse', says: 'Pull the fuse', at: FUSE, via: 'use' as const, radius: 2.2, actions: [] as Action[] },
  { id: 'seat', says: 'Sit down', at: by(FREE, 0, 0, 0.7), via: 'use' as const, radius: 1.6, actions: [] as Action[] },
  { id: 'case', says: 'Open the case', at: by(CASES[10], 0, 0, 0.6), via: 'use' as const, radius: 2, work: 0.8, actions: [] as Action[] },
  { id: 'timetable', says: 'Take the page', at: by(HOURS, 0, 0, 1.3), via: 'use' as const, radius: 2.4, work: 0.6, actions: [] as Action[] },
  { id: 'sign', at: SIGN, via: 'shot' as const, radius: 0.45, actions: [] as Action[] },
];
export const lifeSetup: Action[] = [
  one('nineteen', 'levy', TURN),
  one('cross', 'sergeant', rank(NEAR, 0)), one('cross', 'manAtArms', rank(NEAR, 1)), one('cross', 'levy', rank(NEAR, 2)),
  one('porter', 'porter', FOOT), one('lamp', 'penitent', LAMPS[0]), { reward: 'ammo', at: GIFTS },
  one('drill', 'sergeant', WHEEL, -Math.PI / 2), ...[0, 1, 2, 3].map((k) => one('drill', 'levy', waiting(k))),
  one('hours', 'priest', spot(-2.4, 0.5)), ...[1, 2, 3].map((k) => one('hours', k === 2 ? 'penitent' : 'levy', PEWS[k])), { reward: 'heal', at: spot(2.6, 2.2) },
  ...lifeProps.filter((p) => p.via === 'use').map(({ id }): Action => ({ setProp: id, active: false })),
];
/** All of them, every tick, in every act but the last. */
export function life(c: C) {
  // The stage counts the rounds from the same tick.
  if (mark(c, 'life')) { c.act({ signal: 'life/begins' }); for (const [group] of SCENES) if (group) engage(c, group); }
  // A bottle in the dark sends a man to look, and the engine then walks him back to where he was. These have their own ways to go.
  const { s } = host(c);
  if (s.lures.length) s.lures = s.lures.filter((l) => !OURS.has(s.army.groups[s.army.group[l.slot]]) || !s.army.view.pose[l.slot]);
  for (const [, does] of SCENES) does(c);
}
