import type { MissionContext } from '../../../src/sim/mission.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, byVan, clearance, flat, floorOf, inTower, moves, spot } from './places.ts';
import { COLUMNS, near, stay, turn, unaware } from './life.ts';
import { lines } from './lines.ts';
import { calm } from './voice.ts';
import { freeze, run, surgeon } from './people.ts';
import { living, standing, warned } from './tower.ts';
import { bridge, keep, through } from './bridge.ts';

// Three, two and three again. The saws on two are under their own hospital, and nobody has told them. Whoever stops them, quietly or
// not, is asked to carry the last man out, over a bridge full of crossbows that nobody lifts. The way out is the way up.
type C = MissionContext;
type At = [x: number, y: number];
/** Ropes on the shores: when all three saws are through, somebody pulls, and the front of the house sits down. */
export const ROPES: At[] = [[-9.4, 10], [5.4, 10.2], [-4.9, -9.6]];
export const CAPSTAN: At = [-1.2, 13.4];
/** The windlass stands at the front windows, and two men are at it. It stays there whatever the stones take outside: put out on the lawn it left the two cranking in the air. */
export const windlass = (x = 0): Vec3 => spot(2, CAPSTAN[0] + x, 17);
/** The cot of the last man, and where they put him down. */
export const COT: At = [-1.2, 3];
const here = (c: C, level: number) => living(c).filter((p) => floorOf(p) === level);
const at = (p: PlayerState): At => inTower(p.position[0], p.position[2]);
const pace = (p: PlayerState) => Math.hypot(p.velocity[0], p.velocity[2]);

// ---- The hospital
export const asked = (c: C) => since(c, 'ward/asked') >= 0;
export const pact = (c: C) => since(c, 'ward/pact') >= 0 && since(c, 'pact/broken') < 0 && since(c, 'ward/shot') < 0;
/** What has been said, and that there is nothing left to stay for. */
export const wardDone = (c: C) => since(c, 'ward/shot') > 1 || since(c, 'ward/moved') > 9 || since(c, 'ward/asked') > 130;
/** Three of them lie at the front windows, under the crack the last stone has made. They cannot walk, and he has two hands. */
export const LYING: At[] = [[-7.6, 9.6], [6.6, 9.4], [-1.6, 10.2]];
export const BEDS: At[] = [[1.2, 1.6], [3.6, 1.6], [-0.2, 0.2]];
/** Two to carry for one or two of them, and three for more: the first is a decision, and nobody should make an errand of it. It stays as it was when the ceiling cracked, whoever joins or leaves. */
const beds = (c: C) => c.counters['ward/beds'] ?? (c.players.length > 2 ? 3 : 2);
const lies = (c: C) => LYING.slice(0, beds(c)).map((_, k) => 'bed' + k);
const fetched = (c: C, k: number) => since(c, 'ward/bed/' + k) >= 0;
export function fetch(c: C) {
  // Whoever has followed them down here stops at the door like everybody else.
  if (c.id === 'ward' && since(c, 'ward/shot') < 0) truce(c);
  if (since(c, 'ward/shot') >= 0 || since(c, 'ward/pact') >= 0) return;
  // The stone that shakes the lamp has cracked the ceiling as well. Alone he cannot be everywhere, so then it holds until he has put down the lamp.
  if (since(c, 'ward/crack') < 0 && since(c, living(c).length > 1 ? 'ward/hit' : 'ward/lit') < (living(c).length > 1 ? 5 : 1.2)) return;
  if (mark(c, 'ward/crack')) c.counters['ward/beds'] = beds(c);
  const lying = lies(c);
  if (since(c, 'ward/crack') === 0) {
    c.act({ signal: 'ward/crack' });
    lying.forEach((person, k) => c.act({ person, kind: 'wounded', at: spot(3, ...LYING[k], 0.02) }));
  }
  // How many are up, and since when.
  const up = lying.filter((id, k) => fetched(c, k) || c.person(id)?.mode === 'carry').length;
  if (up > (c.counters['ward/up'] ?? 0)) (c.counters['ward/up'] = up), (c.counters['ward/upAt'] = c.tick);
  lying.forEach((person, k) => {
    const h = c.person(person);
    if (!h || fetched(c, k)) return;
    if (h.mode === 'carry' && mark(c, 'ward/lifted')) c.act({ signal: 'ward/lifted' });
    if (since(c, 'ward/down/' + k) < 0) {
      if (near(BEDS[k], inTower(h.position[0], h.position[2])) > (h.mode === 'carry' ? 2.4 : 3.2) || Math.abs(h.position[1] - spot(3, 0, 0)[1]) > 2) return;
      if (h.mode === 'carry') c.act({ person, mode: 'drop' });
      mark(c, 'ward/down/' + k);
    }
    // From the shoulders down onto it.
    if (!moves(h, spot(3, ...BEDS[k], 0.02))) return;
    // Nobody lifts him again: for the engine somebody has him already.
    h.mode = 'drag';
    mark(c, 'ward/bed/' + k);
    c.act({ signal: 'ward/bed/' + k });
  });
  plaster(c);
  if (c.used('lamp') && lying.every((_, k) => fetched(c, k))) mark(c, 'ward/moved');
}
/** A bed on its end between the floor and the crack. As long as somebody leans on it nothing comes down on whoever walks underneath, and after a while it stands by itself. */
export const FRAME: At = [-0.6, 7.6];
const LUMP = 7, WIDE = 3.4;
export const propped = (c: C) => c.used('post') || c.counters['hold/post'] === 1;
function plaster(c: C) {
  const q = c.prop('post'), done = lies(c).every((_, k) => fetched(c, k)), n = c.counters, t = since(c, 'ward/crack');
  if (q && !c.used('post') && q.active === done) c.act({ setProp: 'post', active: !done });
  if (done || propped(c)) return;
  if (c.tick - (n['ward/lump'] ?? -LUMP * 30) < LUMP * 30 || t < 2) return;
  // Whoever has somebody on his back walks slowly, and right under it.
  const under = here(c, 3).filter((p) => p.carrying && Math.abs(at(p)[1] - 8.6) < WIDE);
  if (!under.length) return;
  n['ward/lump'] = c.tick;
  c.act({ signal: 'ward/plaster' });
  mark(c, 'ward/plaster/first');
  for (const p of under) p.floored = 20;
}
export function wardGoal(c: C): Vec3 | string {
  const lying = lies(c);
  const k = lying.findIndex((id, k) => !fetched(c, k) && c.person(id));
  // What he asks for is the lamp, and from where he stands it is out of reach.
  if (c.prop('lamp')?.active && !c.used('lamp')) return spot(3, 2.6, 4.2, 1.1);
  if (since(c, 'ward/crack') < 0 || k < 0) return 'surgeon';
  const carries = (id: string) => c.person(id)?.mode === 'carry', carried = lying.findIndex((id, k) => !fetched(c, k) && carries(id));
  // Right after somebody has lifted one of them the marker is for those with their hands free: who still lies there. Then it shows him where to go.
  const next = lying.find((id, k) => !fetched(c, k) && c.person(id) && !carries(id));
  if (carried >= 0 && next && since(c, 'ward/upAt') < 5 && living(c).length > lying.filter(carries).length) return c.person(next)!.position;
  return carried >= 0 ? spot(3, ...BEDS[carried]) : c.person(lying[k])!.position;
}
/** He is in the middle of something, and has two hands. */
export function light(c: C) {
  const q = c.prop('lamp'), on = asked(c) && since(c, 'ward/shot') < 0 && here(c, 3).length > 0;
  if (q && !c.used('lamp') && q.active !== on) c.act({ setProp: 'lamp', active: on });
  // It hits the house while he sews. The lamp stays where it is.
  if (c.work('lamp') > 0.42 && mark(c, 'ward/hit')) {
    c.act({ signal: 'stone/hit' });
    c.act({ signal: 'ward/hit' });
  }
  if (since(c, 'ward/hit') > 0.7 && since(c, 'ward/hit') < 6 && since(c, 'said/lamp') > 0 && calm(c, 0) && mark(c, 'said/higher')) c.act(lines.higher);
  if (c.used('lamp')) mark(c, 'ward/lit');
}

/** Whoever has come after them down the tower has no stairs any more. Three is quiet from the moment they step out of the lift. */
export function alone(c: C) {
  const g = host(c), v = g.s.army.view;
  const beds = g.s.army.groups.indexOf('wounded');
  for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i] && !v.engine[i] && g.s.army.group[i] !== beds) {
    const [x, y] = inTower(v.x[i], v.z[i]);
    if (Math.abs(x + 3) < 15 && Math.abs(y + 2) < 15 && v.y[i] > areas.surgeon.center[1] - 1 && !c.sees([v.x[i], v.y[i], v.z[i]], 40)) c.retire(v.id[i]);
  }
}

// ---- The archive on two
export const cutRope = (c: C, k: number) => c.used('rope' + k);
const pulled = (c: C, k: number) => since(c, 'rope/gone/' + k) >= 0;
const left = (c: C) => ROPES.map((_, k) => k).filter((k) => !cutRope(c, k) && !pulled(c, k));
/** Nothing is left to pull on: cut, or pulled. */
const at2 = (c: C) => {
  const a = host(c).s.army, code = a.groups.indexOf('windlass'), men: number[] = [];
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0) men.push(i);
  return men;
};
/** They have their hands full and their backs to the house. */
function winds(c: C) {
  const { army: a } = host(c).s, men = at2(c);
  for (const i of men) {
    if (a.view.pose[i] !== 4) pose(host(c), i, 'work');
    a.calm[i] = a.passive[i] = 1;
    a.view.anim[i] = since(c, 'two/alarm') >= 0 ? anim.operate : anim.idle;
  }
  return men.length;
}
const over = (c: C) => since(c, 'two/slack');
// One of them can be down here while the others are still with the surgeon. That ends the saws, and not what was asked of them upstairs.
export const sawsDone = (c: C) => (c.id === 'saws' || wardDone(c)) && since(c, 'two/seen') >= 0 && (since(c, 'two/stands') > 2.5 || over(c) > 45);
/** The middle column is as good as through. Nobody pulls any more, and it goes all the same, if nobody gets the shore back under it. */
export const BEAM: At = [1.9, 6.6];
export function beam(c: C) {
  const q = c.prop('beam'), on = over(c) > 2 && c.id === 'saws' && !warned(c, 6);
  if (on && mark(c, 'two/leans')) c.act({ signal: 'two/leans' });
  if (q && !c.used('beam') && q.active !== on) c.act({ setProp: 'beam', active: on });
  if (c.work('beam') > 0.5 && mark(c, 'two/presses')) c.act({ signal: 'two/presses' });
  if (c.used('beam') && mark(c, 'two/stands')) c.act({ signal: 'two/stands' });
}
export function sawsGoal(c: C): Vec3 | string {
  const p = standing(c)[0], open = left(c);
  if (over(c) >= 0) return since(c, 'two/leans') >= 0 && !c.used('beam') ? spot(2, ...BEAM) : 'surgeon';
  if (!open.length || !p) return spot(2, ...CAPSTAN);
  // From above there is one way to go, whichever is nearer in a straight line.
  if (floorOf(p) !== 2) return spot(2, ...ROPES[open[0]]);
  const from = at(p);
  return spot(2, ...ROPES[open.sort((a, b) => near(ROPES[a], from) - near(ROPES[b], from))[0]]);
}
/** They look at their columns. In front of a man one is seen from far, behind him only when one runs, and between shelves not at all. */
function notices(c: C, i: number, p: PlayerState) {
  const v = host(c).s.army.view, me: At = inTower(v.x[i], v.z[i]), d = near(me, at(p)), low = p.stance === 'crouch';
  if (d > 14) return false;
  const off = Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]) - v.yaw[i], front = Math.cos(off) > 0.5;
  const far = front ? (low ? 5 : 9) : low ? 1 : pace(p) > fit(5.2) ? 5.5 : 1.8;
  return d < far && !host(c).world.covered(p.position[0], p.position[1] + (low ? 0.9 : 1.4), p.position[2], v.x[i], v.y[i] + 1.5, v.z[i]);
}
/** Two to a saw, one on each side of the column, and the rest at the shores. They stand like that before anybody comes down. */
const SAWING: [stands: At, looks: At][] = [[[-6.3, 6.2], COLUMNS[0]], [[-4.1, 6.4], COLUMNS[0]], [[1.3, 6.4], COLUMNS[1]], [[3.5, 6.2], COLUMNS[1]], [[-1.4, 6.6], [-1.4, 8]], [[5.2, 6.8], [5.2, 8]], [[-7.6, 6.8], [-7.6, 8]]];
function posts(c: C) {
  if (c.counters['two/posted'] !== undefined || since(c, 'two/alarm') >= 0 || over(c) >= 0) return;
  const v = host(c).s.army.view;
  let k = 0;
  unaware(c, 'saws', (i) => {
    if (v.pose[i] === 7) return;
    const [stands, looks] = SAWING[k++ % SAWING.length];
    [v.x[i], v.y[i], v.z[i]] = spot(2, ...stands);
    // Face the work from the first frame, before anyone can spot a
    // stranger. Once posted, each man can turn or leave on his own.
    const [x, z] = flat(...looks);
    v.yaw[i] = Math.atan2(v.x[i] - x, v.z[i] - z);
  });
  if (k) mark(c, 'two/posted');
}
export function archive(c: C) {
  const n = c.counters, down = here(c, 2);
  if (down.length && c.id !== 'lift' && mark(c, 'two/seen')) {
    c.act({ signal: 'two/saws' });
    c.act({ weaponsLowered: false });
  }
  posts(c);
  const live = down.length > 0 && over(c) < 0 && !warned(c, 6);
  ROPES.forEach((_, k) => { const q = c.prop('rope' + k); if (q && !c.used(q.id) && q.active !== (live && !pulled(c, k))) c.act({ setProp: q.id, active: live && !pulled(c, k) }); });
  if (since(c, 'two/seen') < 0) return;
  const hands = winds(c);
  if (over(c) >= 0) return;
  // Nobody is left at the windlass. That is the other way to stop it, and it can be seen from every window at the front.
  if (!hands && since(c, 'two/seen') > 1 && mark(c, 'two/nobody')) {
    mark(c, 'two/slack');
    c.act({ signal: 'two/nobody' });
    run(c, 'saws', 'life/listener/0');
    return;
  }
  const loud = since(c, 'two/alarm');
  if (loud < 0) {
    const g = host(c), v = g.s.army.view;
    const ran = since(c, 'life/listener/over') >= 0;
    let up = !ran && down.some((p) => c.posture(p.id) === 'fire') && !(n['two/still'] === 1);
    unaware(c, 'saws', (i) => {
      if (v.pose[i] === 7) return;
      g.s.army.calm[i] = 1;
      // One is a shadow for a moment before one is a man.
      if (down.some((p) => notices(c, i, p))) up ||= (n['two/eye'] = (n['two/eye'] ?? 0) + 1) > 34;
    });
    if (!up && c.tick % 3 === 0 && n['two/eye']) n['two/eye']--;
    if (up && mark(c, 'two/alarm')) {
      c.act({ signal: 'two/alarm' });
      c.act({ group: 'saws', pose: 'join' });
      c.act({ group: 'life/listener/0', pose: 'join' });
    }
    // All three hang loose. Somebody out there pulls, and everybody looks at the end of the rope.
    if (!left(c).length && mark(c, 'two/cut')) c.act({ signal: 'two/pull' });
    if (since(c, 'two/cut') > 1.6 && mark(c, 'two/slack')) {
      c.act({ signal: 'two/slack' });
      run(c, 'saws', 'life/listener/0');
    }
    if (!ran) return;
  }
  // The ropes go out through the front to a windlass on the lawn. Whoever stands there pulls when it gets loud, or a good deal later when he
  // hears no saw any more: one after the other, the one nobody is at first.
  const whole = left(c), clock = loud >= 0 ? loud - 11 : since(c, 'life/listener/over') - 26, gone = ROPES.length - whole.length - ROPES.filter((_, k) => cutRope(c, k)).length;
  if (whole.length && clock > gone * 14) {
    const alone = (k: number) => Math.min(...living(c).map((p) => near(ROPES[k], at(p))));
    const k = whole.sort((a, b) => alone(b) - alone(a))[0];
    mark(c, 'rope/gone/' + k);
    mark(c, 'two/haul');
    n['ward/cracked'] = 1;
    c.act({ signal: 'two/gives/' + k });
    c.act({ signal: 'stone/hit' });
    run(c, 'saws', 'life/listener/0');
  }
  if (!left(c).length && mark(c, 'two/slack')) c.act({ signal: gone ? 'two/over' : 'two/slack' });
}

// ---- The last man
export const carried = (c: C) => since(c, 'last/home') >= 0;
/**
 * A game that begins here, from a save of another version. Nobody has been asked in the ward then, there was no surgeon and no wounded man,
 * and the act sent everybody straight out, past the whole of its story. `home`: he lies in the van already.
 */
export function resumes(c: C, home = false) {
  if (c.tick > 3 || asked(c) || since(c, 'ward/pact') >= 0 || !mark(c, 'last/resumes')) return;
  for (const id of ['throw/0', 'fell/0', 'fell/1', 'fell/2', 'lean/skip', 'cloth/done', 'stairs/gone', 'lift/go', 'lift/down', 'guard/found', 'guard/follows', 'ward/asked', 'ward/lit', 'ward/crack', 'ward/moved', 'two/seen', 'two/cut', 'two/slack', 'two/leans', 'two/stands', 'said/hush', 'said/called', 'said/late-call', 'said/sister', 'said/lamp', 'said/saws', 'said/ropes', 'said/crack', 'said/slack', 'said/leans', 'said/stands']) c.counters[id] = c.tick - 9000;
  const guard = c.person('guard');
  if (guard) guard.position = home ? byVan(-1.75, 0) : spot(3, COT[0] - 1.6, COT[1] + 1.2);
  c.act({ person: 'guard', mode: 'follow' });
  if (!home) return c.act({ spawn: { unit: 'surgeon', at: spot(3, COT[0] + 1.3, COT[1] + 0.4), group: 'wounded', fixed: true, pose: 'work' } });
  for (const id of ['ward/pact', 'last/up', 'last/home']) mark(c, id);
  c.act({ person: 'last', kind: 'wounded', at: [...areas.litter.center] });
  c.act({ weaponsLowered: true });
}
/** While they were downstairs the others have gone over the bridge. One is left who cannot walk, and the surgeon beside him. */
export function empties(c: C) {
  if (since(c, 'ward/pact') >= 0 || since(c, 'ward/shot') >= 0 || !asked(c)) return;
  const g = host(c), v = g.s.army.view, doc = surgeon(c);
  if (doc < 0) return;
  mark(c, 'ward/pact');
  c.act({ signal: 'ward/empty' });
  unaware(c, 'wounded', (i) => { if (i !== doc) c.retire(v.id[i], true); });
  [v.x[doc], v.y[doc], v.z[doc]] = spot(3, COT[0] + 1.3, COT[1] + 0.4);
  // Gone with the others. The engine would still let somebody lift them, so they are no longer wounded either.
  for (const person of lies(c)) {
    const h = c.person(person);
    if (!h) continue;
    c.act({ person, mode: 'hide' });
    h.kind = 'neighbour';
  }
  c.act({ person: 'last', kind: 'wounded', at: spot(3, ...COT, 0.02) });
  c.act({ weaponsLowered: true });
}
export const lastGoal = (c: C): Vec3 | string => { const h = c.person('last'); return !h || carried(c) ? 'van' : h.mode === 'carry' ? 'litter' : h.position; };
/** Lowered weapons bind only the four. So whoever of the others is near stops as well, looks, and is told by the next man why. */
export function truce(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  if (!g.s.weaponsLowered || c.tick % 3) return;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.pose[i] || v.engine[i] || !living(c).some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 70)) continue;
    freeze(c, i);
  }
}
/** The bridge sees who is coming and what he has on his back. */
export function bearers(c: C) {
  // His sister keeps the van at the litter. Otherwise one friend can
  // drive off and the wounded man boards it from across the valley.
  if (c.id !== 'drive' && c.id !== 'out' && since(c, 'ward/shot') < 0 && since(c, 'pact/broken') < 0) {
    const van = c.vehicle('van');
    if (van) c.counters['shut/' + van.id] = c.tick + 1;
  }
  if (since(c, 'ward/pact') < 0) return keep(c);
  const g = host(c), a = g.s.army, v = a.view, h = c.person('last');
  if (h?.mode === 'carry') {
    if (mark(c, 'last/up')) c.act({ signal: 'last/up' });
    // His sister is waiting at the van. Follow the carrier across the bridge,
    // even when the nearest friend stays in the ward or the litter changes hands.
    const guard = c.person('guard');
    if (guard && since(c, 'guard/follows') >= 0 && h.player !== undefined && guard.player !== h.player)
      c.act({ person: 'guard', mode: 'follow', player: h.player });
  }
  if (h && !carried(c) && since(c, 'last/up') >= 0 && Math.hypot(h.position[0] - areas.litter.center[0], h.position[2] - areas.litter.center[2]) < 1.35) {
    if (h.mode === 'carry') {
      c.act({ person: 'last', mode: 'drop' });
      // From the shoulder, not up from the ground.
      h.position = [h.position[0], areas.litter.center[1] + 1.1, h.position[2]];
    }
    mark(c, 'last/home');
    c.act({ signal: 'last/home' });
  }
  // Over the edge of the boot and in, and not there all at once.
  if (h && carried(c) && c.id !== 'drive' && h.mode !== 'carry' && Math.hypot(h.position[0] - areas.litter.center[0], h.position[2] - areas.litter.center[2]) < 6) moves(h, [areas.litter.center[0], areas.litter.center[1] + 0.7, areas.litter.center[2]], 0.05);
  // Somebody has raised a gun. Then it was a war after all.
  if (!g.s.weaponsLowered && since(c, 'ward/pact') > 0.2 && mark(c, 'pact/broken')) {
    c.act({ signal: 'pact/broken' });
    c.act({ group: 'bridge', pose: 'join' });
  }
  if (pact(c)) truce(c);
  if (!pact(c)) return;
  bridge(c);
  const doc = surgeon(c);
  if (doc >= 0) {
    stay(c, doc, h?.mode === 'wait' && !carried(c) ? 'operate' : 'idle');
    const p = here(c, 3)[0];
    if (p) turn(c, doc, h?.mode === 'wait' && !carried(c) ? COT : at(p));
  }
}

/** Down on the ground or out in the open: whatever they were asked, they have decided. */
export function leaves(c: C) {
  // Over the bridge is where they have been asked to go.
  const hill = (p: PlayerState) => pact(c) && at(p)[0] > 14;
  const flights = (p: PlayerState) => { const [x, y] = at(p); return y < -0.9 && y > -8.6 && Math.abs(x + 3) < 6.5; };
  // As long as one of them has the last man on his back it is not decided, wherever the others wait.
  if (c.person('last')?.mode === 'carry') { delete c.counters['leaves']; return false; }
  const gone = standing(c).some((p) => p.stance !== 'air' && !p.carrying && !hill(p) && !flights(p) && (floorOf(p) === 1 || clearance(p.position[0], p.position[2]) > 6));
  if (!gone) { delete c.counters['leaves']; return false; }
  mark(c, 'leaves');
  return since(c, 'leaves') > 4;
}
export function belowTalk(c: C) {
  const t = since(c, 'ward/moved'), ok = since(c, 'ward/shot') < 0;
  if (ok && since(c, 'ward/crack') > 0.4 && mark(c, 'said/crack')) c.act(beds(c) > 2 ? lines.crack : lines.crackTwo);
  if (ok && since(c, 'ward/lifted') > 1 && since(c, 'ward/lifted') < 6 && calm(c, 1) && mark(c, 'said/leg')) c.act(lines.leg);
  if (ok && since(c, 'ward/plaster/first') > 0.8 && !propped(c) && t < 0 && calm(c, 3.5) && mark(c, 'said/prop')) c.act(lines.prop);
  if (ok && since(c, 'ward/asked') > (c.work('lamp') > 0 ? 1 : 5) && !c.used('lamp') && mark(c, 'said/lamp')) c.act(lines.lamp);
  if (ok && t > 0.6 && mark(c, 'said/saws')) c.act(lines.under);
  if (ok && t > 5.5 && mark(c, 'said/ropes')) c.act(lines.ropes);
  if (since(c, 'two/slack') > 0.8 && !c.counters['ward/cracked'] && !c.counters['two/nobody'] && mark(c, 'said/slack')) c.act(lines.slack);
  if (since(c, 'two/leans') > 1.6 && mark(c, 'said/leans')) c.act(lines.shore);
  if (since(c, 'two/stands') > 0.6 && mark(c, 'said/stands')) c.act(lines.stands);
  if (since(c, 'two/haul') > 0.8 && c.counters['ward/cracked'] && mark(c, 'said/haul')) c.act(lines.hauled);
  if (pact(c) && c.near(spot(3, ...COT), 5) && mark(c, 'said/last')) c.act(lines.last);
  if (through(c) && calm(c) && mark(c, 'said/bridge')) c.act(lines.lowered);
}
