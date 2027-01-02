import test from 'node:test';
import assert from 'node:assert/strict';
import { Contact, Recoil } from './contact.ts';
import { COMMAND_WORDS } from './compute.ts';
import { Man, death, pose, seatOf } from './march.ts';
import { Rig, bone } from './rig.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { lookOf } from '../../../shared/look.ts';
import type { ClientContext } from '../../core/context.ts';
import type { SoldierView } from '../../../shared/types.ts';

const data = backup();
function view(): SoldierView {
  return {
    count: 2,
    id: Uint16Array.of(7, 12),
    unit: new Uint8Array(2),
    look: new Uint16Array(2),
    flags: new Uint8Array(2),
    anim: Uint8Array.of(1, 1),
    x: Float32Array.of(1, 42),
    y: Float32Array.of(2, 3),
    z: Float32Array.of(2, 4),
    yaw: Float32Array.of(3.1, 0),
    phase: Float32Array.of(0.95, 0.4),
  };
}
const man = () => new Man(data, dressUp(data, lookOf('levy', 0)), 7, 0, 0);
test('same soldier in a different slot takes the short arc through both seams', () => {
  const m = man(),
    a = view(),
    b = view();
  b.id.reverse();
  b.x[1] = 3;
  b.phase[1] = 0.05;
  b.yaw[1] = -3.1;
  m.sample(b, 1, a, 0, 0.5, 0.016, true);
  assert.deepEqual(m.position, [2, 2.5, 3]);
  assert.ok(Math.abs(m.yaw - Math.PI) < 1e-5);
  assert.ok(Math.abs(m.phase - 1) < 1e-5);
  assert.equal(m.travel, 0);
});
test('translation drives stride, held snapshots do not slide, CPU palette maps bind origins onto joints', () => {
  const m = man(),
    a = view(),
    c = { data, commands: new Uint32Array(COMMAND_WORDS) },
    ctx = {} as ClientContext;
  const advance = (fresh: boolean) => {
    m.sample(a, 0, a, 0, 1, 0.016, fresh);
    pose(c, m, 0, ctx, 0.016, 1, fresh, false, 0);
  };
  advance(true);
  const phase = m.cycle;
  a.x[0] += 0.5;
  advance(false);
  advance(false);
  assert.ok(Math.abs(m.cycle - phase - 0.5 / (m.body.stride * m.outfit.look.height)) < 1e-6);
  const rig = new Rig(data),
    rows = new Float32Array(12);
  rig.sample(m, 1);
  for (let i = 0; i < 40; i++) {
    const r = rig.rest[i],
      p = rig.p[i];
    bone(rows, 0, rig.q[i], p, r, 1);
    for (let j = 0; j < 3; j++) {
      const k = j * 4;
      assert.ok(Math.abs(p.getComponent(j) - rows[k] * r.x - rows[k + 1] * r.y - rows[k + 2] * r.z - rows[k + 3]) < 1e-5);
    }
  }
});
test('a late join goes straight to the final death frame and writes both histories', () => {
  const m = man(),
    a = view(),
    c = { data, commands: new Uint32Array(COMMAND_WORDS) };
  a.anim[0] = death;
  a.phase[0] = 1;
  m.slot = 17;
  m.sample(a, 0, a, 0, 1, 0.016, true);
  pose(c, m, 0, {} as ClientContext, 0.016, 0, true, false, 0);
  assert.equal(m.alive, false);
  assert.equal(m.frozen, true);
  assert.equal(c.commands[17] & 8191, 17);
  assert.equal(c.commands[21], 1);
  assert.equal(c.commands[4] & 65535, m.body.start + m.body.count - 1);
});

test('overlapping men separate and turn, without moving simulation roots', () => {
  const a = man(),
    b = man(),
    contact = new Contact();
  b.id = 8;
  a.position[0] = -0.11;
  b.position[0] = 0.11;
  for (let j = 0; j < 30; j++) {
    contact.begin(0, 0);
    contact.add(a);
    contact.add(b);
    contact.finish(1 / 60);
  }
  assert.equal(a.position[0], -0.11);
  assert.equal(b.position[0], 0.11);
  assert.ok(0.22 + b.shiftX - a.shiftX > 0.5);
  assert.ok(a.squeeze * b.squeeze < 0);
  a.alive = false;
  a.chest = [-0.11, 0.2, 0];
  b.speed = 3;
  contact.begin(0, 0);
  contact.add(a);
  contact.add(b);
  assert.ok(b.trip > 0);
});
test('stagger responds independently to the struck joint and damps out', () => {
  const a = new Recoil(),
    b = new Recoil(),
    c = new Recoil();
  a.kick('head', 3, 1, 1);
  b.kick('leg', 3, -1, 1);
  c.kick('arm', 3, 1, 1);
  for (let j = 0; j < 5; j++) for (const s of [a, b, c]) s.advance(1 / 60);
  assert.ok(a.head > 2 * b.head && b.knee > 2 * a.knee && Math.abs(c.shoulder) > Math.abs(a.shoulder));
  for (let j = 0; j < 10; j++) a.advance(0.1);
  assert.equal(a.head, 0);
  assert.equal(a.knee, 0);
});
test('charging polearms get a second hand, while a seated unit keeps its hands free', () => {
  const v = view(),
    m = man(),
    c = { data, commands: new Uint32Array(COMMAND_WORDS) },
    ctx = {} as ClientContext;
  v.anim[0] = 2;
  m.outfit.stance = 'pole';
  m.sample(v, 0, v, 0, 1, 0.016, true);
  pose(c, m, 0, ctx, 0.016, 1, true, false, 0);
  assert.equal(c.commands[27], 2);
  assert.equal(m.drive, 1);
  pose(c, m, 0, ctx, 0.016, 1, true, false, 1);
  assert.equal(c.commands[27], 0);
  // The seat's number is the low byte. Above it are the height of the seat and of the floor (seated.ts).
  assert.equal(c.commands[22] & 255, 1);
});

test('the press drill keeps 120 animated soldiers inside fifteen metres', async () => {
  const { Drill } = await import('./drill.ts');
  const { PerspectiveCamera } = await import('three/webgpu');
  const camera = new PerspectiveCamera(60, 1.6);
  const drill = new Drill({ camera, params: new URLSearchParams('army=press') } as ClientContext, 600);
  const v = drill.view;
  assert.equal(v.count, 120);
  for (let j = 0; j < 120; j++) {
    drill.advance(1 / 60);
    for (let i = 0; i < v.count; i++) {
      assert.ok(Math.hypot(v.x[i], camera.position.y - v.y[i], v.z[i]) < 15);
      assert.equal(v.anim[i], 2);
    }
  }
});

test('the cue for a high attack reaches the apex before the release tick', () => {
  const m = man(),
    v = view(),
    c = { data, commands: new Uint32Array(COMMAND_WORDS) };
  v.anim[0] = 5;
  const update = (phase: number) => {
    v.phase[0] = phase;
    m.sample(v, 0, v, 0, 1, 0.016, false);
    pose(c, m, 0, {} as ClientContext, 0.016, 0, false, false, 0);
    return m.cycle;
  };
  const a = update(0.44),
    b = update(0.74);
  assert.ok(a > 0.59 && b - a < 0.1);
  assert.ok(update(0.99) > 0.97);
});

test('a unit-specific clip wins over a common stance and never leaks to other units', () => {
  const d = backup();
  const generic = { ...d.clips[0], name: 'pole_thrust', cls: 'pole', anim: 'thrust' };
  d.clips.push(generic, { ...generic, name: 'hook_pull', unit: 'hookman', cls: 'hookman' });
  const ordinary = man();
  ordinary.outfit.stance = 'pole';
  const hook = new Man(d, dressUp(d, lookOf('hookman', 0)), 9, 18, 0);
  assert.equal(hook.clips[7].name, 'hook_pull');
  assert.equal(new Man(d, ordinary.outfit, 10, 0, 0).clips[7].name, 'pole_thrust');
});

test('RMS speech curves open on voiced samples and close between words', async () => {
  const { envelope } = await import('./speech.ts');
  const pcm = new Float32Array(24000);
  for (let i = 4000; i < 10000; i++) pcm[i] = i % 2 ? 0.4 : -0.4;
  const curve = envelope(pcm, 24000);
  assert.equal(curve[9], 0);
  assert.ok(curve[14] > 0.85);
  assert.ok(curve[40] < 0.01);
  assert.equal(curve[60], 0);
});

test('changing only a pose can reuse the triangle stream, a different slot or fade cannot', async () => {
  const { DrawList } = await import('./crowd.ts');
  const list = new DrawList(100, 5, false);
  list.add(3, 1, 12);
  list.add(9, 1, 15);
  list.uploaded();
  list.clear();
  list.add(3, 1, 12);
  assert.equal(list.dirty, false);
  list.add(9, 1, 15);
  assert.equal(list.dirty, false);
  list.clear();
  list.add(3 | 4096, 1, 12);
  assert.equal(list.dirty, true);
  list.uploaded();
  list.clear();
  list.add(9, 1, 12);
  assert.equal(list.dirty, true);
});

test('the published specialist clips are selected for the snapshot actions in use', async (t) => {
  const { existsSync, readFileSync } = await import('node:fs');
  const path = new URL('../../../../assets/built/characters/army/motion.json', import.meta.url);
  if (!existsSync(path)) return t.skip('No built army pack');
  const { UNITS } = await import('../../../shared/constants.ts');
  const d = backup();
  d.clips = JSON.parse(readFileSync(path, 'utf8')).clips;
  d.clip = new Map(d.clips.map((c) => [c.name, c]));
  const actions = [
    ['hookman', 7, 'hook_pull'],
    ['siphoneer', 18, 'siphon_spray'],
    ['duelist', 3, 'duel_guard'],
    ['duelist', 5, 'duel_lunge'],
    ['duelist', 22, 'duel_salute'],
    ['surgeon', 17, 'drag_body'],
    ['surgeon', 18, 'surgeon_treat'],
    ['looter', 14, 'loot_grab'],
    ['netter', 10, 'net_throw'],
    ['lantern', 18, 'lamp_flash'],
    ['falconer', 10, 'falcon_loose'],
    ['porter', 10, 'porter_hurl'],
    ['censer', 18, 'censer_swing'],
    ['hornblower', 22, 'horn_blow'],
  ] as const;
  for (const [unit, anim, expected] of actions) {
    const m = new Man(d, dressUp(d, lookOf(unit, 43)), 1, UNITS.indexOf(unit), 43);
    m.anim = anim;
    m.speed = 1;
    pose({ data: d, commands: new Uint32Array(COMMAND_WORDS) }, m, 0, {} as ClientContext, 0.016, 0, true, false, 0);
    assert.equal(m.body.name, expected);
  }
});

test('a staged voice drives only the paired combat id and cancels on reset', async () => {
  const { Dialogue } = await import('./speech.ts'),
    { publish } = await import('../../stage/lines.ts');
  const ctx = { assets: { json: async () => ({ voice: {} }) } } as unknown as ClientContext;
  const d = new Dialogue(ctx);
  publish({
    mission: 'test',
    id: 'Test line',
    speaker: 'king',
    source: 'soldier',
    entity: 71,
    position: [0, 0, 0],
    tick: 0,
    duration: 1,
  });
  const t = performance.now() * 0.001 + 0.05;
  assert.ok(d.sample('king', 71, t) > 0);
  assert.equal(d.sample('king', 72, t), 0);
  assert.equal(d.sample('herald', 71, t), 0);
  publish(null);
  assert.equal(d.sample('king', 71, t), 0);
});

test('horse meshes use the matching hair, gallop and animated saddle track', async (t) => {
  const { existsSync, readFileSync } = await import('node:fs');
  const dir = new URL('../../../../assets/built/characters/army/', import.meta.url);
  if (!existsSync(new URL('army.json', dir))) return t.skip('No built army pack');
  const { Beast } = await import('./beasts.ts');
  const { bossLook } = await import('../../../shared/look.ts');
  const motion = JSON.parse(readFileSync(new URL('motion.json', dir), 'utf8'));
  const info = JSON.parse(readFileSync(new URL('army.json', dir), 'utf8'));
  const frames = readFileSync(new URL('motion.bin', dir));
  const d = {
    ...backup(),
    clips: motion.clips,
    frames: new Uint32Array(frames.buffer, frames.byteOffset, frames.byteLength / 4),
    skeletons: motion.skeletons.map((s: { parents: number[]; rest: number[][] }) => ({
      parents: s.parents,
      rest: Float32Array.from(s.rest.flat()),
    })),
  };
  d.clip = new Map(d.clips.map((c: import('./data.ts').Clip) => [c.name, c]));
  d.part = new Map(info.parts.map((p: import('./data.ts').Part, id: number) => [p.name, { ...p, id }]));
  const c = {
    data: d,
    alloc: () => 1,
    commands: new Uint32Array(COMMAND_WORDS),
    command: () => 0,
    commandCount: 0,
    budget: { live: 4 },
    solid: { add: () => true },
    shadow: { add: () => true },
    cards: { add: () => true },
  } as unknown as import('./crowd.ts').Crowd;
  const seed = bossLook(1, 'champion'),
    m = new Man(d, dressUp(d, lookOf('boss', seed)), 42, 16, seed);
  const beast = (m.beast = new Beast(c, m, false));
  assert.ok(beast.outfit.parts.some((p) => p.name === 'horse_tail'));
  assert.ok(!beast.outfit.parts.some((p) => p.name === 'horse_mane'));
  m.speed = 7;
  m.travel = 0.18;
  m.anim = 20;
  const positions = new Set<number>();
  for (let n = 0; n < 32; n++) {
    m.seatX = m.seatY = m.seatZ = 0;
    assert.equal(beast.draw(c, m, false, n, 1 / 30), true);
    assert.ok(m.seatY > 0.5 && m.seatY < 1);
    positions.add(m.seatY);
    pose({ data: d, commands: new Uint32Array(COMMAND_WORDS) }, m, 0, {} as ClientContext, 0.033, n / 30, n === 0, false, 0);
    assert.equal(m.cycle, beast.cycle);
  }
  assert.ok(positions.size > 20);

  // Same rider, a different suit of armour. Check the actual hips through the handoff and landing.
  const foot = bossLook(1, 'champion', true), fallen = new Man(d, dressUp(d, lookOf('boss', foot)), m.id, 16, foot);
  const rig = new Rig(d);
  rig.sample(m, 0);
  const last = rig.p[0].clone();
  fallen.thrownFrom(m);
  fallen.anim = 12;
  for (let n = 0; n <= 40; n++) {
    fallen.elapsed = n / 60;
    fallen.seatX = fallen.seatY = fallen.seatZ = 0;
    pose(c, fallen, 0, {} as ClientContext, 1 / 60, n / 60, !n, false, 0);
    rig.sample(fallen, n / 60);
    assert.ok(rig.p[0].distanceTo(last) < (n ? 0.15 : 0.001), 'saddle to grass at frame ' + n);
    last.copy(rig.p[0]);
  }
  assert.ok(last.y < 0.35);
  assert.equal(fallen.unseated, undefined);
});

test('the siphon sweep finishes on the arms after contact and yields to stagger', () => {
  const d = backup();
  d.clip.get('walk_a')!.layer = 'body';
  const spray = {
    ...d.clips[0],
    unit: 'siphoneer',
    anim: 'shoot',
    layer: 'full' as const,
    name: 'siphon_spray',
    loop: false,
    hit: 0.15,
    seconds: 2.4,
  };
  d.clips.push(spray);
  const m = new Man(d, dressUp(d, lookOf('siphoneer', 1)), 1, 21, 1),
    c = { data: d, commands: new Uint32Array(COMMAND_WORDS) };
  m.anim = 18;
  m.phase = 0.98;
  pose(c, m, 0, {} as ClientContext, 0.016, 0, true, false, 0);
  m.anim = 1;
  m.travel = 0.04;
  for (let i = 0; i < 60; i++) pose(c, m, 0, {} as ClientContext, 1 / 60, i / 60, false, false, 0);
  assert.equal(m.body.anim, 'walk');
  assert.equal(m.recovery?.name, 'siphon_spray');
  assert.ok(m.recoveryPhase > 0.54 && m.armMix === 1);
  m.anim = 11;
  pose(c, m, 0, {} as ClientContext, 0.016, 1, false, false, 0);
  assert.equal(m.recovery, undefined);
});

// The sword of an ordinary man stopped at the moment of the wound and went back, before one had seen it arrive (16 quad, 12.7 s). Only the specialists' arms went on.
test('the swing of an ordinary man goes through after the wound', () => {
  const d = backup(); for (const clip of d.clips) { if (clip.anim === 'attackHigh') { clip.hit = 0.48; clip.loop = false; clip.layer = 'full'; } else clip.layer = 'body'; }
  const m = new Man(d, dressUp(d, lookOf('manAtArms', 1)), 1, 1, 1), c = { data: d, commands: new Uint32Array(COMMAND_WORDS) }; m.anim = 5; m.phase = 0.98;
  pose(c, m, 0, {} as ClientContext, 0.016, 0, true, false, 0); const swing = m.body; assert.equal(swing.anim, 'attackHigh'); assert.ok(swing.hit);
  m.anim = 3; m.phase = 0; for (let i = 0; i < 6; i++) pose(c, m, 0, {} as ClientContext, 1 / 60, i / 60, false, false, 0);
  assert.equal(m.recovery?.name, swing.name); assert.ok(m.recoveryPhase > swing.hit! + 0.05, `at ${m.recoveryPhase} of it, the wound at ${swing.hit}`); assert.equal(m.armMix, 1);
  // With a pole in both hands his guard moves all of him: the blow itself stays and comes down before he goes back to it.
  for (const clip of d.clips) clip.layer = 'full'; const n = new Man(d, dressUp(d, lookOf('manAtArms', 1)), 2, 1, 1); n.anim = 5; n.phase = 0.98; pose(c, n, 0, {} as ClientContext, 0.016, 0, true, false, 0); n.anim = 3; n.phase = 0;
  for (let i = 0; i < 6; i++) pose(c, n, 0, {} as ClientContext, 1 / 60, i / 60, false, false, 0); assert.ok(n.blend < 0.1 && n.oldCycle > n.old.hit! + 0.05, `after a tenth of a second ${n.blend} of his guard, ${n.oldCycle} of the blow`);
  for (let i = 0; i < 30; i++) pose(c, n, 0, {} as ClientContext, 1 / 60, i / 60, false, false, 0); assert.equal(n.blend, 1);
});

test('men left in peace each find their own way to stand, and stop when a shot is fired', () => {
  const rest = (name: string) => ({ ...data.clip.get('idle_a')!, name, mood: 'rest', cls: 'pole' });
  const clips = ['stand_pole_a', 'stand_pole_b', 'stand_pole_c', 'stand_pole_d'].map(rest);
  const pack = { ...data, clips: [...data.clips, ...clips] };
  const outfit = { ...dressUp(data, lookOf('levy', 0)), stance: 'pole' as const };
  const men = Array.from({ length: 24 }, (_, i) => new Man(pack, outfit, i + 1, 0, 0));
  assert.ok(new Set(men.map((m) => m.rest(0.1)?.name)).size >= 3);
  const m = men[0],
    seen = new Set<string>();
  for (let i = 0; i < 400; i++) seen.add(m.rest(1)!.name);
  assert.equal(seen.size, 4);
  m.unease = 1;
  assert.equal(m.rest(0.1), undefined);
  const hook = new Man(pack, { ...outfit, look: { ...outfit.look, held: 'hook' as const } }, 3, 0, 0);
  for (let i = 0; i < 400; i++) assert.notEqual(hook.rest(1)!.name, 'stand_pole_c');
});
test('a guard relaxes although the simulation has him braced, and a fighter does not', () => {
  const v = view(),
    m = man();
  v.anim[0] = 3;
  m.staging = 3;
  m.sample(v, 0, v, 0, 1, 0.016, true);
  assert.equal(m.unease, 0);
  m.staging = 0;
  m.sample(v, 0, v, 0, 1, 0.016, false);
  assert.equal(m.unease, 1);
});
test('a man on patrol walks, he does not slide along on his knees', () => {
  assert.equal(seatOf(8), 0);
  for (let i = 0; i < 8; i++) assert.equal(seatOf(i), i);
});
test('nobody stands in the middle of a stride, whatever the game calls it, and the man on the treadmill walks on', () => {
  const run = (told: number, anim: number, dz: number, phase: number) => {
    const m = man(), a = view(), b = view(), ctx = { tier: 'low' } as never, c = { data, commands: new Uint32Array(4096) }, seen: number[] = [];
    for (const v of [a, b]) { v.pose = Uint8Array.of(told, told); v.anim[0] = anim; }
    for (let n = 0; n < 60; n++) {
      b.z[0] = a.z[0] + dz; b.phase[0] = (a.phase[0] + phase) % 1;
      for (let t = 0; t < 2; t++) { m.sample(b, 0, a, 0, (t + 1) / 2, 1 / 60, !n && !t); pose(c, m, 0, ctx, 1 / 60, n / 30, !n && !t, false, seatOf(told)); seen.push(m.cycle); }
      a.z[0] = b.z[0]; a.phase[0] = b.phase[0];
    }
    return { clip: m.body, m, went: seen[seen.length - 1] - seen[60] };
  };
  const stands = run(8, 1, 0, 0), held = run(0, 2, 0, 0.03), walks = run(8, 1, 0.05, 0.03), mill = run(8, 1, 0, 0.034);
  assert.ok(!stands.clip.stride, `he looks on: ${stands.clip.name}`);
  assert.equal(held.clip, held.m.clips[3], 'who gets no further stands on his guard');
  assert.equal(walks.clip, walks.m.clips[1], 'who walks walks');
  assert.equal(mill.clip, mill.m.clips[1]);
  assert.ok(mill.went > 0.4, `his legs go: ${mill.went}`);
});
test('every contingent has its own outline far away', async () => {
  const { outline } = await import('./ranks.ts');
  const { CONTINGENTS, HOUSES_OF, packLook } = await import('../../../shared/look.ts');
  const common = CONTINGENTS.map((c) => {
    const seen = new Map<number, number>();
    for (const unit of ['levy', 'manAtArms', 'spearman', 'sergeant'] as const)
      for (const house of HOUSES_OF[c])
        for (let i = 0; i < 120; i++) {
          const { body } = outline(lookOf(unit, packLook(1, house, i * 8)), true);
          seen.set(body, (seen.get(body) ?? 0) + 1);
        }
    const [body, n] = [...seen].sort((a, b) => b[1] - a[1])[0];
    return { c, body, share: n / [...seen.values()].reduce((a, b) => a + b) };
  });
  const five = common.slice(0, 5);
  assert.equal(new Set(five.map((x) => x.body)).size, 5);
  for (const x of five) assert.ok(x.share > 0.4, `${x.c} ${x.share}`);
});
test('a horse whose middle is on a kerb is drawn on the ground its hooves have, and on a bank or a wall where the game has it', () => {
  const on = (top: (x: number, z: number) => number) => {
    const m = man(), a = view(), world = { floorBelow: (x: number, z: number, most: number) => { const y = top(x, z); return y <= most ? y : -9; } }; a.x[0] = a.z[0] = a.yaw[0] = 0; a.y[0] = top(0, 0);
    const seen: number[] = []; for (let n = 0; n < 60; n++) { m.sample(a, 0, a, 0, 1, 1 / 60, !n); m.hooves(world, 1 / 60, n % 4 === 0); seen.push(m.position[1]); }
    for (let n = 1; n < 60; n++) assert.ok(Math.abs(seen[n] - seen[n - 1]) < 0.06, `${seen[n - 1]} to ${seen[n]} in one picture`); assert.ok(Math.abs(m.vy) < 0.01, `he does not fall: ${m.vy}`);
    return m.position[1];
  };
  assert.ok(Math.abs(on((_x, z) => (Math.abs(z) < 0.2 ? 0.27 : 0))) < 0.01, 'over a kerb');
  assert.ok(Math.abs(on((_x, z) => -z * 0.3)) < 0.01, 'on a slope');
  assert.ok(Math.abs(on((_x, z) => (z < 0.3 ? 0.4 : 0)) - 0.4) < 0.01, 'with its hind hooves over a step');
  assert.ok(Math.abs(on((_x, z) => (Math.abs(z) < 0.4 ? 1.2 : 0)) - 1.2) < 0.01, 'on something higher than a step');
});

test('a soldier shields his head in the pose commands without changing the action clock', async () => {
  const { Course } = await import('../../../shared/course.ts');
  const course = new Course({});
  course.state.calls = [{ id: 1, from: 30, hit: 90, at: [3, 2, 2], out: [3, 10, 2], radius: 1, force: 1, kind: 'above' }];
  const m = man(), a = view(), c = { data, commands: new Uint32Array(COMMAND_WORDS) };
  const ctx = { level: { world: { course } }, alpha: 1 } as unknown as ClientContext;
  for (let i = 30; i <= 115; i++) {
    course.now = i;
    m.sample(a, 0, a, 0, 1, 1 / 30, i === 30);
    pose(c, m, 0, ctx, 1 / 30, i / 30, i === 30, false, 0);
  }
  assert.ok(m.coverWeight > 0.8);
  assert.equal(m.anim, 1);
  assert.ok(c.commands[30] !== 0);
  a.anim[0] = 5;
  m.sample(a, 0, a, 0, 1, 1 / 30, false);
  pose(c, m, 0, ctx, 1 / 30, 4, false, false, 0);
  assert.equal(m.coverWeight, 0);
  assert.equal(m.anim, 5);
});

test('a stand sharing both views samples the same pose as two identical snapshots', () => {
  const shared = man(), copied = man(), v = view();
  for (let i = 0; i < 60; i++) {
    v.x[0] += 0.08;
    v.yaw[0] = i < 30 ? 3.1 : -3.1;
    v.phase[0] = (i % 20) / 20;
    v.anim[0] = i < 40 ? 1 : death;
    shared.sample(v, 0, v, 0, 0.4, 1 / 60, !i);
    copied.sample(v, 0, structuredClone(v), 0, 0.4, 1 / 60, !i);
    for (const key of ['position', 'last', 'yaw', 'phase', 'speed', 'travel', 'turn', 'elapsed', 'alive'] as const)
      assert.deepEqual(shared[key], copied[key], key);
  }
});
