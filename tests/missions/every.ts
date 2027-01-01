import { ROLES } from '../../src/client/stage/folk/roles.ts';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { Interest } from '../../server/interest.ts';
import { common } from '../../src/client/stage/common.ts';
import { SCORES } from '../../src/client/stage/missions.ts';
import { roles } from '../../src/client/stage/people.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { BOSSES } from '../../src/shared/look.ts';
import type { SimEvent, Snapshot } from '../../src/shared/types.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { Game, type SimOptions } from '../../src/sim/index.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { allowed, measure } from '../../tools/lab/start-at.ts';
import { continuations } from '../../src/sim/continuations.ts';

// What broke before and holds for every mission on its real ground, whoever wrote it. Eight files share the campaign, so that
// they can run side by side, and each level is read from the disk once for all of its tests.
const skip = existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh';
const crew = (n: number) => CHARACTERS.slice(0, n).map((character, id) => ({ id, character, name: '' }));
/** Everybody the stage can show: its own cast, those of roles.ts and each of its people by name (src/client/stage/README.md), and those company.ts dresses as people of the army. Anybody else would come as the student. */
const CAST = new Set<string>([...roles, ...Object.values(ROLES).flat(), ...BOSSES, 'scribe', 'sleeper', 'survivor', 'soldier', 'netter']);
type Level = () => SimOptions & { mission: Mission };
const game = (level: Level, players = 1) => { const l = level(); return new Game({ mission: l.mission.id, seed: 4, players: crew(players) }, l); };

/** Every act, or every objective of a mission that is still a chain. */
const steps = (m: Mission) => (m.acts ?? m.objectives).map((s) => s.id);
const enter = (g: Game, k: number) => (g.mission.acts ? enterAct(g, k) : g.runtime.begin(k));
/** Nobody dies of a test that is about something else. */
function play(g: Game, ticks: number, each?: (snapshot: Snapshot, events: SimEvent[], last: boolean) => void) {
  for (let i = 0; i < ticks; i++) {
    for (const p of g.s.players) if (p.health > 0) p.health = 100;
    const { snapshot, events } = g.tick();
    each?.(snapshot, events, i === ticks - 1);
  }
}
/** Does everything that can be done here at once: levers, pins, doors. */
const work = (g: Game) => g.s.props.forEach((p, i) => { if (p.active) g.runtime.activate(i); });

/** Everything that decides what happens next, rounded so that only real differences count. */
function state(g: Game) {
  const { s } = g, v = s.army.view, r = (n: number) => Math.round(n * 1000) / 1000;
  return {
    act: g.runtime.id, time: s.time, counters: { ...s.counters }, props: s.props.map((p) => [p.id, p.active, ...p.position.map(r)]),
    players: s.players.map((p) => [p.id, r(p.health), p.vehicle, ...p.position.map(r)]),
    vehicles: s.vehicles.map((c) => [c.kind, r(c.health), ...c.position.map(r)]),
    people: s.people.map((p) => [p.id, p.mode, ...p.position.map(r)]),
    soldiers: Array.from({ length: v.count }, (_, i) => [v.id[i], r(s.army.hp[i]), v.pose?.[i] ?? 0, r(v.x[i]), r(v.y[i]), r(v.z[i])]),
  };
}
/** The first few differences, not two thousand soldiers. */
function same(a: ReturnType<typeof state>, b: ReturnType<typeof state>, why: string) {
  for (const key of Object.keys(a) as (keyof typeof a)[]) {
    if (JSON.stringify(a[key]) === JSON.stringify(b[key])) continue;
    const [x, y] = [a[key], b[key]].map((v) => (Array.isArray(v) ? v : Object.entries(v as object))) as unknown[][];
    const at = x.map((_, i) => i).filter((i) => JSON.stringify(x[i]) !== JSON.stringify(y[i]));
    assert.fail(`${why}: ${key} differ, ${at.slice(0, 3).map((i) => `${JSON.stringify(x[i])} and ${JSON.stringify(y[i])}`).join('; ') || `${x.length} and ${y.length}`}`);
  }
}

/** Four play the mission act by act, somebody leaves and comes back in each, and everything that is wrong is written down. */
async function campaign(level: Level) {
  const g = game(level, 4), m = g.mission, ids = steps(m), score = (await SCORES[m.id]?.()) ?? (() => {});
  const wrong = { late: [] as string[], four: [] as string[] }, strangers = new Set<string>(), watcher = new Timeline(), frame = new WorldFrame();
  const look = (t: Timeline, s: Snapshot, events: SimEvent[]) => {
    const f = t.read(m, s, events);
    common(f, null, 1);
    score(f);
    for (const n of f.notes) if (n.model === 'actor' && !CAST.has(n.role!)) strangers.add(`${n.key.replace(/\d+/g, '#')} is a "${n.role}", and nobody plays that`);
    return new Set(f.notes.map((n) => n.key.replace(/\d+/g, '#') + ':' + n.model));
  };
  // A tick begins by forgetting the events of the last one, and what the test does between two ticks sends some as well.
  let sent: SimEvent[] = [], compared = 0;
  const between = (act: () => void) => { g.events.length = 0; act(); sent.push(...structuredClone(g.events)); };
  // A cue or a stone is sent once. In five steps in a row it is a condition that forgot that it has happened.
  const rows = new Map<string, [last: number, count: number]>();
  let tick = 0;
  const storm = (events: SimEvent[]) => {
    tick++;
    for (const key of new Set(events.map((e) => (e.type === 'mission' ? 'the cue ' + e.phase : e.type === 'explosion' ? 'an explosion, ' + e.kind : e.type === 'projectile' && e.kind === 'boulder' ? 'a stone' : '')))) {
      const [last, count] = rows.get(key) ?? [0, 0], now = last === tick - 1 ? count + 1 : 1;
      rows.set(key, [tick, now]);
      if (key && now === 5) wrong.four.push(`${g.runtime.id}: ${key} in five steps in a row`);
    }
  };
  const watch = (s: Snapshot, events: SimEvent[]) => { storm(events); if (sent.length + events.length) watcher.read(m, s, [...sent, ...events]); sent = []; };
  for (const k of ids.keys()) {
    if (k) between(() => enter(g, k));
    // The first one is the host.
    const gone = k % 4;
    g.leave(gone);
    play(g, 5, watch);
    if (g.s.players.length !== 3 || !g.join(crew(4)[gone])) wrong.four.push(`${ids[k]}: there is no room for whoever comes back`);
    play(g, 1, watch);
    assert.deepEqual(g.s.players.map((p) => p.id).sort(), [0, 1, 2, 3]);
    const back = g.s.players.find((p) => p.id === gone)!;
    if (Math.min(...g.s.players.filter((p) => p !== back).map((p) => Math.hypot(...p.position.map((v, i) => v - back.position[i])))) > 30) wrong.four.push(`${ids[k]}: whoever comes back stands far from the others`);

    // Whoever came back and the next one. After four acts it was everybody's turn, and all four stand together anyway.
    const lines = [gone, (gone + 1) % 4].map((id) => ({ id, encoder: new SnapshotEncoder(1), decoder: new SnapshotDecoder(1), interest: new Interest(), bytes: 0, ticks: 0 })), seconds = 5;
    let ticks = 0;
    play(g, 30 * (seconds + 1), (s, events, last) => {
      watch(s, events);
      ticks++;
      frame.update(s);
      for (const line of lines) {
        const me = s.players.find((p) => p.id === line.id)!;
        assert.ok(me.position.every(Number.isFinite), `${ids[k]}: player ${line.id} is nowhere`);
        const data = line.encoder.encode(frame, { tolerance: line.interest.update(me, s.soldiers, g.viewDistance), budget: 1e5, events, ref: me.position.map(Math.round), stamp: ticks, echo: null });
        const got = line.decoder.decode(data)!;
        line.encoder.acknowledge(line.decoder.ack!);
        // As the lab measures it: the first second carries the whole picture once, then five are counted, or fewer when the
        // mission ends before. The limit is one for a battle, and behind the end card nobody fights.
        if (ticks > 30 && s.objective) { line.bytes += data.length; line.ticks++; }
        assert.equal(got.events.length, events.length);
        if (last) try { arrives(ids[k], s, got); } catch (error) { wrong.four.push((error as Error).message); }
      }
    });
    for (const line of lines) {
      const rate = (line.bytes / line.ticks) * 30;
      if (line.ticks >= 30 && rate > 40_000) wrong.four.push(`${ids[k]}: ${Math.round(rate / 1000)} KB/s for player ${line.id}`);
      if (line.ticks < 30 && g.s.objective) wrong.four.push(`${ids[k]}: nothing was counted for player ${line.id}`);
    }

    between(() => work(g));
    play(g, 90, watch);
    // The end card is up, and nobody joins that any more.
    if (!g.s.objective) continue;
    compared++;
    const at = g.runtime.id, joiner = new Timeline();
    play(g, 1, (s, events) => {
      const there = look(watcher, s, events), late = look(joiner, s, events), only = (a: Set<string>, b: Set<string>) => [...a].filter((x) => !b.has(x)).join(' ');
      const missing = only(there, late), extra = only(late, there);
      if (missing || extra) wrong.late.push(`${at}: ${missing && 'does not see ' + missing}${missing && extra && ', '}${extra && 'still sees ' + extra}`);
    });
  }
  wrong.four.push(...strangers);
  if (compared < ids.length - 1) wrong.late.push(`only ${compared} of ${ids.length} acts were looked at`);
  return wrong;
}

function checks(id: string, load: () => Promise<Level>) {
  let ready: Promise<Level> | null = null, played: ReturnType<typeof campaign> | null = null;
  const level = () => (ready ??= load());
  // Whichever test comes first plays it.
  const found = async () => (played ??= campaign(await level()));

  test(id + ' offers only checked entrances after a build change', { skip }, async () => {
    const rows = await measure(id, level());
    assert.deepEqual(continuations[id], allowed(rows), 'Repeat tools/lab/start-at.ts for this mission and review the changed entrances');
  });

  test(id + ' looks the same to somebody who joins late as to somebody who was there', { skip }, async () => assert.deepEqual((await found()).late, []));

  test(id + ' holds four players in every act, sends them all of it once, and needs less than 40 KB/s for each', { skip }, async () => assert.deepEqual((await found()).four, []));

  test(id + ' goes on the same way every time a checkpoint in the middle of an act is loaded', { skip }, async () => {
    const g = game(await level(), 2), ids = steps(g.mission);
    for (const k of ids.keys()) {
      if (k) enter(g, k);
      play(g, 45);
      const saved = g.save(), at = g.runtime.id, again = () => { g.restore(saved); play(g, 45); return state(g); };
      const first = again();
      // Whatever happens now must be forgotten completely.
      work(g);
      play(g, 60);
      same(first, again(), `${ids[k]}, loaded twice`);
      g.restore(saved);
      assert.equal(g.runtime.id, at, 'back in the same act');
    }
  });
}

/** What was sent has to come out at the other end, within the exactness of the wire format. */
function arrives(where: string, s: Snapshot, got: NonNullable<ReturnType<SnapshotDecoder['decode']>>) {
  const near = (a: unknown, b: unknown, path: string): void => {
    if (typeof b === 'number') { assert.ok(typeof a === 'number' && Math.abs(a - b) <= Math.max(0.07, Math.abs(b) * 0.003), `${where}: ${path} was ${b} and arrives as ${a}`); return; }
    if (b === null || b === undefined || typeof b !== 'object') { assert.ok(a === b || (a ?? null) === (b ?? null), `${where}: ${path} was ${b} and arrives as ${a}`); return; }
    assert.ok(a && typeof a === 'object', `${where}: ${path} does not arrive`);
    for (const key of Object.keys(b)) near((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], `${path}.${key}`);
  };
  assert.equal(got.tick, s.tick);
  assert.equal(got.objective?.id, s.objective?.id);
  assert.equal(got.objective?.startTick, s.objective?.startTick);
  assert.deepEqual(got.players.map((p) => p.id), s.players.map((p) => p.id));
  s.players.forEach((p, i) => { near(got.players[i].position, p.position, `player ${p.id}.position`); near(got.players[i].health, p.health, `player ${p.id}.health`); });
  assert.deepEqual(got.vehicles.map((v) => v.id), s.vehicles.map((v) => v.id));
  const world = got.world as Record<string, unknown>, plain = JSON.parse(JSON.stringify({ people: s.people, props: s.props, ladders: s.ladders, tanks: s.tanks, heroSets: s.heroSets, bossPhase: s.bossPhase, weather: s.weather, hour: s.hour, lightsOut: s.lightsOut }));
  for (const key of Object.keys(plain)) near(world[key], plain[key], key);
}

/** Part 0 to 7 of the campaign: two missions each. */
export function every(part: number, of = 8) {
  CAMPAIGN.forEach((id, i) => { if (i % of === part) checks(id, () => levelFor(id)); });
}
