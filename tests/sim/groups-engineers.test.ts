import test from 'node:test';
import assert from 'node:assert/strict';
import { B, UNITS, bang, field, go, gunner, look, pain, phases, run, why } from './groups-field.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const HAMMER = UNITS.indexOf('engineer');

test('engineers: hammering first, then planks, then bolts. In that order, seconds apart', () => {
  const { g, band } = field({ kind: 'engineers' });
  const all = run(g, 40, (_t, g, k) => {
    g.s.players[k].health = 100;
    look(g, k, band.x, band.z);
  });
  const hammer = phases(all, 'garage/picks')[0].t,
    built = phases(all, 'group/engineers/built').map((e) => e.t),
    bolt = all.find((e) => e.type === 'projectile')!.t;
  assert.ok(built[0] - hammer > 120, 'time to interrupt: ' + (built[0] - hammer));
  assert.ok(built[1] > built[0] && bolt > built[1]);
  assert.ok(built.length >= 3, 'left alone they come nearer');
});

test('engineers: at the first blow of the hammer run to their side, shoot the men with the hammers, and it is over before a bolt flies', () => {
  let good = 0;
  for (const seed of [1, 2, 3, 4]) {
    const { g, band } = field({ kind: 'engineers', seed });
    const shoot = gunner(seed, (g, i, d) => (g.s.army.view.unit[i] === HAMMER ? d - 60 : d));
    let heard = 0;
    const all = run(g, 30, (t, g, k) => {
      if (!heard || t < heard + 105) {
        look(g, k, band.x, band.z);
        if (heard) go(g, k, 16, band.z + 4);
        g.s.kit[k].frame.buttons = heard ? B.sprint : 0;
      } else shoot(t, g, k);
      if (heard && t === heard + 105) g.s.kit[k].frame.moveX = g.s.kit[k].frame.moveY = 0;
    }, (e, t) => {
      if (!heard && e.some((x) => x.type === 'mission' && x.phase === 'garage/picks/group')) heard = t;
      return band.state === 'broken';
    });
    if (band.state === 'broken' && phases(all, 'group/engineers/built').length < 2) {
      good++;
      assert.equal(pain(all), 0, 'and nobody has shot at him');
    }
  }
  assert.ok(good >= 3, 'of four: ' + good);
});

test('engineers: what they built stops their own bolts, for whoever stands behind it', () => {
  const { g, band } = field({ kind: 'engineers' });
  run(g, 40, (_t, g, k) => {
    g.s.players[k].health = 100;
    look(g, k, band.x, band.z);
  }, (_e) => (band.mark ?? 0) > 1);
  const w = (g.s as unknown as { works: { x: number; z: number; yaw: number }[] }).works[0],
    p = g.s.players[0].position,
    // Two metres behind it, as the archer at the other end sees it.
    f: Vec3 = [-Math.sin(w.yaw), 0, -Math.cos(w.yaw)];
  const shot = (side: number) => {
    const save = g.save();
    Object.assign(p, [w.x + f[0] * 1.2 + side * f[2], 0, w.z + f[2] * 1.2 - side * f[0]]);
    const q = g.s.players[0];
    q.position = [w.x + f[0] * 1.2 + side * f[2], 0, w.z + f[2] * 1.2 - side * f[0]];
    q.health = 100;
    const o: Vec3 = [q.position[0] - f[0] * 14, 1.1, q.position[2] - f[2] * 14];
    g.s.missiles.length = 0;
    g.s.missiles.push({ id: 1, kind: 'bolt', position: o, velocity: [f[0] * 45, 0.6, f[2] * 45], from: o, enemy: true, damage: 34, gravity: 0, ticks: 60, radius: 0, pierced: -1 });
    const all = run(g, 0.6);
    g.restore(save);
    return all.some((e) => e.type === 'playerHurt' && e.amount > 30);
  };
  assert.equal(shot(0), false, 'behind the planks');
  assert.equal(shot(1.9), true, 'beside them');
});

test('engineers: whoever walks round their wall ends it, and so does a blast', () => {
  const round = field({ kind: 'engineers', weapons: ['knife'] });
  let all = run(round.g, 45, (_t, g, k) => {
    const p = g.s.players[k].position,
      { x, z } = round.band,
      a = Math.atan2(p[0] - x, p[2] - z) + 0.6,
      r = Math.max(5.5, Math.hypot(p[0] - x, p[2] - z) * 0.98);
    look(g, k, x, z);
    if (round.band.mark > 1) go(g, k, x + Math.sin(a) * r, z + Math.cos(a) * r);
  }, () => round.band.state === 'broken' || round.g.s.players[0].health <= 0);
  assert.equal(why(all, 'engineers'), 'flank');
  const blast = field({ kind: 'engineers', mission: bang(23, 0, -14.5, 'dynamite', 5.5) });
  all = run(blast.g, 30, (_t, g, k) => {
    g.s.players[k].health = 100;
    look(g, k, blast.band.x, blast.band.z);
  }, () => blast.band.state === 'broken');
  assert.equal(why(all, 'engineers'), 'blast');
});
