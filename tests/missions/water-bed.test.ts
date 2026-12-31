import assert from 'node:assert/strict';
import test from 'node:test';
import { AIDS, along } from '../../content/missions/07-high-water/places.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('07-high-water');
const begin = (act: string, players = 1) => {
  const g = new Game({ seed: 5, mission: '07-high-water', players: (['raghav', 'aadin', 'mohit', 'dhruv'] as const).slice(0, players).map((character, id) => ({ id, name: '', character })) }, level());
  startAt(g, act);
  return g;
};
/** Stands there, cannot be hurt, and makes a noise with every other second. */
function hold(g: Game, seconds: number, at: Vec3, until: () => boolean = () => false) {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    for (const p of g.s.players) {
      p.position = [at[0] + p.id * 0.6, g.world.groundHeight(at[0] + p.id * 0.6, at[2], at[1] + 0.6), at[2]];
      p.velocity = [0, 0, 0];
      p.health = 100;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: i % 60 < 30 ? Button.fire : 0 });
    }
    g.tick();
  }
}

test('the company with the cloth is there within the first half minute, one player or four, and not behind the lake', () => {
  for (const players of [1, 4]) {
    const g = begin('bed', players), at: Vec3 = [480, -41.3, 118], cloth = () => g.s.bands.find((b) => b.plan === 'cloth' && b.formed);
    // They line up on their way and come on. Within half a minute they have to be near him, not at the moment they line up.
    const near = () => { const v = g.s.army.view; return !!cloth()?.slots.some((i) => g.s.army.hp[i] > 0 && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 40); };
    hold(g, 30, at, near);
    const b = cloth(), v = g.s.army.view;
    assert.ok(b, `${players}: nobody came`);
    assert.ok(b.slots.some((i) => g.s.army.hp[i] > 0 && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 40), `${players}: they are far away`);
  }
});

test('something for his wounds and for his gun lies on the way along the east bank, where one can walk to it', () => {
  const g = begin('bed');
  hold(g, 1, [480, -41.3, 118]);
  for (const at of AIDS) {
    assert.ok(g.s.pickups.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 1.5), at.join());
    // On top of the bank, not under its wall.
    assert.ok(along(at[0], at[2]).off > 10 && g.world.groundHeight(at[0], at[2], at[1] + 0.6) > -42, at.join());
  }
});

test('while one of a crew lies there nobody new comes up out of the files, and for ten seconds after', () => {
  const sent = (g: Game, seconds: number, lies: boolean) => {
    const m = g.s.counters, was = m['bed/sent'] ?? 0, at: Vec3 = [480, -41.3, 118];
    for (let i = 0; i < seconds * 30; i++) {
      for (const p of g.s.players) {
        const down = lies && p.id === 3;
        p.position = [at[0] + p.id * 0.6, g.world.groundHeight(at[0] + p.id * 0.6, at[2], at[1] + 0.6), at[2]];
        p.velocity = [0, 0, 0];
        p.health = down ? 0 : 100;
        p.stance = down ? 'downed' : 'stand';
        g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
      }
      // As if one of them had just been shot in his file.
      m['bed/angry'] = 6;
      g.tick();
    }
    return (m['bed/sent'] ?? 0) - was;
  };
  assert.ok(sent(begin('bed', 4), 12, false) >= 2, 'nobody comes up at all');
  const g = begin('bed', 4);
  assert.equal(sent(g, 12, true), 0, 'they come up while he lies there');
  assert.equal(sent(g, 8, false), 0, 'they come up as soon as he stands');
  // Those who came another way have been dealt with: with eleven about nobody comes up in any case.
  const a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i]) a.hp[i] = 0;
  assert.ok(sent(g, 8, false) >= 2, 'they never come up again');
});
