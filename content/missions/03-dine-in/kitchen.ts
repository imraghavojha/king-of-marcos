import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import { Button as B, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { propInReach } from '../../../src/sim/offers.ts';
import { stepTo } from '../../../src/sim/lure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { unfit } from '../../../src/shared/stride.ts';
import { host, mark, since, user } from '../06-home-court/host.ts';
import { areas, depthOf, eaters, HEAD, indoors, mourner, off, outside, room, stew, trays } from './places.ts';
import { alive, flat, gestures, said, ruined, sits } from './table.ts';
import { lines } from './lines.ts';
import { chores } from './chores.ts';
import { slotsOf } from './ride.ts';

// Help in the kitchen. Two of his men have run off, so the guests carry the supper before they eat it. Four bowls go out:
// to the window, to the cooler, to the man by the wall, and to him. Whoever carries one hears something, and the table asks
// for it afterwards. Nobody has to: sit down, or put a gun on the table, and supper begins. All memory is in the counters:
// tray/<id> is 1 on the counter, 2 in somebody's hands (tray/<id>/by), 3 where it belongs.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
export type Bowl = 'window' | 'cold' | 'wall' | 'his';
export const BOWLS: readonly Bowl[] = ['window', 'cold', 'wall', 'his'];
/** Where somebody stands who puts it down, and the face he puts it in front of. */
export const goes: Record<Bowl, { at: Vec3; to: Vec3 }> = {
  window: { at: room(-3.4, -4.3), to: eaters[3] },
  cold: { at: room(-4.4, 5.3), to: areas.ice.center },
  wall: { at: room(4.1, -4.9), to: mourner },
  his: { at: room(0.3, -2.1), to: HEAD },
};
/** One or two carry two: hers, so that they know where the cooler is and who is in it, and his, which leads to the table. More hands carry all four. */
export const wanted = (c: C): readonly Bowl[] => (c.players.length > 2 ? BOWLS : ['cold', 'his']);
const ON_COUNTER = 1, CARRIED = 2, SERVED = 3;
export const bowl = (c: C, id: Bowl) => c.counters['tray/' + id] ?? 0;
export const served = (c: C, id: Bowl) => bowl(c, id) === SERVED;
/** What they have been told while they carried. */
export const heardVan = (c: C) => c.counters['cold/told'] !== undefined;
export const heardWall = (c: C) => c.counters['wall/told'] !== undefined;
export const holds = (c: C, i: number) => BOWLS.find((id) => bowl(c, id) === CARRIED && c.counters[`tray/${id}/by`] === i);

/** First in the list of the mission: what lies under the same hand comes after a bowl. */
export const bowlProps: Prop[] = [
  ...BOWLS.map((id, k): Prop => ({ id: 'take/' + id, says: 'Take the bowl', via: 'use', at: off(trays[k], 0, 0, 0.1), radius: 1.9, actions: [] })),
  ...BOWLS.map((id): Prop => ({ id: 'give/' + id, says: 'Serve the bowl', via: 'use', at: off(goes[id].at, 0, 0, 1), radius: 2.7, actions: [] })),
];
export const cleared: Action[] = bowlProps.map(({ id }) => ({ setProp: id, active: false }));
const offer = (c: C, id: Bowl) => { c.counters['tray/' + id] = ON_COUNTER; c.act(cue('tray/up/' + id)); };
/** Somebody has pressed it. True once for every time. */
function pressed(c: C, prop: string) {
  if (!c.used(prop)) return false;
  const s = host(c).s;
  s.used = s.used.filter((id) => id !== prop);
  return true;
}
/** Whose hand that was, or who could do it: somebody near it with the right thing in his hands, before all others whoever presses. */
function whose(c: C, at: Vec3, fits: (i: number) => boolean, prop = '') {
  const g = host(c), by = prop ? c.players.indexOf(user(c, prop)!) : -1; if (by >= 0 && fits(by)) return by;
  let best = -1, near = 4.2;
  c.players.forEach((p, i) => { const d = flat(p.position, at) + (g.s.kit[i].frame.buttons & B.use ? 0 : 1.5); if (p.health > 0 && fits(i) && d < near && Math.abs(p.position[1] - at[1]) < 2) { near = d; best = i; } });
  return best;
}

/** Whoever has had the key down for a while already. */
function reaches(c: C, prop: string, fits: (i: number) => boolean) {
  const g = host(c), index = g.s.props.findIndex(q => q.id === prop);
  return c.players.findIndex((p, i) => p.health > 0 && fits(i) && (c.counters['holds/' + p.id] ?? 0) > 12 && propInReach(g, p, index));
}

/** Running, jumping and whipping round. It slides first, and everybody can see that. W alone is a walk here and safe. A sprint
 * slides after 3.5 m and spills after 6, and the ways from the counter are longer. The numbers are for the old gait, `unfit` turns his pace into it. */
const SLIDES = 0.45, MANY = 3;
function balance(c: C, i: number, p: PlayerState, id: Bowl) {
  const { counters: n } = c, k = `tilt/${p.id}`, yaw = n[k + '/yaw'] ?? p.yaw, turn = Math.abs(Math.atan2(Math.sin(p.yaw - yaw), Math.cos(p.yaw - yaw))) * 30, pace = unfit(Math.hypot(p.velocity[0], p.velocity[2])), was = n[k] ?? 0;
  n[k + '/yaw'] = p.yaw;
  const now = Math.max(0, was - 0.5 / 30) + (Math.max(0, pace - 2.4) * 0.35 + Math.max(0, turn - 8) * 0.3 + (p.velocity[1] > 1.5 && host(c).s.kit[i].frame.buttons & B.jump ? 9 : 0)) / 30;
  n[k] = now;
  if (was < SLIDES && now >= SLIDES) c.act(cue('tray/slides/' + i));
  if (now < 1) return;
  n[k] = 0;
  spills(c, i, id);
}
/** Out of his hands, by running with it or because he let it go: for his gun, in a fall, under a blow. */
function spills(c: C, i: number, id: Bowl) {
  const { counters: n } = c;
  letsGo(c, i);
  // After the third he has stopped filling them to the brim.
  if ((n.spilt ?? 0) >= MANY) return;
  n.spilt = (n.spilt ?? 0) + 1;
  n.unease = Math.max(0, n.unease ?? 0) + 0.2;
  c.act(cue('tray/spilt/' + i));
  c.act(n.spilt === 1 ? lines.spilt : lines.spilt2);
  back(c, id);
}
const letsGo = (c: C, i: number) => { const p = host(c).s.players[i]; if (p?.holding === 'tray') delete p.holding; };
function back(c: C, id: Bowl) {
  const by = c.counters[`tray/${id}/by`];
  if (by !== undefined) letsGo(c, by);
  delete c.counters[`tray/${id}/by`];
  delete c.counters[`tray/${id}/carrier`];
  delete c.counters[`tray/${id}/version`];
  offer(c, id);
}

/** What comes with it. Seconds run only while somebody stands there to hear it. */
function stories(c: C) {
  const { counters: n } = c, at = (id: Bowl, reach: number) => { if (served(c, id) && alive(c).some((p) => flat(p.position, goes[id].at) < reach)) n[id + '/t'] = (n[id + '/t'] ?? 0) + 1; return (n[id + '/t'] ?? 0) / 30; };
  const say = (key: string, when: boolean, ...what: Action[]) => { if (when && mark(c, key)) for (const a of what) c.act(a); };
  say('window/told', at('window', 4) > 0.7, lines.list);
  const cold = at('cold', 4.5);
  say('cold/hears', cold > 0.6, lines.hatch, cue('cooler/knock'));
  say('cold/told', cold > 3.6, lines.hatch2);
  say('cold/sends', cold > 9.2, lines.hatch3);
  say('wall/told', at('wall', 4) > 0.8, lines.wall, cue('wall/back'));
  say('his/told', at('his', 6) > 0.6, lines.notMine, cue('his/looks'));
  // Two of his men are missing, and somebody may have met them.
  if (!served(c, 'window') || n['asks/done'] !== undefined) return;
  if (n['asks/at'] === undefined) {
    if (since(c, 'window/told') > 5 && alive(c).some((p) => depthOf(p.position) > -1.5 && indoors(p.position)) && !(cold > 0 && cold < 10)) { mark(c, 'asks/at'); c.act(lines.missing); }
    return;
  }
  gestures(c);
  const t = since(c, 'asks/at'), says = c.players.map((_, i) => said(c, i, n['asks/at'] + 31)).find(Boolean);
  if (!says && t < 7) return;
  mark(c, 'asks/done');
  if (says === 1) { mark(c, 'leavers/told'); n.unease = (n.unease ?? 0) - 1; c.act(cue('stray/horn')); }
  c.act(says === 1 ? lines.missingYes : says === 2 ? lines.missingNo : lines.missingNone);
}
/** Everything has been said that goes with this bowl, or nobody has stayed for it. */
const told = (c: C, id: Bowl) => served(c, id) && (id === 'cold' ? (c.counters['cold/t'] ?? 0) > 6.6 * 30 || since(c, 'cold/at') > 14 : since(c, id + '/at') > 2);

/** Whoever stands on his feet steps aside for somebody who walks into him. In a kitchen everybody does. */
function aside(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (const p of alive(c)) for (let i = 0; i < v.count; i++) {
    const x = v.x[i] - p.position[0], z = v.z[i] - p.position[2], d = Math.hypot(x, z), name = a.groups[a.group[i]] ?? '';
    if (d > 0.95 || !(a.hp[i] > 0) || Math.abs(v.y[i] - p.position[1]) > 1.2 || !/^(eater[67]|life\/stew|life\/help)/.test(name)) continue;
    // Off his line, to the side on which the man already is.
    const yaw = g.s.kit[c.players.indexOf(p)].frame.yaw, side = -x * Math.cos(yaw) + z * Math.sin(yaw) > 0 ? -1 : 1;
    stepTo(g, i, [v.x[i] + Math.cos(yaw) * side + x * 0.5, v.y[i], v.z[i] - Math.sin(yaw) * side + z * 0.5], 0.05, i);
  }
}

export function kitchen(c: C) {
  if (c.id !== 'kitchen') return;
  const g = host(c), { counters: n } = c;
  // The picture uses seats. The bowl stays with its carrier when a seat disappears.
  for (const id of BOWLS) {
    const by = `tray/${id}/by`, carrier = n[`tray/${id}/carrier`];
    if (bowl(c, id) !== CARRIED || carrier === undefined) continue;
    if (g.slotVersion(carrier) !== (n[`tray/${id}/version`] ?? 0)) { back(c, id); continue; }
    if (c.players[n[by]]?.id === carrier) continue;
    const i = c.players.findIndex((p) => p.id === carrier);
    if (i < 0) back(c, id);
    else { n[by] = i; c.act(cue(`tray/${id}/${i}`)); }
  }
  if (mark(c, 'kitchen/at')) {
    n['kitchen/moved'] = c.tick;
    // Whoever has shown the way round the house stands guard again.
    for (const i of slotsOf(c, 'door')) g.s.army.passive[i] = 0;
    c.act({ group: 'door', pose: 'guard' });
  }
  const moved = () => { n['kitchen/moved'] = c.tick; };
  // Whichever door. The man at the pot only sees hands.
  if (c.elapsed > 0.5 && mark(c, 'kitchen/in')) {
    c.act(lines.helpBack);
  }
  const open = BOWLS.filter((id) => [ON_COUNTER, CARRIED].includes(bowl(c, id)) || (served(c, id) && !told(c, id))).length, first = wanted(c).filter((id) => id !== 'his'), next = first.find((id) => !bowl(c, id));
  if (c.elapsed > 2 && (alive(c).some((p) => flat(p.position, stew.man) < 6.5) || c.elapsed > 9 || next !== first[0])) {
    if (next && open < Math.min(3, c.players.length)) { offer(c, next); moved(); }
    else if (!next && !bowl(c, 'his') && first.every((id) => told(c, id))) { offer(c, 'his'); moved(); }
  }
  c.players.forEach((p, i) => { n['holds/' + p.id] = g.s.kit[i].frame.buttons & B.use ? (n['holds/' + p.id] ?? 0) + 1 : 0; });
  for (const [k, id] of BOWLS.entries()) {
    if (bowl(c, id) === ON_COUNTER) {
      const free = (j: number) => !holds(c, j), i = pressed(c, 'take/' + id) ? whose(c, trays[k], free, 'take/' + id) : reaches(c, 'take/' + id, free);
      if (i >= 0) {
        // Both hands are under it now (shared/toss.ts). What was in one of them lies where he stands.
        const q = g.s.players[i];
        if (q.holding && q.holding !== 'tray') g.s.pickups.push({ position: [...q.position], reward: q.holding });
        q.holding = 'tray';
        n['tray/' + id] = CARRIED;
        n[`tray/${id}/by`] = i;
        const carrier = c.players[i].id;
        n[`tray/${id}/carrier`] = carrier;
        n[`tray/${id}/version`] = g.slotVersion(carrier);
        n[`tilt/${carrier}`] = 0;
        delete n[`tilt/${carrier}/yaw`];
        c.act(cue(`tray/${id}/${i}`));
        if (mark(c, 'said/' + id)) c.act({ window: lines.toWindow, cold: lines.toCold, wall: lines.toWall, his: lines.toHim }[id]);
        moved();
      }
    }
    if (bowl(c, id) === CARRIED) {
      const has = (j: number) => n[`tray/${id}/by`] === j, i = pressed(c, 'give/' + id) ? whose(c, goes[id].at, has, 'give/' + id) : reaches(c, 'give/' + id, has);
      if (i >= 0) { letsGo(c, i); n['tray/' + id] = SERVED; mark(c, id + '/at'); c.act(cue('tray/down/' + id)); moved(); }
    }
    // Nobody is offered what he cannot do: both hands full, or none of it in them.
    const now = bowl(c, id), offered = { take: now === ON_COUNTER && whose(c, trays[k], (j) => !holds(c, j)) >= 0, give: now === CARRIED && whose(c, goes[id].at, (j) => n[`tray/${id}/by`] === j) >= 0 };
    for (const does of ['take', 'give'] as const) if (!!c.prop(`${does}/${id}`)?.active !== offered[does]) c.act({ setProp: `${does}/${id}`, active: offered[does] });
    if (now !== CARRIED) continue;
    const i = n[`tray/${id}/by`], p = c.players[i];
    if (!p || p.health <= 0) { back(c, id); continue; }
    if (g.s.players[i].holding !== 'tray') { spills(c, i, id); continue; }
    g.s.players[i].aiming = false;
    balance(c, i, p, id);
  }
  if (bowl(c, 'window')) mark(c, 'chores/at');
  chores(c);
  aside(c);
  stories(c);
  const all = alive(c), rests = (p: PlayerState) => { const f = g.s.kit[c.players.indexOf(p)].frame; return sits(p) && Math.hypot(f.moveX, f.moveY) < 0.3; };
  // One of several can sit down while the others go on. When nobody does anything any more, that is the end of it: soon if all
  // of them sit (somebody who is still walking has only stumbled onto the bench), after eight seconds if one is on his feet, later if there are more.
  n['kitchen/sat'] = all.some(rests) && !BOWLS.some((id) => bowl(c, id) === CARRIED) && !n['hold/stir'] && !n['hold/catch'] && !n['hold/catch2'] ? (n['kitchen/sat'] ?? 0) + (all.every(rests) ? 4 : all.filter((p) => !sits(p)).length < 2 ? 1 : 0.4) : 0;
  if ((c.tick - n['kitchen/moved']) / 30 > 80 && mark(c, 'kitchen/enough')) c.act(lines.enough);
}
/**
 * The man by the wall, in every act. He sends the bowl back and goes out into the rain, so nobody at the table can see
 * whether he has eaten. Whoever tells on him has him back afterwards. Whoever covers him is rid of him.
 */
export function grief(c: C) {
  const { counters: n } = c, g = host(c), a = g.s.army, v = a.view, k = a.groups.indexOf('mourner');
  if (k < 0) return;
  if (since(c, 'risen') >= 0) { if (mark(c, 'wall/up')) c.act({ group: 'mourner', pose: n['wall/covered'] === undefined ? 'join' : 'flee' }); return; }
  if (c.id === 'among') return;
  for (let i = 0; i < v.count; i++) {
    if (a.group[i] !== k || !(a.hp[i] > 0)) continue;
    a.calm[i] = 1;
    const leg = n['wall/leg'] ?? 0, goes = c.id !== 'kitchen' || since(c, 'wall/told') > 2.4, to = outside[leg];
    if (!goes || !to) { if (v.pose[i] !== 1) pose(g, i, 'sit'); continue; }
    if (v.pose[i] !== 8) pose(g, i, 'patrol');
    a.passive[i] = 1;
    a.stun[i] = a.vx[i] = a.vz[i] = 0;
    if (v.anim[i] !== anim.walk) v.anim[i] = anim.walk;
    stepTo(g, i, to, 1.3 / 30, i);
    if (flat([v.x[i], 0, v.z[i]], to) < 0.4) n['wall/leg'] = leg + 1;
  }
}
/** He has been served, or has seen enough. Or somebody sits down first, has a gun up, or has her out already. */
export const servedAll = (c: C) => c.id === 'kitchen' && (c.counters.rude !== undefined || ruined(c) || c.melee() || c.noise > 45 || (c.elapsed > 1 && alive(c).some((p) => p.aiming)) || (c.counters['kitchen/sat'] ?? 0) > 240 || since(c, 'kitchen/enough') > 2.5 || since(c, 'his/told') > 2.6);
// Heard outside if they missed the turn, otherwise just inside the front door.
// Match the same tray order as where(). A carrier needs the table,
// so name it when someone is already carrying a bowl.
export function kitchenHint(c: C) {
  const id = BOWLS.find(k => bowl(c, k) === CARRIED);
  if (id) return [{ window: lines.toWindow, cold: lines.toCold, wall: lines.toWall, his: lines.toHim }[id]];
  return BOWLS.some(k => bowl(c, k) === ON_COUNTER) ? [lines.idleKitchen] : [];
}
/** The next pair of hands that is needed. */
export function where(c: C): Vec3 {
  const id = BOWLS.find((k) => bowl(c, k) === CARRIED) ?? BOWLS.find((k) => k === 'cold' && served(c, k) && !told(c, k)) ?? BOWLS.find((k) => bowl(c, k) === ON_COUNTER);
  return !id ? room(4.2, 3.2) : bowl(c, id) === ON_COUNTER ? off(trays[BOWLS.indexOf(id)], 0, 0, -0.9) : goes[id].at;
}
