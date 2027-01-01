// What the tests of 09-top-down share.
import { gait } from '../../src/shared/gait.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import mission from '../../content/missions/09-top-down/index.ts';
import { MOMENT } from '../../content/missions/09-top-down/lean.ts';
import { building, floorOf, HALF, HANGS, inTower, levels, spot } from '../../content/missions/09-top-down/places.ts';
import { toLocal } from '../../src/shared/course.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button } from '../../src/shared/types.ts';
import { thumb } from '../fixtures/thumb.ts';
import type { InputFrame, PlayerState, SimEvent, Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { Game } from '../../src/sim/index.ts';

export const M = mission as unknown as Mission;
/** Without the built city there is no tower. */
export const built = { skip: !existsSync('assets/built/' + INDEX_PATH) };
const cast = ['raghav', 'aadin', 'dhruv', 'mohit'] as const;
export const member = (i: number) => ({ id: i + 1, name: 'p' + (i + 1), character: cast[i] });

/** The real tower with some people in it. `keep` leaves the army alone, otherwise nobody disturbs the measurement. */
export async function tower(crew = 1, seed = 5) {
  const { levelFor } = await import('../../tools/lab/level.ts');
  const g = new Game({ mission: M.id, seed, players: Array.from({ length: crew }, (_, i) => member(i)) } as never, (await levelFor(M.id))() as never);
  const heard: string[] = [];
  const act = () => M.acts![g.s.step]?.id ?? 'end';
  const put = (p: PlayerState, at: Vec3) => {
    p.position = [...at];
    p.velocity = [0, 0, 0];
    delete p.stunt;
    delete g.s.counters['air/' + p.id];
  };
  const step = (drive?: (p: PlayerState, i: number) => { yaw?: number; walk?: number; buttons?: number }, safe = true) => {
    g.s.players.forEach((p, i) => {
      if (safe && p.health > 0) p.health = 100;
      const d = drive?.(p, i) ?? {}, keys = d.buttons ?? 0;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: d.walk ?? 0, yaw: d.yaw ?? 0, pitch: 0, weaponSlot: 0, buttons: keys & Button.use ? (keys & ~Button.use) | thumb(g, i) : keys });
    });
    const { events } = g.tick();
    for (const e of events) if (e.type === 'mission' && e.phase) heard.push(String((e as { signal?: string }).signal ?? e.phase));
    return events;
  };
  /** For measuring the building alone: nobody pushes, drags or shoots. */
  const calm = (seconds: number) => {
    for (let t = 0; t < seconds * 30; t++) {
      if (t % 15 === 0) g.s.army.hp.fill(0);
      step();
    }
  };
  const wait = (seconds: number, drive?: Parameters<typeof step>[0]) => { for (let t = 0; t < seconds * 30; t++) step(drive); };
  const men = (group: string) => {
    const a = g.s.army, code = a.groups.indexOf(group);
    let up = 0;
    for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0 && a.view.pose[i] !== 7) up++;
    return up;
  };
  return { g, heard, act, put, step, wait, calm, men };
}
export type Tower = Awaited<ReturnType<typeof tower>>;
export const toward = (p: PlayerState, [x, , z]: Vec3) => Math.atan2(p.position[0] - x, p.position[2] - z);
export const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Walks a line of points with real legs, over whatever can be vaulted. */
export function walk(t: Tower, points: Vec3[], seconds = 40) {
  const p = t.g.s.players[0];
  let n = 0, stuck = 0, last: Vec3 = [...p.position];
  for (let k = 0; k < seconds * 30 && n < points.length; k++) {
    // He slows down before a corner, or he runs past the door.
    const near = gait.on && flat(p.position, points[n]) < 4;
    t.step(() => ({ yaw: toward(p, points[n]), walk: near ? 0.5 : 1, buttons: (near ? 0 : Button.sprint) | (stuck > 10 && k % 8 < 2 ? Button.jump : 0) }));
    if (k % 6 === 0) {
      stuck = flat(p.position, last) < 0.3 ? stuck + 6 : 0;
      last = [...p.position];
    }
    if (flat(p.position, points[n]) < 1.2) n++;
  }
  return n === points.length;
}

/** Which floor under somebody's feet went in this tick. */
export function fellUnder(g: Game, events: SimEvent[], before: Vec3[], beyond = -99) {
  const base = g.world.panelBase(building)!, out: string[] = [];
  for (const e of events) {
    if ((e.type !== 'collapse' && e.type !== 'panelBreak') || e.building !== building) continue;
    for (const id of e.type === 'collapse' ? e.panels : [e.panel]) {
      const { panel: q } = g.world.boxes[base + id];
      if ((q.kind !== 'floor' && q.kind !== 'roof') || inTower(q.center[0], q.center[2])[0] < beyond) continue;
      g.s.players.forEach((p, i) => {
        const [x, y, z] = before[i], c = Math.cos(q.yaw), s = Math.sin(q.yaw), dx = x - q.center[0], dz = z - q.center[2];
        if ((p.health > 0 || p.stance === 'downed') && Math.abs(y - q.center[1] - q.half[1]) < 0.35 && Math.abs(dx * c - dz * s) < q.half[0] && Math.abs(dx * s + dz * c) < q.half[2]) out.push(`player ${p.id} on floor ${floorOf(p)}, panel ${id}, ${(g.s.time / 30).toFixed(1)} s`);
      });
    }
  }
  return out;
}

/** Is he on the half that leans, or in it? */
export function riding(g: Game, p: PlayerState) {
  const course = g.world.course!, i = course.piece('half');
  if (course.state.gone.includes(i) || !course.state.starts[i]) return false;
  const [x, y, z] = toLocal(course.pose(i), p.position);
  return Math.abs(x) < 7.7 && Math.abs(z) < 13.6 && y > -0.2 && y < 14;
}

/** This player knows to sprint up the tilted floor and jump at the gap.
 * A passing run shows the crossing is possible. It says nothing about
 * whether a new player can find it. Watch from the landing instead of
 * searching for supplies back over the edge. */
function crossOffice(g: Game, p: PlayerState, target: Vec3 | undefined, f: InputFrame) {
  if (g.runtime.id !== 'lean' || !g.runtime.piece('half') || p.stunt || p.stance !== 'stand') return;
  const [x, y, z] = p.position;
  if (!riding(g, p)) {
    if (floorOf(p) === 8 && inTower(x, z)[0] > HALF.crack) {
      f.moveX = f.moveY = 0;
      f.buttons &= Button.use | Button.fire | Button.reload;
      f.yaw = toward(p, spot(8, -6, 4));
    }
    return;
  }
  if (!target) return;
  const distance = flat(p.position, target);
  if (distance < 1 || distance > 8 || target[1] > y || y - target[1] > 4) return;
  const dx = (target[0] - x) / distance, dz = (target[2] - z) / distance;
  const course = g.world.course!;
  if (Math.abs(course.top(x, z, y + 0.3) - y) > 0.15) return;
  const [nx, ny, nz] = course.normal, rise = -(dx * nx + dz * nz) / ny;
  if (rise < 0.1) return;
  f.yaw = toward(p, target);
  f.moveX = 0;
  f.moveY = 1;
  f.buttons = Button.sprint;
  const stride = 1.3, level = y + stride * rise;
  if (g.world.groundHeight(x + stride * dx, z + stride * dz, level + 0.3) < level - 0.45 &&
      p.velocity[0] * dx + p.velocity[2] * dz > 1.5) f.buttons |= Button.jump;
}

export const played = (crew: number, seed: number) =>
  test(`${crew} who play it: no floor falls while somebody alive is on it, and it ends`, built, async () => {
    const t = await tower(crew, seed), { seeker } = await import('../../tools/lab/players.ts');
    const { g } = t, bots = g.s.players.map((_, i) => seeker(g, seed * 10 + i));
    const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts');
    const { topDown } = await import('../../src/client/stage/missions/09.ts'), stage = new Timeline(), odd = new Set<string>();
    const places = structuredClone(MOMENT.steps.map((x) => x.stand));
    let snap = g.tick().snapshot, falls = 0, seen: SimEvent[] = [];
    for (let k = 0; k < 30 * 1080 && t.act() !== 'end'; k++) {
      const before = g.s.players.map((p) => [...p.position] as Vec3);
      // Whoever is out waits for the others and shoots back. The bot by itself loses patience and goes in again.
      g.s.players.forEach((p, i) => {
        const f = bots[i].play(snap, i), waits = crew > 1 && g.s.counters['out/' + p.id] !== undefined && !g.s.players.some((q) => q.stance === 'downed' && flat(q.position, p.position) < 20);
        crossOffice(g, p, snap.objective?.target ?? undefined, f);
        g.input(p.id, { ...f, ...(waits && { moveX: 0, moveY: 0, buttons: f.buttons & (Button.fire | Button.reload) }), seq: k + 2 });
      });
      const out = g.tick();
      snap = out.snapshot;
      falls += out.events.filter((e) => e.type === 'collapse' && e.building === building && e.panels.length > 9).length;
      // In one single step the half that leans takes the place of the real floors, under everybody's feet and at the same height.
      const swap = out.events.some((e) => e.type === 'mission' && e.phase === 'eight/goes');
      // In that one step the piece takes the place of the pond half, and only of that.
      assert.deepEqual(fellUnder(g, out.events, before, swap ? HALF.crack : -99), []);
      if (swap) g.s.players.forEach((p, i) => p.health > 0 && assert.ok(p.position[1] > levels[7] - 0.3 && p.position[1] < levels[8], 'whoever is alive is on eight when the piece takes over, ' + p.position[1]));
      // And it only goes down once nobody is on it. Until then the others draw them across.
      if (g.runtime.piece('half') > HANGS - 0.4) assert.deepEqual(g.s.players.filter((p) => riding(g, p)).map((p) => p.id), []);
      // The staging sees the same game: everything somewhere, and nothing there twice.
      seen.push(...out.events);
      if (k % 24) continue;
      const f = stage.read(g.mission, snap, seen), keys = new Set<string>();
      seen = [];
      common(f, null, 1);
      topDown(f);
      for (const q of f.notes) {
        if (![...q.position, q.yaw ?? 0, q.pitch ?? 0, q.roll ?? 0, q.size ?? 1].every(Number.isFinite)) odd.add('nowhere: ' + q.key);
        if (keys.has(q.key)) odd.add('twice: ' + q.key);
        keys.add(q.key);
      }
    }
    assert.deepEqual([...odd], []);
    // Somebody walks on from where he was put. The place itself stays, or the next restart begins where he fell.
    assert.deepEqual(MOMENT.steps.map((x) => x.stand), places);
    assert.equal(t.act(), 'end', JSON.stringify({
      goal: g.s.objective,
      players: g.s.players.map(p => ({ at: p.position, stance: p.stance, health: p.health, use: p.use })),
      progress: Object.fromEntries(Object.entries(g.s.counters).filter(([key]) => /^(cloth|five|lift|stairs|ward|out)\//.test(key))),
    }));
    assert.ok(falls >= 7, falls + ' falls');
  });

/** The crown is down and nobody has to be waited for: the moment comes as soon as they are all in the room on eight. */
export function crownless({ g }: Tower) {
  for (const id of ['throw/0', 'fell/0', 'fell/1', 'fell/2']) g.s.counters[id] = g.s.time;
  // And the man behind the door on nine has had his time.
  g.s.counters['guard/found'] = g.s.time - 1500;
}

/**
 * They let go over the rim as the half goes down, hang from it, pull themselves up, and stand there for the rest of nine seconds. Checked for everybody in every
 * game: nobody's hold is taken from him, nobody falls, and neither a fall nor the building takes any health. `downs`: so many may be struck down by soldiers.
 */
export async function tornEdge(crew: number, seed: number, downs: number) {
  const t = await tower(crew, seed), { g } = t, n = g.s.counters, a = g.s.army.view, hung = new Set<number>(), dropped = new Set<number>(), down = new Set<number>(), stood: { x: Float32Array; z: Float32Array }[] = [];
  crownless(t);
  g.s.players.forEach((p, i) => t.put(p, spot(8, 3 + i, 3)));
  for (let k = 0; k < 30 * 70 && !(g.runtime.piece('half') >= HANGS + 3); k++) t.step();
  assert.equal(n['lean/rest'], undefined);
  // Over the rim, 0.7 s before the end. It has tipped inwards by then, and whoever let go there came down exactly where the panels of all storeys meet.
  g.s.players.forEach((p, i) => t.put(p, spot(8, -1.5, [2.2, 3, 7, -10][i], 0.3)));
  const low = g.s.players.map(() => 100);
  for (let k = 0; k < 30 * 9; k++) {
    // Where the soldiers were in the last three seconds: a blow comes from one of them, a shot from where he let it go. A fall and a stone come from elsewhere.
    stood.push({ x: Float32Array.from(a.x.subarray(0, a.count)), z: Float32Array.from(a.z.subarray(0, a.count)) });
    if (stood.length > 90) stood.shift();
    const events = t.step(undefined, false), theirs = ([x, , z]: Vec3) => [...stood, a].some((s) => { for (let i = 0; i < s.x.length; i++) if (Math.hypot(s.x[i] - x, s.z[i] - z) < 1) return true; return false; });
    for (const e of events) {
      assert.ok(!(e.type === 'mission' && e.phase === 'restore'), `seed ${seed}: nobody is put back`);
      if (e.type === 'playerDowned') down.add(e.player);
      if (e.type !== 'playerHurt') continue;
      const p = g.s.players.find((q) => q.id === e.player)!;
      assert.ok(flat(e.from, p.position) > 0.2 && theirs(e.from), `seed ${seed}: nobody dies of it, player ${e.player} loses ${e.amount} from ${e.from.map((v) => v.toFixed(1))}, he is at ${p.position.map((v) => v.toFixed(1))}`);
    }
    for (const [i, p] of g.s.players.entries()) {
      low[i] = Math.min(low[i], p.health);
      if (p.stunt?.kind === 'hang') hung.add(p.id);
      if (floorOf(p) < 8 && !p.stunt && hung.has(p.id)) dropped.add(p.id);
    }
    if (n['lean/rest'] === g.s.time) assert.ok(g.s.players.every((p) => !p.stunt), `seed ${seed}: it is over when the last of them is up`);
  }
  assert.equal(hung.size, crew, `seed ${seed}: all of them have hung there`);
  assert.deepEqual([...dropped], [], `seed ${seed}`);
  assert.equal(t.act(), 'cloth', `seed ${seed}: and it goes on`);
  for (const p of g.s.players) assert.ok(floorOf(p) === 8 && (p.health > 0 || down.has(p.id)), `seed ${seed}, player ${p.id}: ${p.health} on ${floorOf(p)}`);
  assert.ok(down.size <= downs, `seed ${seed}: ${[...down]} struck down`);
  return { down: down.size, lost: low.reduce((all, h) => all + 100 - h, 0) };
}
