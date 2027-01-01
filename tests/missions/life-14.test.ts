import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { slots } from '../../content/missions/10-epiphany/trial.ts';
import { areas, TRAILS } from '../../content/missions/14-office-hours/places.ts';
import { aimed, fired, turned } from '../../content/missions/14-office-hours/works.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { officeHours } from '../../src/client/stage/missions/14.ts';
import { BOWS, bucket, CARTRIDGES, chair, CLOCK, DESK, FOLDER, FORMS, HATS, lifeProps, LANDS, PARTS, PROF, queue, recruit, SCREW, shooter, SIDE_DOOR, SPARE, TABLE, WEDGE } from '../../content/missions/14-office-hours/life.ts';

// Ten small situations, docs/LIFE.md. Each one runs without anybody, and each way of meeting it comes to an end.
const level = await levelFor('14-office-hours'), M = level().mission;
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
type Act = 'site' | 'forge' | 'store' | 'gun' | 'learned';
/** On the ground of each act, and out of everybody's way. */
const AWAY: Record<Act, Vec3> = { site: [-745, -4.3, 330], forge: [-585, -5.3, 250], store: [-690, 1, 206], gun: [-716, 11, 45], learned: [-688, 11, 84] };
function start(act: Act = 'site', players = 1) {
  const g = new Game({ seed: 5, mission: '14-office-hours', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
  hold(g, 0.1, AWAY.site);
  g.runtime.act({ director: false });
  if (act !== 'site') { g.runtime.act({ goto: act }); hold(g, 0.3, AWAY[act]); g.runtime.act({ director: false }); assert.equal(g.s.objective?.id, act); }
  return g;
}
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
interface How { yaw?: number; buttons?: number; each?(g: Game, t: number): void; until?(e: SimEvent[]): boolean }
/** Holds everybody at a place. */
function hold(g: Game, seconds: number, at: Vec3, { yaw = 0, buttons = 0, each, until }: How = {}) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players.forEach((p, k) => {
      const [x, y, z] = [at[0] + 0.7 * k, at[1], at[2]];
      p.position = [x, g.world.groundHeight(x, z, y + 0.6), z]; p.velocity = [0, 0, 0]; p.health = 100;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons });
    });
    events.push(...g.tick().events);
    each?.(g, i / 30);
    if (until?.(events)) break;
  }
  return events;
}
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const told = (g: Game, id: string) => g.s.told.some((t) => t.id === id);
const men = (g: Game, group: string) => { const a = g.s.army, v = a.view; return slots(ctx(g), group).map((i) => ({ i, x: v.x[i], y: v.y[i], z: v.z[i], anim: ANIMS[v.anim[i]], pose: v.pose[i], up: a.hp[i] > 0, hp: a.hp[i] })); };
const far = (m: { x: number; z: number }, [x, , z]: Vec3) => Math.hypot(m.x - x, m.z - z);
/** They have their minds on something, and no weapon up. */
// FINISHA-page, water-life and entrance.ts: leaving changes his group. He stays alive
// off stage. Follow the same people through that handoff, even when the group empties.
function watchExit(g: Game, ...groups: string[]) {
  const a = g.s.army, v = a.view;
  const cast = groups.flatMap((group) => {
    const people = men(g, group);
    assert.ok(people.length && people.every((m) => m.up), group);
    return people.map(({ i }) => ({ i, id: v.id[i], group }));
  });
  return () => {
    for (const { i, id, group } of cast) {
      assert.equal(v.id[i], id, group);
      assert.ok(a.hp[i] > 0 && a.exiting[i] && !a.wind[i], group);
      for (const p of g.s.players) assert.ok(Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) > 24, group);
    }
  };
}
const busy = (g: Game, group: string) => men(g, group).every((m) => m.up && m.pose > 0);
const fight = (g: Game, group: string) => men(g, group).filter((m) => m.up && m.pose === 0).length;
const use = (g: Game, at: Vec3, seconds = 3) => hold(g, seconds, at, { buttons: Button.use });
const shoot = (g: Game, at: Vec3) => { for (let k = 0; k < 6; k++) { const e = hold(g, 0.5, at, { buttons: k % 2 ? 0 : Button.fire, yaw: Math.PI }); if (e.some((x) => x.type === 'shot')) return e; } throw new Error('no shot fell'); };
/** Everybody who is not of these ten goes home, so that only one thing is looked at. */
const alone = (g: Game, ...but: string[]) => { const a = g.s.army; for (let i = 0; i < a.view.count; i++) { const name = a.groups[a.group[i]]; if (a.hp[i] > 0 && !name.startsWith('life/') && !but.includes(name)) g.runtime.retire(a.view.id[i]); } };
const GROUPS = ['life/printer', 'life/flag', 'life/stamp', 'life/stamp/clerk', 'life/wait', 'life/planes', 'life/planes/clerk', 'life/hours', 'life/fish', 'life/aim'];
const press = (g: Game, id: string) => g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id));
const picks = (g: Game, at: Vec3, r = 1.6) => g.s.pickups.filter((p) => far({ x: p.position[0], z: p.position[2] }, at) < r && Math.abs(p.position[1] - at[1]) < 2).length;

/** Where one sees them from, and which they are. */
const ACTS = [['site', [-757, -3, 294], ['wait', 'hats']], ['forge', [-642, 4.83, 201], ['printer', 'planes', 'hours']], ['store', [-738, 9.7, 174], ['fish']], ['gun', [-728, 15, 96], ['wedge', 'flag', 'stamp']], ['learned', [-622, 4, 118], ['aim']]] as [Act, Vec3, string[]][];

test('all of it goes on without anybody, on its own feet, on the ground and through no wall', () => {
  const g = start(), was = new Map<number, [number, number]>(), did = new Map<string, Set<string>>();
  hold(g, 100, AWAY.site, { each: (g, t) => {
    for (const group of GROUPS) for (const [k, m] of men(g, group).entries()) {
      assert.ok(m.up && m.pose > 0, `${group} ${k} at ${t}`);
      const old = was.get(m.i), step = old ? Math.hypot(m.x - old[0], m.z - old[1]) : 0;
      assert.ok(step < 0.15, `${group} ${k} jumps ${step} at ${t}`);
      assert.ok(Math.abs(g.world.groundHeight(m.x, m.z, m.y + 0.8) - m.y) < 0.35, `${group} ${k} leaves the ground at ${t}`);
      assert.ok(!g.world.blocked(m.x, m.y + 0.4, m.z, 0.15, 1.1), `${group} ${k} is in something at ${t}: ${m.x} ${m.z}`);
      was.set(m.i, [m.x, m.z]);
      did.set(group + k, (did.get(group + k) ?? new Set()).add(m.anim));
    }
  } });
  for (const [who, all] of did) assert.ok(all.size > 1, `${who} only does ${[...all]}`);
  assert.ok(!g.s.told.some((t) => t.id.startsWith('life/') && t.id.endsWith('/over')));
});
test('nobody can use anything of it while something big goes on or before it is time', () => {
  const g = start();
  for (const id of ['life/wedge', 'life/peg', 'life/flag', 'life/stamp']) assert.ok(!g.runtime.prop(id)!.active, id);
  // Behind those of the mission: where two are in reach, its own come first.
  assert.deepEqual(g.mission.props!.slice(-lifeProps.length).map((p) => p.id), lifeProps.map((p) => p.id));
});
test('passed by at a distance, nobody looks up, and all of them go on', () => {
  // Two or three places on the way of the mission past each of them.
  const past: [Act, Vec3[]][] = [
    ['site', [[-752, -3.2, 303], [-752, -3.2, 293], [-770, -3.2, 300]]],
    ['forge', [[-634, -5, 214], [-631, -5, 210], [-645, 4.83, 197.6], [-641, 0.03, 212]]],
    ['store', [[-724, 8.5, 180], [-752, 9.5, 178]]],
    ['gun', [[-715, 14, 97], [-700, 12, 70], [-735, 15, 100]]],
    ['learned', [[-660, 8, 92], [-622, 3.5, 122]]],
  ];
  for (const [act, places] of past) {
    const g = start(act);
    alone(g);
    for (const at of places) hold(g, 2.5, at);
    assert.deepEqual(g.s.told.map((t) => t.id).filter((id) => /life\/\w+\/(met|over)$/.test(id)), [], act);
    for (const group of GROUPS) assert.ok(busy(g, group), group);
  }
});

// ---- The printer
test('the printer: watched he goes on, and only asks to be careful where one steps', () => {
  const g = start('forge');
  alone(g);
  const e = hold(g, 30, [PARTS[0] - 3.4, 4.83, PARTS[2]]);
  assert.ok(said(e, 'life/printer/met') && busy(g, 'life/printer') && !told(g, 'life/printer/over'));
});
test('the printer: the last screw lies by the door, and his box is worth it', () => {
  const g = start('forge');
  alone(g);
  use(g, [SCREW[0] - 0.8, 4.83, SCREW[2]], 1);
  const here = () => g.s.pickups.filter((x) => Math.hypot(x.position[0] - PARTS[0], x.position[2] - PARTS[2]) < 4).length, had = here();
  assert.ok(told(g, 'life/printer') && ['idle', 'cheer'].includes(men(g, 'life/printer')[0].anim));
  hold(g, 12, [PARTS[0] - 4.5, 4.83, PARTS[2] - 5]);
  assert.equal(here(), had + 1);
  assert.ok(busy(g, 'life/printer'));
});
test('the printer: whoever runs through it ends it, and nobody fights over it', () => {
  const g = start('forge');
  alone(g);
  for (let k = 0; k < 6; k++) { g.s.players[0].position = [PARTS[0] - 1 + 0.15 * k, 4.83, PARTS[2]]; g.s.players[0].velocity = [4.5, 0, 0]; g.input(0, { seq: g.s.time + 1, moveX: 1, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  assert.ok(told(g, 'life/printer/over'));
  hold(g, 25, AWAY.forge);
  assert.ok(men(g, 'life/printer').every((m) => !m.up), 'they are still here');
});

// ---- Three ways through "gun"
const LIGHT: Vec3 = [areas.fuse.center[0] + 0.6, 15.8, areas.fuse.center[2] - 1.2];
test('the wedge: out with it, and the gun goes round to the powder wagons by itself. No horn, no wave', () => {
  const g = start('gun');
  alone(g);
  use(g, [WEDGE[0] + 1, 15.6, WEDGE[2] + 0.8], 3.2);
  assert.ok(told(g, 'life/wedge'));
  const e = hold(g, 16, AWAY.gun, { until: () => told(g, 'life/wedge/rests') });
  assert.ok(said(e, 'life/wedge/rests') && aimed(ctx(g)) === 0, String(turned(ctx(g))));
  use(g, LIGHT, 1.2);
  const boom = hold(g, 4, AWAY.gun);
  assert.ok(fired(ctx(g)) && said(boom, 'gun/hits'));
  // The chain has not run before it was lit, so nobody has been sent.
  assert.ok((g.s.counters['gun/first'] ?? Infinity) >= g.s.counters['gun/lit'] && !Object.keys(g.s.counters).some((k) => /gun\/(first|second|third)/.test(k) && k !== 'gun/first'));
  hold(g, 5, AWAY.gun);
  assert.equal(g.s.objective?.id, 'learned');
});
test('the wedge: shot away it is twice as fast, and everybody by the gun is up', () => {
  const g = start('gun');
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'life/peg'));
  hold(g, 1, AWAY.gun);
  assert.ok(fight(g, 'gunners') > 0);
  hold(g, 6.5, AWAY.gun);
  assert.ok(told(g, 'life/wedge/rests'));
});
test('the wedge: whoever starts the hoist first has no use for it, and the hoist goes on where the wedge has left it', () => {
  const first = start('gun');
  alone(first);
  first.runtime.activate(first.mission.props!.findIndex((p) => p.id === 'hoist'));
  hold(first, 1, AWAY.gun);
  assert.ok(told(first, 'life/wedge/over') && !first.runtime.prop('life/wedge')!.active);
  const g = start('gun');
  alone(g);
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'life/wedge'));
  hold(g, 14.5, AWAY.gun);
  const was = turned(ctx(g));
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'hoist'));
  hold(g, 2, AWAY.gun);
  assert.ok(turned(ctx(g)) > was + 1.5);
});
test('the flag: they show how it goes, and one is always late', () => {
  const g = start('gun'), down: number[] = [];
  alone(g);
  const from = 6 + Math.ceil((g.s.time / 30 + 1) / 24) * 24;
  hold(g, from - g.s.time / 30 + 5, AWAY.gun, { each: (g) => { if (g.s.time / 30 > from - 0.5) men(g, 'life/flag').slice(1).forEach((m, k) => { if (m.anim === 'cower') down[k] ??= g.s.time / 30; }); } });
  assert.ok(down.length === 3 && Math.max(...down) - Math.min(...down) > 2, String(down));
  assert.ok(told(g, 'life/flag/up'));
});
test('the flag: up with it, and the whole lawn lies down long enough to turn the gun and light it', () => {
  const g = start('gun');
  hold(g, 1, AWAY.gun);
  use(g, [SPARE[0], 15, SPARE[2] + 1], 1);
  assert.ok(told(g, 'life/flag'));
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'hoist'));
  let up = 0;
  hold(g, 11, AWAY.gun, { each: (g, t) => { if (t > 2) up = Math.max(up, men(g, 'gunners').filter((m) => m.up && m.anim !== 'cower').length); } });
  assert.equal(up, 0);
  assert.ok(aimed(ctx(g)) === 0 && !told(g, 'gun/jam'));
  use(g, LIGHT, 1.2);
  hold(g, 5, AWAY.gun);
  assert.ok(told(g, 'gun/hits') && told(g, 'life/flag/down'));
  // Nobody lies there for ever.
  hold(g, 1, AWAY.gun);
  assert.ok(!Object.keys(g.s.counters).some((k) => /^life\/flag\/\d+$/.test(k)));
});
test('the flag: a shot, and they know that this is not a practice', () => {
  const g = start('gun');
  use(g, [SPARE[0], 15, SPARE[2] + 1], 1);
  hold(g, 2, AWAY.gun);
  assert.ok(men(g, 'gunners').every((m) => m.anim === 'cower'));
  shoot(g, AWAY.gun);
  hold(g, 0.5, AWAY.gun);
  assert.ok(told(g, 'life/flag/down') && men(g, 'gunners').some((m) => m.anim !== 'cower'));
});
test('the flag: whoever ducks when he is told to belongs to them, and whoever does not is noticed', () => {
  const here: Vec3 = [recruit(2)[0] + 3.4, 15, recruit(2)[2] + 2.4], good = start('gun'), bad = start('gun');
  alone(good); alone(bad);
  hold(good, 5, here, { buttons: Button.crouch });
  assert.ok(told(good, 'life/flag/good'));
  hold(good, 12, here);
  assert.equal(fight(good, 'life/flag'), 0);
  hold(bad, 14, here);
  assert.ok(told(bad, 'life/flag/over') && fight(bad, 'life/flag') === 4);
});
test('the flag and the wedge together: through "gun" with everybody there, no shot, nobody hurt, no wave', () => {
  const g = start('gun'), all: SimEvent[] = [];
  let hurt = 0;
  // `hold` heals before every tick, so what is missing after it was done in that tick.
  const step = (seconds: number, at: Vec3, how: How = {}) => all.push(...hold(g, seconds, at, { ...how, each: (g) => { hurt += 100 - g.s.players[0].health; } }));
  step(1, [SPARE[0], 15, SPARE[2] + 1], { buttons: Button.use });
  // One press is one deed (grasp() in src/sim/offers.ts): he lets go of the flag before he takes the wedge.
  step(0.1, [WEDGE[0] + 1, 15.6, WEDGE[2] + 0.8]);
  step(3, [WEDGE[0] + 1, 15.6, WEDGE[2] + 0.8], { buttons: Button.use });
  step(15, [WEDGE[0] + 3, 15.5, WEDGE[2] + 2], { until: () => told(g, 'life/wedge/rests') });
  assert.ok(told(g, 'life/wedge/rests') && !told(g, 'life/flag/down'));
  assert.equal(g.s.counters['gun/first'], undefined);
  step(1.2, LIGHT, { buttons: Button.use });
  assert.ok(g.s.counters['gun/lit'] !== undefined);
  assert.equal(hurt, 0);
  step(4, AWAY.gun);
  assert.ok(told(g, 'gun/hits') && !all.some((e) => e.type === 'shot'));
});
test('the stamps: they queue, the first is sent to the back, and so are you', () => {
  const g = start('gun');
  alone(g);
  const order = () => men(g, 'life/stamp').map((m) => far(m, queue(0)) < 0.6);
  hold(g, 30 - (g.s.time / 30) % 30 + 3, AWAY.gun);
  const first = order().indexOf(true);
  hold(g, 30, AWAY.gun);
  assert.equal(order().indexOf(true), (first + 1) % 3);
  const e = hold(g, 12, [TABLE[0] + 1, 16.4, TABLE[2] - 3]);
  assert.ok(said(e, 'life/stamp/met') && busy(g, 'life/stamp') && busy(g, 'life/stamp/clerk'));
});
test('the stamps: "work has ended", and the crew leaves the gun and queues for its copy', () => {
  const g = start('gun');
  alone(g, 'gunners');
  use(g, [TABLE[0] - 0.4, 16.6, TABLE[2] - 1.1], 2);
  assert.ok(told(g, 'life/stamp'));
  hold(g, 20, AWAY.gun);
  for (const m of men(g, 'gunners')) assert.ok(m.pose > 0 && far(m, areas.gun.center) > 9 && far(m, queue(5)) < 5, `${m.x} ${m.z}`);
  // Not for ever either.
  hold(g, 40, AWAY.gun);
  assert.ok(told(g, 'life/stamp/shut') && men(g, 'gunners').every((m) => m.pose === 0 || !m.up));
});
test('the stamps: a shot, and he dives under his table while the queue takes up its spears', () => {
  const g = start('gun');
  alone(g);
  hold(g, 1, [TABLE[0] + 9, 16, TABLE[2] - 7]);
  const left = watchExit(g, 'life/stamp/clerk');
  shoot(g, [TABLE[0] + 9, 16, TABLE[2] - 7]);
  assert.ok(told(g, 'life/stamp/over'));
  hold(g, 2, AWAY.gun);
  assert.equal(men(g, 'life/stamp/clerk')[0].anim, 'cower');
  assert.equal(fight(g, 'life/stamp'), 3);
  hold(g, 45, AWAY.gun);
  left();
});

// ---- On the way to the crane
test('the waiting room: a number is called, and it is nobody\'s. Whoever comes is shown the last chair', () => {
  const g = start();
  alone(g);
  const e = hold(g, 26, AWAY.site);
  assert.ok(said(e, 'life/wait/call') && !told(g, 'life/wait/met'));
  const near = hold(g, 8, [DESK[0] + 1.5, -3.2, DESK[2] + 1.5]);
  assert.ok(said(near, 'life/wait/met') && busy(g, 'life/wait'));
});
test('the waiting room: stamp all of them, and they go home and leave something', () => {
  const g = start();
  alone(g);
  use(g, [DESK[0] + 0.3, -3.2, DESK[2] + 1.2], 2);
  assert.ok(told(g, 'life/wait'));
  hold(g, 3, AWAY.site);
  assert.equal(picks(g, chair(0), 1.4) + picks(g, chair(2), 1), 2);
  hold(g, 25, AWAY.site);
  assert.ok(busy(g, 'life/wait') && !told(g, 'life/wait/over'));
});
test('the waiting room: a shot, and nobody is left in it', () => {
  const g = start();
  alone(g);
  const left = watchExit(g, 'life/wait');
  shoot(g, [DESK[0] + 9, -3.2, DESK[2] + 5]);
  assert.ok(told(g, 'life/wait/over'));
  hold(g, 30, AWAY.forge);
  left();
});
test('the hats: with one of them on, nobody on the site looks twice, until it gets loud', () => {
  const calm = (g: Game) => g.s.acts.squads.filter((q) => !q.awake && ['yardmen', 'gatemen', 'hoisters'].includes(g.s.army.groups[g.s.army.group[q.first]]));
  const g = start();
  assert.ok(calm(g).length > 0 && calm(g).every((q) => !q.calm));
  use(g, [HATS[0], -2.8, HATS[2] + 1.2], 1);
  assert.ok(told(g, 'life/hats') && calm(g).length > 0 && calm(g).every((q) => q.calm));
  shoot(g, AWAY.site);
  hold(g, 0.3, AWAY.site);
  assert.ok(told(g, 'life/hats/off') && calm(g).every((q) => !q.calm));
});
test('the hats: a shot beside them, and there is no telling whose is whose', () => {
  const g = start();
  alone(g);
  shoot(g, [HATS[0] + 1.5, -2.9, HATS[2] + 4]);
  hold(g, 0.2, AWAY.site);
  assert.ok(told(g, 'life/hats/over') && !g.runtime.prop('life/hats')!.active);
});

// ---- In Ingram
test('the planes: one flies, one is picked up and filed, and one is offered to you', () => {
  const g = start('forge'), did = new Set<string>();
  alone(g);
  const e = hold(g, 50, AWAY.forge, { each: (g) => { const [m] = men(g, 'life/planes/clerk'); if (far(m, LANDS) < 1.2) did.add(m.anim); } });
  assert.ok(did.has('kneel'), [...did].join());
  assert.ok(!told(g, 'life/planes/met') || e.length);
  hold(g, 24, [FOLDER[0] + 0.2, 4.83, FOLDER[2] - 1.6]);
  assert.ok(told(g, 'life/planes/met') && told(g, 'life/planes/fly') && busy(g, 'life/planes'));
});
test('the planes: yours goes the whole length of the lobby, and heads turn', () => {
  const g = start('forge');
  use(g, [FORMS[0] - 0.4, 4.83, FORMS[2] + 0.4], 1.2);
  assert.ok(told(g, 'life/planes'));
  hold(g, 5, AWAY.forge);
  assert.equal(g.s.counters['life/planes/seen'] !== undefined, true);
  hold(g, 10, AWAY.forge);
  assert.ok(busy(g, 'life/planes') && busy(g, 'life/planes/clerk'));
});
test('the planes: a shot, and he is gone, and so is the clerk', () => {
  const g = start('forge');
  alone(g);
  const left = watchExit(g, 'life/planes', 'life/planes/clerk');
  shoot(g, [FOLDER[0] - 0.2, 4.83, FOLDER[2] - 3]);
  assert.ok(told(g, 'life/planes/over'));
  hold(g, 40, AWAY.forge);
  left();
});
const DOOR: Vec3 = [-646.4, 0.03, 211.8];
test('office hours: they take turns, and get up when somebody comes in', () => {
  const g = start('forge');
  alone(g);
  const e = hold(g, 45, [DOOR[0] - 2.2, 0.03, DOOR[2]]);
  assert.ok(said(e, 'life/hours/met') && busy(g, 'life/hours') && picks(g, BOWS) === 1);
});
test('office hours: it is five, they go home without their crossbow, and the professor says thank you', () => {
  const g = start('forge');
  alone(g);
  use(g, [CLOCK[0] - 0.1, 0.03, CLOCK[2] + 0.5], 1);
  assert.ok(told(g, 'life/hours'));
  hold(g, 25, AWAY.forge);
  assert.ok(men(g, 'life/hours').every((m) => !m.up) && picks(g, PROF, 1.6) >= 1);
});
test('office hours: a shot, and they fetch what they have left outside. If somebody else has it, they run', () => {
  const g = start('forge'), empty = start('forge');
  for (const x of [g, empty]) { alone(x); hold(x, 0.5, DOOR); }
  empty.s.pickups.splice(0, empty.s.pickups.length);
  for (const x of [g, empty]) { shoot(x, [DOOR[0] + 1.5, 0.03, DOOR[2]]); assert.ok(told(x, 'life/hours/over')); hold(x, 4, AWAY.forge); }
  assert.ok(fight(g, 'life/hours') === 2 && picks(g, BOWS) === 0);
  assert.equal(fight(empty, 'life/hours'), 0);
  hold(empty, 20, AWAY.forge);
  assert.ok(men(empty, 'life/hours').every((m) => !m.up));
});

// ---- By the laboratory, and behind Comanche
test('the fish: a bucket every half minute, and a warning about the window', () => {
  const g = start('store');
  alone(g);
  hold(g, 56, [-700, 7, 178]);
  assert.ok(g.s.told.filter((t) => t.id.startsWith('life/fish/down/')).length >= 2);
  hold(g, 6, [bucket(3)[0], 9.6, bucket(3)[2] + 4]);
  assert.ok(told(g, 'life/fish/met') && busy(g, 'life/fish'));
});
test('the fish: lend a hand, and the men from inside come out and leave the hall to you', () => {
  const g = start('store');
  alone(g, 'tanks');
  const inside = men(g, 'tanks').length;
  use(g, [bucket(4)[0], 9.6, bucket(4)[2] + 1.2], 1.6);
  assert.ok(told(g, 'life/fish') && inside > 0);
  hold(g, 40, [-700, 7, 178]);
  for (const m of men(g, 'tanks')) assert.ok(m.pose > 0 && far(m, bucket(4)) < 6, `${m.x} ${m.y} ${m.z}`);
  hold(g, 35, [-700, 7, 178]);
  assert.ok(told(g, 'life/fish/done'));
});
test('the fish: a shot beside them, and he takes one of them and runs', () => {
  const g = start('store');
  alone(g);
  const left = watchExit(g, 'life/fish');
  shoot(g, [bucket(3)[0] + 4, 9.6, bucket(3)[2] + 5]);
  assert.ok(told(g, 'life/fish/over'));
  hold(g, 25, [-690, 1, 206]);
  left();
});
test('the lesson: three shots a turn, none on the paper, and always one on his back', () => {
  const g = start('learned'), did = new Set<string>();
  alone(g);
  const e = hold(g, 28, AWAY.learned, { each: (g) => men(g, 'life/aim').forEach((m, k) => did.add(k + m.anim)) });
  assert.ok(e.filter((x) => x.type === 'mission' && x.phase === 'life/aim/shot').length >= 3);
  for (const k of [0, 1, 2]) assert.ok(did.has(k + 'knockdown'), String(k));
  assert.ok(busy(g, 'life/aim'));
});
test('the lesson: seen from close by they put their hands up and go', () => {
  const g = start('learned');
  alone(g);
  hold(g, 1, [shooter(1)[0] + 4, 5.5, shooter(1)[2]]);
  assert.ok(told(g, 'life/aim/over') && fight(g, 'life/aim') === 0);
  hold(g, 30, [-600, 2.5, 146]);
  assert.ok(men(g, 'life/aim').every((m) => !m.up));
});
test('the lesson: a shot, and they fight. Without cartridges they do not', () => {
  const g = start('learned'), empty = start('learned'), here: Vec3 = [shooter(1)[0] + 13, 4.5, shooter(1)[2] + 4];
  alone(g); alone(empty);
  // He has shot himself dry, and takes the box. It is in his hand, and what he then shoots with comes out of it. Until 31 December it lay on the ground.
  const p = empty.s.players[0], lie = picks(empty, CARTRIDGES);
  p.ammo = 0; p.reserve = 0; empty.s.kit[0].spare.fill(0);
  press(empty, 'life/aim');
  const got = hold(empty, 0.2, AWAY.learned).filter((e) => e.type === 'supply');
  assert.ok(got.length === 1 && got[0].type === 'supply' && got[0].reward === 'ammo' && got[0].amount > 0 && got[0].player === p.id, JSON.stringify(got));
  assert.equal(p.ammo + p.reserve, got[0].amount);
  hold(empty, 6, AWAY.learned, { buttons: Button.reload, until: () => p.ammo > 0 && !p.reloading });
  assert.ok(p.ammo > 0, 'he can load with it');
  for (const x of [g, empty]) { shoot(x, here); assert.ok(told(x, 'life/aim/over')); hold(x, 2, AWAY.learned); }
  assert.equal(fight(g, 'life/aim'), 3);
  assert.equal(fight(empty, 'life/aim'), 0);
  assert.equal(picks(empty, CARTRIDGES), lie, 'and no box lies there');
});

test('saved in the middle and taken up again, all ten go on the same to the last step', () => {
  for (const [act, at, ids] of ACTS) {
    const g = start(act);
    hold(g, 5, AWAY[act]);
    for (const id of ids) press(g, 'life/' + id);
    hold(g, 3, at);
    const save = structuredClone(g.save()), own = () => ({ turned: turned(ctx(g)), guns: g.s.pickups.filter((p) => p.reward !== 'heal' && p.reward !== 'ammo').map((p) => JSON.stringify(p)), told: g.s.told.filter((t) => t.id.startsWith('life/')).map((t) => JSON.stringify(t)), counters: Object.entries(g.s.counters).filter(([k]) => k.startsWith('life/')).map((e) => JSON.stringify(e)) }), look = () => JSON.stringify([own(), g.s.pickups]) + JSON.stringify(GROUPS.map((n) => men(g, n)));
    hold(g, 14, AWAY[act]);
    const went = own();
    g.restore(save);
    hold(g, 14, AWAY[act]);
    // Restoring gives what is remembered in another order at most, never something else.
    for (const k of ['turned', 'guns', 'told', 'counters'] as const) assert.deepEqual(own()[k], went[k], `${act} ${k}`);
    // The ways the crowd has worked out are not in a save, so somebody may walk round the other side of a table, and a box he carries lies elsewhere. But each time it is taken up he does the same.
    const once = look();
    g.restore(save);
    hold(g, 14, AWAY[act]);
    assert.equal(look(), once, act);
  }
});

// ---- The picture
const draw = (g: Game, t: Timeline) => {
  const f = t.read(M, structuredClone(g.tick().snapshot), g.events);
  officeHours(f);
  const mine = f.notes.filter((n) => n.key.startsWith('life/'));
  for (const n of mine) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key);
  assert.equal(new Set(mine.map((n) => n.key)).size, mine.length, 'one key twice');
  return mine;
};
/** What somebody sees who has been here all along, and somebody who has come this moment. */
const same = (g: Game, all: Timeline) => {
  const shot = structuredClone(g.tick().snapshot), pick = (t: Timeline, events: SimEvent[]) => { const f = t.read(M, shot, events); officeHours(f); return f.notes.filter((n) => n.key.startsWith('life/')); };
  const old = pick(all, g.events), late = pick(new Timeline(), []);
  assert.ok(old.length > 0);
  assert.deepEqual(late, old);
};
test('late joiners see the same, before, in the middle and after', () => {
  for (const [act, at, ids] of ACTS) {
    const g = start(act), t = new Timeline();
    alone(g);
    const watch = (seconds: number) => { for (let i = 0; i < seconds; i++) { hold(g, 0.9, at); draw(g, t); } };
    watch(8); same(g, t);
    for (const id of ids) g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'life/' + id));
    watch(2); same(g, t);
    watch(9); same(g, t);
    for (const id of ids) g.runtime.act({ signal: `life/${id}/over` });
    watch(3); same(g, t);
  }
});
test('nothing of it floats, and nothing is in the ground', () => {
  for (const [act, at, feet] of [['forge', [-642, 4.83, 201], ['printer/cup', 'printer/box', 'printer/next0', 'printer/next1', 'printer/lamp']], ['forge', [-630, -5, 211], ['planes/table', 'planes/old0-1', 'planes/old1-1', 'planes/old2-1']], ['forge', [-649.6, 0.03, 212.2], ['hours/desk', 'hours/chair', 'hours/line']], ['site', [-757, -3, 291], ['wait/desk', 'wait/chair0', 'wait/chair4', 'hats/post-1', 'hats/post1', 'hats/candle', 'hats/under']], ['store', [-738, 9.7, 174], ['fish/bucket0', 'fish/bucket2', 'fish/tray']], ['learned', [-622, 4, 118], ['aim/mark', 'aim/box', 'aim/rifle']], ['gun', [-728, 15, 96], ['wedge/table', 'wedge/seat', 'wedge/chalk0', 'wedge/chalk9', 'wedge/chalk18', 'wedge/peg', 'flag/crate', 'flag/ruleFoot', 'stamp/table', 'stamp/line', 'stamp/boardFoot']]] as [Act, Vec3, string[]][]) {
    const g = start(act);
    hold(g, 1, at);
    const notes = draw(g, new Timeline());
    for (const key of feet) {
      const n = notes.find((n) => n.key === 'life/' + key);
      assert.ok(n, key);
      const [x, y, z] = n!.position, below = (without: number) => y - g.world.groundHeight(x, z, y + 0.7, false, 0.4, without), on = below(-1);
      // A box that stands there has a body since 31 December, and its own lid is not what it stands on: then what is under the things of the stage counts.
      const d = Math.abs(on) < 0.09 ? on : below(SET_ID);
      assert.ok(Math.abs(d) < 0.09, `${key} is ${d.toFixed(2)} off the ground`);
    }
  }
});
test('whoever has shot the window from the street sees a light that leads him in, and none that leads him out again', () => {
  const g = start('gun'), t = new Timeline(), way = TRAILS.gun;
  const lit = (at: Vec3) => { hold(g, 0.1, at); const f = t.read(M, structuredClone(g.tick().snapshot), g.events); officeHours(f); return f.notes.filter((n) => n.key.startsWith('wayLightgun') && (n.cd ?? 0) > 100); };
  const sees = (at: Vec3, to: readonly number[]) => !g.world.covered(at[0], at[1] + 1.5, at[2], to[0], to[1] + 0.2, to[2]);
  // Under the window, down the street, up the street, at the corner.
  for (const at of [[-711, 9.1, 158], [-701, 8.8, 155.5], [-694, 8.1, 158], [-715, 9.1, 161], [-718.4, 9.2, 164.6], [-722, 8.8, 172]] as Vec3[]) assert.ok(lit(at).some((n) => sees(at, n.position)), `nothing to follow at ${at}`);
  // From one to the next, as far as the hall. The rest of the way is lit as before.
  for (let i = 0; i < 3; i++) assert.ok(sees([way[i][0] + (i ? 0 : 0.6), way[i][1], way[i][2] + (i ? 0 : 0.6)], [way[i + 1][0], way[i + 1][1] + 1.9, way[i + 1][2]]), `from ${i} one does not see the next`);
  const inside = lit([-720, 10.2, 150]).map((n) => n.key);
  assert.ok(!inside.includes('wayLightgun0') && !inside.includes('wayLightgun1') && inside.includes('wayLightgun3'), inside.join());
});
