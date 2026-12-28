import { createSocket } from 'node:dgram';
import { createServer, request, type IncomingMessage } from 'node:http';
import { networkInterfaces } from 'node:os';
import type { Duplex } from 'node:stream';
import { CODE_ALPHABET, CODE_LENGTH } from '../src/client/core/net-protocol.ts';

const CHANNEL = 43871;
/** The same port every time, so that a router can be told once where to send friends from elsewhere. The next ones only if another program has it. */
export const GAME_PORT = 43870;
const PORTS = [GAME_PORT, 43872, 43873, 43874, 0];
const MAGIC = 'king-of-marcos/1';
export interface Game { code: string; address: string; port: number }

/** Networks of virtual machines and private tunnels come last: the address a friend is told should be that of the home network. */
export const homely = (name: string, address: string) => (/^(utun|tun|tap|ppp|bridge|vmnet|vboxnet|docker|br-|veth|virbr|wg|tailscale|zt)|virtual|vethernet|hyper-v|wsl|vmware|vpn/i.test(name) ? 4 : 0)
  + (address.startsWith('192.168.') ? 0 : address.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(address) ? 2 : 3);

function interfaces() {
  return Object.entries(networkInterfaces()).flatMap(([name, all]) => (all ?? []).map(n => ({ ...n, name }))).sort((a, b) => homely(a.name, a.address) - homely(b.name, b.address)).flatMap(n => {
    if (n.family !== 'IPv4' || n.internal || n.netmask === '255.255.255.255') return [];
    const mask = n.netmask.split('.').map(Number);
    const broadcast = n.address.split('.').map((v, i) => Number(v) | (255 ^ mask[i])).join('.');
    return [{ address: n.address, broadcast }];
  });
}

// macOS can complete a TCP handshake but hold the request until someone answers the firewall prompt.
// Require the game listener to answer HTTP. The address always comes from this host's own interfaces.
export function checkListener(address: string, port: number, signal: AbortSignal): Promise<boolean> {
  return new Promise(resolve => {
    const req = request({ host: address, port, path: '/lan-check', method: 'HEAD', agent: false, signal }, response => {
      response.resume();
      resolve(response.statusCode === 204 && response.headers['x-kom'] === MAGIC);
    });
    req.on('error', () => resolve(false));
    req.end();
  });
}

// Only advertise while a room exists. No files, lab URLs or room creation on the public socket.
export function share(code: string, upgrade: (req: IncomingMessage, socket: Duplex, head: Buffer) => void,
  channel = CHANNEL, networks = interfaces, ports = PORTS, probe = checkListener) {
  const server = createServer({ headersTimeout: 5000 }, (req, res) => {
    if (req.method === 'HEAD' && req.url === '/lan-check') res.writeHead(204, { Connection: 'close', 'X-KOM': MAGIC }).end();
    else res.writeHead(404, { Connection: 'close' }).end();
  });
  server.maxConnections = 32;
  server.on('upgrade', upgrade);
  let stopped = false;
  let port = 0, timer: NodeJS.Timeout | undefined;
  let blocked = '', checking: NodeJS.Timeout | undefined;
  const stop = new AbortController();
  const check = async () => {
    const address = networks()[0]?.address;
    if (address && !address.startsWith('127.')) {
      const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(3000)]);
      blocked = await probe(address, port, signal) ? '' : address;
    } else blocked = '';
    if (!stopped) checking = setTimeout(check, 4000);
  };
  const beacon = createSocket('udp4');
  // The address still works when the firewall or Wi-Fi blocks discovery.
  beacon.on('error', () => {});
  let next = 0;
  const listen = () => { server.listen(ports[next++], '0.0.0.0'); };
  server.on('error', () => { port = 0; if (!stopped && !server.listening && next < ports.length) listen(); });
  server.on('listening', () => {
    if (stopped) { server.close(); return; }
    port = (server.address() as { port: number }).port;
    void check();
    const message = Buffer.from(`${MAGIC} ${code} ${port}`);
    beacon.bind(0, () => {
      if (stopped) return;
      try { beacon.setBroadcast(true); } catch { return; }
      const announce = () => {
        const targets = new Set(networks().map(n => n.broadcast));
        targets.add('127.0.0.1');
        for (const target of targets) beacon.send(message, channel, target, () => {});
      };
      announce();
      timer = setInterval(announce, 800);
    });
  });
  listen();
  return {
    game() {
      const address = networks()[0]?.address ?? '127.0.0.1';
      return { code, port, address, ...(blocked === address && { blocked: process.platform }) };
    },
    close() {
      stopped = true;
      clearInterval(timer);
      clearTimeout(checking);
      stop.abort();
      if (server.listening) { server.close(); server.closeAllConnections(); }
      try { beacon.close(); } catch { /* stopped before bind */ }
    },
  };
}

// Trust only a datagram's source address. No advertised URL, HTML or user data.
export function nearby(channel = CHANNEL) {
  const listener = createSocket({ type: 'udp4', reuseAddr: true });
  const games = new Map<string, { game: Game; heard: number }>();
  listener.on('error', () => {});
  listener.on('message', (data, { address }) => {
    if (data.length > 64) return;
    const [magic, code, rawPort, extra] = data.toString().split(' ');
    const port = Number(rawPort);
    if (magic !== MAGIC || extra !== undefined || code?.length !== CODE_LENGTH || ![...code].every(c => CODE_ALPHABET.includes(c)) ||
      !Number.isInteger(port) || port < 1024 || port > 65535) return;
    const key = address + ':' + port;
    if (games.size < 32 || games.has(key)) games.set(key, { game: { address, code, port }, heard: Date.now() });
  });
  listener.bind(channel);
  return {
    list() {
      for (const [key, entry] of games) if (Date.now() - entry.heard > 3200) games.delete(key);
      return [...games.values()].map(v => v.game);
    },
    close() { try { listener.close(); } catch { /* It never opened. */ } },
  };
}
