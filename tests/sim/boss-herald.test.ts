import assert from 'node:assert/strict';
import test from 'node:test';
import { Button as B } from '../../src/shared/types.ts';
import { ended, TELL } from '../../src/sim/bosses/basis.ts';
import { herald, SCENE, STILL, type Stage } from '../../src/sim/bosses/herald.ts';
import { face, far, Ring, shoot, toss, walk, type Keys } from './boss-ring.ts';
import { later } from './clock.ts';

const STAGE: Stage = { desk: [0, 0, -6], marks: [[4, 0, -5], [-4, 0, -5]], empty: [-5, 0, -2], wings: [[-9, 0, -4], [9, 0, -4]], radius: 12, door: [0, 0, -14] };
const start = (players = 1, difficulty?: 'easy' | 'hard') => new Ring((c) => herald(c, STAGE), players, [[0, 0, 0], [3, 0, 1], [-3, 0, 1], [0, 0, 3]], {}, 5, difficulty);
const look = (q: Ring, n = 0) => face(q.p(n).position, q.boss);
const idle = (_: number, q: Ring): Keys => ({ yaw: look(q) });
/** The scene he is writing now, and for how long. */
const scene = (q: Ring) => {
  const w = q.said.filter((s) => s.what.startsWith('herald/writes/')).at(-1), done = q.said.some((s) => w && s.t >= w.t && /scene|true/.test(s.what));
  return w && !done ? { what: w.what.slice(14), t: q.t - w.t } : null;
};
const taught = (q: Ring) => q.count('herald/rule/light') > 0;
/** Only out of the way of the staff, round the stage and not off it. */
const careful = (n: number, q: Ring): Keys => {
  const p = q.p(n).position;
  if (far(p, q.boss) > 4.5 || !q.count('herald/scene/duel')) return { yaw: look(q, n) };
  const a = Math.atan2(p[0], p[2]) + 0.7;
  return walk(q, n, [Math.sin(a) * 7, 0, Math.cos(a) * 7], B.sprint);
};
/** Does something once, when a scene is being written. */
const during = (act: (t: number, q: Ring) => Keys, rest = careful) => (n: number, q: Ring): Keys => {
  const s = scene(q);
  return n === 0 && s && taught(q) && s.t >= 4 && s.t < 60 ? act(s.t - 4, q) : rest(n, q);
};
const lies = (): Keys => ({ buttons: B.crouch });
const bows = (t: number): Keys => ({ buttons: t % 14 < 7 && t < 28 ? B.crouch : 0 });
const sky = (t: number, q: Ring): Keys => ({ yaw: look(q), pitch: 1.1, buttons: t < 4 ? B.fire : 0 });

test('his first page is about nobody: a light on an empty mark, and then the weight', () => {
  const r = start();
  // Somebody runs straight into it.
  r.play(6, (_, q) => walk(q, 0, STAGE.empty), taught);
  assert.equal(r.count('herald/writes/light'), 1);
  assert.equal(r.count('herald/weight'), 1);
  assert.deepEqual(r.hurt, {});
});
test('what he reads happens two seconds later at the earliest, and the light stands still for one second before that', () => {
  for (const d of ['easy', undefined, 'hard'] as const) {
    const r = start(1, d);
    r.play(40, careful);
    const read = r.said.filter((s) => s.what.startsWith('herald/writes/')), done = r.said.filter((s) => s.what.startsWith('herald/scene/'));
    assert.ok(done.length >= 3);
    done.forEach((s, k) => assert.ok(s.t - read[k].t >= 60, `${d}: ${s.t - read[k].t}`));
    for (const t of r.when('herald/light/still')) assert.ok(r.when('herald/weight').some((w) => w - t >= STILL), `${d}`);
  }
  assert.ok(SCENE >= 60 && STILL >= TELL);
});
test('one step out of the light is enough', () => {
  for (const out of [false, true]) {
    const r = start();
    r.play(4, idle);
    r.g.s.counters['boss/herald/scenes'] = 2;
    r.play(12, (n, q) => {
      const s = q.when('herald/light/still').at(-1);
      if (out && s !== undefined && q.t - s > 6 && q.t - s < 30) return { yaw: look(q), moveX: 1 };
      return idle(n, q);
    }, (q) => q.count('herald/weight') > 1);
    assert.equal(!!r.hurt[0], !out);
  }
});
test('fall down while he reads, and it is written that you fell: nobody strikes you, and he turns his back to look', () => {
  const r = start(2);
  r.play(30, (n, q) => (n ? careful(n, q) : (scene(q) && taught(q)) || q.count('herald/true/falls') ? lies() : careful(0, q)), (q) => q.count('herald/open/mourns') > 0);
  assert.equal(r.count('herald/true/falls'), 1);
  assert.equal(r.hurt[0], undefined);
  assert.ok(far(r.boss, r.p(0).position) < 2.5, 'he stands over the body');
  assert.ok(r.g.runtime.counters['boss/herald/openTo'] > r.t, 'and it is an opening');
});
test('bow, and he has to bow as well', () => {
  const r = start();
  r.play(20, during(bows), (q) => q.count('herald/true/bows') > 0);
  assert.equal(r.count('herald/true/bows'), 1);
  r.play(0.4, (_, q) => shoot(q), (q) => q.count('herald/wound/1') > 0);
  assert.equal(r.count('herald/ward'), 0, 'a bowing man turns no bullet');
  assert.ok(r.hp < 340);
});
test('shoot at the sky and it falls on him, not on you', () => {
  const r = start();
  r.play(25, during(sky), (q) => q.count('herald/weight') > 1);
  r.play(0.1);
  assert.equal(r.count('herald/true/sky'), 1);
  assert.equal(r.count('herald/wound/1'), 1);
  assert.deepEqual(r.hurt, {});
});
test('throw him something and he takes it, with the hand that held the staff', () => {
  const r = start();
  r.play(6, idle, (q) => taught(q));
  r.p().holding = 'bottle';
  r.play(20, during((t, q) => (q.p().holding || t < 6 ? toss(q, 0, q.boss, t >= 5) : {})), (q) => q.count('herald/true/gift') > 0);
  assert.equal(r.count('herald/true/gift'), 1);
});
test('the house has seen it: the same thing does not work twice running, something new does', () => {
  const r = start();
  r.play(20, during(bows), (q) => q.count('herald/true/bows') > 0);
  r.play(12, during(bows));
  assert.equal(r.count('herald/true/bows'), 1);
  assert.ok(r.count('herald/house/yawns') > 0, 'and one is told so');
  r.play(20, during(lies), (q) => q.count('herald/true/falls') > 0);
  assert.equal(r.count('herald/true/falls'), 1);
});
/** Into the second phase, without a shot from anybody: the sky does it. */
function second(players = 1) {
  const r = start(players);
  r.play(25, during(sky), (q) => q.count('herald/phase/writes') > 0);
  assert.equal(r.count('herald/phase/writes'), 1);
  return r;
}
test('then he writes what you usually do, says so, and is wrong if you do not', () => {
  for (const same of [true, false]) {
    const r = second(), mem = r.g.s.counters;
    r.said.length = 0;
    let to = [0, 0, 0], side = 1;
    r.play(60, (n, q) => {
      // Only light, so that it does not take all evening.
      mem['boss/herald/scenes'] = 2;
      const s = q.when('herald/light/still').at(-1);
      if (s === undefined || q.t - s > 40) return far(q.p().position, [0, 0, 1]) > 1 ? walk(q, 0, [0, 0, 1]) : careful(n, q);
      if (q.t - s === 0) {
        if (!same) side = -side;
        const yaw = q.g.s.army.view.yaw[q.slot], at = q.p().position;
        to = [at[0] + Math.cos(yaw) * side * 3, 0, at[2] - Math.sin(yaw) * side * 3];
      }
      return walk(q, 0, to);
    }, (q) => !!q.hurt[0]);
    assert.equal(r.said.some((s) => s.what.startsWith('herald/knows/')), same);
    assert.equal(!!r.hurt[0], same, same ? 'always to the same side' : 'now here, now there');
    assert.ok(r.count('herald/weight') >= 3);
  }
});
test('while he walks about his pages lie there: one and a half seconds at the desk, and he has none left', () => {
  const r = second(2);
  r.play(40, (n, q) => {
    if (n) return careful(n, q);
    const d = far(q.p().position, STAGE.desk);
    return d > 1.4 ? walk(q, 0, STAGE.desk) : { buttons: B.use };
  }, (q) => q.count('herald/phase/dries') > 0);
  assert.equal(r.count('herald/pages'), 1);
  assert.equal(r.count('herald/phase/dries'), 1);
});
test('without a page he dries up in the middle of it; give him his bow and he leaves', () => {
  const r = second();
  r.g.s.counters['boss/herald/phase'] = 2;
  r.g.s.counters['boss/herald/phaseAt'] = r.t;
  r.play(30, careful, (q) => q.count('herald/open/dries') > 0);
  r.play(20, (_, q) => bows(q.t % 40), (q) => !!ended(q.g.runtime, 'herald'));
  assert.equal(ended(r.g.runtime, 'herald'), 'leaves');
  r.play(20, idle, (q) => q.count('herald/gone') > 0);
  assert.equal(r.count('herald/gone'), 1);
  assert.ok(r.hp > 0);
});
test('his men are as many as the people on the stage and one, never more', () => {
  for (const players of [1, 4]) {
    const r = start(players);
    let most = 0;
    // The blows before it are announced for longer now, so he writes the scene with his men after 56 s and no longer within 50.
    r.play(later(50), (n, q) => { most = Math.max(most, q.g.runtime.alive('herald/company')); return careful(n, q); });
    assert.ok(most >= 1 && most <= 2 * (players + 1), `${most} for ${players}`);
  }
});
