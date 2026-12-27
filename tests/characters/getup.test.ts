// Getting up: palms, knees and feet that carry stay where they are, he never floats, and it takes as long as it takes a man (reports/critique/physical-2.md, 1).
import { gait } from '../../src/shared/gait.ts';
import { real } from '../../tools/characters/physical/real.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { GetUp } from '../../src/client/characters/physical/getup.ts';
import { J, newPose } from '../../src/client/characters/physical/parts.ts';
import { Recovery } from '../../src/client/characters/physical/recovery.ts';
import { qeuler } from '../../src/client/characters/players/maths.ts';
import { Pose } from '../../src/client/characters/players/skeleton.ts';
import { ready } from '../../tools/characters/physical/course.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
const rises = (go: string, n = '12', seed = '3') => { const r = spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', 'tools/characters/physical/rises.mjs', n, seed], { env: { ...process.env, GO: go, JSON_: '1' }, encoding: 'utf8', timeout: 120_000 }), line = r.stdout.split('\n').find((l) => l.startsWith('ROWS ')); assert.ok(line, r.stderr.slice(0, 500)); return JSON.parse(line.slice(5)) as { to: string; time: number; gap: number; air: number; sink: number; slip: number; jump: number; palm: number; way: string; bad: string; wrong: number }[]; };
test('he gets up over hands, knees and feet that hold', { skip }, () => {
  // 24 more falls: one sample of twelve once hid that all of him jumped up to 34 cm when a knee left the ground.
  const rows = [...rises('0'), ...rises('0', '24', '1')]; assert.ok(rows.some((r) => r.way === 'hands') && rows.some((r) => r.way !== 'hands'), 'more than one way');
  for (const r of rows) { assert.equal(r.bad, ''); /* in the game's own time now (bodies.ts): 0.8 to 1.2 s until he stands bent, and then he straightens */ assert.ok(r.time >= 1.15 && r.time <= 2.4, `${r.to}: ${r.time} s`); assert.ok(r.slip < 0.03, `${r.to}: slides ${r.slip} m`); assert.ok(r.gap < 0.13 && r.air < 0.45, `${r.to}: ${r.gap} m off the ground, ${r.air} s`); assert.ok(r.sink < 0.2, `${r.to}: ${r.sink} m in the ground`); assert.ok(r.jump < 0.24, `${r.to}: a joint goes ${r.jump} m in one picture`); assert.ok(r.wrong < 0.02, `${r.to}: a knee bends the wrong way for ${r.wrong} s`); }
});
test('whoever wants to run is off within 1.4 s, never under 0.8, and his feet do not slide before', { skip }, () => { for (const r of rises('1')) { assert.equal(r.bad, ''); assert.ok(r.time >= 0.8 && r.time <= 1.4, `${r.to}: ${r.time} s`); assert.ok(r.slip < 0.04, `${r.to}: slides ${r.slip} m`); assert.ok(r.wrong < 0.02, `${r.to}: a knee bends the wrong way for ${r.wrong} s`); } });

test('player pushes off a knee, can shoulder the gun before standing, and takes longer at rest', { skip }, async () => {
  const { rig } = await ready('assets/built/characters/players');
  const want = new Pose(), from = new Pose();
  // The physical rig uses the first 28 bones of the player skeleton.
  const fallen = newPose(), target = newPose();
  const copy = (out: typeof fallen, pose: Pose) => {
    out.p.set(pose.p.subarray(0, out.p.length));
    out.q.set(pose.q.subarray(0, out.q.length));
  };
  rig.solve(want);
  from.root[1] = 0.13 - rig.rest[1];
  for (const pitch of [-Math.PI / 2, Math.PI / 2]) for (const hz of [60, 30, 15]) {
    qeuler(from.local, 0, 0, pitch, 0);
    rig.solve(from);
    copy(fallen, from);
    for (const mode of ['rest', 'run', 'aim']) {
      const up = new GetUp(rig, 1, true), dt = 1 / hz;
      copy(target, want);
      up.begin(fallen, target, 0, 0, 0, 0, true, null);
      let t = 0, push = 0, sight = 0, knee = Infinity;
      while (up.time >= 0 && t < 3) {
        t += dt;
        const speed = mode === 'run' ? 1.5 : 0;
        want.root[2] = -speed * t;
        rig.solve(want);
        copy(target, want);
        up.step(dt, target, 0, 0, -speed * t, 0, 0, -speed, +(mode === 'aim'));
        const low = Math.min(up.out.p[J.calfL * 3 + 1], up.out.p[J.calfR * 3 + 1]);
        if (up.carried && !push) push = t;
        if (up.sights >= 0.5 && !sight && low < 0.13) sight = t;
        if (t >= 0.65 && t <= 0.95) knee = Math.min(knee, low);
      }
      const label = `${mode} ${hz} Hz, pitch ${pitch}: knee ${knee}, sight ${sight}, push ${push}, end ${t}`;
      if (mode === 'rest') assert.ok(Math.abs(t - 1.85) <= dt + 1e-6, label);
      else {
        assert.ok(push >= 0.9 && push <= 1 && knee < 0.13, label);
        if (mode === 'aim') assert.ok(sight > 0 && sight < 0.86, label);
        else assert.ok(t <= 1.2 + 1e-6, label);
      }
      want.root[2] = 0;
      rig.solve(want);
    }
  }
});

test('the first hurt step yields more, with both ankles still on target', { skip }, async () => {
  const { rig } = await ready('assets/built/characters/players');
  function drop(hurt: boolean) {
    const recovery = new Recovery(), pose = new Pose();
    for (let i = 0; i < 9; i++) {
      pose.root.fill(0);
      pose.local.fill(0);
      for (let j = 3; j < pose.local.length; j += 4) pose.local[j] = 1;
      rig.solve(pose);
      const at = pose.p.slice();
      recovery.step(1 / 60, rig, pose, [i >= 2, false], i === 0, hurt, 0);
      for (const j of [J.footL, J.footR]) for (let k = j * 3; k < j * 3 + 3; k++) assert.ok(Math.abs(pose.p[k] - at[k]) < 0.005);
    }
    return -pose.root[1];
  }
  assert.ok(drop(true) > drop(false) + 0.02);
});

test('from the belly the last palm stays on the ground until the boot carries him', { skip: existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here' }, async () => {
  const P = GetUp.prototype as unknown as { heights(): void }, was = P.heights, on = gait.on; let both = 0, way = '';
  P.heights = function (this: { way: string; legs: { how: string; u: number }[]; arms: { how: string; u: number }[] }) { was.call(this); way = this.way; if (this.legs.some((l) => l.how === 'foot' && l.u >= 1) && this.arms.some((l) => l.how === 'palm' && l.u >= 0.99)) both++; };
  gait.on = true; let seen = 0;
  try { for (const [cause, from] of [['car', 180], ['car', 270], ['blast', 180], ['horse', 90]] as const) { both = 0; way = ''; await real(cause, from, 1, {}); if (way !== 'hands') continue; seen++; assert.ok(both / 60 >= 0.08, `${cause} from ${from}: boot and palm carry him together for ${(both / 60).toFixed(2)} s`); } } finally { P.heights = was; gait.on = on; }
  assert.ok(seen >= 3, `only ${seen} got up from the belly`);
});

test('beside a cliff no foot, knee or hand is set on top of the rock', { skip }, async () => {
  // The terrain answers with its own height, whatever height was asked for: beside a steep bank that is its top. Not seen in a game yet.
  const { rig } = await ready('assets/built/characters/players'), want = new Pose(), from = new Pose(), fallen = newPose(), target = newPose();
  const copy = (out: typeof fallen, pose: Pose) => { out.p.set(pose.p.subarray(0, out.p.length)); out.q.set(pose.q.subarray(0, out.q.length)); };
  rig.solve(want); copy(target, want); from.root[1] = 0.13 - rig.rest[1];
  for (const pitch of [-Math.PI / 2, Math.PI / 2]) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, nx = Math.sin(a), nz = Math.cos(a), up = new GetUp(rig, 1, false);
    const cliff = { floor: (x: number, z: number) => (x * nx + z * nz > 0.35 ? 48 : 0), grip: () => 1, near: () => 0 };
    qeuler(from.local, 0, 0, pitch, 0); rig.solve(from); copy(fallen, from); up.begin(fallen, target, 0, 0, 0, 0, false, cliff);
    for (let t = 0; up.time >= 0 && t < 3; t += 1 / 60) {
      up.step(1 / 60, target, 0, 0, 0, 0, 0, 0, 0);
      for (const j of [J.calfL, J.calfR, J.footL, J.footR, J.handL, J.handR]) assert.ok(up.out.p[j * 3 + 1] < 2, `pitch ${pitch}, cliff ${k}: joint ${j} at ${up.out.p[j * 3 + 1]} m after ${t.toFixed(2)} s`);
      for (const l of (up as unknown as { legs: { y: number }[] }).legs) assert.ok(l.y < 1, `pitch ${pitch}, cliff ${k}: a foot is sent to ${l.y} m after ${t.toFixed(2)} s`);
    }
  }
});
