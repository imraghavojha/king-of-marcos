// He gallops into knights on their horses, on a real line. The room lets his horse meet theirs (tests/sim/driving/riders.test.ts). His own machine has to expect the same, with
// the riders where they will be by then: or his horse is through them on his screen, and pulled back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type InputFrame } from '../../src/shared/types.ts';
import { spawn } from '../../src/sim/army.ts';
import { arena } from '../sim/arenas.ts';
import { Evening, LINES } from './friends.ts';

/** `yaw`: how three of them stand across his way. `rides`: metres a second at which they come towards him. */
async function field(ping: 80 | 150, seed: number, yaw: number, rides: number, hand: (t: number, fast: number) => Partial<InputFrame>, seconds: number) {
  const e = new Evening(LINES[ping], seed, { mission: arena({ setup: [{ vehicle: 'horse', at: [1.2, 0, 0], yaw: 0 }] as never }) });
  try {
    await e.arrive('arena'); await e.arrive();
    for (const f of e.friends) f.hand = () => ({});
    await e.run(1);
    const { s } = e.game, v = s.vehicles[0], rider = e.friends[0], a = s.army;
    rider.steps = 0; rider.hand = (t) => ({ buttons: t > 5 && t < 9 ? B.use : 0 });
    await e.run(3);
    assert.equal(s.players[0].vehicle, v.id, 'he sits on it');
    rider.hand = () => ({});
    v.position = [0, 0, 30]; s.players[1].position = [30, 0, 30];
    for (const x of [-2.4, 0, 2.4]) spawn(e.game, { unit: 'cavalry', at: [x, 0, 0], yaw, fixed: true } as never);
    const n = a.view.count; for (let i = 0; i < n; i++) { a.passive[i] = 1; a.hp[i] = 1e6; }
    const places = [...Array(n).keys()].map((i) => [a.view.x[i], a.view.z[i]]);
    await e.run(2.5);
    for (const f of e.friends) { f.pulls.length = 0; f.steps = 0; }
    // Test hook: PLAIN=1 is the player's machine as it was, with the riders where the last answer had them.
    if (process.env.PLAIN) (rider.mirror.drive as unknown as { before?: unknown }).before = undefined;
    rider.hand = (t) => hand(t, Math.hypot(v.velocity[0], v.velocity[2]));
    let least = Infinity, slow = Infinity;
    for (let t = 0; t < seconds * 30; t++) {
      const b = a.view;
      for (let i = 0; i < n; i++) { a.herd[i] = 1; if (rides) { b.x[i] = places[i][0]; b.z[i] = Math.min(24, places[i][1] + (rides * t) / 30); b.yaw[i] = yaw; } s.players[0].health = 100; v.health = 500; }
      await e.run(1 / 30);
      for (let i = 0; i < n; i++) least = Math.min(least, Math.hypot(b.x[i] - v.position[0], b.z[i] - v.position[2]));
      if (least < 2.2) slow = Math.min(slow, Math.hypot(v.velocity[0], v.velocity[2]));
    }
    const pulls = rider.pulls.filter((p) => p.why === 'at the wheel');
    const out = { least, slow, end: v.position[2], n: pulls.length, over: pulls.filter((p) => p.metres > 0.3).length, worst: Math.max(0, ...pulls.map((p) => p.metres)), on: s.players[0].vehicle !== null, lines: pulls.filter((p) => p.metres > 0.15).map((p) => `${p.metres.toFixed(2)} m at ${p.at}, ${p.first}`) };
    if (process.env.SAY) console.log(ping, yaw.toFixed(2), rides, JSON.stringify(out));
    return out;
  } finally { e.time.restore(); }
}
for (const ping of [80, 150] as const) for (const [how, yaw, rides] of [['stand across his way', Math.PI / 2, 0], ['ride towards him', Math.PI, 5]] as const) {
  // At a trot his horse is stopped. Where they meet at 29 km/h and more it falls, and he flies: that is the second case (sim/tumble.ts). They walk about at five metres a second themselves.
  if (!rides) test(`at ${ping} ms he trots into three knights who ${how}: his own machine stops him where the room does`, async () => {
    const o = await field(ping, 5, yaw, rides, (_, fast) => ({ moveY: fast < 2.2 ? 0.5 : 0 }), 16);
    assert.ok(o.on && o.least < 2.6, `they never met: ${o.least.toFixed(1)} m`);
    assert.ok(o.worst < 0.75 && o.over <= 3, `${o.over} corrections of more than 30 cm, the worst ${o.worst.toFixed(2)} m\n${o.lines.join('\n')}`);
  });
  test(`at ${ping} ms he gallops into three knights who ${how}: he is thrown, and until then his own machine has him where the room does`, async () => {
    const o = await field(ping, 5, yaw, rides, () => ({ moveY: 1, buttons: B.sprint }), 6);
    assert.ok(!o.on && o.least < 2.6, `nobody fell: ${o.least.toFixed(1)} m`);
    assert.ok(o.worst < 0.75 && o.over <= 3, `${o.over} corrections of more than 30 cm, the worst ${o.worst.toFixed(2)} m\n${o.lines.join('\n')}`);
  });
}
