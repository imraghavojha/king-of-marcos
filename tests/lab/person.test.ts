import assert from 'node:assert/strict';
import test from 'node:test';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { led } from '../../src/lab/adapter.ts';
import type { Mission } from '../../src/sim/index.ts';
import { person } from '../../tools/lab/person.ts';

// The manners of the lab's own player: what somebody who watches a film of it takes for granted.
const mission = (beacon: Vec3 | null): Mission => ({ id: 'lab-person', course: {}, start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 200 } }, acts: [{ id: 'one', region: ['here'], beacon, quiet: true, done: () => false }] }) as Mission;
interface Step { t: number; at: Vec3; speed: number; way: number; look: number; aiming: boolean; reloading: boolean }
function game(ticks: number, beacon: Vec3 | null, at: (t: number, s: Session, who: ReturnType<typeof person>) => void = () => {}, seed = 1): Step[] {
  const s = new Session({ mission: 'lab-person', seed, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission(beacon) }), g = s.game.s, who = person(s.game, seed), out: Step[] = [];
  let now = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups } as Snapshot, was: Vec3 = [...g.players[0].position];
  for (let t = 0; t < ticks; t++) {
    at(t, s, who);
    now = s.step([who.play(led(s.game, now))], who.look).snapshot;
    const p = now.players[0], x = p.position[0] - was[0], z = p.position[2] - was[2];
    was = [...p.position];
    out.push({ t, at: was, speed: Math.hypot(x, z) * 30, way: Math.atan2(-x, -z), look: who.look[0], aiming: p.aiming, reloading: !!p.reloading });
  }
  return out;
}
/** Seconds of the longest stretch in which this holds. */
const longest = (list: Step[], f: (s: Step) => boolean) => { let run = 0, most = 0; for (const s of list) { run = f(s) ? run + 1 : 0; most = Math.max(most, run); } return most / 30; };
const guard = (s: Session, at: Vec3) => { s.game.runtime.act({ spawn: { unit: 'levy', at, fixed: true, count: 1, passive: true } }); };

test('who is hit steps aside at once', () => {
  for (const seed of [1, 2, 3]) {
    const g = game(200, null, (t, s) => { if (t === 0) guard(s, [0, 0, -14]); s.game.s.army.delay[0] = 99; if (t === 150) s.game.s.players[0].health -= 12; }, seed), a = g[149].at, far = Math.max(...g.slice(150, 175).map((x) => Math.hypot(x.at[0] - a[0], x.at[2] - a[2])));
    assert.ok(far > 0.5, `seed ${seed}: only ${far.toFixed(2)} m`);
  }
});
test('no more than three seconds on one spot in a fight, unless he aims or reloads', () => {
  for (const seed of [1, 2]) {
    // Somebody he cannot fight: nothing left to shoot with.
    const g = game(900, null, (t, s) => { if (t === 0) guard(s, [0, 0, -14]); s.game.s.army.delay[0] = 99; const p = s.game.s.players[0], k = s.game.s.kit[0]; p.ammo = p.reserve = 0; k.clips.fill(0); k.spare.fill(0); }, seed);
    const still = longest(g.slice(60), (x) => x.speed < 0.4 && !x.aiming && !x.reloading);
    assert.ok(still <= 3.2, `seed ${seed}: ${still.toFixed(1)} s`);
  }
});
test('backwards only for the length of a glance', () => {
  for (const seed of [1, 2, 3]) {
    // A fire behind him draws the picture for the whole way, as a big moment does.
    const g = game(900, [0, 0, -120], (t, s) => { if (t > 60) (s.game.world.course!.state as { gaze?: unknown }).gaze = { at: [0, 2, 60], pull: 0.8 }; }, seed), back = longest(g, (x) => x.speed > 1 && Math.abs(Math.atan2(Math.sin(x.way - x.look), Math.cos(x.way - x.look))) > 1.75);
    assert.ok(g.at(-1)!.at[2] < -20, `seed ${seed}: he gets nowhere, ${g.at(-1)!.at}`);
    assert.ok(back <= 1.6, `seed ${seed}: ${back.toFixed(1)} s`);
  }
});
