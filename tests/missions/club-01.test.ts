import test from 'node:test';
import assert from 'node:assert/strict';
import { filePastClub, runner, RUNNERS } from '../../content/missions/01-quiet-hours/crowd.ts';
import type { Vec3 } from '../../src/shared/types.ts';

test('groups taking different routes file through the clubhouse together without overtaking or jumping', () => {
  for (const [pool, club, hall] of [[0, 0, 0], [4, 8, 5], [6, 7, 9], [7, 10, 6], [0, 6, 4]]) {
    const starts = new Map([['flow/yard', 0], ['flow/pool', pool], ['flow/club', club], ['flow/four', hall]]);
    const previous = new Map<number, Vec3>(), through = new Set<number>();
    for (let tick = 0; tick <= 38 * 30; tick++) {
      const age = (cue: string) => tick / 30 - (starts.get(cue) ?? Infinity);
      const places = filePastClub(age), seen: Vec3[] = [];
      for (const [n, r] of RUNNERS.entries()) {
        const t = age(r.step);
        if (t < 0) continue;
        const p = runner(n, t, places[n]);
        if (!p) continue;
        const [x, , z] = p.at, was = previous.get(n);
        if (was) assert.ok(Math.hypot(x - was[0], z - was[2]) < 0.3, `runner ${n} jumps at tick ${tick}`);
        previous.set(n, p.at);
        if (x > 3536 || z > -365) continue;
        if (x < 3510) through.add(n);
        for (const q of seen) assert.ok(Math.hypot(x - q[0], z - q[2]) > 0.8, `runner ${n} at tick ${tick}`);
        seen.push(p.at);
      }
    }
    assert.equal(through.size, RUNNERS.filter((r) => starts.has(r.step)).length);
  }
});

test('the runners crossing the lot and leaving the pool keep going through the street doors', () => {
  const through = new Set<number>();
  const group = RUNNERS.flatMap((r, i) => r.way === 'across' || r.way === 'pool' ? [i] : []);
  for (let tick = 0; tick < 45 * 30; tick++) {
    const age = (cue: string) => tick / 30 - (cue === 'big/lot' ? 0 : cue === 'big/wing' ? 15 : Infinity);
    const places = filePastClub(age), seen: Vec3[] = [];
    for (const n of group) {
      const t = age('big/' + RUNNERS[n].step);
      if (t < Math.max(0, RUNNERS[n].from) || through.has(n)) continue;
      const p = runner(n, t, places[n]);
      assert.ok(p, 'runner ' + n + ' vanished short of the street at tick ' + tick);
      const [x, , z] = p.at;
      if (x > 3536) continue;
      assert.ok(Number.isFinite(places[n]), 'missed the file at the doors');
      for (const q of seen) assert.ok(Math.hypot(x - q[0], z - q[2]) > 0.8, n + ' at ' + tick);
      seen.push(p.at);
      if (x < 3506) through.add(n);
    }
  }
  assert.equal(through.size, 11);
});
