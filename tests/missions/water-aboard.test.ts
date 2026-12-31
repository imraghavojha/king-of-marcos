import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { crew, SLIP, spots } from '../../content/missions/07-high-water/lakeside.ts';
import { boat, slot, where } from '../../content/missions/07-high-water/lake.ts';

// Into the glass boat and out of her again: by the open stern, over the rail, and never through what she is made of.
const level = await levelFor('07-high-water');
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
function start() {
  const g = new Game({ seed: 5, mission: '07-high-water', players: [{ id: 0, name: '', character: 'raghav' }] }, level());
  for (let i = 0; i < 120; i++) g.tick();
  startAt(g, 'lake');
  return g;
}
const said = (e: SimEvent[], phase: string) => e.some((x) => x.type === 'mission' && x.phase === phase);
/** What she is made of (tools/models/vehicles/others.py, `boat`), across, up and along: half of it, and its middle. A body is 0.2 m to each side of its middle and 1.2 m high, bent. */
const SOLID: [string, Vec3, Vec3][] = [
  ['the windscreen', [0, 1.72, -3.92], [1, 0.52, 0.01]], ['the helm', [-0.55, 0.85, -3.42], [0.42, 0.52, 0.16]], ['the seat of whoever steers', [-0.55, 0.7, -2.52], [0.24, 0.4, 0.27]],
  ['the well', [0, 0.27, 0.68], [0.85, 0.69, 2.63]], ['the benches', [-1.16, 0.55, 0.68], [0.21, 0.27, 2.55]], ['the benches', [1.16, 0.55, 0.68], [0.21, 0.27, 2.55]],
  ['the engine', [0, 0.62, 4.35], [0.42, 0.3, 0.26]], ['her left side', [-1.42, 0.27, 0.6], [0.06, 0.45, 4.1]], ['her right side', [1.42, 0.27, 0.6], [0.06, 0.45, 4.1]],
  ['a post', [-1.4, 1.5, 3.7], [0.03, 0.8, 0.03]], ['a post', [1.4, 1.5, 3.7], [0.03, 0.8, 0.03]],
];
const WIDE = 0.2, TALL = 1.2;
const local = (g: Game, [x, y, z]: Vec3): Vec3 => { const b = boat(ctx(g))!, dx = x - b.position[0], dz = z - b.position[2], s = Math.sin(b.yaw), k = Math.cos(b.yaw); return [dx * k - dz * s, y - b.position[1], dx * s + dz * k]; };
const through = ([u, h, w]: Vec3) => SOLID.find(([, [x, y, z], [X, Y, Z]]) => Math.abs(u - x) < X + WIDE - 0.02 && Math.abs(w - z) < Z + WIDE - 0.02 && h < y + Y - 0.03 && h + TALL > y - Y + 0.03)?.[0];
const all = (g: Game, id: string): Vec3[] => {
  const s = spots.find((o) => o.id === id)!, v = g.s.army.view;
  return [...crew.flatMap((m, n) => { const i = m.spot === id ? slot(ctx(g), n) : -1; return i < 0 ? [] : [[v.x[i], v.y[i], v.z[i]] as Vec3]; }), ...(s.person ? [[...ctx(g).person(s.person)!.position] as Vec3] : [])];
};
function run(g: Game, seconds: number, look: string | null, each: () => void, until?: (e: SimEvent[]) => boolean) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30 && !until?.(events); i++) {
    each();
    const at = look && g.s.props.find((q) => q.id === look)!.position;
    for (const p of g.s.players) { p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: at ? Math.atan2(p.position[0] - at[0], p.position[2] - at[2]) : 0, pitch: 0, weaponSlot: 0, buttons: look ? Button.use : 0 }); }
    events.push(...g.tick().events);
  }
  return events;
}
/** She lies still, turned like that, with whoever helps on her deck. */
function lies(g: Game, x: number, z: number, yaw: number) {
  const b = boat(ctx(g))!, p = g.s.players[0];
  b.position = [x, b.position[1], z]; b.yaw = yaw; b.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; b.velocity = [0, 0, 0]; b.speed = 0; b.occupants.length = 0;
  p.vehicle = null; p.stance = 'stand'; p.deck = b.id; p.velocity = [0, 0, 0]; p.position = [x, b.position[1] + 0.5, z];
}
// Where he is, across and along from her middle.
for (const [from, yaw, u, w] of [['her side', 0, -2.8, 0], ['ahead', 0, 0.4, -6.2], ['astern', 0, -0.3, 6.2], ['her other side, askew', 2.2, 2.8, -1.2]] as [string, number, number, number][])
  test(`from ${from}: into her over the rail at the stern, and out of her again`, () => {
    const g = start();
    run(g, 1, null, () => {});
    const faults = new Set<string>(), steps: [number, string][] = [], was = new Map<string, Vec3>(), done: string[] = [];
    const look = () => {
      for (const id of done) all(g, id).forEach((at, k) => {
        const key = id + k, old = was.get(key), l = local(g, at), t = through(l);
        if (t) faults.add(`${id} ${k} in ${t} at ${l.map((q) => q.toFixed(2))}`);
        if (old) steps.push([Math.hypot(at[0] - old[0], at[1] - old[1], at[2] - old[2]), `${id} ${k} at tick ${g.s.time} from ${local(g, old).map((q) => q.toFixed(2))} to ${l.map((q) => q.toFixed(2))}, she lies at ${boat(ctx(g))!.position.map((q) => q.toFixed(2))} yaw ${boat(ctx(g))!.yaw.toFixed(2)}`]);
        was.set(key, at);
      });
    };
    for (const id of ['table', 'post', 'rice']) {
      const [x, , z] = where(ctx(g), spots.find((s) => s.id === id)!), hold = () => lies(g, x - u * Math.cos(yaw) - w * Math.sin(yaw), z + u * Math.sin(yaw) - w * Math.cos(yaw), yaw);
      was.clear();
      hold(); run(g, 0.2, 'save/' + id, hold);
      assert.ok(said(run(g, 14, 'save/' + id, hold, (e) => said(e, 'lake/aboard/' + id)), 'lake/aboard/' + id), id);
      done.push(id);
      run(g, 10, null, () => { look(); hold(); });
      // Everybody kneels on her boards, and nobody in anybody.
      const sit = done.flatMap((o) => all(g, o)).map((at) => local(g, at));
      sit.forEach((a, k) => { assert.ok(Math.abs(a[1] - 0.355) < 0.02 && Math.abs(a[0]) < 1.2 && a[2] > 3.3 && a[2] < 4.6, `${id}: ${a.map((q) => q.toFixed(2))}`); for (const b of sit.slice(0, k)) assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.5); });
    }
    // Where she lies now they are after one tick, and only from there on it is a way. What she is made of is asked where she is, before she is put back.
    const slip = () => lies(g, SLIP[0], SLIP[1], yaw), out = run(g, 1 / 30, null, slip);
    was.clear();
    out.push(...run(g, 14, null, () => { look(); slip(); }));
    for (const id of done) assert.ok(said(out, 'lake/ashore/' + id), id);
    for (const id of done) for (const at of all(g, id)) assert.ok(local(g, at)[0] ** 2 + local(g, at)[2] ** 2 > 9, `${id} is still beside her`);
    assert.deepEqual([...faults].slice(0, 6), []);
    const [far, whose] = steps.reduce((p, q) => (q[0] > p[0] ? q : p));
    assert.ok(far < 0.2, `${far.toFixed(2)} m in one tick: ${whose}`);
  });
