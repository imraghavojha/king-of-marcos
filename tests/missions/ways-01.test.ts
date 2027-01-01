import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { blockedOn, on } from '../../src/sim/mover.ts';

// Every way on which mission 1 leads a rider has room for the whole horse and whoever sits on it, along its whole length, with the cars that people have left there.
const built = existsSync('assets/built/' + INDEX_PATH);
test('the ways of the riders in mission 1 go through no wall and no car', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { levelFor } = await import('../../tools/lab/level.ts'), { Session } = await import('../../src/lab/session.ts');
  const { WAYS, RIDES } = await import('../../content/missions/01-quiet-hours/places.ts'), { dress } = await import('../../content/missions/01-quiet-hours/dropped.ts');
  const level = await levelFor('01-quiet-hours'), { game } = new Session({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: 'run' }, level());
  dress(game.runtime as unknown as Parameters<typeof dress>[0]);
  for (let i = 0; i < 5; i++) game.tick();
  const found = Object.entries(WAYS).map(([name, w]) => [name, blockedOn(game, w, -32.2)] as const).filter(([, at]) => at);
  assert.deepEqual(found, []);
  // And nobody who comes out of building 3, or stands before the shutter, sees where they begin and end.
  for (const [, , name] of RIDES)
    for (const s of [0, WAYS[name].length])
      for (const [x, z] of [[3588.5, -321.5], [3588.8, -326]]) {
        const p = on(WAYS[name], s), y = -30.6, d = Math.hypot(p.x - x, p.z - z), up = [0.2, 1.4].map((h) => Math.min(d, game.world.ray(x, y, z, (p.x - x) / d, (-32.2 + h - y) / d, (p.z - z) / d, d) >= 0 ? 0 : d));
        assert.ok(Math.max(...up) === 0, `${name} at ${s.toFixed(0)} m can be seen from ${x} ${z}`);
      }
});

test('the pickup on the bend and the neighbour leaving the lot give each trunk 20 cm beyond the bodywork', async () => {
  const { stepVehicle, handling } = await import('../../src/shared/vehicle.ts');
  const { along, on } = await import('../../content/missions/01-quiet-hours/places.ts');
  const { roadBeacon } = await import('../../content/missions/01-quiet-hours/drive.ts');
  const { DEPARTURE, DEPARTURE_YAW, GETAWAY } = await import('../../content/missions/01-quiet-hours/dropped.ts');
  const bend = along([2672, -32, -450]).s;
  for (const kind of ['pickup', 'suburban'] as const) {
    const road = kind === 'pickup', spec = handling[kind], [x, z, radius] = road ? [2689.3, -437.5, 0.35] : [3610.5, -367.5, 0.07];
    const { at, yaw } = road ? on(bend - 105) : { at: DEPARTURE, yaw: DEPARTURE_YAW };
    let v: import('../../src/shared/vehicle.ts').DrivingState = {
      id: 0, kind, position: [at[0], 0, at[2]], rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], velocity: [0, 0, 0],
      health: 500, speed: 0, yaw, steer: 0, wheelSpin: 0, occupants: road ? [0] : [],
    };
    // Follow the beacon with the lab driver's steering and the getaway with patrol's steering.
    // Flat road here isolates the route. Check the corners as well as the centre at every tick.
    let gap = Infinity, passed = false;
    for (let seq = 0; seq < 350; seq++) {
      const [px,, pz] = v.position, dx = x - px, dz = z - pz, a = v.yaw;
      const side = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - spec.width;
      const end = Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) - spec.length;
      gap = Math.min(gap, Math.hypot(Math.max(0, side), Math.max(0, end)) - radius);
      const s = road ? along(v.position, bend - 105).s : 0;
      if (road ? s > bend : Math.hypot(px - GETAWAY[0][0], pz - GETAWAY[0][2]) < 6) { passed = true; break; }
      const target = road ? roadBeacon(s) : GETAWAY[0], angle = a - Math.atan2(px - target[0], pz - target[2]);
      const error = Math.atan2(Math.sin(angle), Math.cos(angle));
      const moveX = Math.max(-1, Math.min(1, error * 2)), moveY = road ? +(Math.hypot(v.velocity[0], v.velocity[2]) <= 16) : +(v.speed < 10);
      v = stepVehicle(v, { seq, yaw: a, pitch: 0, moveX, moveY, buttons: 0, weaponSlot: 0 });
    }
    assert.ok(passed && gap >= 0.2, kind + ' passed ' + passed + ', gap ' + gap);
  }
});

test('every runner lane clears the trunks and posts between the car row and the garden', async () => {
  const { RUNNERS, runner } = await import('../../content/missions/01-quiet-hours/crowd.ts');
  // Sample each lane after the bends and the limits on shoulder room are applied.
  const stems = [[3610.52, -367.54, 0.07], [3570.71, -342.21, 0.07], [3556.79, -342.86, 0.05], [3553.57, -345.71, 0.06]];
  for (const [n, r] of RUNNERS.entries()) {
    if (!['left', 'pool', 'yard', 'corner'].includes(r.way)) continue;
    for (let frame = 0; frame < 3600; frame++) {
      const q = runner(n, r.from + frame / 60);
      if (!q) break;
      for (const [x, z, radius] of stems)
        assert.ok(Math.hypot(q.at[0] - x, q.at[2] - z) > radius + 0.3, `runner ${n} (${r.way}) at ${x}, ${z}`);
    }
  }
});

test('whoever drops from the balcony and comes in again below is led out, and not up the stairs again', { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
  const { levelFor } = await import('../../tools/lab/level.ts'), { Session } = await import('../../src/lab/session.ts'), level = await levelFor('01-quiet-hours');
  for (const act of ['home', 'run']) {
    const { game } = new Session({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act }, level()), me = game.s.players[0], mate = () => game.s.people.find((p) => p.id === 'mate')!;
    for (let i = 0; i < (act === 'home' ? 760 : 60); i++) game.tick();
    me.position = [3508.5, -31.86, -278.2]; me.velocity = [0, 0, 0];
    let met = 0, high = -99;
    for (let i = 0; i < 1500; i++) {
      game.tick(); const [x, y, z] = mate().position, d = Math.hypot(x - me.position[0], z - me.position[2]);
      if (!met && Math.abs(y - me.position[1]) < 0.6 && d < 8) met = i + 1;
      // Eight seconds beside somebody who does not move, and he waits: a step, and he goes on.
      if (met && i === met + 60) me.position = [3509.6, -31.86, -278.2];
      if (met) high = Math.max(high, y);
    }
    const [x, y, z] = mate().position;
    assert.ok(met && met < 1200, `${act}: he comes down to him: ${met}`);
    assert.ok(high < -31, `${act}: he goes up again to ${high.toFixed(1)}`);
    assert.ok(x > 3511 && Math.abs(y + 31.86) < 0.6, `${act}: he waits at ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}`);
    // Whoever goes after him now gets out into the yard: he knows the passage, and runs at no locked door.
    // The same words of guide.ts in both acts: once is enough, and seen in both on 31 December.
    if (act === 'home') continue;
    // After that long he waits for the first step.
    me.position = [3511.3, -31.86, -278.2];
    const steps: number[][] = [];
    let out = 0;
    for (let i = 0; i < 1500 && !out; i++) {
      me.health = 100;
      game.tick();
      const at = mate().position, last = steps.at(-1);
      if (!last || Math.hypot(last[0] - at[0], last[2] - at[2]) > 0.4) steps.push([...at]);
      for (let left = 0.13; steps.length > 6 && left > 0;) {
        const [X, Y, Z] = steps[0], d = Math.hypot(X - me.position[0], Z - me.position[2]), go = Math.min(d, left);
        if (d < 0.05) { steps.shift(); continue; }
        me.position = [me.position[0] + ((X - me.position[0]) / d) * go, game.world.groundHeight(X, Z, Y + 0.5), me.position[2] + ((Z - me.position[2]) / d) * go];
        left -= go;
      }
      if (me.position[0] > 3545) out = i + 1;
    }
    assert.ok(out, `${act}: nobody leads him out of the west wing: he is at ${me.position.map((v) => v.toFixed(1))}, the friend at ${mate().position.map((v) => v.toFixed(1))}`);
  }
});
