import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import mission from '../../content/missions/12-quiet-floor/index.ts';
import { led } from '../../src/lab/adapter.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { SimEvent, Snapshot } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { person } from '../../tools/lab/person.ts';

// Whoever has come out of the fire has a place of his own. When one of them dies, nobody moves up into it: they jumped up to 10 m, in sight.
const M = mission as unknown as Mission, built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const { levelFor } = await import('../../tools/lab/level.ts');
const { Session } = await import('../../src/lab/session.ts');
const level = built.skip ? null : await levelFor(M.id);
type Game = InstanceType<typeof Session>['game'];
function* play(act: string, seconds: number): Generator<{ g: Game; t: number }> {
  const players = [{ id: 0, character: 'raghav' as const, name: '' }], session = new Session({ mission: M.id, seed: 1, players, act }, level!()), g = session.game, who = person(g, 1, 0);
  let s = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups } as unknown as Snapshot, events: SimEvent[];
  for (let t = 0; t < seconds * 30; t++) {
    ({ snapshot: s, events } = session.step([who.play(led(g, s))], who.look));
    for (const e of events) if (e.type === 'brought') who.brought(e.yaw);
    g.s.players[0].health = 100;
    yield { g, t };
  }
}
/** The living of these groups, by id. */
function where(g: Game, groups: string[]) {
  const a = g.s.army, v = a.view, out = new Map<number, { i: number; x: number; z: number }>();
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && groups.includes(a.groups[a.group[i]])) out.set(v.id[i], { i, x: v.x[i], z: v.z[i] });
  return out;
}
const CHAIN = ['novice/0', 'life/sleeper/0', 'copyists', 'novice/1'], CHEST = ['life/chest/0', 'life/chest/1'];
/** The furthest anybody of the second has come since the first. */
const moved = (a: ReturnType<typeof where>, b: ReturnType<typeof where>) => Math.max(0, ...[...b].map(([id, q]) => { const p = a.get(id); return p ? Math.hypot(p.x - q.x, p.z - q.z) : 0; }));

for (const [name, groups] of [['in the grass', CHAIN], ['at the chest', CHEST]] as const) test(`after the fire, ${name}: one dies, the others stay where they are`, built, () => {
  let before: ReturnType<typeof where> | undefined, count = 0, far = 0;
  for (const { g, t } of play('door', 6)) {
    if (t === 90) { before = where(g, [...groups]); count = before.size; g.s.army.hp[[...before.values()][0].i] = 0; }
    if (t > 90) { const now = where(g, [...groups]); assert.equal(now.size, count - 1); far = Math.max(far, moved(before!, now)); }
  }
  assert.ok(count >= 2, count + ' of them');
  assert.ok(far < 0.1, `${far.toFixed(2)} m`);
});
test('in the fire: when one of them falls, those behind him do not jump', built, () => {
  // First while they run to the stair, then on the way behind the blind man, hand on shoulder.
  const fell = new Map<string, number>(), most: Record<string, number> = {};
  let last: ReturnType<typeof where> | undefined, porters: ReturnType<typeof where> | undefined;
  let spread = false;
  for (const { g, t } of play('fire', 200)) {
    const n = g.s.counters, now = where(g, CHAIN), pair = where(g, CHEST);
    if (porters) assert.ok(moved(porters, pair) < 0.2, 'porter jumped at step ' + t);
    porters = pair;
    if (n['fire/spread'] !== undefined) {
      assert.equal(pair.size, 2);
      spread = true;
    }
    for (const [key, at] of fell) if (t > at && t <= at + 45) most[key] = Math.max(most[key] ?? 0, moved(last!, now));
    for (const [key, wait] of [['fire/line', 50], ['fire/smoke', 60]] as const) if (!fell.has(key) && n[key] !== undefined && g.s.time - n[key] > wait) {
      fell.set(key, t);
      g.s.army.hp[[...where(g, ['copyists']).values()][1].i] = 0;
    }
    last = now;
    if (fell.has('fire/smoke') && t > fell.get('fire/smoke')! + 60) break;
  }
  assert.ok(spread, 'both porters made it under the ledge');
  assert.deepEqual([...fell.keys()], ['fire/line', 'fire/smoke']);
  for (const [key, far] of Object.entries(most)) assert.ok(far < 0.5, `${key}: ${far.toFixed(2)} m in one step`);
});

test('the copyists and novices reach the cane on foot as the smoke comes down', built, () => {
  let last: ReturnType<typeof where> | undefined, first: ReturnType<typeof where> | undefined;
  for (const { g, t } of play('fire', 160)) {
    const n = g.s.counters, now = where(g, CHAIN);
    if (n['fire/line'] !== undefined && last) assert.ok(moved(last, now) < 0.3, `step ${t}, ${moved(last, now)} m`);
    last = now;
    if (n['fire/smoke'] === undefined) continue;
    first ??= now;
    if (g.s.time - n['fire/smoke'] > 70) {
      assert.ok(first.size >= 6);
      for (const [id, p] of first) {
        const q = now.get(id)!;
        assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 1, 'followed the cane ' + id);
      }
      return;
    }
  }
  assert.fail('no smoke');
});
