import assert from 'node:assert/strict';
import test from 'node:test';
import { areas, spot } from '../../content/missions/09-top-down/places.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { built, flat, M, tower } from './tower.ts';

// A blind player's words: "The wounded man and his brother never meet: he leaves through the closed door at the edge of the picture."
test('the wounded man goes in by the tailgate and stays lying, one of theirs draws him to the edge, and whoever found him in the lane is at his head', built, async () => {
  const { person } = await import('../../tools/lab/person.ts'), { led } = await import('../../src/lab/adapter.ts');
  const t = await tower(1, 3), { g } = t, n = g.s.counters, p = g.s.players[0];
  t.step();
  for (const id of ['throw/0', 'fell/0', 'fell/1', 'guard/found', 'guard/follows', 'fell/2', 'fell/3', 'lean/skip', 'fell/4', 'fell/5', 'cloth/done', 'stairs/gone', 'lift/go', 'lift/down', 'ward/asked', 'ward/lit', 'ward/crack', 'ward/moved', 'two/seen', 'two/slack', 'two/leans', 'two/stands']) n[id] = g.s.time;
  g.runtime.act({ goto: 'last' } as never);
  t.put(p, spot(3, 20, -1));
  t.wait(0.5);
  const h = g.runtime.person('last')!, van = g.runtime.vehicle('van')!, guard = g.runtime.person('guard')!;
  guard.position = [van.position[0] - 1.75 * Math.cos(van.yaw), van.position[1], van.position[2] + 1.75 * Math.sin(van.yaw)];
  // Carried up to the van. Nobody leaves him lying metres away from it any more.
  n['last/up'] = g.s.time;
  t.put(p, [areas.litter.center[0] + 0.4, areas.litter.center[1] + 0.2, areas.litter.center[2] + 3]);
  h.position = [...p.position];
  t.step();
  g.runtime.act({ person: 'last', mode: 'carry', player: 1 });
  t.wait(0.3);
  assert.equal(n['last/home'], undefined, 'three metres from the back of the van he is still on somebody\u2019s shoulder');
  t.put(p, [...areas.litter.center]);
  for (let k = 0; k < 30 && n['last/home'] === undefined; k++) t.step();
  assert.ok(n['last/home'] !== undefined, 'at the tailgate he is taken from him');
  const local = (at: Vec3) => { const x = at[0] - van.position[0], z = at[2] - van.position[2]; return [x * Math.cos(van.yaw) - z * Math.sin(van.yaw), at[1] - van.position[1], x * Math.sin(van.yaw) + z * Math.cos(van.yaw)]; };
  const bot = person(g, 5, 0), a = g.s.army;
  let snap = g.tick().snapshot, was = local(h.position), carried = true, through = 0, home = 0, met = 0, alone = 0;
  const heard: string[] = [], enemies = new Set<number>();
  for (let k = 0; k < 30 * 170 && M.acts![g.s.step]?.id !== 'look'; k++) {
    g.input(1, { ...bot.play(led(g, snap)), seq: g.s.time + 1 });
    const r = g.tick();
    snap = r.snapshot;
    for (const e of r.events) if (e.type === 'mission' && e.phase) heard.push(String((e as { signal?: string }).signal ?? e.phase));
    // The film's own rule, danger() in film.ts: whoever has no pose and is not idle, dead or running, within twelve metres, forbids it and ends it.
    if (heard.includes('film/brothers')) for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && !a.view.pose[i] && Math.hypot(a.view.x[i] - p.position[0], a.view.z[i] - p.position[2]) < 12) enemies.add(a.view.id[i]);
    const now = local(h.position);
    // Over the edge of the boot: in the middle, and above the bumper.
    if ((was[2] > 2.8) !== (now[2] > 2.8)) { through++; assert.ok(Math.abs(now[0]) < 0.45 && now[1] > 0.4, 'through the side or the bumper: ' + now.map((v) => v.toFixed(2))); }
    assert.ok(Math.hypot(...now.map((v, i) => v - was[i])) < 0.2 || carried, 'a jump at ' + g.s.time + ' ' + was.map((v) => v.toFixed(2)) + ' to ' + now.map((v) => v.toFixed(2)) + ' ' + h.mode);
    // Nobody lifts him out. He is drawn along the floor he lies on, and while he moves somebody stands at the edge, close enough to have hold of his cloak.
    if (n['drive/home'] !== undefined) {
      assert.ok(now[2] < 2.2 && now[1] > 0.4 && now[1] < 0.6, 'he has left the floor of the boot: ' + now.map((v) => v.toFixed(2)));
      const near = [...a.view.x].some((x, i) => i < a.view.count && a.hp[i] > 0 && Math.hypot(x - h.position[0], a.view.z[i] - h.position[2]) < 2);
      if (now[2] - was[2] > 0.004 && !near) alone++;
    }
    was = now;
    carried = h.mode === 'carry';
    if (n['drive/home'] === undefined) continue;
    home ||= g.s.time;
    const i = a.view.id.indexOf(n['drive/kin/id']);
    // To his head, which lies 0.8 m behind his middle, towards the tailgate.
    const head = [h.position[0] + 0.8 * Math.sin(van.yaw), h.position[2] + 0.8 * Math.cos(van.yaw)];
    if (n['last/out'] !== undefined && i >= 0 && Math.hypot(a.view.x[i] - head[0], a.view.z[i] - head[1]) < 1) met++;
  }
  assert.equal(through, 1, 'in once, and never out again');
  assert.equal(alone, 0, 'he moves by himself');
  assert.ok(heard.includes('film/brothers'), 'and it is shown');
  assert.deepEqual([...enemies], [], 'nobody beside the van counts as one who attacks, or there is no film');
  assert.ok(home && met > 60, `beside him for ${(met / 30).toFixed(1)} s`);
  assert.ok(flat(h.position, van.position) < 5);
});

test('a game that begins again at the last man, or on the drive, has him', built, async () => {
  const { startAt } = await import('../../src/sim/start-at.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { Game } = await import('../../src/sim/index.ts'), { member } = await import('./tower.ts');
  for (const act of ['last', 'drive']) {
    const g = new Game({ mission: M.id, seed: 5, players: [member(0)] } as never, (await levelFor(M.id))() as never);
    startAt(g, act);
    for (let k = 0; k < 90; k++) { g.input(1, { seq: k + 1, moveX: 0, moveY: 0, yaw: g.s.players[0].yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
    assert.equal(M.acts![g.s.step].id, act);
    const last = g.runtime.person('last'), guard = g.runtime.person('guard')!;
    assert.ok(last, act + ': he is there');
    assert.ok(flat(guard.position, last!.position) < 9, act + ': the night guard is with them, ' + flat(guard.position, last!.position).toFixed(1));
  }
});
