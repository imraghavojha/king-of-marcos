import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, beside, coldLine, HEAD, indoors, room, round, VAN_FRONT } from './places.ts';
import { SIDE } from './lane.ts';
import { alive, bring, endSupper, finish, flat, gestures, how, over } from './table.ts';
import { beaten, rise, settle } from './boss.ts';
import { LEAD, letGo, T, upend, YET } from './sign.ts';
import { lull, slotsOf, tries, walk } from './ride.ts';
import { cutNets } from './life.ts';
import { lines } from './lines.ts';

// Around the supper: the truce in the camp, who is brought back, what follows when it is over, the cook and her van, the net.
// All memory is in the saved counters.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });

// ---- The truce in the camp
/** Groups that were told to let you through. */
const GUARDS = ['pikes', 'guard', 'warden', 'door', 'hunt'], FOLK = ['mess', 'moths', 'lamp', 'hungry', 'tailor'];
export const rude = (c: C) => c.counters.rude !== undefined;
/** Somebody has a gun up, or has used one, on the way in. Then there is a fight in the car park, and supper all the same. */
export function truce(c: C) {
  if (c.id !== 'among' || over(c)) return;
  if (!rude(c)) {
    if (host(c).s.weaponsLowered && !c.kills && !c.melee() && c.noise < 45 && !alive(c).some((p) => p.aiming)) return;
    mark(c, 'rude');
    c.act({ weaponsLowered: false });
    c.act({ pace: 'run' });
    c.act(cue('camp/rude'));
    for (const group of FOLK) c.act({ group, pose: 'flee' });
    for (const group of GUARDS) c.act({ group, pose: 'join' });
    c.counters.unease = 3;
    return;
  }
  if (since(c, 'rude') > 5 && c.tick % 20 === 0) thin(c, FOLK, 40);
  if (since(c, 'rude') > 9 && mark(c, 'rude/said')) c.act(lines.rude);
}
/** He has sat down with them. Outside they stand where they stand, and look at the window. */
export function hush(c: C) {
  if (over(c)) return;
  const first = mark(c, 'hush');
  if (first) c.act({ director: false });
  // Whoever was still on his way hears it when he arrives.
  if (!rude(c) || (!first && c.tick % 30)) return;
  for (const group of new Set(host(c).s.army.groups)) if (group && !/^eater|^rig|^cook|^life/.test(group)) c.act({ group, pose: 'guard' });
  if (first) c.act(cue('camp/hush'));
}
/** Somebody who stops in the doorway, or in the kitchen, is still a guest. He calls once, and then they show him the bench. */
export function usher(c: C) {
  if (c.id !== 'supper' || c.big !== '' || over(c)) return;
  const armed = alive(c).some((p) => p.aiming) || c.melee() || c.noise > 45;
  if (armed && mark(c, 'usher/armed')) c.counters.unease = (c.counters.unease ?? 0) + 1.5;
  if (c.elapsed > (armed ? 0.5 : 6) && mark(c, 'usher/said')) c.act(armed ? lines.hand : lines.stands);
  const t = since(c, 'usher/said');
  if (t < (c.counters['usher/armed'] !== undefined ? 1.5 : 7)) return;
  c.players.forEach((p, i) => { if (p.health > 0) bring(c, i, beside[i % beside.length], HEAD); });
}
/** The man at the door says how it goes, and tries it out once. */
export function lesson(c: C) {
  if (c.id !== 'among' || rude(c)) return;
  const { counters: n } = c;
  // The two guards acknowledge the guest before the nod, even if he keeps walking.
  const guest = c.near('porch', 8);
  if (guest) {
    const v = host(c).s.army.view;
    for (const i of slotsOf(c, 'door')) {
      const want = Math.atan2(v.x[i] - guest.position[0], v.z[i] - guest.position[2]);
      const delta = want - v.yaw[i];
      v.yaw[i] += Math.max(-0.065, Math.min(0.065, Math.atan2(Math.sin(delta), Math.cos(delta))));
    }
  }
  if (n['door/ask'] === undefined) { if (c.near('porch', 6)) { mark(c, 'door/ask'); c.act(lines.door); c.act(cue('guard/open')); } return; }
  if (n['door/told'] !== undefined) return shows(c);
  gestures(c);
  const t = since(c, 'door/ask'), i = c.players.findIndex((_, k) => (n[`head/${k}/at`] ?? -1) > n['door/ask'] + 25), says = i < 0 ? 0 : n['head/' + i];
  if (!says && t < 7.5) return;
  mark(c, 'door/told');
  c.act(says === 1 ? lines.doorYes : says === 2 ? lines.doorNo : lines.doorNone);
  c.act(cue('door/told'));
}

/** Round the house: he does not only say it, he goes ahead, and waits at every corner. The other one steps in front of the door. */
const AHEAD: readonly Vec3[] = [room(4.4, -14.2), room(9.8, -13), round[1], room(2.4, 11.9)];
function shows(c: C) {
  if (since(c, 'door/told') < 1.2) return;
  const [stays, goes] = slotsOf(c, 'door'), { counters: n } = c, v = host(c).s.army.view;
  if (goes === undefined) return;
  walk(c, stays, room(0.4, -11.1), 1.4, areas.awning.center);
  const k = n['shows/leg'] ?? 0, at: Vec3 = [v.x[goes], v.y[goes], v.z[goes]], guest = alive(c).sort((p, q) => flat(p.position, at) - flat(q.position, at))[0];
  // Not further ahead than somebody can see him in the rain.
  const waits = !!guest && flat(guest.position, at) > 8;
  if (walk(c, goes, waits ? at : AHEAD[k], 2.6, guest?.position ?? AHEAD[k]) < 0.5 && !waits && k < AHEAD.length - 1) n['shows/leg'] = k + 1;
}

/** Whoever has run far enough is gone. Nobody counts them, except one. */
function thin(c: C, groups: readonly string[], far: number) {
  const a = host(c).s.army, v = a.view, list = groups.map((k) => a.groups.indexOf(k)).filter((k) => k >= 0);
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && list.includes(a.group[i]) && !alive(c).some((p) => flat(p.position, [v.x[i], 0, v.z[i]]) < far)) c.retire(v.id[i]);
}

// ---- Nobody simply walks off
/** He has written down how many come. Whoever goes the other way is fetched, by riders with a net, and set down where he left. */
export function strays(c: C) {
  if (['ride', 'wash', 'hide', 'home'].includes(c.id) || (c.id === 'supper' && c.big !== 'over') || (c.id === 'lane' && c.counters['van/go'] !== undefined)) return;
  const g = host(c), { counters: n } = c;
  c.players.forEach((p, i) => {
    const far = flat(p.position, areas.booth.center), limit = c.id === 'among' || c.id === 'kitchen' ? 142 : 135;
    if (p.health <= 0 || (far < limit && n['stray/' + i] === undefined)) return;
    if (n['stray/' + i] === undefined) {
      n['stray/' + i] = c.tick;
      c.act((n.fetched ?? 0) ? lines.back2 : lines.back);
      c.act(cue('stray/horn'));
      c.act({ group: 'fetch', pose: 'join' });
      return;
    }
    const t = since(c, 'stray/' + i), player = g.s.players[i];
    // Turned round in time: they only ride beside him.
    if (t < 2.4 && far < limit - 14) { delete n['stray/' + i]; thin(c, ['fetch'], 0); return; }
    if (t > 2.4 && t < 5) { if (player.vehicle !== null) exit(g, player); player.netTicks = 12; }
    if (t < 5) return;
    delete n['stray/' + i];
    n.fetched = (n.fetched ?? 0) + 1;
    thin(c, ['fetch'], 0);
    c.act(cue('stray/back'));
    const to = c.id === 'among' || c.id === 'kitchen' ? areas.porch.center : areas.van.center;
    bring(c, i, [to[0] + i * 0.8, to[1], to[2] - 1], c.id === 'among' ? HEAD : areas.road.center);
  });
}

// ---- What follows when it is over
/** Second by second after the last word, with the sign or, for somebody who was never at the table, without him. */
/** Whoever is on his feet in there stands and looks at the hole. Nobody lifts a hand for as long as the dust takes to come down. */
function dazed(c: C) {
  const a = host(c).s.army, v = a.view;
  let k = a.groups.indexOf('dazed');
  if (k < 0) k = a.groups.push('dazed') - 1;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !a.boss[i] && !v.pose[i] && a.group[i] !== k && !(a.groups[a.group[i]] ?? '').startsWith('life') && flat([v.x[i], 0, v.z[i]], areas.guests.center) < 40) { a.group[i] = k; a.band[i] = 0; }
  for (const i of slotsOf(c, 'dazed')) walk(c, i, [v.x[i], v.y[i], v.z[i]], 1, areas.guests.center);
}
/** Seconds after the last word at the table until he comes at them. The sign is down after fifteen. Until he has asked where
 * three is nobody has a gun in his hand: one shot into that silence, and nobody hears that somebody is missing. */
const QUIET = LEAD + 28.5, HANDS_DOWN = LEAD + 26.8;
export function aftermath(c: C) {
  if (c.id === 'supper' && c.big !== '' && c.big !== 'over' && !over(c)) {
    if (c.big !== 'groan') return;
    // The hand was quicker than any answer.
    endSupper(c, (c.counters['big/drawn'] ?? 0) > (c.counters['drawn/was'] ?? 0) ? 'drawn' : 'silent');
  } else if (!over(c)) {
    if (c.id === 'among' || c.id === 'kitchen' || c.id === 'supper') return;
    endSupper(c, 'late');
  }
  const t = since(c, 'truce/end'), at = (key: string, when: number, ...what: Action[]) => { if (t >= when && mark(c, key)) for (const x of what) c.act(x); };
  // Out there most of them have been running for a while before anybody looks.
  if (t > 0.5 && mark(c, 'after/thin')) thin(c, FOLK, 42);
  at('after/run', 0.6, ...FOLK.map((group): Action => ({ group, pose: 'flee' })), cue('camp/run'));
  if (how(c) !== 'refused') at('after/look', LEAD - 1.1, lines.whole);
  if (t > 2.1) upend(c);
  if (t > 3 && t < 40 && c.tick % 20 === 0) thin(c, FOLK, 34);
  at('after/up', LEAD + 0.7, lines.up1);
  // Six seconds of it without a word, and then the rest of it: said before it tears, or it is no warning.
  at('after/yet', LEAD + YET + 0.1, lines.up2);
  settle(c);
  // While it comes down nobody has time for anybody, and then for a while it is quiet: he has them count off. One of them
  // does not answer, and after that he is no host any more. Whoever shoots into the silence has him sooner.
  if (how(c) === 'late') { if (t > 3) rise(c); }
  else if (c.counters.risen === undefined) {
    if (t > LEAD + 13 && (c.melee() || host(c).events.some((e) => e.type === 'shot' || e.type === 'explosion'))) mark(c, 'quiet/broken');
    if (t > LEAD + 12.4 && c.counters['quiet/broken'] === undefined) dazed(c);
    if (t > QUIET || since(c, 'quiet/broken') > 0.6) { c.act({ group: 'dazed', pose: 'join' }); const a = host(c).s.army; for (const i of slotsOf(c, 'dazed')) a.passive[i] = 0; rise(c); }
    else if (c.counters['quiet/broken'] === undefined) { at('quiet/off', LEAD + 15.9, lines.countOff, cue('hall/quiet')); at('quiet/one', LEAD + 19, lines.countOne); at('quiet/two', LEAD + 20.3, lines.countTwo); at('quiet/four', LEAD + 23, lines.countFour); at('quiet/three', LEAD + 25, lines.countThree); }
  }
  if (how(c) !== 'late' && c.counters.risen === undefined) {
    const s = host(c).s, down = t < HANDS_DOWN && (how(c) !== 'drawn' || t > LEAD + T.roof + 2.3) && c.counters['quiet/broken'] === undefined;
    if (down || c.counters['hands/down'] !== undefined) { s.weaponsLowered = down; s.allowRaise = false; }
    if (down) c.counters['hands/down'] = 1; else delete c.counters['hands/down'];
  }
  letGo(c);
}
export { over, spoons } from './table.ts';

/** What is true, said again every second, for whoever has joined or come back after a restart. The client can see the sign itself. */
const NOW = { dead: 'light/dead', over: 'truce/end', tipped: 'upended', beaten: 'beaten', cases: 'fell/cases', rack: 'fell/rack', cook: 'cook/out', wrap: 'wrapped', runs: 'van/go', passenger: 'van/boy', lit: 'light/on', dark: 'light/out', drive: 'ride/on', taken: 'light/taken', boy: 'boy/said', keys: 'keys/have' } as const;
export function now(c: C) {
  if (c.tick % 30 === 0) for (const [name, key] of Object.entries(NOW)) if (c.counters[key] !== undefined) c.act(cue('now/' + name));
  if (c.tick % 30 === 0 && (c.id === 'kitchen' || c.id === 'supper')) for (const id of ['window', 'cold', 'wall', 'his']) c.act(cue(`now/bowl/${id}/${c.counters['tray/' + id] ?? 0}`));
}

// ---- The cook
export const free = (c: C) => c.counters['cook/out'] !== undefined;
const HER_PATIENCE = 12;
/** Drawn by hand, or shot off. */
const unbolted = (c: C) => c.used('breakerPin') || c.used('boltShot');
/** Where she waits for her keys: outside, under the red lamp of the back door. Then the dark way round to her van. */
const LEADS: readonly Vec3[] = [room(1.3, 11), ...SIDE.slice(1), VAN_FRONT];
/** She runs ahead and waits at every corner until somebody comes. Whoever has already passed her is not waited for. */
function leads(c: C) {
  const { counters: n } = c, h = c.person('cook'), k = n['cook/leg'] ?? 0, last = LEADS.length - 1;
  if (!h) return;
  if (mark(c, 'cook/leg/' + k)) c.act({ person: 'cook', to: LEADS[k], pace: 'run' });
  if (k === last || n['keys/have'] === undefined) return;
  const ahead = alive(c).some((p) => flat(p.position, areas.van.center) < flat(h.position, areas.van.center) - 2);
  if (ahead || n['van/go'] !== undefined) n['cook/leg'] = last;
  else if (flat(h.position, LEADS[k]) < 1.8 && (alive(c).some((p) => flat(p.position, h.position) < 9) || since(c, 'cook/leg/' + k) > 14)) n['cook/leg'] = k + 1;
}
const spot = (c: C): Vec3 | null => { const him = c.boss('quartermaster'), v = host(c).s.army.view, i = him ? v.id.indexOf(him.id) : -1; return i < 0 ? null : [v.x[i], v.y[i], v.z[i]]; };
/** He is on his feet, or about to be, and not at the far end of the house. */
const stuck = (c: C) => { if (c.id !== 'house' || beaten(c)) return false; const him = spot(c), h = c.person('cook'); return him ? !!h && flat(him, h.position) < 9.5 : c.counters.risen === undefined; };
/** Where he is, while she waits for somebody to do something about him. */
export const inHerWay = (c: C): Vec3 | null => (!free(c) && c.counters['cooler/out'] !== undefined ? spot(c) ?? areas.pass.center : null);
export function cook(c: C) {
  // The walking map learns about the open door on the next tick. Asking on the
  // tick the panels fall gives her a route that ends inside the cooler.
  if (free(c)) {
    if (since(c, 'cooler/out') > 0) { mark(c, 'cook/runs'); leads(c); }
    return;
  }
  // Somebody can get her out while the others keep him talking. It is loud, and then supper is over.
  if (!over(c) && !unbolted(c)) return;
  const h = c.person('cook');
  if (!h) return;
  if (!over(c)) finish(c, 'slipped');
  const alone = since(c, 'truce/end') > (alive(c).every((p) => flat(p.position, h.position) > 45) ? 60 : 95);
  if (!unbolted(c) && !alone) return;
  if (mark(c, 'cooler/out')) {
    c.act(coldLine);
    c.act({ setProp: 'breakerPin', active: false });
    c.act({ setProp: 'boltShot', active: false });
    c.act(cue('cooler/open'));
    c.act(alone && !unbolted(c) ? lines.herself : lines.cook1);
  }
  // The door is open, and between it and the way out stands the man who has had her cook for him since noon. She does not
  // walk past him. When he has sat down, or somebody has drawn him to the other end of the house, or she has had enough.
  if (stuck(c) && !alone && since(c, 'cooler/out') < HER_PATIENCE) { if (since(c, 'cooler/out') > 2.6 && mark(c, 'said/past')) c.act(lines.pastHim); return; }
  mark(c, 'cook/out');
}
/** Out of the walls, whichever way. */
export const outdoors = (c: C) => alive(c).some((p) => !indoors(p.position, 1.2));
/** Her van stands by the road. It is full, and it goes without you. */
export function van(c: C) {
  const v = c.vehicle('van');
  if (!v) return;
  const g = host(c);
  // Shut for everybody: who got in was put out again on the other side of it, four metres further.
  c.counters['shut/' + v.id] = c.tick + 2;
  for (const p of g.s.players) if (p.vehicle === v.id) exit(g, p);
  if (tries(c, v) && mark(c, 'said/van')) c.act(lines.van1);
  if (c.counters['van/go'] === undefined) return;
  if (mark(c, 'van/left')) {
    g.s.people = g.s.people.filter((h) => h.id !== 'cook' && !(h.id === 'boy' && c.counters['boy/ours'] !== undefined));
    delete g.s.errands.cook;
    delete g.s.errands.boy;
    c.act({ throttle: 'van', enabled: true });
    if (c.counters['boy/ours'] !== undefined && mark(c, 'van/boy')) c.act(cue('meal/boy'));
    c.act(cue('meal/load'));
  }
  const way: Vec3[] = [[2703, -32, -393], [2724, -32, -394], [2752, -32, -388], [2790, -31.4, -372]];
  let i = c.counters['van/leg'] ?? 0;
  if (i < way.length && flat(v.position, way[i]) < 9) c.counters['van/leg'] = ++i;
  if (!v.health || i >= way.length || since(c, 'van/left') > 30) {
    delete v.route;
    return;
  }
  v.route = [way[i]];
  v.waypoint = 0;
  // Nobody is run over by a cook. Whoever only stands beside her does not hold her up.
  const turn = 2 * Math.atan2(v.rotation[1], v.rotation[3]), ahead = (p: PlayerState) => { const x = p.position[0] - v.position[0], z = p.position[2] - v.position[2], f = -x * Math.sin(turn) - z * Math.cos(turn), across = Math.abs(x * Math.cos(turn) - z * Math.sin(turn)); return f > 0 && f < 6.5 && across < 1.5; };
  // She says where to first, out of the window.
  v.cruise = since(c, 'van/left') > 7.4 && !alive(c).some(ahead) ? 9 : 0;
  if (!v.cruise) v.speed = 0;
}

/** The camp goes quiet: whoever is out of the way is simply not there any more, the rest walk off. */
export function melt(c: C) {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || ['soaped','nets'].includes(a.groups[a.group[i]])) continue;
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], near = Math.min(...alive(c).map((p) => flat(p.position, at)));
    if (near > 26 || (indoors(at) && !alive(c).some((p) => indoors(p.position)))) c.retire(v.id[i]);
  }
  for (const group of new Set(a.groups)) if (group && group !== 'soaped' && group !== 'nets') c.act({ group, pose: 'flee' });
}

/** And they go on walking until nobody can see them. */
export function scatter(c: C) {
  if (c.tick % 15 === 0) thin(c, host(c).s.army.groups.filter((k) => k && !/^(ring|nets2?|after|search|found|soaped|late)$/.test(k)), 34);
}

// ---- The net. The players can fight it, run or stand still with the bag. It ends when it has them.
const held = (c: C) => c.players.filter((p) => p.netTicks || p.health <= 0).length;
export function net(c: C) {
  const { counters } = c;
  cutNets(c);
  if (counters.caught === undefined) {
    const g = host(c), all = held(c) === c.players.length, t = c.elapsed - lull(c);
    // Whoever is still loose after a minute of it has the one from the dark behind him.
    if (t > 58) for (const p of g.s.players) if (p.health > 0) p.netTicks = 70;
    if (t < 7 || (!all && !(held(c) && t > 34) && t < 60)) return;
    counters.caught = c.tick;
    c.act({ weaponsLowered: true, allowRaise: false });
    c.act({ director: false });
    for (const group of new Set(g.s.army.groups)) if (group) c.act({ group, pose: 'guard' });
    g.s.missiles.length = 0;
    c.act(cue('film/caught'));
    c.act(lines.bag);
  }
  // The king wants them alive. Whoever lies on the ground is pulled up by the net, or it would all begin again.
  const g = host(c);
  for (const [i, p] of g.s.players.entries()) if (p.health <= 0) { p.health = 15; p.stance = 'crouch'; p.netTicks = 210; g.s.kit[i].bleed = g.s.kit[i].rescue = 0; g.events.push({ type: 'playerRevived', player: p.id, by: null }); }
}
