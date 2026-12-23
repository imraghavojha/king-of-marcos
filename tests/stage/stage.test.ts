import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import type { Snapshot, SimEvent, Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { Timeline, type Frame } from '../../src/client/stage/score.ts';
import { scores } from '../../src/client/stage/missions.ts';
import { common } from '../../src/client/stage/common.ts';
import { wardrobe, performer } from '../../src/client/stage/people.ts';
import { onStageLine, publish, locate, type Speech } from '../../src/client/stage/lines.ts';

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
const list = readFileSync(new URL('../../content/missions/SIGNALS.md', import.meta.url), 'utf8');
const missions = await Promise.all(CAMPAIGN.map(loadMission));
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
  if (!m.objectives.length) continue;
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
test('supper can be joined halfway or interrupted before the parcel appears', () => {
  const m = missions[2],
    s = snapshot(m, 'Stay for supper', 'supper', 28 / 48),
    t = new Timeline();
  const live = read(t, m, snapshot(m, 'Stay for supper', 'supper', 0), [cue(m, 'ledger/open')]);
  assert.ok(keys(live).includes('leaf') && !keys(live).includes('wrapped'));
  const midway = read(new Timeline(), m, s);
  const batched = read(new Timeline(), m, s, [cue(m, 'ledger/open'), cue(m, 'meal/wrap')]);
  assert.deepEqual(batched.notes, midway.notes);
  assert.ok(keys(midway).includes('wrapped'));
  assert.equal(midway.age('meal/wrap'), 3);
  assert.equal(midway.notes.find((n) => n.key === 'quartermaster')?.pose, 'wrap');
  const interrupted = read(t, m, snapshot(m, 'Get past the guards'), [cue(m, 'truce/broken')]);
  assert.ok(!keys(interrupted).includes('quartermaster'));
});
test('blackout, toppling, active shot points, repeated signals and moving props', () => {
  const t = new Timeline(),
    m = missions[0],
    s = snapshot(m, 'Get downstairs');
  s.ladders![0] = 2;
  s.lightsOut = 15;
  const f = read(t, m, s);
  assert.equal(f.notes.find((n) => n.key === 'ladder0')?.pitch, -1.56);
  assert.ok(!f.notes.some((n) => n.model === 'light'));
  const lib = missions[11],
    cart = snapshot(lib, 'Wheel the books south'),
    mark: Vec3 = [1, 2, 3];
  cart.props!.find((p) => p.id === 'cart')!.position = mark;
  assert.deepEqual(read(new Timeline(), lib, cart).notes.find((n) => n.key === 'trolley')?.position, mark);
  const road = missions[1],
    snap = snapshot(road, 'Break the toll line');
  const once = read(t, road, snap, [cue(road, 'toll/broken')]),
    twice = read(t, road, snap, [cue(road, 'toll/broken')]);
  assert.deepEqual(once.notes, twice.notes);
});
test('speech uses a copied mouth position, simulation time and a cancellation', () => {
  const m = missions[2],
    s = snapshot(m, 'Stay for supper', 'supper', 8 / 48);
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
  assert.ok(log[0]!.position[1] > m.areas.throne.center[1] + 1);
  assert.equal(log[1], null);
});
test('wardrobe is metre scale after skinning away from the world origin', async () => {
  const packed = readFileSync(new URL('../../src/client/stage/company.bin.gz', import.meta.url));
  await wardrobe(Uint8Array.from(packed).buffer);
  for (const role of [
    'student',
    'roommate',
    'mechanic',
    'owner',
    'neighbour',
    'cook',
    'quartermaster',
    'herald',
    'king',
  ]) {
    const actor = performer(role),
      m = actor.mesh;
    m.position.set(2663, -32, -329);
    actor.animate('wait', 3.54, true);
    m.updateMatrixWorld(true);
    m.skeleton.update();
    m.computeBoundingBox();
    assert.ok(Math.abs(m.boundingBox!.min.y) < 0.12, role);
    assert.ok(m.boundingBox!.max.y > 1.6 && m.boundingBox!.max.y < 2.6, role);
    assert.ok(m.morphTargetInfluences![0] > 0);
    m.skeleton.dispose();
  }
});

test('real simulation save and restore recover supper without replaying speech', async () => {
  const { Game } = await import('../../src/sim/index.ts');
  const m = missions[2],
    game = new Game(
      { mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] },
      { mission: m, capacity: 1200 },
    );
  game.runtime.begin(m.objectives.findIndex((x) => x.id === 'Stay for supper'));
  game.s.players[0].position = [...m.areas.booth.center];
  game.s.time += 840;
  const t = new Timeline(),
    before = game.tick();
  const done = read(t, m, before.snapshot, before.events).notes;
  assert.ok(done.some((n) => n.key === 'wrapped'));
  const saved = game.save();
  game.runtime.begin(m.objectives.findIndex((x) => x.id === 'Get past the guards'));
  assert.ok(!keys(read(t, m, game.tick().snapshot)).includes('quartermaster'));
  game.restore(saved);
  const after = game.tick();
  assert.ok(after.events.some((e) => e.type === 'mission' && e.phase === 'restore'));
  assert.ok(!after.events.some((e) => e.type === 'line'));
  assert.deepEqual(read(t, m, after.snapshot, after.events).notes, read(new Timeline(), m, after.snapshot).notes);
});

test('cue results rejoin at the moving rooftop knot and leave on release', () => {
  const m = missions[14],
    s = snapshot(m, 'Hold the rope', 'king/passage', 0.83);
  const prop = s.props!.find((p) => p.id === 'rope/handhold')!;
  prop.position = m.areas.crack.center;
  const t = new Timeline(),
    joined = read(t, m, s);
  const h = joined.notes.find((n) => n.key === 'hold');
  assert.equal(h?.position[0], prop.position[0]);
  assert.ok(keys(joined).includes('mare'));
  assert.ok(!keys(read(t, m, snapshot(m, 'Let go'))).includes('mare'));
  t.reset();
  assert.deepEqual(read(t, m, s).notes, joined.notes);
});

test('explicit theatre and courthouse phases stop when players act', () => {
  for (const [index, phase, roles] of [
    [7, 'play', ['herald', 'player-1', 'player1']],
    [9, 'trial', ['herald', 'witness']],
  ] as const) {
    const marks = ['lectern', 'house', 'trapEast', 'trapWest', 'bench', 'refuge', 'witness'];
    const m: Mission = {
      ...missions[index],
      objectives: [{ id: 'opening', kind: 'script' }],
      areas: Object.fromEntries(marks.map((k, i) => [k, { center: [i, 0, -i], radius: 1 }])),
    };
    const s = snapshot(m, 'opening', phase),
      t = new Timeline();
    const frame = read(t, m, s);
    for (const role of roles) assert.ok(keys(frame).includes(role));
    assert.equal(read(t, m, { ...s, bossPhase: '', objective: null }).notes.length, 0);
  }
});

test('line cancellation, disposal and rewinds exercise the registered module', async () => {
  const [{ create }, T, { render }] = await Promise.all([
    import('../../src/client/stage/index.ts'),
    import('three/webgpu'),
    import('../../src/client/render/api.ts'),
  ]);
  const m = missions[0],
    s = snapshot(m, 'Get downstairs'),
    stage = create();
  const ctx = {
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(),
    tier: 'low',
    params: new URLSearchParams('only=stage'),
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
  assert.equal(ctx.scene.getObjectByName('Stage')!.children.length, 0);
  assert.ok(render.lights.all.slice(start).every((l) => !l.alive));
  assert.equal(speaks.length, 2);
  assert.equal(speaks[1], null);
  off();
});

test('all prop geometry has valid normals, finite bounds and in-range indices', async () => {
  const { Part } = await import('../../src/client/stage/kit.ts');
  const { models, ladder } = await import('../../src/client/stage/props.ts');
  const { street } = await import('../../src/client/stage/street.ts');
  const { effects } = await import('../../src/client/stage/effects.ts');
  const { crossing } = await import('../../src/client/stage/crossing.ts');
  const { supplies } = await import('../../src/client/stage/supplies.ts');
  for (const [name, draw] of Object.entries({ ...models, ...street, ...effects, ...crossing, ...supplies, ladder })) {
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

test('the Quartermaster handoff is opt-in and never takes an active combatant', async () => {
  const { allowStageRoles, yieldStageRole, staged } = await import('../../src/client/stage/blocking.ts');
  const { UNITS } = await import('../../src/shared/constants.ts');
  const m = missions[2],
    s = snapshot(m, 'Stay for supper', 'supper');
  Object.assign(s.soldiers, {
    count: 1,
    unit: Uint8Array.of(UNITS.indexOf('boss')),
    id: Uint16Array.of(9),
    look: Uint16Array.of(0),
  });
  const ctx = {
    level: { mission: m },
    snapshot: s,
  } as unknown as import('../../src/client/core/context.ts').ClientContext;
  assert.equal(yieldStageRole(ctx, 0), false);
  allowStageRoles(ctx);
  assert.ok(yieldStageRole(ctx, 0) && staged(s, 0));
  ctx.snapshot = { ...s, bossPhase: 'cases' };
  assert.equal(yieldStageRole(ctx, 0), false);
  assert.equal(staged(ctx.snapshot, 0), false);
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
    local: { state: { vehicle: 7 }, pitch: -0.9 },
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
