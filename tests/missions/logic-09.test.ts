import test from 'node:test';
import assert from 'node:assert/strict';
import { areas, spot, LIFTDOORS, WINDOWS } from '../../content/missions/09-top-down/places.ts';
import { COT, ROPES } from '../../content/missions/09-top-down/below.ts';
import { tower, built, type Tower } from './tower.ts';

// Points of docs/evidence/codex/logic-m09-10.md: a crew that does things in an order nobody had thought of.

const early = ['throw/0', 'lean/skip', 'guard/found', 'fell/0', 'fell/1', 'fell/2', 'fell/3'], after = [...early, 'cloth/done', 'stairs/gone', 'lift/go', 'lift/down', 'guard/follows'];
/** Into an act, with what lies before it behind them. */
function into(t: Tower, act: string, done: string[]) {
  t.step();
  for (const id of done) t.g.s.counters[id] ??= t.g.s.time;
  t.g.runtime.act({ goto: act });
  t.step();
}
const prop = (t: Tower, id: string) => t.g.s.props.find((q) => q.id === id)!, use = (t: Tower, id: string) => t.g.runtime.activate(t.g.mission.props!.findIndex((q) => q.id === id));
const fells = (t: Tower, i: number) => { const p = t.g.s.players[i]; p.health = 0; p.stance = 'downed'; };
const none = (t: Tower) => void t.g.s.army.hp.fill(0);

test('the lift goes with somebody in it, and not with nobody: whoever has released the brake and steps off again can still get in', built, async () => {
  const t = await tower(4, 2), { g } = t, n = g.s.counters, loom = (i: number) => spot(5, -6 - i, 4, 0.06);
  into(t, 'lift', [...early, 'cloth/done', 'stairs/gone']);
  g.runtime.act({ collapse: LIFTDOORS[5] });
  const hold = (at: number | null, seconds: number) => { for (let k = 0; k < seconds * 30; k++) { none(t); g.s.players.forEach((p, i) => t.put(p, i === at ? spot(5, -3, -2.6, 0.06) : loom(i))); t.step(); } };
  hold(null, 0.5);
  for (const id of ['load0', 'load1']) { assert.ok(!prop(t, 'brake').active); if (prop(t, id).active) use(t, id); hold(null, 0.2); }
  // Somebody who lies on it cannot release anything, and it is nobody's ride.
  fells(t, 3);
  for (let k = 0; k < 30; k++) { none(t); g.s.players.forEach((p, i) => t.put(p, i === 3 ? spot(5, -3, -2.6, 0.06) : loom(i))); fells(t, 3); t.step(undefined, false); }
  assert.ok(!prop(t, 'brake').active, 'the brake for somebody who lies there');
  g.s.players[3].health = 100; g.s.players[3].stance = 'stand';
  hold(3, 0.5);
  assert.ok(prop(t, 'brake').active, 'nobody can release it');
  use(t, 'brake');
  hold(3, 1);
  hold(null, 14);
  assert.equal(n['lift/go'], undefined, 'it went down empty');
  assert.equal(t.act(), 'lift');
  hold(3, 12);
  assert.ok(n['lift/go'] !== undefined, 'it never goes');
});

test('a rope that somebody outside has pulled away is not there to be cut, and the next one keeps its time', built, async () => {
  const t = await tower(4, 2), { g } = t, n = g.s.counters;
  into(t, 'saws', [...after, 'ward/asked', 'ward/lit', 'ward/moved']);
  const stand = (seconds: number, until = () => false) => { for (let k = 0; k < seconds * 30 && !until(); k++) { g.s.players.forEach((p, i) => t.put(p, spot(2, -2 + i, 1, 0.06))); t.step(); } };
  stand(1);
  n['two/alarm'] ??= g.s.time;
  const gone = () => ROPES.map((_, k) => k).filter((k) => n['rope/gone/' + k] !== undefined);
  stand(20, () => gone().length > 0);
  const [first] = gone(), at = g.s.time;
  assert.ok(first !== undefined, 'nobody pulls');
  stand(0.2);
  assert.ok(!prop(t, 'rope' + first).active, 'a rope that is gone can be cut');
  stand(4);
  assert.ok(!use(t, 'rope' + first));
  stand(12, () => gone().length > 1);
  assert.ok(g.s.time - at > 13 * 30, `the next one after ${((g.s.time - at) / 30).toFixed(1)} s`);
});

test('one of them stops the saws while the others are with the surgeon: the hospital goes on', built, async () => {
  const t = await tower(4, 2), { g } = t, n = g.s.counters;
  into(t, 'ward', after);
  const stand = (seconds: number) => { for (let k = 0; k < seconds * 30; k++) { g.s.players.forEach((p, i) => t.put(p, i === 3 ? spot(2, 2, -3, 0.06) : spot(3, 2 + i * 0.7, 5, 0.06))); t.step(); } };
  stand(4);
  assert.ok(n['ward/asked'] !== undefined, 'he has not asked');
  // 43 seconds ago: two more, and the saws count as over.
  n['two/slack'] = g.s.time - 43 * 30;
  stand(5);
  assert.equal(t.act(), 'ward', 'the lamp is still dark');
  assert.ok(!t.heard.includes('ward/empty'));
});

test('one surgeon, however many they are, and when he is dead he asks for nothing', built, async () => {
  const t = await tower(4, 2), { g } = t, a = g.s.army;
  into(t, 'ward', after);
  const stand = (seconds: number, near: boolean) => { for (let k = 0; k < seconds * 30; k++) { g.s.players.forEach((p, i) => t.put(p, near ? spot(3, 2 + i * 0.7, 5, 0.06) : spot(3, -3, 0.6 + i * 0.5, 0.06))); t.step(); } };
  const { unit } = await import('../../src/sim/state.ts'), doctors = () => Array.from({ length: a.view.count }, (_, i) => i).filter((i) => a.view.unit[i] === unit.surgeon && a.hp[i] > 0);
  for (let k = 0; k < 75 && !doctors().length; k++) t.step();
  assert.equal(doctors().length, 1);
  t.step();
  const asked = g.s.counters['ward/asked'];
  for (const i of doctors()) a.hp[i] = 0;
  stand(8, true);
  if (asked === undefined) assert.equal(g.s.counters['ward/asked'], undefined, 'a dead man asks for light');
  assert.ok(!prop(t, 'lamp').active);
  assert.notEqual(t.act(), 'ward', 'and nobody waits there for him');
});

test('once he has asked for the lamp the mark is at the lamp, where it can be reached', built, async () => {
  const t = await tower(1, 1), { g } = t;
  into(t, 'ward', [...after, 'ward/asked']);
  for (let k = 0; k < 20; k++) { t.put(g.s.players[0], spot(3, 0, 3)); t.step(); }
  const lamp = prop(t, 'lamp'), mark = g.s.objective!.target!;
  assert.ok(lamp.active, 'it can be lit');
  assert.ok(Math.hypot(mark[0] - lamp.position[0], mark[2] - lamp.position[2]) < 0.5, 'the mark: ' + mark);
});

test('whoever lies before the open door has not found the guard', built, async () => {
  const t = await tower(4, 2), { g } = t, n = g.s.counters;
  into(t, 'door', ['throw/0']);
  n['door/heard'] = g.s.time - 19 * 30;
  const lies = (seconds: number, up: boolean) => { for (let k = 0; k < seconds * 30; k++) { none(t); g.s.players.forEach((p, i) => t.put(p, i === 3 ? spot(9, -5.4, -9.9, 0.06) : spot(11, 4 + i * 0.6, 3, 0.06))); if (!up) fells(t, 3); t.step(undefined, false); } };
  lies(4, false);
  assert.ok(n['door/open'] !== undefined, 'it is open');
  assert.equal(n['guard/found'], undefined);
  g.s.players[3].health = 100; g.s.players[3].stance = 'stand';
  lies(0.5, true);
  assert.ok(n['guard/found'] !== undefined);
});

test('a cloth is tied at one window, and a new friend does not have the old one’s', built, async () => {
  const t = await tower(2, 2), { g } = t, n = g.s.counters, [p] = g.s.players;
  into(t, 'cloth', early);
  const open = WINDOWS.map((w, i) => ({ ...w, i })).filter((w) => w.level === 5), stand = (w: { level: number; x: number; y: number }, ticks: number) => { for (let k = 0; k < ticks; k++) { none(t); t.put(p, spot(w.level, w.x * 0.9, w.y * 0.9, 0.06)); t.put(g.s.players[1], spot(5, 0, 2, 0.06)); t.step(); } };
  n['cloth/' + p.id] = g.s.time;
  const seen = open.filter((w) => { stand(w, 2); return prop(t, 'hang').active; });
  assert.ok(seen.length > 1, 'one window only');
  stand(seen[0], 2);
  n['work/hang'] = 20;
  stand(seen[0], 1);
  assert.ok(n['work/hang'] > 0, 'at the same window it stays');
  stand(seen[1], 1);
  assert.ok(!(n['work/hang'] > 5), 'tied at the other window already');
  const friend = g.s.players[1].id;
  n['cloth/' + friend] = g.s.time;
  g.leave(friend);
  t.step();
  assert.equal(n['cloth/' + friend], undefined);
  assert.ok(t.heard.includes('cloth/off/' + friend));
});

test('the last man is on somebody’s back: a friend out on the steps does not end it', built, async () => {
  const t = await tower(2, 2), { g } = t;
  into(t, 'last', [...after, 'ward/asked', 'ward/lit', 'ward/moved', 'two/seen', 'two/slack', 'two/stands']);
  const man = () => g.runtime.person('last');
  const hold = (seconds: number, until = () => false) => { for (let k = 0; k < seconds * 30 && !until(); k++) { t.put(g.s.players[0], spot(3, COT[0] + 1, COT[1] + 0.8, 0.06)); t.put(g.s.players[1], [124.61, -34.1, 88.85]); t.step(); } };
  hold(3, () => !!man());
  assert.ok(man(), 'nobody lies there');
  g.runtime.act({ person: 'last', mode: 'carry', player: g.s.players[0].id });
  g.s.players[0].carrying = 'last' as never;
  hold(6);
  assert.equal(man()!.mode, 'carry');
  assert.equal(t.act(), 'last');
});

test('nobody gets into a wreck, and nobody is asked to drive it', built, async () => {
  const t = await tower(2, 2), { g } = t, n = g.s.counters, said: string[] = [];
  into(t, 'drive', [...after, 'ward/asked', 'ward/lit', 'ward/moved', 'ward/pact', 'two/seen', 'two/slack', 'last/up', 'last/home']);
  const van = g.runtime.vehicle('van')!;
  van.health = 0;
  // All three stand where they would get in, two steps from its doors: whoever is far away would stay away for that alone.
  const close = (id: string, x: number, z: number) => { const p = g.runtime.person(id)!; p.mode = 'wait'; p.position = [van.position[0] + x, van.position[1], van.position[2] + z]; };
  g.runtime.act({ person: 'last', kind: 'wounded', at: [...van.position] });
  close('last', 2, 3.5); close('sister', 2.6, 0); close('guard', -2.6, 0);
  for (let k = 0; k < 30 * 9; k++) { none(t); g.s.players.forEach((p, i) => t.put(p, [areas.litter.center[0] + 2 + i, areas.litter.center[1] + 0.1, areas.litter.center[2] + 2])); for (const e of t.step()) if (e.type === 'line') said.push(e.id); }
  assert.deepEqual(['last', 'sister', 'guard'].filter((id) => n['van/in/' + id] !== undefined), []);
  assert.ok(!said.some((l) => l.includes('Somebody drive')));
  assert.equal(t.act(), 'out', 'they walk');
});

test('a game that begins with the way out begins where the truce breaks, in the hospital', built, async () => {
  const { Session } = await import('../../src/lab/session.ts'), { levelFor } = await import('../../tools/lab/level.ts');
  const s = new Session({ mission: '09-top-down', seed: 1, act: 'out', players: (['raghav', 'aadin', 'dhruv', 'mohit'] as const).map((character, id) => ({ id, character, name: '' })) }, (await levelFor('09-top-down'))()), g = s.game.s;
  s.step(g.players.map(() => ({ seq: 1, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 })));
  const from = spot(3, COT[0] + 3, COT[1] + 1), to = g.objective!.target!;
  for (const p of g.players) assert.ok(Math.abs(p.position[1] - from[1]) < 0.3 && Math.hypot(p.position[0] - from[0], p.position[2] - from[2]) < 6, 'stands at ' + p.position);
  assert.ok(Math.abs(to[1] - from[1]) < 1, 'the way leads over this floor first: ' + to);
});

test('9, roof: what the radio answers is heard, also right after a shout, and then the ladder is named', async () => {
  const { Turns, takes } = await import('../../src/client/core/turns.ts'), { lines } = await import('../../content/missions/09-top-down/lines.ts');
  for (const answer of [lines.crackle, lines.hello, lines.call]) {
    const turns = new Turns(), heard: string[] = [], said = (l: { speaker: string; line: string; must?: boolean }) => ({ type: 'line', id: l.line, speaker: l.speaker, ...(l.must && { must: true }) }) as never;
    for (let t = 0; t < 15; t += 1 / 30) {
      const at = (s: number) => Math.abs(t - s) < 1 / 60, now = [...(at(0) ? [said({ speaker: 'mohit', line: 'They’ve got hooks!' })] : []), ...(at(0.5) ? [said(answer)] : []), ...(at(0.6) ? [said({ speaker: 'aadin', line: 'Listen. Which door?' })] : []), ...(at(0.6 + takes(answer.line)) ? [said(lines.mast)] : [])];
      for (const e of turns.pass(now, t, '09-top-down', new Set(['roof']))) if (e.type === 'line') heard.push(e.id);
    }
    assert.ok(heard.includes(answer.line) && heard.indexOf(answer.line) < heard.indexOf(lines.mast.line), heard.join(' / '));
  }
});
