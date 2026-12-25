import assert from 'node:assert/strict';
import test from 'node:test';
import type { Snapshot, Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { led } from '../../src/lab/adapter.ts';
import type { Mission } from '../../src/sim/index.ts';
import { person } from '../../tools/lab/person.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { eyeHeight } from '../../src/shared/movement.ts';
import { WAIT } from '../../content/missions/10-epiphany/moment.ts';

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

// Between walls the lens stands nearer to his head, or on his other side, and not at its usual place beside the shoulder. Somebody who reckons with the usual place shoots past a man at arm's length.
test('he hits a close man with the lens away from its usual place, in three of four places', async () => {
  const id = '14-office-hours', level = await levelFor(id), missed: string[] = [];
  const lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 56, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
  // Indoors: by the printers, in the second lab, in the lounge, in the lobby of Sima Hall. Where he stands, which way he faces in sixteenths of a turn, how far the man is.
  const places: [Vec3, number, number][] = [[[-648.63, -5.07, 216.13], 8, 3.5], [[-677.4, 0.03, 227.1], 12, 3.5], [[-625.25, 0.03, 198.9], 6, 3.5], [[-793.3, -1.4, 285.7], 13, 4]];
  for (const [at, sixteenth, far] of places) {
    const session = new Session({ mission: id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, level()), { game } = session, w = game.world, army = game.s.army, me = game.s.players[0], who = person(game, 1);
    const yaw = sixteenth * Math.PI / 8, ahead = [-Math.sin(yaw), -Math.cos(yaw)];
    me.position = [...at]; me.velocity = [0, 0, 0]; me.yaw = yaw; who.brought(yaw);
    let s = session.step([], who.look).snapshot;
    army.hp.fill(0);
    const x = at[0] + ahead[0] * far, z = at[2] + ahead[1] * far;
    const floor = w.groundHeight(x, z, at[1] + 1);
    game.runtime.act({ spawn: { unit: 'levy', at: [x, floor, z], fixed: true, count: 1, passive: true } });
    const man = army.hp.findIndex((hp) => hp > 0);
    // The place is what it claims to be: the game's own camera is not at its usual place beside his right shoulder here, and a wall is within a metre behind him or beside him.
    const camera = new ChaseCamera(), y = at[1] + eyeHeight(me) - 0.09;
    camera.yaw = yaw;
    for (let t = 0; t < 30; t++) camera.update(1 / 30, me, me.position, w, lens);
    // Without room behind him it comes to his head or goes round him to the other side. Usual is about 0.45 m to the right.
    const right = (camera.position[0] - at[0]) * Math.cos(yaw) - (camera.position[2] - at[2]) * Math.sin(yaw);
    assert.ok(right < 0.2, `${at}: the lens stands ${right.toFixed(2)} m to the right of his eye, as usual`);
    assert.ok([Math.PI, Math.PI / 2, -Math.PI / 2].some((turn) => w.covered(at[0], y, at[2], at[0] - Math.sin(yaw + turn), y, at[2] - Math.cos(yaw + turn))), `${at}: no wall near him`);
    assert.ok(man >= 0 && !w.covered(at[0], y, at[2], x, floor + 1.15, z), `${at}: no man in front of him`);
    for (let t = 0; t < 4 * 30 && army.hp[man] > 0; t++) {
      for (let j = 0; j < army.hp.length; j++) if (j !== man) army.hp[j] = 0;
      // The marker is where he stands: he has nowhere else to go.
      const seen = led(game, s);
      s = session.step([who.play({ ...seen, objective: { ...seen.objective!, target: at } })], who.look).snapshot;
    }
    if (army.hp[man] > 0) missed.push(`${at} (the man still has ${army.hp[man].toFixed(0)})`);
  }
  assert.ok(missed.length <= 1, `he brings him down in three of four places (not: ${missed.join('; ')})`);
});

// On the platform of 10 "star" the arrow says where to look: straight up. Somebody who takes that for a place to walk to leaves the platform.
test('he stops under a marker high above him, and looks up', async () => {
  const id = '10-epiphany', level = await levelFor(id), mark: Vec3 = [WAIT[0], WAIT[1] + 20, WAIT[2]];
  for (let seed = 1; seed <= 8; seed++) {
    const session = new Session({ mission: id, seed, act: 'star', players: [{ id: 0, character: 'raghav', name: '' }] }, level()), { game } = session, me = game.s.players[0], who = person(game, seed);
    me.position = [...WAIT]; me.velocity = [0, 0, 0];
    let s = session.step([], who.look).snapshot;
    for (let t = 0; t < 20 * 30; t++) {
      // This is about the marker. Nobody shoots at him.
      game.s.army.hp.fill(0);
      const seen = led(game, s);
      s = session.step([who.play({ ...seen, objective: { ...seen.objective!, target: mark } })], who.look).snapshot;
      const [x, y, z] = s.players[0].position, far = Math.hypot(x - WAIT[0], z - WAIT[2]), when = `seed ${seed} after ${(t / 30).toFixed(1)} s`;
      // Stop at the first fault: walking about under a marker he cannot reach makes the lab slow.
      assert.ok(far <= 3.5, `${when}: ${far.toFixed(1)} m from the place`);
      assert.ok(y > WAIT[1] - 0.8, `${when}: he fell from the platform, to ${y.toFixed(1)}`);
      if (t >= 5 * 30) assert.ok(who.look[1] > 0.8, `${when}: he does not look up (pitch ${who.look[1].toFixed(2)})`);
    }
  }
});
