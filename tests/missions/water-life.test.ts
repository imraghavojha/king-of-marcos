import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { looks } from '../fixtures/looks.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { ANGLER, BOATS, CRATE, eddy, first, floats, GRAVES, HEAP, HOOK, MUD, NORTH, RICE, scenes, SOUTH, TABLE, YARD } from '../../content/missions/07-high-water/life.ts';
import { inBed, wedges } from '../../content/missions/07-high-water/places.ts';
import { busWay, LONG } from '../../content/missions/07-high-water/pontoon.ts';
import { handling } from '../../src/shared/vehicle.ts';
import { SKIN } from '../../content/missions/07-high-water/drum.ts';
import { pull } from '../../content/missions/07-high-water/dam.ts';
import { pointer } from '../../content/missions/07-high-water/moment.ts';
import { BOAT_Y, GRAVE_Y, highWater } from '../../src/client/stage/missions/07.ts';
import { wearing } from '../../src/client/characters/players/wear.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { handed } from './handed.ts';

// Ten small situations, docs/LIFE.md. Each one runs without anybody, and each way of meeting it comes to an end.
const level = await levelFor('07-high-water');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const start = (players = 1) => new Game({ seed: 5, mission: '07-high-water', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
/** University Drive, far from all ten. */
const AWAY: Vec3 = [545, -38, 30];
type P = readonly [number, number];
const near = ([x, z]: P, dx = 0, dz = 0, y = -39): Vec3 => [x + dx, y, z + dz];
interface How { yaw?: number; buttons?: number; each?(g: Game, t: number): void; until?(e: SimEvent[]): boolean }
/** Holds everybody at a place, or each at his own. */
function hold(g: Game, seconds: number, at: Vec3 | Vec3[], { yaw, buttons = 0, each, until }: How = {}) {
  const events: SimEvent[] = [], places = (typeof at[0] === 'number' ? g.s.players.map(() => at) : at) as Vec3[];
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const [x, y, z] = places[k];
      p.position = [x, g.world.groundHeight(x, z, y + 0.6), z]; p.velocity = [0, 0, 0]; p.health = 100;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, ...(yaw === undefined && buttons & Button.use ? looks(g, p) : { yaw: yaw ?? 0, pitch: 0 }), weaponSlot: 0, buttons });
    });
    events.push(...g.tick().events);
    each?.(g, i / 30);
    if (until?.(events)) break;
  }
  return events;
}
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const man = (g: Game, id: string, k = 0) => { const i = first(id) + k, a = g.s.army, v = a.view; return { i, x: v.x[i], y: v.y[i], z: v.z[i], yaw: v.yaw[i], anim: ANIMS[v.anim[i]], pose: v.pose[i], hp: a.hp[i] }; };
const crowd = (g: Game, id: string) => scenes.find((s) => s.id === id)!.units.map((_, k) => man(g, id, k));
const from = (g: Game, m: { x: number; z: number }, [x, z]: P) => Math.hypot(m.x - x, m.z - z);
/** They have their minds on something else, and no weapon up. */
const busy = (g: Game, id: string) => crowd(g, id).every((m) => m.pose === 8);
const told = (g: Game, id: string) => g.s.told.some((t) => t.id === id);
/** In front of a man, so many metres off. */
const facing = (m: { x: number; z: number; yaw: number }, d: number, y: number): Vec3 => [m.x - Math.sin(m.yaw) * d, y, m.z - Math.cos(m.yaw) * d];
/** The second pin out: the drum stops and everybody knows. */
const drum = (g: Game) => { hold(g, 1, [wedges[1][0], -41.35, 44.6]); for (const k of [0, 2]) pull(ctx(g), 'wedge' + k); return hold(g, 5, AWAY, { until: (e) => said(e, 'drum/stops') }); };

test('all of it goes on without anybody', () => {
  const g = start(), cues = new Map<string, number>(), was = new Map<number, [number, number, number, number]>(), paths = new Map<number, number>();
  hold(g, 230, AWAY, { each: (g, t) => {
    for (const e of g.events) if (e.type === 'mission' && e.phase.startsWith('life/')) cues.set(e.phase, (cues.get(e.phase) ?? 0) + 1);
    if (t < 2) return;
    for (const s of scenes) for (const m of crowd(g, s.id)) {
      assert.ok(m.hp > 0 && m.pose === 8, `${s.id} ${m.pose} at ${t}`);
      const old = was.get(m.i), step = old ? Math.hypot(m.x - old[0], m.z - old[1]) : 0;
      assert.ok(step < 0.2, `${s.id} jumps ${step} at ${t}`);
      paths.set(m.i, (paths.get(m.i) ?? 0) + step);
      const floor = g.world.groundHeight(m.x, m.z, m.y + 0.9);
      assert.ok(Math.abs(floor - m.y) < (s.id === 'stuck' ? 0.95 : s.id === 'ford' ? 0.75 : 0.3), `${s.id} is ${m.y - floor} above the ground at ${t}`);
      was.set(m.i, [m.x, m.z, m.y, t]);
    }
  } });
  // What each scene is about has happened, most of it more than once.
  for (const [cue, times] of [['life/vest/0', 3], ['life/vest/2', 3], ['life/table/middle', 5], ['life/lit/4', 3], ['life/rice/3', 1], ['life/ford/over0', 1]] as const) assert.ok((cues.get(cue) ?? 0) >= times, `${cue}: ${cues.get(cue)}`);
  for (const [id, k, metres] of [['ford', 0, 20], ['vests', 1, 10], ['leavers', 0, 60], ['leavers', 1, 20], ['boats', 0, 60]] as const) assert.ok(paths.get(first(id) + k)! > metres, `${id} walked ${paths.get(first(id) + k)}`);
  assert.ok(!cues.has('life/leavers/away') && !cues.has('life/stuck/free'));
});

test('passed by at a distance, none of them looks up', () => {
  const g = start();
  hold(g, 3, AWAY);
  for (const s of scenes) {
    const m = man(g, s.id), p: Vec3 = [m.x + 17, m.y + 0.5, m.z];
    assert.ok(!said(hold(g, 2.5, p), `life/${s.id}/stare`), s.id);
  }
});

test('the ford: watched he goes on, and the water is higher each time', () => {
  const g = start(), level = () => g.s.flood!.drawdown, was = level(), here = near(SOUTH, -14, 3), wet = [0, 0, 0, 0];
  /** How much of him is under water at the deepest place of each time across. */
  const each = (g: Game) => { const m = man(g, 'ford'), k = [3, 2, 1, 0].find((k) => told(g, 'life/ford/up' + k)); if (k !== undefined && m.anim === 'carry') wet[k] = Math.max(wet[k], g.world.ground!.waterLevel(m.x, m.z) - m.y); };
  // No patrol comes by. One with dynamite beside him is a fight, and then he is a soldier: that is `loud`, not this.
  g.s.acts.calmUntil = Infinity;
  const e = hold(g, 100, here, { each, until: (e) => said(e, 'life/ford/over0') });
  assert.ok(said(e, 'life/ford/over0'), 'he never brought it');
  assert.ok(level() < was - 0.05);
  assert.ok(wet[0] > 0.3 && wet[0] < 0.75, `first time ${wet[0]}`);
  hold(g, 30, here, { until: () => man(g, 'ford').z < 206 });
  // In front of him, in the middle of the pool. He looks, and nobody wants anything, and he has a shield to fetch.
  const seen = hold(g, 4, facing(man(g, 'ford'), 6, -44));
  assert.ok(said(seen, 'life/ford/stare') && busy(g, 'ford'));
  assert.ok(said(hold(g, 60, here, { each, until: (e) => said(e, 'life/ford/over1') }), 'life/ford/over1'), 'he left his own behind');
  hold(g, 130, here, { each, until: (e) => said(e, 'life/ford/over3') });
  assert.ok(told(g, 'life/ford/over3') && wet.every((d, k) => !k || d > wet[k - 1] + 0.05) && wet[3] > 0.85 && wet[3] < 1.2, wet.map((d) => d.toFixed(2)).join());
  assert.ok(busy(g, 'ford'));
});
test('the ford: somebody takes his shield, and he sits down', () => {
  const g = start();
  hold(g, 30, near(NORTH, -9, -6));
  hold(g, 1, near(NORTH, -1.4, -0.6, -42.8), { buttons: Button.use });
  assert.ok(told(g, 'life/shield'));
  const e = hold(g, 170, near(NORTH, -14, -9), { until: () => man(g, 'ford').anim === 'cower' });
  assert.ok(said(e, 'life/ford/lost') && !said(e, 'life/ford/up1'));
  assert.ok(from(g, man(g, 'ford'), SOUTH) < 3 && busy(g, 'ford'));
});
test('the ford: when the drum stops he comes for his friend, not for you', () => {
  const g = start();
  drum(g);
  hold(g, 45, AWAY);
  for (const m of crowd(g, 'ford')) assert.ok(m.z > 225 && m.y > -41.9 && m.pose === 8, `${m.z} ${m.y}`);
});

test('the life jackets: caught at it they need a moment, and the one on the grass needs the longest', () => {
  const g = start(), up: number[] = [];
  hold(g, 2, AWAY);
  hold(g, 14, near(YARD, -9, -3), { each: (g, t) => crowd(g, 'vests').forEach((m, k) => { if (m.pose === 0) up[k] ??= t; }), until: () => up.filter((t) => t).length > 2 });
  assert.ok(up.length === 3 && Math.min(...up) >= 2.9, String(up));
  assert.ok(up[2] - up[0] > 1.5);
});
test('the life jackets: one is left on its hook, and whoever takes it keeps more in the river', () => {
  const g = start();
  hold(g, 1, near(HOOK, 0.6, 0.6, -37.7), { buttons: Button.use });
  assert.ok(!g.runtime.prop('life/vest')!.active);
  assert.equal(floats(ctx(g), 0), 60);
  assert.equal(floats(ctx(g), 1), 35);
  // And everybody sees it on them, also from far away and for as long as the evening lasts.
  hold(g, 3, AWAY);
  assert.equal(wearing('07-high-water', { tick: g.s.time, told: g.s.told, props: g.s.props, players: g.s.players }).get(0), 'vest');
});

test('the one in the mud: a pair of hands more and he is out, and nobody fights afterwards', () => {
  const g = start(), rope = inBed(MUD, 3.4, -43.6), ammo = g.s.pickups.length, rounds = () => JSON.stringify(g.s.players[0].reserve), had = rounds();
  const e = hold(g, 9, rope, { buttons: Button.use });
  assert.ok(said(e, 'life/rope') && said(e, 'life/stuck/free'));
  // Whoever is short of it has it in his bag at once: it lies within reach of him.
  assert.ok(g.s.pickups.length > ammo || rounds() !== had);
  hold(g, 40, rope);
  for (const m of crowd(g, 'stuck')) assert.ok(m.pose === 8 && m.z > 170 && Math.abs(m.y - g.world.groundHeight(m.x, m.z, m.y + 0.6)) < 0.1, `${m.z} ${m.pose}`);
});
test('the one in the mud: two are faster than one, and nobody finishes what somebody else began', () => {
  const time = (n: number) => { const g = start(n), at = Array.from({ length: n }, (_, k) => inBed(MUD + 0.7 * k, 3.4, -43.6)); let t = 0; hold(g, 12, at, { buttons: Button.use, each: (_, s) => (t = s), until: (e) => said(e, 'life/rope') }); return t; };
  assert.ok(time(2) < time(1) - 1.5);
  const g = start(), rope = inBed(MUD, 3.4, -43.6);
  hold(g, 3, rope, { buttons: Button.use });
  assert.ok(ctx(g).work('life/rope') > 0.3);
  hold(g, 4, AWAY);
  assert.equal(ctx(g).work('life/rope'), 0);
});
test('the one in the mud: a shot, and they let go of the rope. Then they take it up again', () => {
  const g = start(), here = inBed(MUD - 9, -2, -43.6);
  hold(g, 1, here);
  const e = hold(g, 3, here, { buttons: Button.fire });
  assert.ok(said(e, 'life/stuck/down') && busy(g, 'stuck'));
  hold(g, 14, AWAY);
  assert.ok(busy(g, 'stuck') && crowd(g, 'stuck').every((m) => m.anim !== 'cower'));
});

test('the table: they show each other how to do it, and fight for it', () => {
  const g = start(), e = hold(g, 45, near(TABLE, 14, -12, -37));
  const order = ['left', 'right', 'middle', 'again'].map((id) => g.s.told.find((t) => t.id === 'life/table/' + id)!.at);
  assert.ok(order.every((t) => t > 0) && !said(e, 'life/table/over'));
  assert.ok(said(hold(g, 5, near(TABLE, -3, -4, -40)), 'life/table/over'));
  hold(g, 3, near(TABLE, -9, -9, -40));
  assert.ok(crowd(g, 'table').every((m) => m.pose === 0 || m.hp <= 0));
});
test('the table: without spare wedges the dam is mended once, not twice', () => {
  const g = start();
  hold(g, 4, near(CRATE, 0.9, 0.6, -39.6), { buttons: Button.use });
  assert.ok(told(g, 'life/wedges'));
  assert.equal(g.s.counters['dam/again'], 1);
});

test('two who want to leave: seeing you decides it. They fight nobody, and leave a crossbow', () => {
  const g = start();
  hold(g, 25, near(HEAP, -22, 12, -38));
  assert.ok(busy(g, 'leavers') && g.s.pickups.some((o) => o.reward === 'crossbow'));
  const a = g.s.army, ids = crowd(g, 'leavers').map(({ i }) => a.view.id[i]);
  const e = hold(g, 6, facing(man(g, 'leavers'), 7, -39.5));
  assert.ok(said(e, 'life/leavers/away'));
  const away = hold(g, 25, AWAY);
  // FINISHA-page, water-life: entrance.ts keeps the two alive on their way out.
  // Check the same 24 m departure distance as life.ts, for both men.
  for (const { i, x, z, hp } of crowd(g, 'leavers')) {
    assert.ok(ids.includes(a.view.id[i]) && hp > 0 && a.exiting[i] && !a.wind[i], 'both leave in peace');
    for (const p of g.s.players) assert.ok(Math.hypot(x - p.position[0], z - p.position[2]) > 24, 'they are still here');
  }
  assert.ok(![...e, ...away].some((x) => x.type === 'soldierDeath' && ids.includes(x.soldier)));
  assert.ok(!g.events.some((x) => x.type === 'soldierDeath'));
});

test('the small boats: he prays for whoever comes, and goes on. What somebody shelters stays lit', () => {
  const g = start(), m = () => man(g, 'boats');
  hold(g, 2, AWAY);
  const e = hold(g, 3, facing(m(), 4, -44));
  assert.ok(said(e, 'life/boats/stare') && m().anim === 'pray' && busy(g, 'boats'));
  const at: Vec3 = [BOATS[7][0] + 0.8, -44, BOATS[7][1] + 0.2];
  hold(g, 2.5, at, { buttons: Button.use });
  assert.ok(told(g, 'life/keep/7'), g.s.told.filter((t) => t.id.startsWith('life/keep')).map((t) => t.id).join());
  const lit = man(g, 'boats');
  hold(g, 20, AWAY);
  assert.ok(Math.hypot(m().x - lit.x, m().z - lit.z) > 1 || m().anim !== lit.anim, 'he stands still');
});
test('the small boats: one step in the wrong place', () => {
  const g = start(), [x, z] = BOATS[2];
  hold(g, 1, [x + 3, -44, z]);
  for (let i = 0; i < 40; i++) { const p = g.s.players[0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  assert.ok(told(g, 'life/crushed/2'));
});

test('the grass: she stands still when it is loud, takes help, and has it on the bank before the water comes', () => {
  const g = start(), her = () => ctx(g).person('gardener')!.position, plants = () => g.s.counters['life/rice/n'] ?? 0;
  hold(g, 12, near(RICE.edge, 14, 12, -41));
  hold(g, 1, near(RICE.edge, 1.7, 1.7, -41.3), { buttons: Button.use });
  assert.equal(plants(), 2);
  hold(g, 1, near(RICE.edge, 14, 12, -41), { buttons: Button.fire });
  const [x, , z] = her();
  hold(g, 3, near(RICE.edge, 14, 12, -41));
  assert.ok(told(g, 'life/rice/duck') && her()[0] === x && her()[2] === z);
  drum(g);
  hold(g, 30, AWAY);
  assert.ok(from(g, { x: her()[0], z: her()[2] }, RICE.bank) < 0.3);
});
test('the angler: shares what is in his cup, points at whoever shoots, and packs up before the river does', () => {
  const g = start(), him = () => ctx(g).person('angler')!.position;
  // The act puts its own supplies down in its first ticks.
  hold(g, 0.3, AWAY);
  assert.deepEqual(handed(g, () => hold(g, 1, near(ANGLER.seat, 1.6, 0.9, -40.2), { buttons: Button.use })), { heal: [60], ammo: [], lies: 0 });
  assert.ok(told(g, 'life/cup'));
  hold(g, 1, near(ANGLER.seat, 12, 6, -40), { buttons: Button.fire });
  assert.ok(told(g, 'life/angler/hush'));
  drum(g);
  hold(g, 35, AWAY);
  assert.ok(him()[0] > 510, String(him()));
});

test('the saw: that one is half through already', () => {
  const time = (k: number) => { const g = start(); let t = 0; hold(g, 34, [wedges[k][0], -41.35, 44.6], { buttons: Button.use, each: (_, s) => (t = s), until: (e) => said(e, 'wedge' + k) }); return t; };
  const [saw, other] = [time(0), time(1)];
  assert.ok(saw < other - 2.5 && saw > 3.5, `${saw} ${other}`);
});
test('four graves: whoever keeps the candles lit may pass the men who dug there', () => {
  const pass = (kind: boolean) => {
    const g = start();
    hold(g, 1, AWAY);
    if (kind) hold(g, 4, near(GRAVES, 0.4, 0.3, -39.9), { buttons: Button.use });
    const a = g.s.army, code = a.groups.indexOf('courts'), slots = [...a.group.subarray(0, a.view.count)].flatMap((n, i) => (n === code ? [i] : [])), i = slots[0];
    hold(g, 9, [a.view.x[i] + 5, a.view.y[i] + 0.3, a.view.z[i]]);
    hold(g, 3, [a.view.x[i], a.view.y[i] + 0.3, a.view.z[i] + 5]);
    return slots.filter((n) => a.hp[n] > 0 && !a.view.pose[n]).length;
  };
  assert.equal(pass(true), 0);
  assert.ok(pass(false) > 0);
});

/** Both wedges, the pin, and then wherever the arrow points until it is over. */
function flood(g: Game, until: (g: Game) => boolean) {
  hold(g, 1, [wedges[1][0], -41.35, 44.6]);
  for (const k of [0, 1, 2]) pull(ctx(g), 'wedge' + k);
  hold(g, 1, AWAY);
  assert.ok(said(hold(g, 34, [SKIN[0], SKIN[1], SKIN[2] - 1], { buttons: Button.use, until: (e) => said(e, 'drum/turns') }), 'drum/turns'));
  hold(g, 14, [464.2, -43.8, 47.4], { until: (e) => said(e, 'big/pin') });
  for (let i = 0; i < 120 * 30 && !until(g); i++) {
    const to = pointer(ctx(g)), p = g.s.players[0], base = { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0 };
    if (p.use === 'work') g.input(0, { ...base, ...looks(g, p), buttons: Button.use });
    else if (to && Math.hypot(to[0] - p.position[0], to[2] - p.position[2]) > 0.6 && g.runtime.big !== 'gives') g.input(0, { ...base, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), moveY: 1, buttons: Button.sprint });
    else g.input(0, base);
    g.tick();
  }
}
test('what the river leaves of it: a light that was kept, a man in a jacket, two on the bank, and the grass', () => {
  const g = start(), m = level().mission, t = new Timeline();
  hold(g, 2.5, [BOATS[7][0] + 0.8, -44, BOATS[7][1] + 0.2], { buttons: Button.use });
  hold(g, 40, AWAY);
  // Under water is his feet's business. Head and jacket stay above it, and he drifts, until the mission is over.
  const v = g.s.army.view, deep = (i: number) => g.world.ground!.waterLevel(v.x[i], v.z[i]) - v.y[i];
  let ticks = 0, way = 0, last: P | undefined;
  flood(g, (g) => {
    const i = g.s.counters['life/float'];
    if (i >= 0) assert.ok(!g.world.blocked(v.x[i], v.y[i] + 0.15, v.z[i], 0.12, 1.25), `jacket in the wall or bridge at tick ${ticks}`);
    if (i >= 0 && ++ticks > 240) {
      assert.ok(g.s.army.hp[i] > 0, 'he drowned in a life jacket');
      assert.ok(deep(i) > 0.6 && deep(i) < 1.24, `${deep(i)} deep after ${ticks}`);
      if (last) way += Math.hypot(v.x[i] - last[0], v.z[i] - last[1]);
      last = [v.x[i], v.z[i]];
    }
    return said(g.events, 'tide');
  });
  assert.ok(told(g, 'wave/after') && told(g, 'life/afloat'), 'the wave has not passed');
  assert.ok(ticks > 450 && way > 3, `${ticks} ticks, drifted ${way}`);
  // The park becomes a lake, and he still has his jacket.
  hold(g, 10, [441, -39.8, 222]);
  const swims = g.s.counters['life/float'];
  assert.ok(g.s.army.hp[swims] > 0 && deep(swims) < 1.35, String(deep(swims)));
  for (const o of crowd(g, 'ford')) assert.ok(o.hp > 0 && o.y > -42, `ford ${o.hp} ${o.y}`);
  const f = t.read(m, structuredClone(g.tick().snapshot), g.events);
  highWater(f);
  const keys = new Set(f.notes.map((n) => n.key));
  for (const key of ['boat7', 'boatFlame7', 'jacket', 'riceTub', 'person:gardener', 'person:angler']) assert.ok(keys.has(key), key);
  assert.ok(!keys.has('boat1') && !keys.has('saw'));
});

test('after a save each of them goes on where it was', () => {
  const g = start();
  hold(g, 40, AWAY);
  const save = g.save(), look = () => { hold(g, 20, AWAY); return JSON.stringify([scenes.flatMap((s) => crowd(g, s.id)), g.s.people.map((p) => p.position), g.s.told.filter((t) => t.id.startsWith('life/')).map((t) => t.id)]); };
  const one = look();
  g.restore(save);
  assert.equal(look(), one);
});

test('the stage knows every one of them, before and after', () => {
  const m = level().mission, t = new Timeline(), g = start();
  const draw = () => { const f = t.read(m, structuredClone(g.tick().snapshot), g.events); highWater(f); for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); return new Set(f.notes.map((n) => n.key)); };
  hold(g, 24, AWAY);
  const before = draw();
  for (const key of ['jacket', 'jacketLeft', 'load/ford0', 'tow/a0', 'toyDam', 'spares', 'kitHelmet', 'boat0', 'boatFlame4', 'graveCap', 'saw', 'hisKayak', 'riceTub', 'person:gardener', 'person:angler', 'hisRod']) assert.ok(before.has(key), key);
  GRAVE_Y.forEach((y, k) => assert.ok(Math.abs(g.world.groundHeight(GRAVES[0] - 2.1 + k * 1.4, GRAVES[1] - 3.35, -39) - y) < 0.08, `spade ${k}`));
  BOATS.forEach(([x, z], k) => assert.ok(Math.abs(g.world.groundHeight(x, z, -43.6) - BOAT_Y[k]) < 0.06, `boat ${k}`));
});

test('the eddy keeps the man in the jacket clear of the bus even when it turns broadside', () => {
  const reach = Math.hypot(handling.bus.width, handling.bus.length) + 0.5;
  for (let s = 0; s < LONG; s += 0.25) {
    const bus = busWay(s);
    for (let t = 0; t < 45; t += 0.25) {
      const [x, , z] = eddy(t);
      assert.ok(Math.hypot(x - bus.x, z - bus.z) > reach, `bus at ${s}, jacket at ${t}`);
    }
  }
});
