// node tests/net/soak.ts [minutes] [soldiers]     (30 minutes by default; run it in the background)
// Two rooms of four on a bad line, with drops, leaves, late joins and mission restarts. The server runs in its own process.
// Prints one line of JSON a minute and fails if memory climbs or ticks run long.
import { fork } from 'node:child_process';
import { startServer } from '../../server/main.ts';
import { badNetwork } from './bad-network.ts';
import { Bot, sleep } from './bot.ts';

const [minutes = 30, soldiers = 1500] = process.argv.slice(2).map(Number), mission = `battle-${soldiers}`;
if (process.send) {
  const server = await startServer({ port: 0, host: '127.0.0.1', site: '/nonexistent', sim: new URL('./battle.ts', import.meta.url).href, missions: [mission], log: (l) => console.error(l) });
  let cpu = process.cpuUsage(), at = performance.now();
  process.send({ port: server.port });
  process.on('message', () => {
    const used = process.cpuUsage(cpu), now = performance.now();
    process.send!({ rooms: server.status(), rssMb: process.memoryUsage().rss / 1048576, cpuPercent: (used.user + used.system) / 10 / (now - at) });
    cpu = process.cpuUsage(); at = now;
  });
  process.on('disconnect', () => process.exit());
} else {
  const child = fork(new URL(import.meta.url), process.argv.slice(2), { execArgv: ['--disable-warning=ExperimentalWarning'] });
  const reply = () => new Promise<any>((r) => child.once('message', r));
  const { port } = await reply(), end = performance.now() + minutes * 60_000;
  let drops = 0, leaves = 0, restarts = 0, failed = 0;

  const rooms = await Promise.all([0, 1].map(async () => {
    const line = await badNetwork(port, { delay: 75, jitter: 15, loss: 0.03 });
    const make = async (code?: string) => { const b = new Bot(); b.keepEvents = false; return b.join({ url: line.url, code, mission }); };
    const bots = [await make()];
    const code = bots[0].net.code;
    while (bots.length < 4) bots.push(await make(code));
    return { line, bots, make, code };
  }));
  const churn = async (room: (typeof rooms)[number]) => {
    while (performance.now() < end) {
      await sleep(5000 + Math.random() * 15_000);
      const roll = Math.random(), i = 1 + Math.floor(Math.random() * 3);
      try {
        if (roll < 0.5) { room.line.cut(i); drops++; }
        else if (roll < 0.92) { room.bots[i].stop(); leaves++; await sleep(1500); room.bots[i] = await room.make(room.code); }
        else { room.bots[0].net.startMission(mission); restarts++; }
      } catch (e) { failed++; console.error('join failed', String(e)); }
    }
  };
  const work = rooms.map(churn), log: any[] = [];
  while (performance.now() < end) {
    await sleep(Math.min(60_000, minutes * 15_000));
    child.send('stats');
    const s = await reply(), skips = rooms.flatMap((r) => r.bots).reduce((n, b) => n + b.skips, 0);
    const line = {
      minute: +(minutes - (end - performance.now()) / 60_000).toFixed(1), rssMb: Math.round(s.rssMb), cpuPercent: +s.cpuPercent.toFixed(1),
      roomMb: s.rooms.map((r: any) => +r.memoryMb.toFixed(0)), tickMs: s.rooms.map((r: any) => +r.tickMs.toFixed(2)), tickMaxMs: s.rooms.map((r: any) => +r.tickMaxMs.toFixed(1)),
      kbPerPlayer: s.rooms.map((r: any) => +(r.bytesPerPlayer / 1000).toFixed(1)), connected: s.rooms.map((r: any) => r.connected), drops, leaves, restarts, skips,
    };
    log.push(line);
    console.log(JSON.stringify(line));
  }
  await Promise.all(work);
  const third = Math.max(1, Math.floor(log.length / 3)), mean = (l: any[]) => l.reduce((n, x) => n + x.rssMb, 0) / l.length;
  const early = mean(log.slice(third, third * 2)), late = mean(log.slice(-third)), slowest = Math.max(...log.flatMap((l) => l.tickMs));
  const ok = failed === 0 && late < early * 1.15 + 15 && slowest < 10;
  console.log(JSON.stringify({ ok, failedJoins: failed, memoryEarlyMb: Math.round(early), memoryLateMb: Math.round(late), slowestMeanTickMs: slowest }));
  for (const r of rooms) { for (const b of r.bots) b.stop(); await r.line.close(); }
  child.disconnect();
  process.exit(ok ? 0 : 1);
}
