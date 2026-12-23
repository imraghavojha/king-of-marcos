// node --experimental-strip-types tests/net/measure.ts [soldiers] [seconds] [one-way ms] [loss]
// REAL=1 uses the game's simulation instead of the synthetic battle.
// One room, four players on a bad line. Prints bandwidth, tick time and what the players saw.
import { startServer } from '../../server/main.ts';
import { badNetwork } from './bad-network.ts';
import { Bot, sleep } from './bot.ts';

const [soldiers = 1500, seconds = 20, delay = 75, loss = 0.03] = process.argv.slice(2).map(Number);
const mission = `battle-${soldiers}${process.env.NOLAG ? '-nolag' : ''}`;
const server = await startServer({ port: 0, host: '127.0.0.1', site: '/nonexistent', sim: new URL(process.env.REAL ? './real-battle.ts' : './battle.ts', import.meta.url).href, missions: [mission], log: () => {} });
const line = await badNetwork(server.port, { delay, jitter: 10, loss });
const first = await new Bot().join({ url: line.url, mission });
const bots = [first, ...(await Promise.all([1, 2, 3].map(() => new Bot().join({ url: line.url, code: first.net.code }))))];
await sleep(5000);
const start = bots.map((b) => ({ ...b.net.stats, snapshots: b.snapshots, skips: b.skips }));
for (const b of bots) { b.events = []; b.longestGapMs = 0; }
await sleep(seconds * 1000);
console.log(JSON.stringify({
  soldiers, server: server.status(),
  players: bots.map((b, i) => {
    const s = b.net.stats, packets = s.packets - start[i].packets, shots = b.events.filter((e) => e.type === 'shot' && e.shooter === b.net.playerId).length;
    return {
      kbDown: +(((s.bytesDown - start[i].bytesDown + packets * 44) / seconds) / 1000).toFixed(1), kbUp: +((s.bytesUp - start[i].bytesUp) / seconds / 1000).toFixed(1),
      packetsPerSecond: +(packets / seconds).toFixed(1), rttMs: Math.round(b.net.latencyMs), delayTicks: +s.delayTicks.toFixed(1), shown: b.last?.soldiers.count,
      snapshotsPerSecond: +((b.snapshots - start[i].snapshots) / seconds).toFixed(1), skips: b.skips - start[i].skips, longestGapMs: Math.round(b.longestGapMs), shots,
      events: b.events.length,
    };
  }),
  // Anyone's hits, near enough: every shot either hits or makes one impact.
  hitRate: +(bots[0].events.filter((e) => e.type === 'soldierHit').length / Math.max(1, bots[0].events.filter((e) => e.type === 'shot').length)).toFixed(2),
}, null, 1));
for (const b of bots) b.stop();
await line.close();
await server.close();
process.exit(0);
