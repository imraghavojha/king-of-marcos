import { Button, type Vec3 } from '../../../src/shared/types.ts';
import { offer } from '../../../src/sim/offers.ts';
import { lure } from '../../../src/sim/lure.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, booth, COAT, FLOOR, HALF, hall, inHall, LAKE, MID, underBallroom } from './places.ts';
import { beat, calm, cue, does, faces, flat, heal, move, nearest, on, pressed, squad, up, violence, type C } from '../06-home-court/small.ts';
import { say } from './talk.ts';

// Ten small things that would happen on this New Year's morning if nobody came. Each runs by itself, none is needed, and
// none of these men begins a fight. NOTES.md has one line for each: why, what goes on, what one can do, what stays.
// ---- 1 The ticket booth. She came for the early shift, and then the lake was full of lamps.
export const SHUTTER: Vec3 = [booth[0] - 1.1, booth[1] + 0.9, booth[2] + 0.4];
export function ticket(c: C) {
  const k = c.counters;
  k.ticket ??= c.tick;
  if (k['ticket/bolted'] !== undefined) return;
  if (violence(c, booth, 45)) { mark(c, 'ticket/bolted'); on(c, 'shutter', false); cue(c, 'booth/dark'); return cue(c, 'booth/bolts'); }
  // The light is out as long as somebody is about, and is lit again ten seconds after the last of them.
  if (c.near('booth', 13)) { if (k['ticket/dark'] === undefined) cue(c, 'booth/dark'); k['ticket/dark'] = c.tick; }
  else if (since(c, 'ticket/dark') > 10) { delete k['ticket/dark']; cue(c, 'booth/light'); }
  else if (k['ticket/dark'] === undefined && beat(c, 'ticket', 20, 8)) cue(c, 'booth/looks');
  if (pressed(c, 'shutter')) { k['ticket/knocks'] = (k['ticket/knocks'] ?? 0) + 1; k['ticket/knock'] = c.tick; on(c, 'shutter', false); cue(c, 'booth/knock'); }
  const t = since(c, 'ticket/knock');
  if (t > 1.4 && k['ticket/knocks'] === 1 && mark(c, 'ticket/says')) cue(c, 'booth/looks');
  if (t > 1.8 && k['ticket/knocks'] === 1) say(c, 'ticket');
  if (t > 1.4 && k['ticket/knocks'] === 2 && mark(c, 'ticket/gives')) { cue(c, 'booth/gives'); c.act({ reward: 'heal', at: [booth[0] - 2, booth[1] - 0.2, booth[2] + 0.9] }); }
  // A third time she does not open.
  on(c, 'shutter', t < 0 || t > 3.5);
}

// ---- 2 Shoes on the shore. At midnight eight people went for the New Year's swim. See the stage and `setup`.
export const SHOES: Vec3 = [887, -37.15, -504.5];
export const BOTTLES: Vec3[] = [[888.6, -37.05, -503.4], [889.4, -37, -501.6]];

// ---- 3 Bread. He gave one of them a crust yesterday.
export const CRUMBS: Vec3 = hall(-25.5, -1.4, -13);
export const GRASS: Vec3[] = [hall(-31, -1.9, -22), hall(-24.5, -2.2, -18), hall(-31, -1.6, -14.5)];
const flockAt = (c: C): Vec3 => [c.counters['flock/x'], 0, c.counters['flock/z']];
export function flock(c: C) {
  const k = c.counters, man = calm(c, 'feeder');
  if (k['flock/gone'] !== undefined || (k['flock/x'] === undefined && !man)) return;
  if (k['flock/x'] === undefined) { [k['flock/x'], , k['flock/z']] = [man!.at[0] + 2, 0, man!.at[2] + 2]; k.flock = c.tick; }
  const at = flockAt(c), fed = k['flock/fed'] !== undefined ? up(c).find((p) => p.id === k['flock/whom']) ?? up(c)[0] : undefined;
  if (pressed(c, 'crumbs')) {
    const who = nearest(c, CRUMBS);
    k['flock/whom'] = who?.id ?? 0;
    mark(c, 'flock/fed');
    cue(c, 'flock/fed');
    on(c, 'crumbs', false);
  }
  else on(c, 'crumbs', !fed && !!man);
  // Up they go, and everybody who has ears looks there.
  if (violence(c, at, 60) || (!fed && up(c).some((p) => flat(p.position, at) < 5 && Math.hypot(p.velocity[0], p.velocity[2]) > fit(4.6))) || (!man && !fed)) {
    mark(c, 'flock/gone');
    cue(c, 'flock/up');
    on(c, 'crumbs', false);
    lure(host(c), [at[0], host(c).world.groundHeight(at[0], at[2], -34), at[2]], 45);
    return;
  }
  // He stops, turns round, and puts a finger to his lips. So do they. Then they come on.
  if (man && !fed) {
    if (c.tick % 600 === 270) { man.q.pause = Math.max(man.q.pause, c.tick + 100); cue(c, 'flock/hush'); k['flock/hush'] = c.tick; }
    if (since(c, 'flock/hush') >= 0 && since(c, 'flock/hush') < 3) { does(c, 'feeder', 'guard'); faces(c, 'feeder', at); }
  }
  const to = fed ? fed.position : man?.at;
  if (to && !(since(c, 'flock/hush') >= 0 && since(c, 'flock/hush') < 3.2 && !fed)) {
    const d = flat(at, to), step = Math.min(Math.max(0, d - 2.1), (fed ? 4.4 : 1.5) / 30);
    if (d > 0.1) { k['flock/x'] += ((to[0] - at[0]) / d) * step; k['flock/z'] += ((to[2] - at[2]) / d) * step; }
  }
  // With them behind you nobody comes up unseen. They get up for a stranger, never for the one with the bread.
  if (fed && c.tick % 10 === 0 && (since(c, 'flock/warns') < 0 || since(c, 'flock/warns') > 14)) {
    const { army } = host(c).s, v = army.view;
    for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !army.calm[i] && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 17) { k['flock/warns'] = c.tick; cue(c, 'flock/warns'); break; }
  }
  if (c.tick % 3 === 0) { const x = k['flock/x'], z = k['flock/z']; move(c, 'flock', [x, host(c).world.groundHeight(x, z, (to?.[1] ?? -36) + 0.6), z]); }
}

// ---- 4 The cloakroom. The sign says that wet coats are to be handed in, and he takes a sign seriously.
export const COUNTER: Vec3 = hall(13, 0.23, 1.2), RACK: Vec3 = hall(14.8, 0.23, 1.4);
export const GUEST: Vec3[] = [hall(13, 0.23, -0.2), hall(-2, 0.23, -3.2)];
/** From his counter through the hall, in its own metres: to the west past the guests, and to the east. */
// OUT: between his counter, which is solid, and the column.
const OUT = [[11.75, 1], [11.9, 0.2]], WEST = [[11.5, 0.6], [8.8, 0.9], [5.4, -1.1], [1, -2.1], [-2, -3.2]], EAST = [[14.9, 0.2], [16, 1.5], [21.7, 0.9], [30, 0]];
export const wears = (c: C, id: number) => c.counters['cowl/' + id] !== undefined;
export function cloakroom(c: C) {
  const k = c.counters, clerk = calm(c, 'clerk'), guest = calm(c, 'guest');
  if (violence(c, COUNTER, 60)) { if (mark(c, 'clerk/ducks')) cue(c, 'coat/ducks'); }
  // Whoever is not one of them and stands before him. In one of their coats he passes.
  const stranger = clerk && up(c).filter((p) => !wears(c, p.id) && Math.abs(p.position[1] - clerk.at[1]) < 2 && flat(p.position, clerk.at) < 5.5).sort((p, q) => flat(p.position, clerk.at) - flat(q.position, clerk.at))[0];
  if (k['clerk/runs'] !== undefined) {
    // He is on his way. At the end of it he runs from whoever comes after him.
    if (since(c, 'clerk/runs') > 9 && mark(c, 'clerk/away')) { c.act({ herd: 'clerk', way: null }); c.act({ group: 'clerk', pose: 'flee' }); }
  }
  else if (k['clerk/ducks'] !== undefined) {
    // Down behind his counter he used to sit for the rest of the mission, hands in his lap, while somebody with a gun climbed over him. He looks up, gets to his feet, calls, and is out of the door.
    if (stranger) mark(c, 'clerk/sees');
    const t = since(c, 'clerk/sees');
    if (t >= 0 && stranger) faces(c, 'clerk', stranger.position);
    if (t < 3.2) does(c, 'clerk', t < 0.8 ? 'sit' : t < 1.6 ? 'guard' : 'talk');
    else if (clerk && mark(c, 'clerk/runs')) { cue(c, 'coat/ducks'); lure(host(c), [...COUNTER], 45);
      // Straight away from the gun was the wall behind him: after one step he crouched at the end of his bench for good. Now out by the end of the hall where the stranger is not.
      const here = inHall([clerk.at[0], clerk.at[1], clerk.at[2]])[0], east = !!stranger && inHall(stranger.position)[0] < here;
      c.act({ group: 'clerk', pose: 'flee' });
      c.act({ herd: 'clerk', way: [...OUT, ...(east ? EAST : WEST)].map(([x, z]) => hall(x, 0.23, z)), pace: 4.2, width: 1 });
    }
  }
  else if (clerk && guest && c.big === '') {
    k['clerk/yaw'] ??= host(c).s.army.view.yaw[clerk.i];
    // Now he brings one, now he fetches it again. Either way it is hung up properly.
    const there = flat(guest.at, GUEST[0]) < 1.6;
    if (there && since(c, 'guest/there') < 0) { k['guest/there'] = c.tick; k['guest/n'] = (k['guest/n'] ?? 0) + 1; guest.q.pause = Math.max(guest.q.pause, c.tick + 170); cue(c, k['guest/n'] % 2 ? 'coat/given' : 'coat/back'); }
    if (!there && since(c, 'guest/there') > 9) delete k['guest/there'];
    const served = since(c, 'guest/there') >= 0 && since(c, 'guest/there') < 5.6;
    if (served) { does(c, 'guest', 'talk'); faces(c, 'guest', COUNTER); }
    // Somebody comes in without handing anything in. He stops and looks at him.
    if (stranger && !served) faces(c, 'clerk', stranger.position); else if (k['clerk/yaw'] !== undefined) host(c).s.army.view.yaw[clerk.i] = k['clerk/yaw'];
    does(c, 'clerk', stranger || served || since(c, 'coat/number') < 3 && since(c, 'coat/number') >= 0 ? 'talk' : 'work');
  }
  if (pressed(c, 'cowl')) {
    const g = host(c), rack = g.s.props.findIndex(p => p.id === 'cowl');
    // Only hands using this rack count. A second press in a coat cannot dress an idle friend.
    const who = nearest(c, RACK, up(c).filter(p => {
      const kit = g.s.kit[g.playerIndex(p.id)];
      if (wears(c, p.id) || !(kit.frame.buttons & Button.use)) return false;
      const hand = offer(g, p, kit)?.on;
      return hand?.[0] === 'prop' && hand[1] === rack;
    }));
    if (who) { k['cowl/' + who.id] = c.tick; k['coat/number'] = c.tick; cue(c, 'coat/taken/' + who.id); }
  }
  on(c, 'cowl', (clerk !== undefined || k['clerk/runs'] !== undefined) && c.big === '' && up(c).some((p) => !wears(c, p.id)));
}
/** In one of their coats one is one of them, from behind, in the fog, until one does something no Brother does. */
const FOOLED = ['slow', 'stairs', 'pier'];
export function disguise(c: C) {
  const k = c.counters, { s } = host(c);
  for (const p of c.players) if (wears(c, p.id) && (c.big !== '' || p.health <= 0 || p.swimming || c.posture(p.id) === 'fire' || c.posture(p.id) === 'melee')) { delete k['cowl/' + p.id]; cue(c, 'coat/off/' + p.id); }
  if (c.tick % 5) return;
  for (const id of FOOLED) {
    const m = calm(c, id);
    if (!m) continue;
    const by = up(c).filter((p) => flat(p.position, m.at) < 32), taken = by.length > 0 && by.every((p) => wears(c, p.id));
    if (m.q.calm === taken) continue;
    m.q.calm = taken;
    s.army.calm.fill(taken ? 1 : 0, m.q.first, m.q.first + m.q.count);
  }
}

/** A dance hall goes down the hill, and nobody up there has ever seen one do that. Whoever did not go with it stands and looks after it, spear or tray in hand. */
const LEFT = ['precentor', 'ushers', 'clerk', 'guest', 'feeder', 'sounder', 'waiter', 'slow', 'stairs', 'pier', 'lobbymen'];
export function emptied(c: C) {
  if (!['slides', 'flood', 'out', 'below', 'sinks'].includes(c.big) || !mark(c, 'left/stares')) return;
  const g = host(c), { s } = g, v = s.army.view;
  for (const id of LEFT) {
    const q = squad(c, id);
    if (!q) continue;
    let stays = 0;
    for (let i = q.first; i < q.first + q.count; i++) {
      const [x, y, z] = inHall([v.x[i], v.y[i], v.z[i]]);
      // Whoever is up in the room himself has other worries.
      if (s.army.hp[i] <= 0 || (y > FLOOR - 1.5 && Math.abs(x - MID) < HALF + 0.3)) continue;
      // The first slide can catch people who have yet to clear the lobby.
      if (poses[v.pose[i]] === 'flee' && underBallroom(x, y, z)) continue;
      pose(g, i, 'spectate'); s.army.calm[i] = 1; stays++;
      v.yaw[i] = Math.atan2(v.x[i] - LOWER[0], v.z[i] - LOWER[2]);
    }
    if (stays) { q.awake = false; q.calm = true; }
  }
}
/** Where the room comes to rest, for whoever looks after it. */
const LOWER: Vec3 = [861, LAKE, -524];

// ---- 5 The sounding line. Somebody has to know how deep it is before the boats go out.
export const LINE: Vec3 = hall(21.6, -3.62, -16.5);
export function sounding(c: C) {
  const k = c.counters, man = calm(c, 'sounder');
  if (c.big !== '' || !man) return on(c, 'line', false);
  k.line ??= c.tick;
  if (c.used('line')) {
    // Whoever hauls it up finds what hung on it, and he does not let it down again.
    if (mark(c, 'line/up')) { cue(c, 'line/up'); c.act({ reward: 'phone', at: hall(20.2, -3.62, -15.4) }); }
    return does(c, 'sounder', 'spectate');
  }
  on(c, 'line', true);
  const t = ((c.tick - k.line) / 30) % 46;
  // Six knots, and it should be on the ground by now. He ties on another piece. Then something takes it out of his hands.
  for (let i = 0; i < 6; i++) if (beat(c, 'line', 46, 2 + i * 3.6)) cue(c, 'line/knot');
  if (beat(c, 'line', 46, 26)) cue(c, 'line/taut');
  if (beat(c, 'line', 46, 28)) { cue(c, 'line/runs'); if (c.near(LINE, 12)) mark(c, 'line/seen'); }
  does(c, 'sounder', t < 26 ? 'work' : t < 38 ? 'guard' : 'talk');
}

// ---- 6 Two cups. He came up out of this lake, and the one who went before him did not.
export const WAITER: Vec3 = [879.6, -37.76, -513.2], CUP: Vec3 = [880.1, -37.4, -514.5];
export function cups(c: C) {
  const k = c.counters, man = calm(c, 'waiter');
  if (!man) return on(c, 'cup', false);
  k.cups ??= c.tick;
  const t = ((c.tick - k.cups) / 30) % 40, shared = since(c, 'cup/shared');
  if (pressed(c, 'cup')) {
    k['cup/shared'] = c.tick;
    heal(c, CUP, 3, 25);
    cue(c, 'cup/shared');
    on(c, 'cup', false);
  }
  // Whoever has drunk with him is shown where to go: he looks up at the windows for a while.
  if (shared >= 0 && shared < 12) { faces(c, 'waiter', areas.key.center); return does(c, 'waiter', 'talk'); }
  if (beat(c, 'cups', 40, 7)) cue(c, 'cup/pours');
  if (beat(c, 'cups', 40, 14)) cue(c, 'cup/drinks');
  if (beat(c, 'cups', 40, 27)) cue(c, 'cup/gives');
  if (beat(c, 'cups', 40, 30)) cue(c, 'cup/answers');
  faces(c, 'waiter', areas.boat.center);
  does(c, 'waiter', t > 14 && t < 19 ? 'eat' : 'sit');
  // Full until it goes into the lake.
  on(c, 'cup', t > 8 && t < 27 && (shared < 0 || shared > 40));
}

// ---- 7 The fourth bell. Somebody rowed out at night and could not bear it any longer.
export function coat(c: C) {
  const k = c.counters, off = k['coat/off'] !== undefined;
  k.coat ??= c.tick;
  if (!off && beat(c, 'coat', 7, 5)) cue(c, 'coat/knock');
  if (pressed(c, 'coat')) { mark(c, 'coat/off'); mark(c, 'coat/have'); cue(c, 'coat/have'); }
  else if (pressed(c, 'pull3')) ring(c);
  // Every stroke pulls at it. After two minutes and a half it is in the water, and the bell rings, and nobody has touched it.
  else if (!off && (since(c, 'coat') > 150 || violence(c, COAT, 9))) { mark(c, 'coat/off'); cue(c, 'coat/falls'); ring(c); }
  const swings = since(c, 'rang/coat');
  if (swings >= 0 && swings < 9 && c.tick % 24 === 0) cue(c, 'coat/rings');
  on(c, 'coat', k['coat/off'] === undefined);
  on(c, 'pull3', since(c, 'coat/off') >= 2 && (swings < 0 || swings >= 14));
}
const ring = (c: C) => { c.counters['rang/coat'] = c.tick; };

// ---- 8 The skipper. Forty years on the glass boats. He has been taking people across since three, one at a time.
export const WAY: Vec3[] = [[836, LAKE, -508], [812, LAKE, -495], [790, LAKE, -488], [768, LAKE, -479], [748, LAKE, -468], [730, LAKE, -458], [712, LAKE, -450], [697, LAKE, -442]];
const LENGTH = WAY.slice(1).reduce((n, p, i) => n + flat(p, WAY[i]), 0);
function onWay(metres: number): Vec3 {
  for (let i = 1, left = metres; i < WAY.length; i++) { const d = flat(WAY[i], WAY[i - 1]); if (left <= d) return [WAY[i - 1][0] + ((WAY[i][0] - WAY[i - 1][0]) * left) / d, LAKE, WAY[i - 1][2] + ((WAY[i][2] - WAY[i - 1][2]) * left) / d]; left -= d; }
  return WAY[WAY.length - 1];
}
export function skipper(c: C) {
  const k = c.counters;
  if (k['skipper/gone'] !== undefined) {
    // He lies flat. The skiff coasts along its channel, loses way and stays afloat.
    const t = since(c, 'skipper/gone');
    if (t <= 10 && c.tick % 3 === 0) {
      const sign = (k['skipper/leg'] ?? 0) % 2 ? -1 : 1;
      move(c, 'skiff', onWay(Math.max(0, k['skipper/m'] + sign * 1.3 * t * (1 - t / 20))));
    }
    return;
  }
  k.skipper ??= c.tick;
  k['skipper/m'] ??= 0;
  const at = onWay(k['skipper/m']), v = host(c).s.vehicles, who = nearest(c, at), d = who ? flat(who.position, at) : 99;
  // A motor at full speed or a shot, and he is in the reeds before anybody can say sorry.
  if (violence(c, at, 60) || v.some((b) => b.health > 0 && b.held === undefined && b.occupants.length > 0 && Math.abs(b.speed) > 5.4 && flat(b.position, at) < 30)) { mark(c, 'skipper/gone'); on(c, 'skiff', false); return cue(c, 'skipper/gone'); }
  // Down flat while one of theirs is near. Good to know for whoever watches him.
  const theirs = v.some((b) => b.health > 0 && b.held === undefined && b.id > 0 && !b.occupants.length && flat(b.position, at) < 14), flatNow = k['skipper/flat'] !== undefined;
  if (theirs && !flatNow) { k['skipper/flat'] = c.tick; cue(c, 'skipper/flat'); }
  if (!theirs && flatNow && since(c, 'skipper/flat') > 4) { delete k['skipper/flat']; cue(c, 'skipper/up'); }
  if (d < 14 && !flatNow && mark(c, 'skipper/waves')) cue(c, 'skipper/waves');
  if (pressed(c, 'skiff') && mark(c, 'skipper/gives')) { heal(c, at, 12, 40); cue(c, 'skipper/gives'); }
  if (k['skipper/gives'] !== undefined && k['coat/off'] === undefined) say(c, 'coat', { fresh: 5 });
  on(c, 'skiff', k['skipper/gives'] === undefined);
  // He poles, stops to listen, and poles on. For company he waits a while. At the far end he puts somebody ashore.
  const listens = (c.tick - k.skipper) % 600 > 510, waits = d < 11 && since(c, 'skipper/waves') < 15, rests = k['skipper/turns'] !== undefined && since(c, 'skipper/turns') < 9;
  if (!listens && !waits && !rests) {
    const back = (k['skipper/leg'] ?? 0) % 2 === 1;
    k['skipper/m'] = Math.min(LENGTH, Math.max(0, k['skipper/m'] + ((back ? -1 : 1) * (flatNow ? 0.8 : 1.3)) / 30));
    if (back ? k['skipper/m'] <= 0 : k['skipper/m'] >= LENGTH) { k['skipper/leg'] = (k['skipper/leg'] ?? 0) + 1; k['skipper/turns'] = c.tick; cue(c, back ? 'skipper/fetches' : 'skipper/lands'); }
  }
  if (c.tick % 3 === 0) move(c, 'skiff', at);
}

// ---- 9 Turtles on a log. They all look the same way, and it is never at you.
export const LOG: Vec3 = [664.5, LAKE, -367];
export function turtles(c: C) {
  const k = c.counters, it: Vec3 = [k['deep/x'] ?? 868, LAKE, k['deep/z'] ?? -528];
  const why = flat(it, LOG) < 10 || violence(c, LOG, 60) || up(c).some((p) => flat(p.position, LOG) < 4);
  if (why) { if (k['turtles/down'] === undefined) cue(c, 'turtles/down'); k['turtles/down'] = c.tick; }
  else if (since(c, 'turtles/down') > 12) { delete k['turtles/down']; cue(c, 'turtles/up'); }
}

// ---- 10 The lesson. Whoever cannot swim does not get into a boat, and he is afraid of the water he came out of.
export const POOL: Vec3[] = [[572, -36.87, -128], [564, -39.2, -131]], TEACHER: Vec3 = [565.2, -39, -133.4], RING: Vec3 = [575.5, -36.9, -126];
export function lesson(c: C) {
  const k = c.counters, pupil = calm(c, 'pupil'), teacher = calm(c, 'teacher');
  // One of them is hurt: the other first pulls at him, and only then looks round for who did it.
  if (!pupil || !teacher) {
    if ((pupil || teacher) && mark(c, 'lesson/over')) cue(c, 'lesson/over');
    if (k['lesson/over'] !== undefined && since(c, 'lesson/over') > 6 && mark(c, 'lesson/anger')) for (const id of ['pupil', 'teacher']) if (calm(c, id)) c.act({ group: id, pose: 'join' });
    return on(c, 'ring', false);
  }
  if (pressed(c, 'ring')) { mark(c, 'lesson/ring'); cue(c, 'lesson/ring'); }
  on(c, 'ring', k['lesson/ring'] === undefined);
  // He wears it from now on.
  if (k['lesson/ring'] !== undefined && c.tick % 3 === 0) move(c, 'ring', [pupil.at[0], Math.max(pupil.at[1] + 0.95, LAKE), pupil.at[2]]);
  if (violence(c, TEACHER, 60)) k['lesson/shot'] = c.tick;
  const wet = flat(pupil.at, POOL[1]) < 1.6, turned = since(c, 'lesson/in') >= 0;
  if (wet && !turned) { k['lesson/in'] = c.tick; k['lesson/n'] = (k['lesson/n'] ?? 0) + 1; cue(c, k['lesson/ring'] !== undefined || k['lesson/n'] % 4 === 0 ? 'lesson/floats' : 'lesson/back'); pupil.q.pause = Math.max(pupil.q.pause, c.tick + 150); }
  if (!wet && since(c, 'lesson/in') > 7) delete k['lesson/in'];
  if (since(c, 'lesson/shot') >= 0 && since(c, 'lesson/shot') < 8) { does(c, 'teacher', 'spectate'); return; }
  if (wet && since(c, 'lesson/in') < 5) { does(c, 'pupil', 'work'); faces(c, 'pupil', TEACHER); }
  faces(c, 'teacher', pupil.at);
  does(c, 'teacher', wet ? 'work' : 'talk');
  // For the ring they are let through. He says something to the men on the pier, and they sit down again.
  const guards = calm(c, 'pierMen');
  if (k['lesson/ring'] !== undefined && guards && !guards.q.calm) { guards.q.calm = true; host(c).s.army.calm.fill(1, guards.q.first, guards.q.first + guards.q.count); c.act({ group: 'pierMen', pose: 'sit' }); cue(c, 'lesson/thanks'); }
}
