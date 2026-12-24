// What they want, seen by a player: he hears or sees it start, has time to do something about it, and can end it with one shot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { choice, defend, run, town, words, wound, type Game } from './choice-world.ts';

type Phase = { at: number; phase: string; place?: Vec3 };
const phases = (g: Game, events: readonly SimEvent[]): Phase[] => events.flatMap((e) => (e.type === 'mission' ? [{ at: g.s.time, phase: e.phase, place: e.at as Vec3 | undefined }] : []));
/** Plays seed after seed until a group comes for this. `each` returns false when it has seen enough. */
function until(goal: string, options: Parameters<typeof town>[0], prepare: (g: Game) => void, each: (g: Game, log: Phase[], fresh: Phase[]) => boolean | void, end = '') {
  for (let seed = 1; seed <= 30; seed++) {
    const g = town({ ...options, seed }),
      log: Phase[] = [];
    prepare(g);
    let came = 0;
    run(g, 30 * 200, (events) => {
      const fresh = phases(g, events);
      log.push(...fresh);
      if (!came && fresh.some((f) => words(f.phase, 0)?.goal === goal)) came = g.s.time;
      // Before that he only keeps them off his neck.
      if (!came) return void defend(g, 30, 45);
      return each(g, log, fresh);
    });
    if (came && (!end || at(log, end))) return { g, log, came };
  }
  return assert.fail('nobody ever came for the ' + goal);
}
const at = (log: Phase[], phase: string) => log.find((l) => l.phase === phase);
const thieves = (g: Game) => choice(g).jobs[0]?.ids.map((_, k) => choice(g).jobs[0].first + k).filter((i) => g.s.army.hp[i] > 0) ?? [];

const car = (g: Game) => g.runtime.act({ vehicle: 'pickup', at: [-15, 0, -15] });
test('the truck: two men run to it, a fuse hisses, five seconds later it burns and still drives', () => {
  const { g, log, came } = until('truck', {}, car, (g, log) => !at(log, 'goal/truck/done') && g.s.time < 30 * 200);
  const work = at(log, 'goal/truck/work'),
    done = at(log, 'goal/truck/done'),
    fuse = at(log, 'special/fuse')!;
  assert.ok(work && done, log.map((l) => l.phase).join());
  assert.ok(work.at - came > 45, 'seen on the way for ' + (work.at - came) / 30);
  assert.ok(fuse.at <= work.at && fuse.place, 'one can hear where');
  assert.ok(done.at - work.at >= 150, 'time to stop them: ' + (done.at - work.at) / 30);
  const v = g.s.vehicles[0];
  assert.ok(v.health > 1 && !v.gone, 'not gone, only worse');
});
test('the truck: one shot stops it, and the truck stays whole', () => {
  let whole = 0;
  const { log } = until('truck', {}, (g) => {
    car(g);
    whole = g.s.vehicles[0].health;
  }, (g, log) => {
    if (at(log, 'goal/truck/work')) {
      const [i] = thieves(g);
      if (i !== undefined) wound(g, i, 20, [0, 0, 0], 'bullet');
    }
    if (at(log, 'goal/truck/stopped')) {
      assert.equal(g.s.vehicles[0].health, whole);
      return false;
    }
  });
  assert.ok(at(log, 'goal/truck/stopped') && !at(log, 'goal/truck/done'));
});
const crate = (g: Game) => g.s.pickups.push({ position: [-15, 0, -14], reward: 'ammo' });
test('the cargo: they carry it off, and it lies where the thief falls', () => {
  let taken = 0;
  const { g, log } = until('cargo', {}, crate, (g, log) => {
    if (g.s.pickups.length === 0) taken ||= g.s.time;
    if (taken && g.s.time > taken + 45) for (const i of thieves(g)) wound(g, i, 999, [0, 0, 0], 'bullet');
    return !(taken && g.s.pickups.some((p) => p.reward === 'ammo'));
  });
  assert.ok(taken, log.map((l) => l.phase).join());
  const back = g.s.pickups.find((p) => p.reward === 'ammo')!;
  assert.ok(back && Math.hypot(back.position[0] + 15, back.position[2] + 14) > 3, 'further along their way');
});
test('the cargo: nobody hinders them, then it is gone, and nothing else', () => {
  let guns = '';
  const { g, log } = until('cargo', {}, (g) => {
    crate(g);
    guns = JSON.stringify([g.s.players[0].weapon, g.s.players[0].reserve]);
  }, (_, log) => !at(log, 'goal/cargo/gone') && !at(log, 'goal/cargo/stopped'), 'goal/cargo/gone');
  assert.ok(at(log, 'goal/cargo/gone'), log.map((l) => l.phase).join());
  assert.equal(g.s.pickups.length, 0);
  assert.equal(JSON.stringify([g.s.players[0].weapon, g.s.players[0].reserve]), guns);
});
test('the door: whoever is in a house is shut in from outside, and it is no prison', () => {
  // In a house with a door to the south, twelve metres deep.
  const { g, log } = until('door', { start: [-30, 0.1, 30] }, () => {}, (g, log, fresh) => {
    if (fresh.some((f) => f.phase === 'goal/door/work')) {
      const job = choice(g).jobs.find((j) => j.goal === 'door')!;
      g.s.players[0].position = [job.to[0], g.s.players[0].position[1], job.to[2] - 2];
    }
    return !at(log, 'goal/door/done') && !at(log, 'goal/door/stopped');
  });
  const work = at(log, 'goal/door/work'),
    end = at(log, 'goal/door/done') ?? at(log, 'goal/door/stopped');
  assert.ok(work && end, log.map((l) => l.phase).join());
  assert.ok(end.at - work.at < 60, 'he comes out and they turn on him');
  assert.ok(g.s.players[0].health > 0);
});
test('their own man: they need six seconds in plain sight, and the mission is told', () => {
  const free = { goal: 'free' as const, at: [15, 0, -15] as Vec3, signal: 'prisonerFree' },
    options = { act: { pressure: { limit: 12, every: [6, 9] as [number, number], mobs: false, specials: false, wants: [free] } } };
  const { g, log } = until('free', options, () => {}, (_, log) => !at(log, 'prisonerFree'));
  const work = at(log, 'goal/free/work')!,
    done = at(log, 'goal/free/done')!;
  assert.ok(work && done && done.at - work.at >= 180);
  assert.equal(log.filter((l) => l.phase === 'prisonerFree').length, 1);
  // Once is enough.
  let again = 0;
  run(g, 30 * 100, (events) => {
    defend(g, 30, 45);
    again += phases(g, events).filter((f) => f.phase === 'goal/free/work').length;
  });
  assert.equal(again, 0);
});
test('cut off: they come between somebody alone and his friends', () => {
  const { g, log, came } = until('cut', { players: 2, start: [-15, 0, 15] }, (g) => {
    g.s.players[1].position = [15, 0, -20];
  }, (g, _, __) => g.s.time < 0);
  const place = log.find((l) => words(l.phase, 0)?.goal === 'cut')!.place!,
    [a, b] = g.s.players.map((p) => p.position),
    d = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[2] - q[2]);
  assert.ok(came);
  assert.ok(Math.min(d(place, a), d(place, b)) < d(a, b) + 12, 'not from the end of the town');
});
test('an ambush waits where he is going, stands there to be seen, and gives up', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const g = town({ seed, difficulty: 'regular' });
    let post = -1,
      since = 0,
      walked = false;
    run(g, 30 * 160, (events) => {
      if (post < 0) defend(g, 30, 45);
      const [now] = choice(g).posts;
      if (now && post < 0) [post, since] = [now[0], g.s.time];
      if (post < 0) return void events;
      const q = g.s.acts.squads.find((o) => o.first === post);
      if (q?.awake || q?.going === 'march') {
        walked = true;
        return false;
      }
    });
    if (post < 0 || !walked) continue;
    assert.ok(g.s.time - since > 60 && g.s.time - since < 30 * 40, 'they stood for ' + (g.s.time - since) / 30);
    return;
  }
  assert.fail('no ambush');
});
