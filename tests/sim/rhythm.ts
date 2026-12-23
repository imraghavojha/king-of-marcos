// Input-only campaign probe. The pilot never writes state or restores checkpoints.
import { readFileSync, writeFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { loadHeight, GROUND_PATH } from '../../src/shared/height.ts';
import { loadCityTile, tilePath, INDEX_PATH, cutGround } from '../../src/shared/city-load.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';

import { navigator } from '../missions/c-path.ts';
import { pilot } from '../missions/c-pilot.ts';
const data = (name: string) => {
  const b = readFileSync('assets/built/' + name);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const index = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
const count = Number(process.argv[3] ?? 4),
  skill = Number(process.argv[4] ?? 1),
  seed = Number(process.argv[5] ?? 1);
for (const m of (process.argv[2] ?? '14,15').split(',').map(Number)) {
  const mission = await loadMission(CAMPAIGN[m - 1]),
    ground = loadHeight(data(GROUND_PATH));
  cutGround(ground, index.cuts);
  const buildings = missionTiles(index, mission).flatMap((name) => loadCityTile(data(tilePath(name))).buildings);

  const make = () =>
    new Game(
      {
        mission: mission.id,
        seed,
        players: CHARACTERS.slice(0, count).map((character, id) => ({ character, id, name: '' })),
      },
      { mission, buildings, ground },
    );
  const g = make();
  const inputs = new Float64Array(49500 * count * 7);
  const bot = pilot(mission, skill, seed, true, g.world, navigator(g.world));
  let s = g.tick().snapshot;
  const times: number[] = [],
    top: { ms: number; at: string; tick: number }[] = [];
  const last = s.players.map((p) => [...p.position] as Vec3),
    warning = last.map(() => [] as { x: number; z: number; at: number }[]),
    buttons = last.map(() => 0),
    slots = last.map(() => 0),
    decision = last.map(() => -90);
  let lastAction = 0,
    longest = 0,
    restores = 0,
    t = 0,
    hurt = 0,
    rear = 0,
    unwarned = 0,
    empty = 0,
    dry = 0,
    still = 0,
    choices = 0,
    hits = 0,
    downs = 0,
    peak = 0,
    jams = 0,
    stopped = 0,
    prior = '',
    peakActive = 0;
  const minutes = new Map<number, number>();
  const record = (bit: number) => {
    const k = Math.floor(t / 1800);
    minutes.set(k, (minutes.get(k) ?? 0) | bit);
  };
  while (s.objective && t < 49500 && restores < 2 && stopped < 2600) {
    const at = s.objective.id;
    if (process.env.TRACE && at === 'Hold the rope' && t % 240 === 0)
      console.log(
        'rope',
        t,
        g.s.counters.passage,
        JSON.stringify(s.players.map((p) => [p.position, p.health, p.stance, p.motion?.buttons])),
      );
    if (at !== prior) {
      if (process.env.TRACE)
        console.log(
          t,
          at,
          s.players.map((p) => p.position.map(Math.round)),
        );
      prior = at;
      record(4);
    }
    for (let i = 0; i < count; i++) {
      const f = bot.input(s, i),
        pressed = f.buttons & ~buttons[i];
      if (
        (pressed & (B.use | B.reload | B.throwItem | B.dive | B.melee | B.aim | B.jump | B.fire) ||
          slots[i] !== f.weaponSlot) &&
        t - decision[i] >= 24
      ) {
        choices++;
        decision[i] = t;
        record(2);
      }
      const o = (t * count + i) * 7;
      inputs[o] = f.moveX;
      inputs[o + 1] = f.moveY;
      inputs[o + 2] = f.yaw;
      inputs[o + 3] = f.pitch;
      inputs[o + 4] = f.buttons;
      inputs[o + 5] = f.weaponSlot;
      inputs[o + 6] = f.seq;
      slots[i] = f.weaponSlot;
      buttons[i] = f.buttons;
      g.input(i, f);
    }
    const then = performance.now(),
      out = g.tick(),
      ms = performance.now() - then;
    times.push(ms);
    if (ms >= 10) top.push({ ms: +ms.toFixed(2), at, tick: t });
    s = out.snapshot;
    t++;
    peak = Math.max(peak, s.soldiers.count);
    peakActive = Math.max(peakActive, g.crowd.count);
    for (let n = 0; n < g.crowd.count; n++) {
      const i = g.crowd.index[n],
        a = g.s.army,
        v = a.view;
      if (!a.wind[i] || v.phase[i] > 0.02) continue;
      const k = g.playerIndex(a.target[i]);
      if (k < 0) continue;
      record(1);
      const p = s.players[k];
      if ((v.x[i] - p.position[0]) * Math.sin(p.yaw) + (v.z[i] - p.position[2]) * Math.cos(p.yaw) <= 0)
        warning[k].push({ x: v.x[i], z: v.z[i], at: t });
    }
    for (const e of out.events) {
      if (e.type === 'mission') {
        bot.signal(e.phase);
        if (e.phase === 'restore') restores++;
        if (e.phase.includes('/')) record(8);
      }
      if (e.type === 'playerDowned') downs++;
      if (e.type === 'rangedWarning') {
        warning[e.player].push({ x: e.position[0], z: e.position[2], at: t });
        record(1);
      }
      if (e.type === 'projectile') record(1);
      if (e.type === 'soldierDeath') {
        record(4);
        hits++;
      }
      if (e.type === 'playerHurt') {
        hurt++;
        record(1);
        const p = s.players[e.player],
          x = e.from[0] - p.position[0],
          z = e.from[2] - p.position[2];
        if (x * Math.sin(p.yaw) + z * Math.cos(p.yaw) > 0) {
          rear++;
          if (!warning[e.player].some((c) => t - c.at <= 90 && (e.from[0] - c.x) ** 2 + (e.from[2] - c.z) ** 2 < 2.25))
            unwarned++;
        }
      }
      if (e.type === 'shot' || e.type === 'playerHurt' || e.type === 'explosion') {
        longest = Math.max(longest, t - lastAction);
        lastAction = t;
      }
    }
    if (t % 30 === 0) {
      let moved = false;
      for (let i = 0; i < count; i++) {
        warning[i] = warning[i].filter((c) => t - c.at < 90);
        const p = s.players[i],
          q = p.position,
          r = last[i],
          k = g.s.kit[i];
        if (p.health && Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]) > 0.2) moved = true;
        else if (p.health) still++;
        if (!p.ammo && !p.reserve) {
          dry++;
          if (
            k.guns.every((w, j) => w === 'knife' || w === 'poleaxe' || j === k.slot || (k.clips[j] <= 0 && !k.spare[j]))
          )
            empty++;
        }
        r[0] = q[0];
        r[1] = q[1];
        r[2] = q[2];
      }
      stopped = moved ? 0 : stopped + 30;
      for (let i = 0; i < s.soldiers.count; i++)
        if (g.s.army.hp[i] && !g.s.army.passive[i] && g.s.army.jam[i] >= 180) jams++;
    }
  }
  const pct = (p: number) => +times[Math.floor(p * (times.length - 1))].toFixed(3);
  times.sort((a, b) => a - b);
  top.sort((a, b) => b.ms - a.ms);
  console.log(
    JSON.stringify({
      m,
      count,
      skill,
      seed,
      ended: s.objective?.id ?? 'complete',
      time: t / 30,
      peak,
      peakActive,
      decisions: choices,
      decisionSec: (t * count) / 30 / choices,
      minutes: [...minutes.values()],
      gap: Math.max(longest, t - lastAction) / 30,
      hits,
      hurt,
      rear,
      unwarned,
      dry,
      empty,
      stillPct: (still * 3000) / t / count,
      jams,
      flanks: g.s.counters['sim/flank'] ?? 0,
      guards: g.s.counters['sim/sentry'] ?? 0,
      downs,
      restores,
      p50: pct(0.5),
      p95: pct(0.95),
      p99: pct(0.99),
      max: pct(1),
      over15: times.filter((x) => x > 15).length,
      top: top.slice(0, 8),
    }),
  );

  if (process.env.RECORD)
    writeFileSync('tests/sim/mission-' + m + '.log', new Uint8Array(inputs.buffer, 0, t * count * 7 * 8));
  // Replay the same commands without pilot path searches. These run in
  // another process in the game and their GC pauses can swamp tick timing.
  const replay = make(),
    cost = new Float64Array(t),
    peaks: string[] = [];
  const frame = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, seq: 0 };
  replay.tick();
  for (let j = 0; j < t; j++) {
    for (let i = 0; i < count; i++) {
      const o = (j * count + i) * 7;
      frame.moveX = inputs[o];
      frame.moveY = inputs[o + 1];
      frame.yaw = inputs[o + 2];
      frame.pitch = inputs[o + 3];
      frame.buttons = inputs[o + 4];
      frame.weaponSlot = inputs[o + 5];
      frame.seq = inputs[o + 6];
      replay.input(i, frame);
    }
    const begin = performance.now();
    replay.tick();
    cost[j] = performance.now() - begin;
    if (cost[j] > 15) peaks.push(j + ':' + cost[j].toFixed(2));
  }
  if (
    replay.s.seed !== g.s.seed ||
    replay.s.kills !== g.s.kills ||
    JSON.stringify(replay.s.players) !== JSON.stringify(g.s.players)
  )
    throw Error('Replay diverged');
  cost.sort();
  console.log(
    'replay',
    JSON.stringify({
      m,
      t,
      p50: cost[t >> 1],
      p95: cost[Math.floor(t * 0.95)],
      p99: cost[Math.floor(t * 0.99)],
      max: cost[t - 1],
      over15: peaks.length,
      peaks: peaks.slice(0, 10),
    }),
  );
}
