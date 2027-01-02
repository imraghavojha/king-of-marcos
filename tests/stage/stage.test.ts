import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import type { Snapshot, SimEvent, Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { Timeline, type Frame } from '../../src/client/stage/score.ts';
import { SCORES } from '../../src/client/stage/missions.ts';

import { common } from '../../src/client/stage/common.ts';
import { onStage, wardrobe, performer } from '../../src/client/stage/people.ts';
import { FACE } from '../../src/client/stage/folk/data.ts';
import { onStageLine, publish, locate, type Speech } from '../../src/client/stage/lines.ts';

// Vite turns an imported picture or program into its address. Node needs to be told.
// The effects of combat only load under Vite, and nothing here is about them.
const address = (url: string) => 'export default ' + JSON.stringify(url);
registerHooks({
  load(url, context, next) {
    const source = url.endsWith('/client/combat/index.ts')
      ? 'export const combatFor = () => undefined;'
      : /\.(png|bin)$|\?url$/.test(url) && address(url);
    return source ? { format: 'module', source, shortCircuit: true } : next(url, context);
  },
});
const scores = Object.fromEntries(await Promise.all(Object.entries(SCORES).map(async ([id, load]) => [id, await load()] as const)));

function snapshot(m: Mission, id: string, phase = '', progress = 0): Snapshot {
  const props = m.props?.map((p) => ({
    id: p.id,
    position: typeof p.at === 'string' ? m.areas[p.at].center : p.at,
    active: p.phase === phase || !p.phase,
  }));
  return {
    tick: 6000,
    players: [],
    vehicles: [],
    soldiers: { count: 0 } as Snapshot['soldiers'],
    objective: id === 'complete' ? null : { id, target: null, progress },
    props,
    bossPhase: phase,
    ladders: m.ladders?.map(() => 0),
  };
}
/** A mission of the old kind for behaviour that every mission shares. The real ones are being rewritten. */
const plain: Mission = {
  id: 'plain',
  start: [0, 0, 0],
  yaw: 0,
  areas: { home: { center: [0, 0, 0], radius: 3 }, ladder: { center: [2, 0, 0], radius: 1 } },
  ladders: [{ id: 'rail', foot: [2, 0, 0], height: 4.2 }],
  objectives: [{ id: 'Get downstairs', kind: 'reach', area: 'home' }],
};
function cue(m: Mission, phase: string): SimEvent {
  return { type: 'mission', id: m.id, phase };
}
function read(t: Timeline, m: Mission, s: Snapshot, events: SimEvent[] = []) {
  const f = t.read(m, s, events);
  common(f, null, 1);
  scores[m.id]?.(f);
  return f;
}
function keys(f: Frame) {
  return f.notes.map((n) => n.key);
}
const twice = (f: Frame) => keys(f).filter((k, i, all) => all.indexOf(k) !== i);
/** The same promises for a mission of acts: every act can be the first thing anyone sees of it. */
function acted(m: Mission, cues: string[]) {
  const steps = [...m.acts!.map((a) => a.id), 'complete'];
  test(m.id + ' starts from any act without stale props', () => {
    const t = new Timeline();
    for (const id of steps) {
      const s = snapshot(m, id, '', 0.63);
      if (s.objective) s.objective.startTick = 5400;
      const before = structuredClone(s),
        join = read(new Timeline(), m, s);
      assert.deepEqual(twice(join), [], id + ' draws two things under one name');
      const live = read(t, m, s, cues.map((c) => cue(m, c)));
      assert.deepEqual(twice(live), [], id + ' with every signal draws two things under one name');
      for (const n of [...join.notes, ...live.notes])
        assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0].every(Number.isFinite), id + ' ' + n.key);
      t.reset();
      assert.deepEqual(read(t, m, s, [cue(m, 'restore')]).notes, join.notes, id);
      assert.deepEqual(s, before, 'snapshot must be read-only');
    }
  });
  test(m.id + ' discards each of ' + cues.length + ' signals on rewind, in every act', () => {
    for (const id of steps) {
      const t = new Timeline(),
        s = snapshot(m, id),
        baseline = read(new Timeline(), m, s);
      for (const c of cues) {
        assert.equal(read(t, m, { ...s, tick: 6500 }, [cue(m, c)]).age(c), 0, c);
        const restored = read(t, m, s);
        assert.deepEqual(restored.notes, baseline.notes, id + ' ' + c);
        assert.deepEqual(restored.cues, baseline.cues, id + ' ' + c);
      }
    }
  });
}
const list = readFileSync(new URL('../../content/missions/SIGNALS.md', import.meta.url), 'utf8');
const missions = await Promise.all(CAMPAIGN.map(loadMission));
/** By name, never by number: a mission put into the campaign moves every one after it. */
function by(id: string): Mission {
  const m = missions.find((m) => m.id === id);
  assert.ok(m, id + ' has left the campaign: this test goes with it');
  return m;
}
/** What is told about a mission made of a chain of objectives ends when it is made of acts. */
const chain = (id: string) => ({
  skip: missions.find((m) => m.id === id)?.acts ? id + ' is made of acts now, the objectives this test stands in are gone' : false,
});
for (const m of missions) {
  const group = list.split('## ' + m.id.slice(0, 2) + ' ·')[1]?.split('\n## ')[0] ?? '';
  const names = new Set([...group.matchAll(/^\| ([^ |]+) \|/gm)].map((m) => m[1]));
  // Include the mission itself so new, unpublished actions get the same
  // rewind checks even before there is a SIGNALS entry.
  for (const p of m.props ?? []) names.add(p.id);
  JSON.stringify(m, (_key, value) => {
    if (value && typeof value === 'object' && typeof value.signal === 'string') names.add(value.signal);
    return value;
  });
  const cues = [...names];
  if (m.acts) {
    acted(m, cues);
    continue;
  }
  test(m.id + ' starts from any objective, phase or checkpoint without stale props', () => {
    const t = new Timeline();
    for (const o of [...m.objectives, { id: 'complete', phases: [] }]) {
      for (const phase of o.phases?.length ? o.phases : [{ id: '' }]) {
        const s = snapshot(m, o.id, phase.id, 0.63),
          before = structuredClone(s);
        const join = read(new Timeline(), m, s);
        assert.equal(new Set(keys(join)).size, join.notes.length, o.id);
        for (const n of join.notes)
          assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0].every(Number.isFinite), o.id + ' ' + n.key);
        t.read(
          m,
          s,
          cues.map((c) => cue(m, c)),
        );
        t.reset();
        assert.deepEqual(read(t, m, s, [cue(m, 'restore')]).notes, join.notes, o.id);
        assert.deepEqual(s, before, 'snapshot must be read-only');
      }
    }
  });
  test(m.id + ' discards each of ' + cues.length + ' authored cues on rewind', () => {
    const t = new Timeline(),
      s = snapshot(m, m.objectives[0].id);
    const baseline = read(new Timeline(), m, s);
    for (const c of cues) {
      const live = read(t, m, { ...s, tick: 6500 }, [cue(m, c)]);
      assert.equal(live.age(c), 0, c);
      const restored = read(t, m, s);
      assert.deepEqual(restored.notes, baseline.notes, c);
      assert.deepEqual(restored.cues, baseline.cues, c);
    }
  });
}
test('supper is written down, wrapped up, and gone the moment somebody draws', () => {
  const m = by('03-dine-in'),
    t = new Timeline(),
    at = (second: number) => ({ ...snapshot(m, 'supper'), tick: 6000 + second * 30 }),
    host = (f: Frame) => f.notes.find((n) => n.key === 'quartermaster')?.pose;
  assert.equal(host(read(t, m, at(0))), 'eat');
  assert.equal(host(read(t, m, at(1), [cue(m, 'spoon/down')])), 'sit');
  assert.equal(host(read(t, m, at(2), [cue(m, 'ledger/tally')])), 'write');
  assert.ok(!keys(read(t, m, at(9))).includes('parcel'));
  const wrapping = read(t, m, at(10), [cue(m, 'meal/wrap')]);
  assert.equal(host(wrapping), 'wrap');
  const size = (f: Frame) => f.notes.find((n) => n.key === 'parcel')!.size!;
  assert.ok(size(read(t, m, at(13))) > size(wrapping), 'the parcel grows while he wraps it');
  assert.equal(host(read(t, m, at(18))), 'sit');
  const drawn = keys(read(t, m, at(19), [cue(m, 'truce/broken')]));
  for (const key of ['quartermaster', 'ledger', 'quill', 'parcel', 'candles']) assert.ok(!drawn.includes(key), key);
  assert.ok(drawn.includes('hallBroken'));
});
test('blackout, toppling, active shot points, repeated signals and moving props', () => {
  const t = new Timeline(),
    m = plain,
    s = snapshot(m, 'Get downstairs');
  s.ladders![0] = 2;
  s.lightsOut = 15;
  const f = read(t, m, s);
  // The upright ladder stands between the climber and the wall. Positive
  // local pitch tips the top back over his foot, away from the wall.
  const ladder = f.notes.find((n) => n.key === 'ladder0')!;
  assert.equal(ladder.pitch, 1.5);
  const foot = m.ladders![0].foot;
  const towardFoot = (foot[0] - ladder.position[0]) * Math.sin(ladder.yaw) + (foot[2] - ladder.position[2]) * Math.cos(ladder.yaw);
  assert.ok(towardFoot > 0 && Math.sin(ladder.pitch!) * m.ladders![0].height > towardFoot);
  assert.ok(!f.notes.some((n) => n.model === 'light'));
  // The chain of the cold room hangs where the prop is, wherever that has got to.
  const hall = by('03-dine-in'), pushed = snapshot(hall, 'supper'), pull = pushed.props!.find((p) => p.id === 'pullChain')!;
  const chain = () => read(new Timeline(), hall, pushed).notes.find((n) => n.key === 'chain')!.position, hung = chain();
  pull.position = [pull.position[0] + 3, pull.position[1] + 1, pull.position[2] - 2];
  assert.deepEqual(chain().map((v, i) => +(v - hung[i]).toFixed(6)), [3, 1, -2]);
  const road = by('02-toll-road'),
    snap = snapshot(road, 'line');
  const once = read(t, road, snap, [cue(road, 'toll/broken')]),
    twice = read(t, road, snap, [cue(road, 'toll/broken')]);
  assert.equal(once.age('toll/broken'), 0);
  assert.deepEqual(once.notes, twice.notes);
});
test('speech uses a copied mouth position, simulation time and a cancellation', () => {
  const m = by('03-dine-in'),
    s = snapshot(m, 'supper');
  const f = read(new Timeline(), m, s),
    log: (Speech | null)[] = [];
  const off = onStageLine((e) => log.push(e));
  publish(locate({ type: 'line', speaker: 'quartermaster', id: 'Leave the guns.' }, f));
  publish(null);
  off();
  publish(null);
  assert.equal(log.length, 2);
  assert.equal(log[0]?.source, 'actor');
  assert.equal(log[0]?.tick, 6000);
  const host = f.notes.find((n) => n.key === 'quartermaster')!.position;
  assert.deepEqual([log[0]!.position[0], log[0]!.position[2]], [host[0], host[2]]);
  assert.ok(log[0]!.position[1] > host[1] + 1);
  assert.equal(log[1], null);
});
const packed = { skip: !existsSync(new URL('../../assets/built/characters/people/people.json', import.meta.url)) && 'the finished people are not in the cloud pack (assets/built/characters/people)' };
/** The real packs, read from disk, without a graphics chip. */
const bench = () => {
  const read = async (path: string) => Uint8Array.from(readFileSync(new URL('../../assets/built/' + path, import.meta.url))).buffer;
  return { tier: 'low', assets: { ensure: async () => {}, buffer: read, json: async (path: string) => JSON.parse(new TextDecoder().decode(await read(path))) } } as unknown as Parameters<typeof wardrobe>[0];
};
test('wardrobe is metre scale after skinning away from the world origin', packed, async () => {
  await wardrobe(bench());
  for (const role of ['student', 'roommate', 'mechanic', 'owner', 'neighbour', 'cook', 'prisoner']) {
    const actor = performer(role),
      m = actor.mesh;
    m.position.set(2663, -32, -329);
    actor.animate('wait', 3.54, true);
    m.updateMatrixWorld(true);
    assert.equal(m.skeleton.bones.length, 76);
    const { body, folk } = onStage().at(-1)!,
      { position, skinIndex, skinWeight } = folk.body[2].attributes;
    let low = 9,
      high = -9;
    for (const i of new Set(folk.body[2].index!.array)) {
      let y = 0;
      for (let c = 0; c < 4; c++) {
        const o = skinIndex.getComponent(i, c) * 12 + 4;
        y += skinWeight.getComponent(i, c) * (body.matrix[o] * position.getX(i) + body.matrix[o + 1] * position.getY(i) + body.matrix[o + 2] * position.getZ(i) + body.matrix[o + 3]);
      }
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
    assert.ok(Math.abs(low) < 0.06, `${role}: soles at ${low.toFixed(3)}`);
    assert.ok(high > 1.45 && high < 2.05, `${role}: ${high.toFixed(2)} m tall`);
    assert.ok(body.face[FACE.jaw] > 0);
    m.skeleton.dispose();
  }
});

test('real simulation save and restore recover supper without replaying speech', async () => {
  const { Game } = await import('../../src/sim/index.ts'),
    { enterAct } = await import('../../src/sim/acts.ts'),
    { levelFor } = await import('../../tools/lab/level.ts');
  const level = (await levelFor('03-dine-in'))(),
    m = level.mission,
    act = (id: string) => m.acts!.findIndex((a) => a.id === id),
    game = new Game({ mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ...level, capacity: 1200 });
  enterAct(game, act('supper'));
  const t = new Timeline(),
    tick = () => {
      const { snapshot, events } = game.tick();
      return { f: read(t, m, snapshot, events), snapshot, events };
    };
  assert.ok(keys(tick().f).includes('quartermaster'));
  const saved = game.save();
  enterAct(game, act('house'));
  game.runtime.run([{ signal: 'truce/broken' }]);
  assert.ok(!keys(tick().f).includes('quartermaster'));
  game.restore(saved);
  const after = tick();
  assert.ok(after.events.some((e) => e.type === 'mission' && e.phase === 'restore'));
  assert.ok(!after.events.some((e) => e.type === 'line'));
  assert.ok(keys(after.f).includes('quartermaster'));
  assert.deepEqual(after.f.notes, read(new Timeline(), m, after.snapshot, after.events).notes);
});

test('the rope of First Day is held where it is tied, and the horse crosses it once', () => {
  const m = by('16-first-day'),
    t = new Timeline(),
    s = snapshot(m, 'king', '', 0.83),
    at = (second: number) => ({ ...s, tick: 6000 + second * 30 });
  // The rope is tied to the fixed deck post. The prop is its use point.
  const mark = m.areas.rope.center;
  s.props = [{ id: 'rope', position: [3, 2, 1], active: true }];
  assert.ok(!keys(read(t, m, at(0))).includes('hold'));
  const out = read(t, m, at(1), [cue(m, 'rope/out')]),
    hold = out.notes.find((n) => n.key === 'hold');
  assert.deepEqual([hold?.position[0], hold?.position[2]], [mark[0], mark[2] + 0.6]);
  const post = out.notes.find((n) => n.key === 'post/rope')!;
  assert.deepEqual([post.position[0], post.position[2]], [mark[0], mark[2] + 0.6]);
  // The mare waits behind the stretcher and starts moving on the cue.
  const mare = (f: Frame) => f.notes.filter((n) => n.key === 'mare').map((n) => n.position);
  const waiting = mare(out);
  assert.equal(waiting.length, 1);
  assert.deepEqual(mare(read(t, m, at(2), [cue(m, 'sky/unridden-horse')])), waiting);
  const crossing = mare(read(t, m, at(4)));
  assert.equal(crossing.length, 1);
  assert.notDeepEqual(crossing, waiting);
  assert.ok(!keys(read(t, m, at(9))).includes('mare'));
  const lesson = keys(read(t, m, { ...snapshot(m, 'class'), tick: 6400 }));
  assert.ok(lesson.includes('teacher') && !lesson.includes('hold') && !lesson.includes('mare'));
});

test('line cancellation, disposal and rewinds exercise the registered module', async () => {
  const [{ create }, T, { render }] = await Promise.all([
    import('../../src/client/stage/index.ts'),
    import('three/webgpu'),
    import('../../src/client/render/api.ts'),
  ]);
  const m = plain,
    s = snapshot(m, 'Get downstairs'),
    stage = create();
  const ctx = {
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(),
    tier: 'low',
    params: new URLSearchParams('only=stage'),
    ui: { classList: { add() {}, remove() {}, toggle() {} }, querySelector: () => null },
    level: { mission: m, world: { boxes: [], groundHeight: () => 0 } },
    snapshot: s,
    previous: s,
    alpha: 1,
  } as unknown as import('../../src/client/core/context.ts').ClientContext;
  // Keep the stage test independent of generated vehicle packs.
  ctx.level!.mission = { ...m, id: 'yard' };
  ctx.camera.position.fromArray(m.areas.ladder.center);
  await stage.init(ctx);
  ctx.level!.mission = m;
  const start = render.lights.all.length;
  const speaks: (Speech | null)[] = [];
  const off = onStageLine((s) => speaks.push(s));
  stage.events!([{ type: 'line', speaker: 'neighbour', id: 'Push.' }, cue(m, 'ladder/fall')], ctx);
  stage.update!(1 / 60, ctx);
  assert.ok(ctx.scene.getObjectByName('stage/ladder0'));
  stage.reset!({}, ctx);
  // What still stands there after a restart is not made twice. It goes with the first picture that does not want it any more.
  const kept = ctx.scene.getObjectByName('stage/ladder0');
  stage.update!(1 / 60, ctx);
  assert.equal(ctx.scene.getObjectByName('stage/ladder0'), kept);
  ctx.camera.position.x += 1000;
  stage.update!(1 / 60, ctx);
  assert.equal(ctx.scene.getObjectByName('Stage')!.children.length, 0);
  assert.ok(render.lights.all.slice(start).every((l) => !l.alive));
  assert.equal(speaks.length, 2);
  assert.equal(speaks[1], null);
  off();
});

test('all prop geometry has valid normals, finite bounds and in-range indices', async () => {
  const { business } = await import('../../src/client/stage/business.ts');
  const { Part } = await import('../../src/client/stage/kit.ts');
  const { models, ladder } = await import('../../src/client/stage/props.ts');
  const { street } = await import('../../src/client/stage/street.ts');
  const { effects } = await import('../../src/client/stage/effects.ts');
  const { crossing } = await import('../../src/client/stage/crossing.ts');
  const { supplies } = await import('../../src/client/stage/supplies.ts');
  for (const [name, draw] of Object.entries({
    ...models,
    ...street,
    ...effects,
    ...crossing,
    ...supplies,
    ...business,
    ladder,
  })) {
    const p = new Part();
    draw(p, 3.41);
    const g = p.bake(),
      n = g.attributes.position.count;
    assert.ok(n > 0 && g.boundingSphere && Number.isFinite(g.boundingSphere.radius), name);
    assert.ok(g.attributes.normal.array.every(Number.isFinite), name);
    assert.ok(
      g.index?.array.every((i) => i >= 0 && i < n),
      name,
    );
    g.dispose();
  }
});

test('named army direction follows encounter and leaves combat poses alone', async () => {
  const { direction } = await import('../../src/client/stage/blocking.ts');
  const { UNITS } = await import('../../src/shared/constants.ts');
  const { BOSSES } = await import('../../src/shared/look.ts');
  const one = (m: Mission, act: string, phase: string, name: (typeof BOSSES)[number]) => {
    const s = snapshot(m, act, phase);
    Object.assign(s.soldiers, {
      count: 1,
      unit: Uint8Array.of(UNITS.indexOf('boss')),
      id: Uint16Array.of(9),
      look: Uint16Array.of(BOSSES.indexOf(name)),
    });
    return s;
  };
  const theatre = by('08-command-performance'),
    s = one(theatre, 'play', '', 'herald'),
    t = new Timeline();
  assert.equal(direction(t.read(theatre, s), 0), 'talk');
  assert.equal(direction(t.read(theatre, s, [cue(theatre, 'house/laugh')]), 0), 'cheer');
  assert.equal(direction(t.read(theatre, { ...s, tick: 6090 }), 0), 'talk');
  assert.equal(direction(t.read(theatre, { ...s, tick: 6091 }, [cue(theatre, 'play/stops')]), 0), undefined);
  assert.equal(direction(new Timeline().read(theatre, one(theatre, 'herald', '', 'herald')), 0), undefined);
  // The judge, for as long as his trial is a phase of an old objective.
  const square = by('10-epiphany');
  if (square.acts) return;
  assert.equal(direction(new Timeline().read(square, one(square, 'Hear the trial', 'trial', 'pilgrimCaptain')), 0), 'sit');
  assert.equal(direction(new Timeline().read(square, one(square, 'Hear the trial', 'cases', 'pilgrimCaptain')), 0), undefined);
});

test('staged soldiers walk and stand on their feet, and only survivors kneel', async () => {
  const { bearing } = await import('../../src/client/stage/company.ts');
  assert.deepEqual(bearing('soldier', 'walk'), { unit: 'manAtArms', anim: 'walk', gesture: 'snapshot' });
  assert.deepEqual(bearing('netter', 'wait'), { unit: 'netter', anim: 'idle', gesture: 'snapshot' });
  assert.equal(bearing('survivor', 'walk').gesture, 'kneel');
  assert.deepEqual(bearing('quartermaster', 'wrap'), { unit: 'boss', anim: 'idle', gesture: 'eat' });
  assert.deepEqual(bearing('scribe', 'write'), { unit: 'lantern', anim: 'idle', gesture: 'work' });
});
for (const [mission, id, pairs] of [
  ['06-home-court', 'Watch the roll call', [[0, 'soup0'], [28, 'westDoor']]],
  ['09-top-down', 'Wait for his keys', [[0, 'flask'], [4, 'stream'], [13, 'ring']]],
] as const)
  test('the scene of ' + mission + ' follows the clock of its objective and stops when somebody acts', chain(mission), () => {
    const m = by(mission),
      s = snapshot(m, id),
      t = new Timeline(),
      before = s.tick;
    for (const [seconds, key] of pairs) {
      s.tick = before + seconds * 30;
      const f = read(t, m, s);
      assert.ok(keys(f).includes(key), id + ' ' + key);
      if (key === 'ring') assert.ok(!keys(f).includes('stream'));
    }
    const next = snapshot(m, m.objectives[m.objectives.findIndex((o) => o.id === id) + 1].id);
    next.tick = s.tick + 1;
    const after = keys(read(t, m, next));
    for (const [, key] of pairs) assert.ok(!after.includes(key), id + ' stale ' + key);
  });
test('patients drape over the actual carrier and stop following on drop', chain('06-home-court'), async () => {
  const m = by('06-home-court'),
    s = snapshot(m, 'Carry him to the lockers');
  s.players = [{ id: 3, carrying: 'hurt', position: [2, 3, 4], yaw: 0 } as Snapshot['players'][number]];
  s.people = [{ id: 'hurt', mode: 'carry', kind: 'wounded', player: 3, position: [0, 0, 0] }];
  const t = new Timeline(),
    pose = read(t, m, s).notes.find((n) => n.key === 'person:hurt')!;
  assert.equal(pose.carrier, 3);
  assert.equal(pose.roll, undefined);
  await wardrobe(bench());
  const { mesh, animate } = performer('prisoner');
  animate('wait', 1, false, true);
  mesh.updateMatrixWorld(true);
  const hip = mesh.skeleton.bones[0].matrixWorld.elements,
    ankle = mesh.skeleton.bones[22].matrixWorld.elements,
    head = mesh.skeleton.bones[5].matrixWorld.elements;
  assert.ok(ankle[13] < hip[13] - 0.66 && head[14] < hip[14] - 0.45);
  mesh.skeleton.dispose();
  s.people[0].mode = 'wait';
  assert.equal(read(t, m, s).notes.find((n) => n.key === 'person:hurt')?.carrier, undefined);
});

test('the birds leave before the wave comes, and only then', () => {
  const m = by('07-high-water'),
    t = new Timeline(),
    s = snapshot(m, 'dam');
  assert.ok(!keys(read(t, m, s)).includes('flock0'));
  assert.ok(keys(read(t, m, { ...s, tick: 6030 }, [cue(m, 'wave/birds')])).includes('flock0'));
  assert.ok(!keys(read(t, m, { ...s, tick: 6330 })).includes('flock0'));
});

test('thermos and collapsed tower use authored marks', chain('09-top-down'), () => {
  const tower = by('09-top-down');
  assert.ok(keys(read(new Timeline(), tower, snapshot(tower, 'Wait for his keys'))).includes('flask'));
  // The building still stands on entry. The last collapse now happens 2.5 s later.
  assert.ok(!keys(read(new Timeline(), tower, snapshot(tower, 'Look back'))).includes('mound0'));
  const ruin = read(new Timeline(), tower, snapshot(tower, 'Look back', '', 0.5));
  assert.equal(ruin.notes.filter((n) => n.model === 'scree').length, 4);
  assert.ok(!keys(ruin).includes('guild'));
});

test('the downward view removes only the packed canopy and restores the same draw', async () => {
  const [T, { Canopy }, { vehicles }] = await Promise.all([
    import('three/webgpu'),
    import('../../src/client/stage/canopy.ts'),
    import('../../src/client/vehicles/api.ts'),
  ]);
  const scene = new T.Scene(),
    group = new T.Group(),
    g = new T.InstancedBufferGeometry();
  const points = new T.BufferAttribute(
    new Int16Array([0, 0, 0, 1, 256, 0, 0, 1, 0, 256, 0, 1, 0, 5000, 0, 1, 256, 5000, 0, 1, 0, 5300, 0, 1]),
    4,
    true,
  );
  g.setAttribute('position', points);
  g.setIndex([0, 1, 2, 3, 4, 5]);
  g.setDrawRange(0, 6);
  g.setAttribute('slot', new T.InstancedBufferAttribute(Float32Array.of(0, 1), 1));
  g.instanceCount = 1;
  const mesh = new T.Mesh(g);
  group.name = 'Vehicles';
  group.add(mesh);
  scene.add(group);
  const ctx = {
    scene,
    local: { state: { vehicle: 7 }, pitch: -0.16 },
  } as unknown as import('../../src/client/core/context.ts').ClientContext;
  const canopy = new Canopy();
  vehicles.cars.set(7, {
    kind: 'glassBoat',
    row: 0,
    model: { attributes: { position: points } },
  } as unknown as import('../../src/client/vehicles/car.ts').Car);
  try {
    canopy.update(ctx);
    assert.equal(mesh.geometry.index?.count, 3);
    assert.equal(g.index?.count, 6);
    ctx.local!.pitch = 0;
    canopy.update(ctx);
    assert.equal(mesh.geometry, g);
    g.instanceCount = 2;
    ctx.local!.pitch = -0.9;
    canopy.update(ctx);
    assert.equal(mesh.geometry, g);
  } finally {
    canopy.reset();
    vehicles.cars.delete(7);
  }
});

for (const [mission, id, phase, pairs] of [
  ['06-home-court', 'Watch the roll call', '', [[0, 'soup0'], [28, 'westDoor']]],
  ['09-top-down', 'Wait for his keys', '', [[0, 'flask'], [4, 'stream'], [13, 'ring']]],
] as const)
  test(mission + ' performances progress from the objective clock and stop on player action', chain(mission), () => {
    const m = by(mission),
      s = snapshot(m, id, phase),
      t = new Timeline();
    const before = s.tick;
    for (const [seconds, key] of pairs) {
      s.tick = before + seconds * 30;
      const f = read(t, m, s);
      assert.ok(keys(f).includes(key), id + ' ' + key);
      if (key === 'ring') assert.ok(!keys(f).includes('stream'));
    }
    const next = snapshot(m, m.objectives[m.objectives.findIndex((o) => o.id === id) + 1].id);
    next.tick = s.tick + 1;
    const after = keys(read(t, m, next));
    for (const [, key] of pairs) assert.ok(!after.includes(key), id + ' stale ' + key);
  });

test('the boat reveals the bow and two branches of the split at a shallow downward pitch', chain('05-still-water'), () => {
  const m = by('05-still-water'),
    s = snapshot(m, 'Look through the glass');
  s.vehicles = [{ kind: 'glassBoat', position: [0, 0, 0], rotation: [0, 0, 0, 1] } as Snapshot['vehicles'][number]];
  const f = read(new Timeline(), m, s);
  assert.equal(f.notes.filter((n) => n.key.startsWith('split') && Math.abs(n.position[0]) > 2).length, 2);
  const st = snapshot(m, 'Let the shadow pass'),
    t = new Timeline();
  st.vehicles = s.vehicles;
  read(t, m, st);
  st.tick += 90;
  const crossing = read(t, m, st).notes.filter((n) => n.model === 'lakeShadow');
  assert.equal(crossing.length, 1);
  assert.ok(Math.abs(crossing[0].position[0]) > 3);
});

test('Alkek pull swings about one fixed point and the cut restores without a second bell', chain('12-quiet-floor'), () => {
  const m = by('12-quiet-floor'),
    s = snapshot(m, 'Cut the bell rope'),
    t = new Timeline();
  const base = read(t, m, s);
  const rope = base.notes.find((n) => n.key === 'rope')!;
  assert.ok(rope);
  const top = [rope.position[0] - 1.96 * Math.sin(rope.roll!), rope.position[1] + 1.96 * Math.cos(rope.roll!)];
  assert.ok(Math.abs(top[0] - m.areas.bell.center[0]) < 1e-5);
  assert.ok(Math.abs(top[1] - m.areas.bell.center[1] - 2.43) < 1e-5);
  assert.equal(base.notes.filter((n) => n.model === 'bronze').length, 1);
  s.props!.find((p) => p.id === 'silence')!.active = false;
  const late = read(new Timeline(), m, s);
  assert.ok(!keys(late).includes('rope') && !keys(late).includes('bellChain'));
  assert.ok(keys(late).includes('bronze'));
  assert.deepEqual(read(t, m, s, [cue(m, 'restore')]).notes, late.notes);
});

test('set visibility follows wire edits and survives a reused map, omitted packet and checkpoint', async () => {
  const { SetState } = await import('../../src/client/stage/sets.ts');
  const state = new SetState(),
    calls: string[] = [];
  const host = {
    showSet: (slug: string, name: string) => calls.push('+' + slug + '/' + name),
    hideSet: (slug: string, name: string) => calls.push('-' + slug + '/' + name),
  };
  const map = { strahan: { prison: false, bleachers: true }, alkek: { monks: false }, other: { newSet: true } };
  state.applySets(map, host);
  assert.deepEqual(calls, ['-strahan/prison', '+strahan/bleachers', '-alkek/monks', '+other/newSet']);
  calls.length = 0;
  state.applySets(structuredClone(map), host);
  assert.equal(state.applySets(undefined, host).alkek.monks, false);
  assert.deepEqual(calls, []);
  map.strahan.prison = true;
  map.strahan.bleachers = false;
  state.applySets(map, host);
  assert.deepEqual(calls, ['+strahan/prison', '-strahan/bleachers']);
  state.reset();
  calls.length = 0;
  state.applySets(undefined, host);
  assert.deepEqual(calls, []);
  state.applySets(map, host);
  assert.deepEqual(calls, ['+strahan/prison', '-strahan/bleachers', '-alkek/monks', '+other/newSet']);
});

for (const [mission, id, phase, slug, set, key] of [
  ['06-home-court', 'Watch the roll call', '', 'strahan', 'prison', 'soup0'],
  ['12-quiet-floor', 'Slip past the bell', '', 'alkek', 'monks', 'scribe-14-21'],
] as const)
  test('the set ' + slug + '/' + set + ' of ' + mission + ' takes its dressing with it', chain(mission), () => {
    const m = by(mission),
      s = snapshot(m, id, phase);
    for (const visible of [true, false, true]) {
      s.heroSets = { [slug]: { [set]: visible } };
      assert.equal(keys(read(new Timeline(), m, s)).includes(key), visible, key);
    }
  });

test('the hand of a civilian is where the scene puts it, closed, on a rotated character and without stretching', packed, async () => {
  const T = await import('three/webgpu'), { gather, onStage } = await import('../../src/client/stage/people.ts');
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.7, 0.1, 500), ctx = { ...bench()!, scene, camera, local: null } as unknown as NonNullable<Parameters<typeof wardrobe>[0]>;
  await wardrobe(ctx);
  camera.position.set(138, -2, 67);
  const a = performer('owner'), mesh = a.mesh, yaw = -1.16;
  mesh.name = 'stage/holder'; scene.add(mesh);
  mesh.position.set(136, -3.73, 67); mesh.rotation.y = yaw; mesh.updateMatrixWorld();
  const world = (x: number, y: number, z: number) => mesh.localToWorld(new T.Vector3(x, y, z)).toArray() as [number, number, number];
  const play = (left: [number, number, number], right: [number, number, number]) => {
    const note = { key: 'holder', model: 'actor', role: 'owner', pose: 'read', position: [136, -3.73, 67], yaw, leftHand: left, rightHand: right };
    gather({ t: 0, notes: [note], s: { tick: 1, players: [], soldiers: { count: 0 }, props: [], people: [], vehicles: [] } } as never, ctx, 1 / 30);
    a.animate('read', 4.61, false); scene.updateMatrixWorld();
    const s = [...onStage()].find((o) => o.body)!, joint = (i: number) => new T.Vector3(s.body.p[i * 3], s.body.p[i * 3 + 1], s.body.p[i * 3 + 2]).multiplyScalar(s.body.tall);
    return [[8, 9], [15, 16]].map(([e, w]) => ({ elbow: joint(e), wrist: joint(w), long: joint(e).distanceTo(joint(w)), tall: s.body.tall, world: s.world.clone() }));
  };
  const goals = [world(-0.21, 1.29, -0.397), world(0.21, 1.29, -0.397)] as const, near = play(...goals);
  near.forEach(({ elbow, wrist, tall, world: m }, i) => {
    const grip = wrist.clone().add(wrist.clone().sub(elbow).setLength(0.055 * tall)).applyMatrix4(m), off = grip.distanceTo(new T.Vector3(...goals[i]));
    // In the first picture already: he comes into it with the thing in his hands.
    assert.ok(off < 0.005, `${off.toFixed(3)} m beside it`);
  });
  const far = play([1000, 1000, 1000], [1000, 1000, 1000]);
  far.forEach(({ long, wrist }, i) => { assert.ok(Math.abs(long - near[i].long) < 1e-4); assert.ok(wrist.toArray().every(Number.isFinite)); });
});

test('delivery opens the hatch on the replacement vehicle at the live catch', chain('11-last-mile'), () => {
  const m = by('11-last-mile'),
    s = snapshot(m, 'Open the trunk');
  const point = s.props!.find((p) => p.id === 'latch')!.position;
  s.vehicles = [
    { id: 7, kind: 'sedan', position: [0, 0, 0], health: 0, occupants: [] },
    { id: 8, kind: 'suburban', position: point, rotation: [0, 0, 0, 1], health: 100, occupants: [] },
  ] as unknown as Snapshot['vehicles'];
  assert.equal(read(new Timeline(), m, s).cargo?.id, 8);
});

test('a co-op retry at the foot of the heap restarts the guard’s climb on the advancing room clock', () => {
  const m = by('16-first-day'), t = new Timeline(), s = snapshot(m, 'breach');
  function climb(line: Timeline, start: number, retry = false) {
    const told = [{ id: 'wall/blown', at: start - 600 }, { id: 'breach/hand', at: start }];
    read(line, m, { ...s, tick: start, told }, retry ? [cue(m, 'restore')] : []);
    return read(line, m, { ...s, tick: start + 25, told }).notes.find(n => n.key === 'friend/guard');
  }
  climb(t, 6000);
  const fresh = climb(new Timeline(), 6240);
  assert.equal(fresh?.pose, 'run');
  const again = climb(t, 6240, true);
  assert.equal(again?.pose, fresh?.pose);
  assert.deepEqual(again?.position, fresh?.position);
});
