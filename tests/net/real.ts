// Four friends on the real server, over real WebSockets, in real time. The line between them loses packets.
//
//   node --experimental-strip-types --no-warnings tests/net/real.ts 13-bus-loop --ping 80 --seconds 40
import { BroadcastChannel } from 'node:worker_threads';
import { startServer } from '../../server/main.ts';
import { loadLevel } from '../../src/client/core/level.ts';
import { Mirror } from '../../src/client/core/mirror.ts';
import { Stepper } from '../../src/client/core/predict.ts';
import { connect } from '../../src/client/core/transport.ts';
import { quantizeInput } from '../../src/shared/codec.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { InputFrame, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { badNetwork } from './bad-network.ts';
import { assets, LINES } from './friends.ts';

const args = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1]; };
const mission = args[0], ping = +option('ping', '80'), seconds = +option('seconds', '40');
const server = await startServer({ port: 0, host: '127.0.0.1', site: '/nonexistent', log: () => {}, sim: new URL('./brains.ts', import.meta.url).href });
const line = LINES[ping], relay = await badNetwork(server.port, { delay: line.ping / 2, jitter: line.jitter, loss: line.loss });
const wants = new Map<number, InputFrame>(), channel = new BroadcastChannel('brains');
channel.onmessage = (event) => { const { id, frame } = (event as { data: { id: number; frame: InputFrame } }).data; wants.set(id, frame); };

const big: string[] = [];
async function friend(n: number, code?: string) {
  const net = await connect({ url: relay.url, code, mission: code ? undefined : mission, name: `Friend ${n + 1}`, character: CHARACTERS[n] });
  const mirror = new Mirror(await loadLevel(net.mission, assets)), stepper = new Stepper(), pulls: number[] = [], shown = new Map<number, Vec3[]>(), statuses: string[] = [];
  let previous: Snapshot | null = null, snapshot: Snapshot | null = null, last = performance.now(), seq = 0, frames = 0, trail: Vec3[] = [], jerks = 0, brought = 0, late = 0;
  net.onStatus((s) => { statuses.push(s); });
  net.onSnapshot((s) => { previous = snapshot ?? s; snapshot = s; shown.set(s.tick, s.players.filter((p) => p.id !== net.playerId).map((p) => p.position)); });
  net.onEvents((events) => { mirror.hear(events); for (const e of events) if ('player' in e && e.player === net.playerId) heard.push(`${e.type}@${net.newest?.tick}`); if (events.some((e) => (e.type === 'brought' || e.type === 'moved') && e.player === net.playerId)) brought = performance.now(); });
  net.onStart((s) => mirror.reset(s.broken));
  const heard: string[] = [], recent: string[] = [];
  const timer = setInterval(() => {
    const now = performance.now(), passed = (now - last) / 1000, dt = Math.min(passed, 0.1);
    if (now - last > 50) late++;
    last = now;
    net.pump(now);
    const was = mirror.predictor.current, had = !!was, seat = was?.vehicle;
    if (mirror.answer(net) && had && now - brought > 1500 && seat === mirror.predictor.current?.vehicle && seat === null) {
      const p = mirror.predictor.current!, metres = mirror.predictor.lastError;
      pulls.push(metres);
      if (metres > 0.6) big.push(`friend ${n} tick ${net.newest!.tick} ${metres.toFixed(2)} m from ${was!.position.map((v) => v.toFixed(1))} to ${p.position.map((v) => v.toFixed(1))}, ${was!.stance} -> ${p.stance}, health ${was!.health} -> ${p.health}, speed ${was!.velocity.map((v) => v.toFixed(1))} -> ${p.velocity.map((v) => v.toFixed(1))}, crush ${was!.crush} -> ${p.crush}, ${was!.motion?.action} -> ${p.motion?.action}, ${JSON.stringify(p.stunt ?? null)}, frame ${(passed * 1000).toFixed(0)} ms, told ${heard.slice(-3).join(' ')}\n      open inputs ${seq - (net.self?.ackSeq ?? 0)}, frames ${recent.join(' ')}`);
    }
    const steps = seq, ack = net.self?.ackSeq ?? 0;
    stepper.catchUp(passed, 0, () => { const frame = quantizeInput({ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...wants.get(net.playerId) } as InputFrame); frame.seq = ++seq; mirror.step(frame); net.send(frame); });
    recent.push(`${(passed * 1000).toFixed(0)}ms+${seq - steps}(${seq - ack})`);
    if (recent.length > 45) recent.shift();
    trail = [...trail, [...mirror.show(dt, stepper.alpha, net, previous, snapshot, net.blend(now))] as Vec3].slice(-3);
    frames++;
    if (trail.length > 2 && now - brought > 1500 && Math.hypot(...trail[2].map((v, i) => v - 2 * trail[1][i] + trail[0][i])) > 0.4) jerks++;
  }, 1000 / 60);
  return { net, mirror, pulls, shown, statuses, stop() { clearInterval(timer); net.close(); }, get frames() { return frames; }, get jerks() { return jerks; }, get late() { return late; }, get act() { return snapshot?.objective?.id; }, get tick() { return snapshot?.tick ?? 0; } };
}
const first = await friend(0), crew = [first];
for (let n = 1; n < 4; n++) crew.push(await friend(n, first.net.code));
await new Promise((r) => setTimeout(r, 3000));
const from = crew.map((f) => { f.pulls.length = 0; return { bytes: f.net.stats.bytesDown, packets: f.net.stats.packets }; }), start = performance.now();
await new Promise((r) => setTimeout(r, seconds * 1000));
const took = (performance.now() - start) / 1000, all = crew.flatMap((f) => f.pulls), n = (v: number, d = 1) => +v.toFixed(d);
// What two of them see of the other two, at the same tick.
let apart = 0, looks = 0;
for (const [tick, a] of crew[0].shown) { const b = crew[1].shown.get(tick); if (!b || a.length < 3 || b.length < 3) continue; for (const k of [1, 2]) { looks++; if (Math.hypot(...a[k].map((v, i) => v - b[k][i])) > 0.5) apart++; } }
console.log('REAL ' + JSON.stringify({
  mission, ping, seconds: n(took), acts: [...new Set(crew.map((f) => f.act))].join(' '), latency: crew.map((f) => Math.round(f.net.latencyMs)).join(' '),
  kbs: n(Math.max(...crew.map((f, i) => (f.net.stats.bytesDown - from[i].bytes + (f.net.stats.packets - from[i].packets) * 44) / took / 1000))),
  pulls5cm: n(all.filter((m) => m > 0.05).length / 4 / (took / 60)), pulls30cm: n(all.filter((m) => m > 0.3).length / 4 / (took / 60)), worst: n(Math.max(0, ...all), 2),
  jerks: crew.map((f) => f.jerks).join(' '), friendsApart: `${apart} of ${looks}`, lateFrames: crew.map((f) => f.late).join(' '), statuses: crew.flatMap((f) => f.statuses).join(' '), room: server.status()[0],
}));
for (const line of big) console.log('  ' + line);
crew.forEach((f) => f.stop());
channel.close();
await relay.close();
await server.close();
process.exit(0);
