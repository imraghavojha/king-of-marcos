import { UNITS } from '../../src/shared/constants.ts';
import { later } from '../sim/clock.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { apart as makeRoom } from '../../content/missions/03-dine-in/lane.ts';
import { Game } from '../../src/sim/index.ts';
import { anim as A } from '../../src/sim/state.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { problems } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Lens, sight } from '../../tools/lab/view.ts';
import { mattersNow } from '../../src/lab/adapter.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { cloudy } from '../../content/missions/03-dine-in/boss.ts';
import { free } from '../../content/missions/03-dine-in/hall.ts';
import { lines, questions } from '../../content/missions/03-dine-in/lines.ts';
import { group, scenes } from '../../content/missions/03-dine-in/life.ts';
import { beside, down, lane as laneOf, leaks, stew, stoves, areas, bay, bowls, depthOf, eaters, glow, HEAD, indoors, leavers, letter, nets, room, speaker, till, tooth, wagon, doors, laundry, tins, counted, GAP, HOOK } from '../../content/missions/03-dine-in/places.ts';
import { BOWLS, bowl, goes, kitchen, served, type Bowl } from '../../content/missions/03-dine-in/kitchen.ts';
import { asked, KNOWS, POST, warmProps } from '../../content/missions/03-dine-in/fires.ts';
import { BOILS } from '../../content/missions/03-dine-in/chores.ts';
import { PUSH } from '../../content/missions/03-dine-in/boy.ts';
import { waiting, along, BELT, heading } from '../../content/missions/03-dine-in/ride.ts';
import { T } from '../../content/missions/03-dine-in/sign.ts';
import { askRound, how, over, plan, spoons, credit } from '../../content/missions/03-dine-in/table.ts';
import { needs } from '../../content/missions/03-dine-in/voice.ts';

// Mission 3 in the real taco place. One test for every way supper can go, the wrong ones included.
const level = await levelFor('03-dine-in');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
/** Everybody says at once whatever he wants to say, so that a test can hear who that is. `voices`: one after the other, as in the game. */
const start = (players = 1, seed = 3, voices = false) => { const g = new Game({ seed, mission: '03-dine-in', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level()); if (!voices) g.s.counters['mouth/off'] = 1; return g; };
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const line = (events: SimEvent[], a: object) => events.some((e) => e.type === 'line' && 'line' in a && e.id === a.line);
const deep = (() => { const a = room(0, 0), b = room(0, 1); return Math.atan2(a[0] - b[0], a[2] - b[2]); })();
const across = (p: Vec3) => { const o = room(0, 0), e = room(1, 0); return (p[0] - o[0]) * (e[0] - o[0]) + (p[2] - o[2]) * (e[2] - o[2]); };
type Head = 'nod' | 'shake' | 'still';
/** What one guest does with every question. Left out: nothing at all. */
interface Guest { say?(ask: string): Head; eats?: true; look?: Vec3; stays?: Vec3; buttons?(t: number): number; walk?: (g: Game, i: number) => { yaw: number } | null }
/** Plays supper with these guests until something is true. Everybody sits down first, on the long bench. */
function dine(g: Game, seconds: number, guests: Guest[], until?: (e: SimEvent[]) => boolean) {
  const events: SimEvent[] = [];
  let asked = -999, ask = '';
  for (let k = 0; k < seconds * 30; k++) {
    g.s.players.forEach((p, i) => {
      const who = guests[i] ?? {}, t = g.s.time - asked, talk = who.say?.(ask) ?? 'still';
      if (who.stays) { p.position = [who.stays[0], g.world.groundHeight(who.stays[0], who.stays[2], who.stays[1] + 0.6), who.stays[2]]; p.velocity = [0, 0, 0]; delete p.stunt; }
      const face = who.look ?? HEAD, aims = Math.hypot(face[0] - p.position[0], face[2] - p.position[2]) > 0.6;
      let yaw = p.stunt || who.stays ? (aims ? Math.atan2(p.position[0] - face[0], p.position[2] - face[2]) : deep) : deep, pitch = 0, moveY = 0, buttons = who.buttons?.(g.s.time) ?? 0;
      if (!who.stays && !who.walk && (!p.stunt || depthOf(p.position) < -5.4 - (i >> 1) * 1.4) && !over(ctx(g))) { moveY = 1; const door = room(i % 2 ? -1.11 : -1.99, -8.5), wide = Math.abs(across(p.position) - (i % 2 ? -1.11 : -1.99)) > 0.25; yaw = p.stunt || !wide ? deep : Math.atan2(p.position[0] - door[0], p.position[2] - door[2]); }
      const w = who.walk?.(g, i);
      if (w) { yaw = w.yaw; moveY = 1; }
      if (ask && t > 75 && t < 115) { if (talk === 'nod') pitch = Math.sin((t - 75) / 4) * 0.2; if (talk === 'shake') yaw += Math.sin((t - 75) / 4) * 0.3; }
      if (who.eats && g.s.time % 90 < 3) buttons |= Button.use;
      p.health = 100;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY, yaw, pitch, buttons, weaponSlot: 0 });
    });
    const now = g.tick().events;
    events.push(...now);
    for (const e of now) if (e.type === 'line') { const q = Object.entries(questions).find(([, v]) => 'line' in v.ask && v.ask.line === e.id); if (q || ('line' in lines.door && lines.door.line === e.id)) { ask = q?.[0] ?? 'door'; asked = g.s.time; } }
    if (until?.(events)) break;
  }
  return events;
}
/** Everybody just inside the door, a step from the benches. */
function inside(players = 1, seed = 3, voices = false) {
  const g = start(players, seed, voices);
  g.s.players.forEach((p, i) => { const at = room(-2 + (i % 2) * 1.25, -8.9 - (i >> 1) * 0.8); p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.5), at[2]]; });
  return g;
}
const honest = (ask: string): Head => (ask === 'all' || ask === 'terms' ? 'shake' : 'nod'), ended = (e: SimEvent[]) => said(e, 'truce/over') || said(e, 'truce/broken');
const count = (g: Game, group: RegExp, awake = false) => { const a = g.s.army, v = a.view; let n = 0; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && group.test(a.groups[a.group[i]] ?? '') && (!awake || !v.pose[i])) n++; return n; };





/** After supper, with him behind his flour. */
function fight(players = 1) {
  const g = start(players);
  enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'house'));
  dine(g, 6, g.s.players.map((_, i) => ({ stays: room(2.5 + i * 0.7, -4 - i) })));
  assert.ok(ctx(g).boss('quartermaster'));
  return g;
}
const beaten = (g: Game, events: SimEvent[]) => said(events, 'host/beaten') && !ctx(g).boss('quartermaster');

void eaters;

// ---- Life in the camp, content/missions/03-dine-in/life.ts
const at = (g: Game, p: Vec3): Vec3 => [p[0], g.world.groundHeight(p[0], p[2], p[1] + 1), p[2]];
/** Everybody stands where he is told, and presses what he is told to press. */
function stay(g: Game, seconds: number, spots: Vec3[] = [], buttons = 0, each?: () => void) {
  const events: SimEvent[] = [];
  for (let k = 0; k < seconds * 30; k++) {
    g.s.players.forEach((p, i) => {
      if (spots[i]) { p.position = at(g, spots[i]); p.velocity = [0, 0, 0]; }
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons, weaponSlot: 0 });
    });
    events.push(...g.tick().events);
    each?.();
  }
  return events;
}
const slot = (g: Game, name: string) => { const a = g.s.army; for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === name) return i; return -1; };
const where = (g: Game, id: string, k = 0): Vec3 => { const i = slot(g, group(id, k)), v = g.s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
const apart = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** How many of a group stand along the front of the hall. */
const slotsAt = (g: Game, name: string, within: number) => { const a = g.s.army, v = a.view; let n = 0; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === name && apart([v.x[i], 0, v.z[i]], room(0, -14.5)) < within + 4) n++; return n; };
const part = (g: Game, id: string) => Object.keys(scenes.find((s) => s.id === id)!.parts)[g.s.counters['life/' + id] ?? 0];












// ---- Help in the kitchen
/** Free asphalt in front of the house, 16 m of it, and which way he runs there. */
const TRACK = room(4, -12), ALONG = Math.atan2(TRACK[0] - room(-20, -12)[0], TRACK[2] - room(-20, -12)[2]);
/** Takes the kitchen's word for everything: this player goes to the counter, takes what stands there and brings it where it belongs. */
function serve(g: Game, seconds: number, until: () => boolean, opts: { runs?: true; only?: number; head?: Head } = {}) {
  const events: SimEvent[] = [], c = ctx(g), walked = g.s.players.map(() => 0);
  for (let k = 0; k < seconds * 30 && !until(); k++) {
    g.s.players.forEach((p, i) => {
      if (p.health > 0 && c.id === 'kitchen' && (opts.only === undefined || opts.only === i)) {
        const has = BOWLS.find((id) => bowl(c, id) === 2 && g.s.counters[`tray/${id}/by`] === i), up = BOWLS.findIndex((id) => bowl(c, id) === 1), waits = served(c, 'cold') && g.s.counters['cold/sends'] === undefined && g.s.counters['tray/cold/by'] === i;
        const to = has ? goes[has].at : waits ? goes.cold.at : up >= 0 ? room(4.7, 3.5 + up * 0.6) : room(3.6, 3.4), d = Math.hypot(to[0] - p.position[0], to[2] - p.position[2]);
        // As long as it takes to walk there, and then there: the ways of the house are the business of the lab.
        walked[i] = d > 0.8 ? walked[i] + 1 : 0;
        if (walked[i] * 1.5 > d * 30) p.position = [to[0], g.world.groundHeight(to[0], to[2], room(0, 0)[1] + 0.4), to[2]];
        // Whoever runs into a wall stands. So he runs outside, over and over, until it is time to be there.
        else if (opts.runs && has && (indoors(p.position, 1) || Math.hypot(p.position[0] - TRACK[0], p.position[2] - TRACK[2]) > 14)) p.position = [TRACK[0], g.world.groundHeight(TRACK[0], TRACK[2], room(0, 0)[1] + 0.4), TRACK[2]];
        delete p.stunt;
        const asked = g.s.time - (g.s.counters['asks/at'] ?? 1e9), pitch = opts.head === 'nod' && asked > 40 && asked < 80 ? Math.sin(asked / 4) * 0.2 : 0, yaw = (opts.runs && has ? ALONG : deep) + (opts.head === 'shake' && asked > 40 && asked < 80 ? Math.sin(asked / 4) * 0.3 : 0);
        g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: opts.runs && has ? 1 : 0, yaw, pitch, buttons: (d < 0.8 && g.s.time % 20 === 0 ? Button.use : 0) | (opts.runs && has ? Button.sprint : 0), weaponSlot: 0 });
      } else g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: deep, pitch: 0, buttons: 0, weaponSlot: 0 });
    });
    events.push(...g.tick().events);
  }
  return events;
}
/** At the back door, with the act begun. */
function helping(players = 1, seed = 3, voices = false) {
  const g = start(players, seed, voices);
  g.s.players.forEach((p, i) => { const at = room(0.4 + (i % 2) * 0.9, 7.6 - (i >> 1)); p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.5), at[2]]; });
  g.tick();
  g.tick();
  assert.equal(ctx(g).id, 'kitchen');
  return g;
}
const reach = (id: string) => (g: Game) => () => ctx(g).id === id;




// ---- The boy, the van, the light and the wash
const phases = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'mission' ? [e.phase] : []));
const act = (g: Game, id: string) => enterAct(g, g.mission.acts!.findIndex((a) => a.id === id));
const car = (g: Game, tag = 'delivery') => g.s.vehicles.find((v) => v.tag === tag)!;

/** Drives the way there. What happens on it is up to `each`. */
function drive(g: Game, seconds: number, until: (e: SimEvent[]) => boolean, each?: (events: SimEvent[]) => number, heal = true) {
  const events: SimEvent[] = [];
  for (let k = 0; k < seconds * 30 && !until(events); k++) {
    const v = car(g), to = heading(ctx(g)), extra = each?.(events) ?? 0;
    g.s.players.forEach((p, i) => {
      if (heal) p.health = 100;
      const inside = p.vehicle !== null, off = Math.atan2(Math.sin(Math.atan2(v.position[0] - to[0], v.position[2] - to[2]) - v.yaw), Math.cos(Math.atan2(v.position[0] - to[0], v.position[2] - to[2]) - v.yaw));
      if (!inside && !p.stunt && ctx(g).id === 'ride' && Math.abs(v.speed) < 0.5 && !g.s.props.find((q) => q.id === 'plug')!.active) p.position = at(g, [v.position[0] + 2 * Math.cos(v.yaw) * (i % 2 ? -1 : 1), v.position[1], v.position[2] - 2 * Math.sin(v.yaw) * (i % 2 ? -1 : 1)]);
      const enters = !inside && ctx(g).id === 'ride' && k % 8 === 0 ? Button.use : 0;
      g.input(p.id, { seq: g.s.time + 1, moveX: inside ? Math.max(-1, Math.min(1, -off * 2.5)) : 0, moveY: inside && i === 0 ? 1 : 0, yaw: p.yaw, pitch: 0, buttons: extra || enters, weaponSlot: 0 });
    });
    events.push(...g.tick().events);
  }
  return events;
}
/** With the light on, just before the wash. */
function washing(players = 1) {
  const g = start(players);
  g.tick();
  act(g, 'ride');
  g.tick();
  const v = car(g), to = bay(-19);
  v.position = [to[0], v.position[1], to[2]];
  v.position[1] = g.world.groundHeight(to[0], to[2], -27) + 0.33;
  v.yaw = Math.atan2(0.293, -0.956);
  for (const key of ['light/out', 'light/on', 'ride/on']) g.s.counters[key] = g.s.time;
  g.s.counters['ride/leg'] = 10;
  return { g, events: drive(g, 20, (e) => said(e, 'wash/in')) };
}
/** Low under the roof until they have ridden off with the lamp. */
/** Low, and out of the way of the one on foot: where the marker is. */
function waited(spot: Vec3 | ((c: ReturnType<typeof ctx>) => Vec3) = waiting, buttons: number = Button.crouch) {
  const { g } = washing(), alive = () => (g.s.players[0].health = 100);
  stay(g, BELT.idea + 1.2);
  for (let t = 0; t < 50 && ctx(g).id === 'wash'; t++) stay(g, 1, [], Button.crouch | Button.use, alive);
  const events: SimEvent[] = [];
  for (let t = 0; t < 160 && ctx(g).id === 'hide'; t++) events.push(...stay(g, 0.5, [typeof spot === 'function' ? spot(ctx(g)) : spot], buttons, alive));
  return { g, events };
}
const slots = (g: Game, name: string) => { const a = g.s.army, out: number[] = []; for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === name && a.hp[i] > 0) out.push(i); return out; };



// ---- One mouth
/** Everything that is said, and whether anybody was cut short. */
function talk(g: Game, seconds: number, step: (g: Game) => SimEvent[], until?: (e: SimEvent[]) => boolean) {
  const events: SimEvent[] = [], said: { at: number; who: string; text: string }[] = [];
  for (let k = 0; k < seconds * 30 && !until?.(events); k++) for (const e of step(g)) { events.push(e); if (e.type === 'line') said.push({ at: g.s.time / 30, who: e.speaker, text: e.id }); }
  const cut = said.filter((x, i) => said[i + 1] && said[i + 1].at - x.at < needs(x.text) - 0.05);
  return { events, said, cut, heard: (l: object) => said.find((x) => 'line' in l && x.text === l.line)?.at ?? -1 };
}

// ---- A part for the third and the fourth friend
const warm = (g: Game, k: number) => g.s.props.find((p) => p.id === 'warm/' + k)!, hint = (g: Game, ask: string) => g.s.counters['hint/' + ask] !== undefined;
const keeper = (g: Game) => { const a = g.s.army, i = [...a.group].findIndex((q, k) => a.groups[q] === 'warden' && a.hp[k] > 0), v = a.view; return { i, at: [v.x[i], v.y[i], v.z[i]] as Vec3 }; };
const HINT = { loaded: lines.hintLoaded, all: lines.hintAll, order: lines.hintOrder, road: lines.hintRoad } as const;
function off3([x, y, z]: Vec3, d: number): Vec3 { return [x + d, y, z]; }


for (const [px, pz] of (process.env.AT ?? '').split(' ').map((q) => q.split(',').map(Number))) test('flour ' + px + ' ' + pz, () => {
  const g = fight();
  let same = 0, most = 0;
  dine(g, 40, [{ stays: room(px, pz) }], () => {
    const him = ctx(g).boss('quartermaster'), a = g.s.army, v = a.view, i = him ? v.id.indexOf(him.id) : -1;
    // The worst that can happen: one of them stands exactly where he wants to be.
    if (g.s.time % 300 === 0 && i >= 0) for (let j = 0; j < v.count; j++) if (a.hp[j] > 0 && a.groups[a.group[j]] === 'shields') { v.x[j] = v.x[i]; v.z[j] = v.z[i]; v.y[j] = v.y[i]; break; }
    let close = false, who = '';
    if (i >= 0) for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0 && Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i]) < 0.25) { close = true; who = `${a.groups[a.group[j]]} pose ${v.pose[j]}/${v.pose[i]} orders ${a.orders[j]}/${a.orders[i]} wind ${a.wind[j]}/${a.wind[i]} stun ${a.stun[j]}/${a.stun[i]} climb ${a.climb[j]}/${a.climb[i]}`; }
    most = Math.max(most, (same = close ? same + 1 : 0)); if (same === 60) console.log('STUCK', px, pz, 't', g.s.time, who, 'him', v.x[i].toFixed(2), v.z[i].toFixed(2));
    return false;
  });
  console.log('F', px, pz, (most / 30).toFixed(2)); assert.ok(most < 45, `${most / 30} s in one place`);
});