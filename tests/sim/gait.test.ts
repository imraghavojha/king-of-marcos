import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { BACKWARDS, drive, facing, gait, PACE, PUSH, SIDEWAYS, steepness } from '../../src/shared/gait.ts';
import { Button as B } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

// The numbers themselves are a matter of taste and stand in gait.ts. This holds whatever they are: nobody is flung about, nobody
// goes faster than his pace, and who lets go of the keys stands still.
const dt = 1 / 30, size = (v: readonly number[]) => Math.hypot(v[0], v[2]);
const having = <T>(run: () => T): T => run();
/** One player on an empty field. Returns his speed after every tick. */
function runs(ticks: number, input: (t: number) => { buttons?: number; moveX?: number; moveY?: number }) {
  const g = new Game(config(), { mission: arena() }), p = g.s.players[0], speeds: number[] = [];
  let last = [...p.position];
  for (let t = 0; t < ticks; t++) {
    Object.assign(g.s.kit[0].frame, { buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0 }, input(t));
    g.tick();
    speeds.push(Math.hypot(p.position[0] - last[0], p.position[2] - last[2]) / dt);
    last = [...p.position];
  }
  return { speeds, p };
}

test('everybody walks the new way, on the server too, and only alone the address brings back the old one', () => {
  assert.equal(gait.on, true);
  const ask = (code: string) => execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', `${code}; const { PROTOCOL } = await import('./src/shared/codec.ts'); console.log((await import('./src/shared/gait.ts')).gait.on, PROTOCOL)`], { encoding: 'utf8' }).trim().split(' ');
  const [on, server] = ask('0');
  assert.equal(on, 'true');
  assert.equal(ask(`globalThis.location = { search: '?mission=yard&gait=1' }`)[0], 'false');
  // The worker of solo play has the query as its name. If the two disagree, everybody is pulled back at every step.
  assert.equal(ask(`globalThis.name = '?gait=1'`)[0], 'false');
  assert.equal(ask(`globalThis.location = { search: '?gait=10' }`)[0], 'true');
  // In a room the address changes nothing, and page and server know each other as the same version.
  for (const search of ['?host=01-quiet-hours&gait=1', '?gait=1&join=ABCDE', '?join=ABCDE']) assert.deepEqual(ask(`globalThis.location = { search: '${search}' }`), ['true', server]);
});
test('from any speed to any other he gets there, and on the way legs push no harder than they can', () => {
  const wants = [[0, 0], [PACE.walk, 0], [0, PACE.sprint], [-PACE.sprint, 0], [PACE.jog * 0.6, -PACE.jog * 0.8]];
  for (const from of wants) for (const to of wants) for (const grip of [1, 0.4]) {
    const v: [number, number, number] = [from[0], -3, from[1]], top = Math.max(Math.hypot(...from), Math.hypot(...to));
    let ticks = 0;
    for (; ticks < 300 && (v[0] !== to[0] || v[2] !== to[1]); ticks++) {
      // He brakes harder the faster he is.
      const [x, , z] = v, hardest = Math.max(PUSH.start, PUSH.bend, (PUSH.brake + PUSH.harder * size(v)) * PUSH.back);
      drive(v, to[0], to[1], grip, dt);
      assert.ok(Math.hypot(v[0] - x, v[2] - z) <= hardest * grip * dt + 0.02, `a jerk from ${from} to ${to}`);
      assert.ok(Math.hypot(v[0] - to[0], v[2] - to[1]) <= Math.hypot(x - to[0], z - to[1]) + 1e-9, 'never away from it');
      assert.ok(size(v) <= top + 1e-9, `faster than both: ${size(v)} from ${from} to ${to}`);
    }
    assert.ok(ticks < 300, `still ${v} on the way from ${from} to ${to}`);
    assert.equal(v[1], -3, 'falling is not his legs');
  }
});
test('sideways, backwards and uphill are slower, and nothing in between is faster or jumps', () => {
  assert.equal(facing(1), 1);
  assert.ok(Math.abs(facing(0) - SIDEWAYS) < 1e-9 && Math.abs(facing(-1) - BACKWARDS) < 1e-9);
  for (let a = -1; a < 1; a += 0.01) assert.ok(facing(a) >= BACKWARDS - 1e-9 && facing(a + 0.01) >= facing(a) - 1e-9 && facing(a + 0.01) - facing(a) < 0.01, `${a}`);
  assert.equal(steepness(0), 1);
  for (let r = -2; r < 2; r += 0.05) assert.ok(steepness(r) <= 1 && steepness(r) >= 0.3 && steepness(r) >= steepness(r + (r < 0 ? -0.05 : 0.05)), `${r}`);
  // Up it is the legs, down it is the care he takes, and both cost a sprinter more than somebody who walks.
  for (const rise of [0.6, -0.6]) assert.ok(steepness(rise, PACE.sprint) < steepness(rise, PACE.jog) && steepness(rise, PACE.jog) < steepness(rise, PACE.walk), `${rise}`);
  assert.ok(steepness(-0.6) < steepness(0.6), 'down the stairs he is more careful than up');
});
test('in the game he reaches each pace and no more, and stands still soon after the keys are up', () => having(() => {
  for (const [name, buttons, pace] of [['jog', 0, PACE.jog], ['sprint', B.sprint, PACE.sprint], ['aim', B.aim, PACE.aim], ['crouch', B.crouch, PACE.crouch]] as const) {
    const { speeds } = runs(150, (t) => (t < 90 ? { moveY: 1, buttons } : {}));
    assert.ok(Math.abs(speeds[85] - pace) < 0.05 * pace, `${name}: ${speeds[85]} for ${pace}`);
    assert.ok(Math.max(...speeds) < 1.05 * pace, `${name}: ${Math.max(...speeds)}`);
    // As far as braking takes, and the soft end of it.
    const slid = speeds.slice(90).reduce((s, v) => s + v * dt, 0);
    assert.ok(slid < pace ** 2 / (2 * PUSH.brake) + 0.5, `${name} slides on for ${slid} m`);
    assert.equal(speeds.at(-1), 0, name);
  }
}));
test('a man at full sprint takes a bend and does not stop dead for it', () => having(() => {
  const { speeds } = runs(80, (t) => (t < 60 ? { moveY: 1, buttons: B.sprint } : { moveX: 1, buttons: B.sprint })), least = Math.min(...speeds.slice(60, 75));
  assert.ok(least > 1, `${least} m/s round the corner`);
}));

test('a slide keeps the way he runs, whatever the stick says in that moment', () => {
  for (let turn = 0; turn < 12; turn++) {
    const g = new Game(config(), { mission: arena() }), p = g.s.players[0], yaw = turn * Math.PI / 6;
    for (let t = 0; t < 60; t++) { Object.assign(g.s.kit[0].frame, { buttons: B.sprint, moveX: 0, moveY: 1, yaw: 0, pitch: 0 }); g.tick(); }
    const was = [p.velocity[0], p.velocity[2]], pace = Math.hypot(...was);
    Object.assign(g.s.kit[0].frame, { buttons: B.sprint | B.crouch, yaw }); g.tick();
    assert.equal(p.stance, 'slide', `${turn}`);
    const along = (p.velocity[0] * was[0] + p.velocity[2] * was[1]) / pace / size(p.velocity);
    assert.ok(along > 0.81, `turned by ${turn * 30} degrees he went ${along}`);
  }
});
