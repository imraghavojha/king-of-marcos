import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { WebSocket as Raw } from 'ws';
import { startServer } from '../../server/main.ts';
import { cleanName, parseText } from '../../server/guard.ts';
import { LagHistory, MAX_REWIND_TICKS } from '../../server/lag.ts';
import { Room } from '../../server/room.ts';
import { PROTOCOL, SnapshotDecoder } from '../../src/shared/codec.ts';
import { NetError, parseInvite } from '../../src/client/core/transport.ts';
import type { SimEvent, Snapshot } from '../../src/shared/types.ts';
import { createHostedSim } from './battle.ts';
import { badNetwork as relay, type Line } from './bad-network.ts';
import { Bot as Player, sleep } from './bot.ts';

type Server = Awaited<ReturnType<typeof startServer>>;
const battle = new URL('./battle.ts', import.meta.url).href;
const quiet = { port: 0, host: '127.0.0.1', site: '/nonexistent', log: () => {}, missions: [] as string[] };
const direct = (s: Server) => `ws://127.0.0.1:${s.port}/ws`;
let server: Server;
// Everything opened here is closed at the end, also when a test fails halfway.
const open: (() => unknown)[] = [];
class Bot extends Player { constructor() { super(); open.push(() => this.stop()); } }
const badNetwork = async (port: number, line: Line) => { const l = await relay(port, line); open.push(() => l.close()); return l; };
const failures: string[] = [];
const BATTLES = ['battle-10-cross','battle-10-cross-nolag', 'battle-10', 'battle-50', 'battle-100', 'battle-600', 'battle-1500'];
before(async () => { server = await startServer({ ...quiet, sim: battle, missions: BATTLES, maxRooms: 7, log: (l) => { if (/failed|stopped/.test(l)) failures.push(l); } }); });
after(async () => { for (const end of open) await end(); await server.close(); assert.deepEqual(failures, []); });

describe('online', { concurrency: true }, () => {
test('four players share a battle at 150 ms and 3% loss', async () => {
  const line = await badNetwork(server.port, { delay: 75, jitter: 10, loss: 0.03 });
  const first = await new Bot().join({ url: line.url, name: 'One', mission: 'battle-1500' }), code = first.net.code;
  const bots = [first, ...(await Promise.all(['Two', 'Three', 'Four'].map((name) => new Bot().join({ url: line.url, code, name }))))];
  await assert.rejects(new Bot().join({ url: line.url, code }), (e: NetError) => e.reason === 'full');
  await sleep(4000);
  const from = bots.map((b) => ({ ...b.net.stats, snapshots: b.snapshots, skips: b.skips }));
  for (const b of bots) b.longestGapMs = 0;
  // What two players see of the same soldier at the same tick must agree.
  const seen = new Map<number, Snapshot>();
  let compared = 0, apart = 0;
  bots[1].onSnapshot = (s) => { seen.set(s.tick, { ...s, soldiers: { ...s.soldiers, x: s.soldiers.x.slice(), z: s.soldiers.z.slice(), id: s.soldiers.id.slice() } }); };
  bots[2].onSnapshot = (s) => {
    const other = seen.get(s.tick)?.soldiers;
    if (!other || other.count !== s.soldiers.count) return;
    for (let i = 0; i < other.count; i += 7) { compared++; apart += Math.hypot(other.x[i] - s.soldiers.x[i], other.z[i] - s.soldiers.z[i]); }
  };
  await sleep(10_000);
  bots.forEach((b, i) => {
    const s = b.net.stats, packets = s.packets - from[i].packets, rate = (s.bytesDown - from[i].bytesDown + packets * 44) / 10;
    assert.ok(rate < 40_000, `player ${i} received ${rate} bytes a second`);
    assert.ok(b.snapshots - from[i].snapshots > 290, `player ${i} got ${b.snapshots - from[i].snapshots} snapshots in 10 s`);
    assert.ok(b.skips - from[i].skips <= 3, `player ${i} skipped ${b.skips - from[i].skips} times`);
    assert.ok(b.net.latencyMs > 140 && b.net.latencyMs < 350, `latency ${b.net.latencyMs}`);
    assert.equal(b.last!.players.length, 4);
    assert.equal(b.last!.soldiers.count, 1500);
    assert.deepEqual(b.net.roster.map((r) => r.name).sort(), ['Four', 'One', 'Three', 'Two']);
    assert.equal(new Set(b.net.roster.map((r) => r.character)).size, 4);
  });
  assert.ok(compared > 10_000 && apart / compared < 0.25, `${apart / compared} m apart over ${compared}`);
  bots.forEach((b) => b.stop());
  await line.close();
});

test('rewinding makes a crossing target hittable at 150 ms', async () => {
  const line = await badNetwork(server.port, { delay: 75, jitter: 10, loss: 0.03 });
  const rate = async (mission: string) => {
    const bot = await new Bot().join({ url: line.url, mission });
    await sleep(3000);
    bot.events = [];
    await sleep(9000);
    const shots = bot.events.filter((e) => e.type === 'shot').length, hits = bot.events.filter((e) => e.type === 'soldierHit').length;
    bot.stop();
    assert.ok(shots > 25, `${shots} shots`);
    return hits / shots;
  };
  const [on, off] = await Promise.all([rate('battle-10-cross'), rate('battle-10-cross-nolag')]);
  assert.ok(on > 0.6 && off < 0.3, `hit rate ${on.toFixed(2)} with rewinding, ${off.toFixed(2)} without`);
  await line.close();
});

test('a dropped player comes back as themselves', async () => {
  const line = await badNetwork(server.port, { delay: 20, jitter: 5, loss: 0 });
  const a = await new Bot().join({ url: line.url, name: 'A', character: 'mohit', mission: 'battle-100' }), b = await new Bot().join({ url: direct(server), code: a.net.code, name: 'B' });
  await sleep(500);
  const { playerId, code } = a.net, tick = a.last!.tick;
  let missed = false;
  b.net.onRoster((list) => { missed ||= list.some((r) => r.name === 'A' && !r.connected); });
  line.cut();
  await sleep(2000);
  assert.ok(missed, 'the others were told');
  assert.deepEqual(a.statuses, ['reconnecting', 'connected']);
  assert.equal(a.net.playerId, playerId); assert.equal(a.net.code, code);
  assert.ok(a.last!.tick > tick + 30, 'the game went on');
  assert.deepEqual(b.net.roster.map((r) => [r.name, r.character, r.connected]), [['A', 'mohit', true], ['B', 'raghav', true]]);
  assert.ok(a.net.self!.ackSeq > 60, 'inputs count again');
  a.stop();
  await sleep(300);
  assert.deepEqual(b.net.roster.map((r) => r.name), ['B']);
  assert.equal(b.last!.players.length, 1);
  b.stop();
  await line.close();
});

test('hostile messages never stop the room', async () => {
  const bot = await new Bot().join({ url: direct(server), mission: 'battle-100' });
  const hello = { t: 'hello', protocol: PROTOCOL, action: 'join', code: bot.net.code, name: '<img src=x onerror=alert(1)>' };
  const reasons: number[] = [];
  const attack = (messages: (string | Uint8Array)[], greet: boolean) => new Promise<void>((resolve) => {
    const socket = new Raw(direct(server));
    socket.on('error', () => {});
    socket.on('close', (code) => { reasons.push(code); resolve(); });
    socket.on('open', () => {
      if (greet) socket.send(JSON.stringify(hello));
      setTimeout(() => { for (const m of messages) socket.send(m); }, 60);
      setTimeout(() => socket.close(), 700);
    });
  });
  const noise = () => Uint8Array.from({ length: 1 + Math.random() * 300 }, () => Math.random() * 256);
  const texts = ['', '{', '[]', 'null', '{"t":"hello"}', '{"t":"mission","id":"../../etc/passwd"}', '{"__proto__":{"t":"leave"}}', JSON.stringify({ ...hello, code: ['A'], token: {} }), 'x'.repeat(1000)];
  for (let round = 0; round < 3; round++) {
    await Promise.all([
      attack(Array.from({ length: 300 }, noise), true), attack(texts, false), attack([...texts, ...texts, ...texts], true), attack([new Uint8Array(5000)], true),
      attack(Array.from({ length: 400 }, () => { const d = noise(); d[0] = 1; return d; }), true), attack([noise()], false),
    ]);
  }
  const before = bot.last!.tick;
  await sleep(1000);
  assert.ok(bot.last!.tick - before > 25, 'the room kept its pace');
  assert.ok(bot.net.roster.every((r) => !/[<>=()]/.test(r.name)));
  assert.ok(reasons.includes(1009), 'an oversized message closes the connection');
  assert.ok(reasons.includes(4000), 'nonsense gets the sender removed');
  for (const v of bot.last!.players.flatMap((p) => p.position)) assert.ok(Number.isFinite(v));
  bot.stop();
});

test('wrong codes, wrong versions and full servers are refused, an old token is not', async () => {
  const small = await startServer({ ...quiet, sim: battle, missions: BATTLES, maxRooms: 1 });
  const why = (options: object) => new Bot().join({ url: direct(small), ...options }).then(() => 'joined', (e: NetError) => e.reason);
  assert.equal(await why({ code: 'ZZZZZ' }), 'not-found');
  const bot = await new Bot().join({ url: direct(small), mission: 'battle-10' });
  assert.equal(await why({ mission: 'battle-10' }), 'busy');
  assert.equal(await why({ code: bot.net.code, token: 'x'.repeat(24) }), 'joined', 'a place that is gone: he comes in like anybody else');
  assert.equal(await why({ code: 'ZZZZZ', token: 'x'.repeat(24) }), 'not-found');
  const old = new Raw(direct(small));
  const said = await new Promise((r) => { old.on('open', () => old.send(JSON.stringify({ t: 'hello', protocol: 'old', action: 'create' }))); old.on('message', (d) => r(JSON.parse(String(d)))); });
  assert.deepEqual(said, { t: 'refused', reason: 'version' });
  bot.stop();
  await small.close();
});

test('a browser with another build than the server is told to update, one with the same build or in development plays', async () => {
  const site = join(tmpdir(), 'kom-server-build'); mkdirSync(join(site, 'packs'), { recursive: true });
  writeFileSync(join(site, 'packs/manifest.json'), JSON.stringify({ format: 1, build: 'aaaa1111' }));
  const server = await startServer({ ...quiet, site, sim: battle, missions: BATTLES }), code = (await new Bot().join({ url: direct(server), mission: 'battle-10', build: 'aaaa1111' })).net.code;
  const why = (build?: string) => { const b = new Bot(); return b.join({ url: direct(server), code, build }).then(() => { b.stop(); return 'joined'; }, (e: NetError) => e.reason); };
  assert.equal(await why('bbbb2222'), 'version');
  assert.equal(await why('aaaa1111'), 'joined');
  assert.equal(await why(), 'joined');
  await server.close();
});

});

test('rewind history interpolates and never goes past the limit', () => {
  const lag = new LagHistory(), out = [0, 0, 0, 0];
  const view = { count: 1, id: new Uint16Array([40]), x: new Float32Array(1), y: new Float32Array(1), z: new Float32Array(1), yaw: new Float32Array(1) } as never as Parameters<LagHistory['record']>[1];
  for (let t = 1; t <= 100; t++) { view.x[0] = t; lag.record(t, view); }
  lag.look(0, 95.5, 30); assert.ok(lag.rewind(0, 40, out)); assert.equal(out[0], 95.5);
  lag.look(0, 0, 1e9); lag.rewind(0, 40, out); assert.equal(out[0], 100 - MAX_REWIND_TICKS);
  lag.look(0, 90, 3); lag.rewind(0, 40, out); assert.equal(out[0], 97);
  lag.look(0, 1e9, 30); lag.rewind(0, 40, out); assert.equal(out[0], 100);
  assert.equal(lag.rewind(0, 41, out), false); assert.equal(lag.rewind(3, 40, out), false);
});

test('a restored checkpoint gives everyone a clean start, and the clock never runs back', async () => {
  const battleSim = await createHostedSim({ mission: 'battle-50', seed: 1, players: [] }), sent: (string | Uint8Array)[] = [];
  let tick = 0, time = 0, closed = 0;
  const room = new Room({
    code: 'ABCDE', mission: 'battle-50', now: () => time, out: { send: (_, d) => sent.push(d), close: () => { closed++; } },
    createSim: async (config) => {
      config.players.forEach((p) => battleSim.join(p));
      return {
        input: battleSim.input, join: battleSim.join, leave: battleSim.leave, broken: () => ({ 4: [2] }),
        tick() {
          tick++;
          const out = battleSim.tick(), events: SimEvent[] = [];
          if (tick === 10) events.push({ type: 'panelBreak', building: 4, panel: 2, impulse: [0, 0, 0], point: [0, 0, 0], seed: 1 }, { type: 'collapse', building: 4, panels: [3, 5], seed: 1 });
          if (tick === 20) { tick = 5; events.push({ type: 'mission', id: 'x', phase: 'restore' }); }
          return { snapshot: { ...out.snapshot, tick }, events };
        },
      };
    },
  });
  const hello = { t: 'hello', protocol: PROTOCOL, action: 'join' } as const;
  await room.join(1, hello);
  const run = (n: number) => { while (n--) { time += 33; room.step(); } };
  const welcomes = () => sent.filter((d) => typeof d === 'string').map((d) => JSON.parse(d as string)).filter((m) => m.t === 'welcome');
  run(12);
  await room.join(2, hello);
  assert.deepEqual(welcomes().at(-1).broken, { 4: [2, 3, 5] }, 'a late player learns what is already broken');
  const before = welcomes().length;
  run(10);
  assert.equal(welcomes().length, before + 2);
  assert.deepEqual(welcomes().at(-1).broken, { 4: [2] });
  const decoder = new SnapshotDecoder(welcomes().at(-1).epoch), ticks = sent.filter((d) => typeof d !== 'string').map((d) => decoder.decode(d)?.tick).filter((t) => t !== undefined);
  assert.ok(ticks.length > 1 && ticks.every((t, i) => i === 0 || t > ticks[i - 1]) && ticks[0] >= 20);
  // Full, then someone has been gone long enough for a new player to take their place.
  await room.join(3, hello); await room.join(4, hello); await room.join(5, hello);
  assert.equal(closed, 1);
  room.drop(3); time += 5000; await room.join(6, hello); assert.equal(closed, 2);
  time += 6000; await room.join(7, hello); assert.equal(closed, 2); assert.equal(room.connected, 4);
});

test('names and invites are cleaned', () => {
  assert.equal(cleanName('  <b>José</b> \u202e\n Ruiz  '), 'bJoséb Ruiz'); assert.equal(cleanName({}), ''); assert.equal(cleanName('a'.repeat(999)).length, 16);
  assert.equal(parseText('{"t":"hello","protocol":"x","action":"join","code":"abc"}'), null);
  assert.deepEqual(parseInvite('ab2de'), { code: 'AB2DE' });
  assert.deepEqual(parseInvite('https://play.example.com/?join=ab2de'), { url: 'wss://play.example.com/ws', code: 'AB2DE' });
  assert.deepEqual(parseInvite('192.168.1.5:8080 AB2DE'), { url: 'ws://192.168.1.5:8080/ws', code: 'AB2DE' });
  assert.equal(parseInvite('javascript:alert(1)'), null);
});
