import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { slots } from '../../content/missions/10-epiphany/trial.ts';
import { areas } from '../../content/missions/14-office-hours/places.ts';
import { aimed, fired, turned } from '../../content/missions/14-office-hours/works.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { officeHours } from '../../src/client/stage/missions/14.ts';
import { FLAGMAN, lifeProps, PARTS, queue, recruit, SCREW, SPARE, TABLE, WEDGE } from '../../content/missions/14-office-hours/life.ts';

// Ten small situations, docs/LIFE.md. Each one runs without anybody, and each way of meeting it comes to an end.
const level = await levelFor('14-office-hours');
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
const busy = (g: Game, group: string) => men(g, group).every((m) => m.up && m.pose > 0);
const fight = (g: Game, group: string) => men(g, group).filter((m) => m.up && m.pose === 0).length;
const use = (g: Game, at: Vec3, seconds = 3) => hold(g, seconds, at, { buttons: Button.use });
const shoot = (g: Game, at: Vec3) => { for (let k = 0; k < 6; k++) { const e = hold(g, 0.5, at, { buttons: k % 2 ? 0 : Button.fire, yaw: Math.PI }); if (e.some((x) => x.type === 'shot')) return e; } throw new Error('no shot fell'); };
/** Everybody who is not of these ten goes home, so that only one thing is looked at. */
const alone = (g: Game, ...but: string[]) => { const a = g.s.army; for (let i = 0; i < a.view.count; i++) { const name = a.groups[a.group[i]]; if (a.hp[i] > 0 && !name.startsWith('life/') && !but.includes(name)) g.runtime.retire(a.view.id[i]); } };
const GROUPS = ['life/printer', 'life/flag', 'life/stamp', 'life/stamp/clerk'];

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
test('passed by at a distance, nobody looks up', () => {
  const g = start('gun');
  alone(g);
  for (const at of [[-715, 14, 97], [-700, 12, 70], [-735, 15, 100]] as Vec3[]) hold(g, 3, at);
  assert.ok(!g.s.told.some((t) => /life\/\w+\/(met|over)$/.test(t.id)), g.s.told.map((t) => t.id).join());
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
  const had = g.s.pickups.length;
  assert.ok(told(g, 'life/printer') && ['idle', 'cheer'].includes(men(g, 'life/printer')[0].anim));
  hold(g, 12, [PARTS[0] - 4.5, 4.83, PARTS[2] - 5]);
  assert.equal(g.s.pickups.length, had + 1);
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
  assert.ok(g.s.counters['gun/first'] >= g.s.counters['gun/lit'] && !Object.keys(g.s.counters).some((k) => /gun\/(first|second|third)/.test(k) && k !== 'gun/first'));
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
  shoot(g, [TABLE[0] + 9, 16, TABLE[2] - 7]);
  assert.ok(told(g, 'life/stamp/over'));
  hold(g, 2, AWAY.gun);
  assert.equal(men(g, 'life/stamp/clerk')[0].anim, 'cower');
  assert.equal(fight(g, 'life/stamp'), 3);
  hold(g, 45, AWAY.gun);
  assert.ok(!men(g, 'life/stamp/clerk')[0].up);
});

test('saved in the middle and taken up again, it goes on the same to the last step', () => {
  const g = start('gun');
  hold(g, 9, AWAY.gun);
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'life/wedge'));
  hold(g, 4, AWAY.gun);
  const save = structuredClone(g.save()), look = () => JSON.stringify([GROUPS.map((n) => men(g, n)), turned(ctx(g)), g.s.told.filter((t) => t.id.startsWith('life/')).map((t) => t.id)]);
  hold(g, 25, AWAY.gun);
  const once = look();
  g.restore(save);
  hold(g, 25, AWAY.gun);
  assert.equal(look(), once);
});

// ---- The picture
const draw = (g: Game, t: Timeline) => {
  const f = t.read(level().mission, structuredClone(g.tick().snapshot), g.events);
  officeHours(f);
  const mine = f.notes.filter((n) => n.key.startsWith('life/'));
  for (const n of mine) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key);
  assert.equal(new Set(mine.map((n) => n.key)).size, mine.length, 'one key twice');
  return mine;
};
/** What somebody sees who has been here all along, and somebody who has come this moment. */
const same = (g: Game, all: Timeline) => {
  const shot = structuredClone(g.tick().snapshot), pick = (t: Timeline, events: SimEvent[]) => { const f = t.read(level().mission, shot, events); officeHours(f); return f.notes.filter((n) => n.key.startsWith('life/')); };
  const old = pick(all, g.events), late = pick(new Timeline(), []);
  assert.ok(old.length > 0);
  assert.deepEqual(late, old);
};
test('late joiners see the same, before, in the middle and after', () => {
  for (const [act, at, ids] of [['forge', [-642, 4.83, 201], ['printer']], ['gun', [-728, 15, 96], ['wedge', 'flag', 'stamp']]] as [Act, Vec3, string[]][]) {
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
  for (const [act, at, feet] of [['forge', [-642, 4.83, 201], ['printer/cup', 'printer/box', 'printer/next0', 'printer/next1', 'printer/lamp']], ['gun', [-728, 15, 96], ['wedge/table', 'wedge/seat', 'wedge/chalk0', 'wedge/chalk9', 'wedge/chalk18', 'wedge/peg', 'flag/crate', 'flag/ruleFoot', 'stamp/table', 'stamp/line', 'stamp/boardFoot']]] as [Act, Vec3, string[]][]) {
    const g = start(act);
    hold(g, 1, at);
    const notes = draw(g, new Timeline());
    for (const key of feet) {
      const n = notes.find((n) => n.key === 'life/' + key);
      assert.ok(n, key);
      const [x, y, z] = n!.position, d = y - g.world.groundHeight(x, z, y + 0.7);
      assert.ok(Math.abs(d) < 0.09, `${key} is ${d.toFixed(2)} off the ground`);
    }
  }
});
