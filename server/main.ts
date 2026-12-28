import { randomInt } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import { createServer as createTlsServer } from 'node:https';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { availableParallelism, networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { WebSocketServer, type WebSocket } from 'ws';
import { PROTOCOL } from '../src/shared/codec.ts';
import { CLOSE_REFUSED, CODE_ALPHABET, CODE_LENGTH, type Refusal } from '../src/client/core/net-protocol.ts';
import { MAX_PLAYERS } from '../src/shared/constants.ts';
import { MAX_MESSAGE, parseText, RateLimit } from './guard.ts';
import { listMissions } from './host-sim.ts';
import type { FromRoom, RoomData, ToRoom } from './room-worker.ts';
import type { RoomStats } from './room.ts';
import { handleLab } from './lab.ts';
import { journal } from './friends-save.ts';
import { nearby, share } from './lan.ts';
import { outlive, Patience } from './outlive.ts';
import { StaticSite } from './static.ts';

export interface ServerOptions {
  desktop?: boolean;
  saveDir?: string;
  port: number;
  host: string;
  /** Folder with the built game. */
  site: string;
  maxRooms: number;
  /** Per address. Not applied to this machine itself, which is where a tunnel's traffic appears to come from. */
  maxPerAddress: number;
  /** Set when a proxy or tunnel in front adds the visitor's address. */
  trustProxy: boolean;
  origins: string[];
  packMbps: number;
  roomMemoryMb: number;
  tls: { cert: string; key: string } | null;
  /** Module that exports createHostedSim. Tests swap in a synthetic battle. */
  sim: string;
  missions: string[];
  log: (line: string) => void;
}

const DEFAULTS: ServerOptions = {
  port: 8080, host: '0.0.0.0', site: fileURLToPath(new URL('../dist/', import.meta.url)), maxRooms: Math.min(8, Math.max(1, availableParallelism() - 1)),
  maxPerAddress: 12, trustProxy: false, origins: [], packMbps: 0, roomMemoryMb: 1024, tls: null, sim: new URL('./host-sim.ts', import.meta.url).href,
  missions: [], log: (line) => console.log(`${new Date().toISOString().slice(0, 19)} ${line}`),
};
const DEFAULT_MISSION = '01-quiet-hours';

interface RoomHandle { code: string; worker: Worker; connections: Set<number>; patience: Patience; stats: RoomStats | null; memoryMb: number; /** Runs while the room builds a mission: its thread is busy, and without a word for five seconds everybody would think his line is gone. */ building?: NodeJS.Timeout }
interface Connection { socket: WebSocket; address: string; room: RoomHandle | null; alive: boolean }

export async function startServer(overrides: Partial<ServerOptions> = {}) {
  const options = { ...DEFAULTS, ...overrides };
  const { log } = options;
  let lan: ReturnType<typeof share> | undefined, browser: ReturnType<typeof nearby> | undefined;
  let stopBrowsing: NodeJS.Timeout | undefined;
  if (options.desktop) {
    if (options.host !== '127.0.0.1') throw new Error('Desktop files must stay on loopback');
    options.maxRooms = 1;
  }
  const missions = options.missions.length ? options.missions : [...listMissions()];
  const site = new StaticSite(options.site, options.packMbps);
  await site.index();
  // Which build this server gives out. Whoever comes with another one has other walls under his feet than the game here.
  const build = await readFile(join(options.site, 'packs/manifest.json'), 'utf8').then((text) => String(JSON.parse(text).build), () => null);

  const rooms = new Map<string, RoomHandle>(), connections = new Map<number, Connection>(), perAddress = new Map<string, number>();
  const tries = new Map<string, RateLimit>();
  let nextConnection = 1;
  const maxConnections = options.maxRooms * MAX_PLAYERS + 16;
  const addressOf = (req: IncomingMessage) => {
    const forwarded = options.trustProxy && (req.headers['cf-connecting-ip'] ?? String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)?.trim());
    return String(forwarded || req.socket.remoteAddress || '').replace(/^::ffff:/, '').slice(0, 64);
  };
  const isLocal = (address: string) => address === '::1' || address.startsWith('127.');

  const onRequest = (req: IncomingMessage, res: import('node:http').ServerResponse) => {
    if (req.url === '/healthz') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify({ ok: true, rooms: rooms.size, players: connections.size, protocol: PROTOCOL })); return; }
    if (options.desktop) {
      if (req.headers.host !== '127.0.0.1:' + port) { res.writeHead(403).end(); return; }
      if (req.url === '/friends/host' || req.url === '/friends/nearby' || req.url === '/friends/continue') {
        if (req.headers['x-kom'] !== 'friends') { res.writeHead(403).end(); return; }
        if (req.url === '/friends/continue') {
          try {
            const saved = options.saveDir && journal(options.saveDir).load();
            const mission = saved && !saved.finished && missions.includes(saved.mission) ? saved.mission : null;
            res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(mission));
          } catch { res.writeHead(500).end(); }
          return;
        }
        if (req.url === '/friends/nearby') {
          browser ??= nearby();
          clearTimeout(stopBrowsing);
          stopBrowsing = setTimeout(() => { const old = browser; browser = undefined; old?.close(); }, 5000);
        }
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
          .end(JSON.stringify(req.url === '/friends/host' ? lan?.game() ?? null : browser!.list()));
        return;
      }
    }
    (options.desktop ? Promise.resolve(false) : handleLab(req, res)).then((done) => (done ? undefined : site.handle(req, res))).catch((error) => { log(`request failed: ${error}`); if (!res.headersSent) res.writeHead(500); res.end(); });
  };
  const limits = { requestTimeout: 15_000, headersTimeout: 10_000, maxHeaderSize: 16_384 };
  const http = options.tls ? createTlsServer({ ...options.tls, ...limits }, onRequest) : createServer(limits, onRequest);
  http.maxConnections = 512;
  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE, perMessageDeflate: false, clientTracking: false });

  function upgrade(req: IncomingMessage, socket: import('node:stream').Duplex, head: Buffer, guest = false) {
    socket.on('error', () => socket.destroy());
    const refuse = (status: string) => { socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); };
    if (req.url?.split('?')[0] !== '/ws') return refuse('404 Not Found');
    if (options.desktop && req.headers.origin && (guest ? !/^http:\/\/127\.0\.0\.1:\d+$/.test(req.headers.origin)
      : req.headers.origin !== 'http://127.0.0.1:' + port)) return refuse('403 Forbidden');
    if (options.origins.length && !options.origins.includes(req.headers.origin ?? '')) return refuse('403 Forbidden');
    const address = addressOf(req);
    if (connections.size >= maxConnections || (!isLocal(address) && (perAddress.get(address) ?? 0) >= options.maxPerAddress)) return refuse('503 Service Unavailable');
    sockets.handleUpgrade(req, socket, head, (ws) => accept(ws, address, guest));
  }
  http.on('upgrade', (req, socket, head) => upgrade(req, socket, head));

  function accept(socket: WebSocket, address: string, guest: boolean) {
    const id = nextConnection++, connection: Connection = { socket, address, room: null, alive: true };
    connections.set(id, connection);
    perAddress.set(address, (perAddress.get(address) ?? 0) + 1);
    const refuse = (reason: Refusal) => { socket.send(JSON.stringify({ t: 'refused', reason })); socket.close(CLOSE_REFUSED, reason); };
    // His own machine sends thirty a second, and after a hitch some more. Whoever floods never reaches the room, where the others would wait for him.
    const flood = new RateLimit(150, 1500, Date.now());
    // Someone who connects and says nothing is cut off.
    const greeting = setTimeout(() => socket.terminate(), 5000);
    socket.on('pong', () => { connection.alive = true; });
    socket.on('error', () => {});
    socket.on('close', () => {
      clearTimeout(greeting);
      connections.delete(id);
      const left = (perAddress.get(address) ?? 1) - 1;
      if (left > 0) perAddress.set(address, left); else perAddress.delete(address);
      if (connection.room) { connection.room.connections.delete(id); tell(connection.room, { k: 'drop', connection: id }); }
    });
    socket.on('message', (raw: Buffer, isBinary) => {
      if (socket.readyState !== socket.OPEN) return;
      connection.alive = true;
      if (!flood.take(Date.now())) { socket.terminate(); return; }
      // Steps in a mission that is over. The room would find the steps of all these seconds at once, and take everybody for a flood.
      if (isBinary && connection.room?.building) return;
      if (connection.room) { tell(connection.room, { k: 'data', connection: id, data: isBinary ? new Uint8Array(raw) : raw.toString() }); return; }
      const hello = isBinary ? null : parseText(raw.toString());
      clearTimeout(greeting);
      if (hello?.t !== 'hello') return refuse('bad-request');
      if (hello.protocol !== PROTOCOL || (build && hello.build && hello.build !== build)) return refuse('version');
      const now = Date.now();
      let room: RoomHandle | undefined;
      if (hello.action === 'create') {
        if (guest) return refuse('bad-request');
        // One person sits at this computer. Whoever opens a game has done with the one before, also when its window broke off.
        if (options.desktop) for (const old of [...rooms.values()]) forget(old, 'room-closed');
        if (rooms.size >= options.maxRooms) return refuse('busy');
        if (hello.mission && missions.length && !missions.includes(hello.mission) && !hello.mission.startsWith('explore:')) return refuse('bad-request');
        if (!allowed(address, now, 5)) return refuse('too-many-tries');
        room = open(hello.mission ?? (missions.length && !missions.includes(DEFAULT_MISSION) ? missions[0] : DEFAULT_MISSION), hello.difficulty, hello.campaign);
      } else {
        // Wrong codes use up tries, so codes cannot be guessed by running through them.
        room = rooms.get(hello.code!);
        if (!allowed(address, now, room ? 1 : 4)) return refuse('too-many-tries');
        if (!room) return refuse('not-found');
        if (room.connections.size >= MAX_PLAYERS + 2) return refuse('full');
      }
      connection.room = room;
      room.connections.add(id);
      tell(room, { k: 'join', connection: id, hello });
    });
  }

  function allowed(address: string, now: number, cost: number) {
    let limit = tries.get(address);
    // Traffic through a tunnel shares one address, so it gets more room.
    if (!limit) tries.set(address, (limit = isLocal(address) ? new RateLimit(4, 400, now) : new RateLimit(0.5, 40, now)));
    return limit.take(now, cost);
  }

  const tell = (room: RoomHandle, message: ToRoom) => room.worker.postMessage(message);

  function open(mission: string, difficulty: RoomData['difficulty'], campaign: RoomData['campaign']): RoomHandle {
    let code: string;
    do code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join(''); while (rooms.has(code));
    const worker = new Worker(new URL('./room-worker.ts', import.meta.url), {
      workerData: { code, mission, difficulty, campaign, missions, sim: options.sim, saveDir: options.desktop ? options.saveDir : undefined, build: build ?? undefined } satisfies RoomData, resourceLimits: { maxOldGenerationSizeMb: options.roomMemoryMb },
    });
    const room: RoomHandle = { code, worker, connections: new Set(), patience: new Patience(Date.now()), stats: null, memoryMb: 0 };
    rooms.set(code, room);
    if (options.desktop) lan = share(code, (req, socket, head) => upgrade(req, socket, head, true));
    log(`room opened: ${mission} (${rooms.size}/${options.maxRooms})`);
    worker.on('message', (m: FromRoom) => {
      room.patience.hear(m.k, Date.now());
      if (m.k === 'building') {
        const tell = () => { for (const id of room.connections) { const socket = connections.get(id)?.socket; if (socket?.readyState === socket?.OPEN) socket?.send(JSON.stringify({ t: 'building', mission: m.mission })); } };
        clearInterval(room.building);
        room.building = setInterval(tell, 1200);
        tell();
      } else if (m.k === 'built') { clearInterval(room.building); room.building = undefined; }
      if (m.k === 'send') {
        const socket = connections.get(m.connection)?.socket;
        // The player may have left while this was on its way from the room.
        if (!socket || socket.readyState !== socket.OPEN) return;
        // A reader this far behind is not reading.
        if (socket.bufferedAmount > 2_000_000) socket.terminate(); else socket.send(m.data);
      } else if (m.k === 'close') {
        const connection = connections.get(m.connection);
        if (!connection) return;
        room.connections.delete(m.connection);
        connection.room = null;
        connection.socket.close(m.code, m.reason);
        setTimeout(() => connection.socket.terminate(), 2000).unref();
      } else if (m.k === 'stats') { room.stats = m.stats; room.memoryMb = m.memoryMb; } else if (m.k === 'end') forget(room, 'room-closed');
    });
    worker.on('error', (error) => { log(`room failed: ${error.stack ?? error}`); forget(room, 'server-error'); });
    worker.on('exit', () => forget(room, 'server-error'));
    return room;
  }

  function forget(room: RoomHandle, reason: Refusal) {
    clearInterval(room.building);
    if (!rooms.delete(room.code)) return;
    lan?.close(); lan = undefined;
    for (const id of room.connections) {
      const connection = connections.get(id);
      if (!connection) continue;
      connection.room = null;
      connection.socket.send(JSON.stringify({ t: 'refused', reason }));
      connection.socket.close(CLOSE_REFUSED, reason);
    }
    void room.worker.terminate();
    log(`room closed (${rooms.size}/${options.maxRooms})`);
  }

  let lastBeat = Date.now();
  const heartbeat = setInterval(() => {
    const now = Date.now();
    // After the computer sleeps, grant both workers and peers a fresh heartbeat before judging them.
    if (now - lastBeat > 18_000) {
      for (const connection of connections.values()) connection.alive = true;
      for (const room of rooms.values()) room.patience.hear('awake', now);
    }
    lastBeat = now;
    for (const connection of connections.values()) {
      if (!connection.alive) { connection.socket.terminate(); continue; }
      connection.alive = false;
      connection.socket.ping();
    }
    for (const room of rooms.values()) if (room.patience.over(now)) { log('room stopped answering'); forget(room, 'server-error'); }
    for (const [address, limit] of tries) if (limit.full(now)) tries.delete(address);
  }, 6000);

  await new Promise<void>((resolve, reject) => { http.once('error', reject); http.listen(options.port, options.host, resolve); });
  // Too many open files, or a network that comes and goes with a sleeping laptop.
  http.on('error', (error) => log(`the server goes on after: ${error}`));
  const port = (http.address() as { port: number }).port;
  return {
    port, rooms, site, options,
    status: () => [...rooms.values()].map((r) => ({ ...r.stats, memoryMb: r.memoryMb })),
    async close() {
      clearInterval(heartbeat);
      clearTimeout(stopBrowsing);
      browser?.close();
      for (const room of [...rooms.values()]) forget(room, 'room-closed');
      await new Promise((r) => setTimeout(r, 50));
      for (const c of connections.values()) c.socket.terminate();
      http.closeAllConnections();
      await new Promise((r) => http.close(r));
    },
  };
}

function fromEnvironment(): Partial<ServerOptions> {
  const env = process.env, out: Partial<ServerOptions> = {};
  const number = (key: string, min: number, max: number) => {
    if (env[key] === undefined || env[key] === '') return undefined;
    const v = Number(env[key]);
    if (!(v >= min && v <= max)) throw new Error(`${key} must be a number from ${min} to ${max}`);
    return v;
  };
  out.port = number('PORT', 0, 65535); out.maxRooms = number('MAX_ROOMS', 1, 64); out.packMbps = number('PACK_MBPS', 0, 1e5);
  out.maxPerAddress = number('MAX_PER_ADDRESS', 1, 1000); out.roomMemoryMb = number('ROOM_MEMORY_MB', 128, 16384);
  out.host = env.HOST || undefined;
  out.trustProxy = env.TRUST_PROXY === '1' || undefined;
  out.origins = env.ALLOWED_ORIGINS?.split(',').map((s) => s.trim()).filter(Boolean);
  if (env.TLS_CERT && env.TLS_KEY) out.tls = { cert: readFileSync(env.TLS_CERT, 'utf8'), key: readFileSync(env.TLS_KEY, 'utf8') };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    outlive();
    const server = await startServer(fromEnvironment());
    const scheme = server.options.tls ? 'https' : 'http';
    // Bound to this machine alone, it cannot be reached from the network.
    const open = !['127.0.0.1', 'localhost', '::1'].includes(server.options.host), lan = !open ? [] : Object.values(networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal).map((n) => `${scheme}://${n!.address}:${server.port}`);
    console.log([`On this computer: ${scheme}://localhost:${server.port}`, ...lan.map((url) => `On this network:  ${url}`)].join('\n'));
    if (!server.site.size) console.log('The game is not built yet. Run: node tools/pack/build.mjs');
    if (!server.options.tls && !server.options.trustProxy) console.log('Friends need an https address to install the game. See server/README.md');
    const stop = () => void server.close().then(() => process.exit(0));
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
  } catch (error) {
    const { code, message } = error as NodeJS.ErrnoException;
    console.error(code === 'EADDRINUSE' ? 'That port is in use. Pick another with PORT=8081' : message);
    process.exit(1);
  }
}
