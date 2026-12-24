import { WebSocketServer, WebSocket } from 'ws';

export interface Line { /** One way, in ms. */ delay: number; jitter: number; loss: number }

/**
 * A relay that treats messages the way TCP treats packets on a poor line: every message is late, and a lost one is sent
 * again a round trip later while everything behind it waits.
 */
export async function badNetwork(target: number, line: Line) {
  const server = new WebSocketServer({ port: 0, host: '127.0.0.1', perMessageDeflate: false });
  await new Promise((r) => server.once('listening', r));
  const pairs = new Set<{ a: WebSocket; b: WebSocket }>();
  const relay = (from: WebSocket, to: WebSocket) => {
    let free = 0;
    // Timers can fire a millisecond out of order. TCP never does, so each one sends whatever is next.
    const queue: [Buffer, boolean][] = [];
    from.on('message', (data: Buffer, binary) => {
      const now = performance.now();
      let at = now + line.delay + Math.random() * line.jitter;
      while (Math.random() < line.loss) at += line.delay * 2 + 100;
      free = Math.max(free, at);
      queue.push([data, binary]);
      setTimeout(() => { const [next, isBinary] = queue.shift()!; if (to.readyState === WebSocket.OPEN) to.send(next, { binary: isBinary }); }, free - now);
    });
    /** Time until the last message sent has arrived. */
    return () => Math.max(0, free - performance.now());
  };
  server.on('connection', (a) => {
    const b = new WebSocket(`ws://127.0.0.1:${target}/ws`, { perMessageDeflate: false }), pair = { a, b }, early: [Buffer, boolean][] = [];
    let up = () => 0, down = () => 0;
    pairs.add(pair);
    const hold = (data: Buffer, binary: boolean) => { early.push([data, binary]); };
    a.on('message', hold);
    b.on('open', () => { a.off('message', hold); up = relay(a, b); down = relay(b, a); for (const [data, binary] of early) a.emit('message', data, binary); });
    const end = () => { pairs.delete(pair); setTimeout(() => b.close(), up() + 5); setTimeout(() => a.close(), down() + 5); };
    a.on('close', end); b.on('close', (code, reason) => { if (code >= 4000) setTimeout(() => a.close(code, reason.toString()), down() + 5); else end(); });
    a.on('error', end); b.on('error', end);
  });
  let closing: Promise<void> | undefined;
  return {
    url: `ws://127.0.0.1:${(server.address() as { port: number }).port}/ws`, line,
    /** Pull the plug on everyone, or on the nth connection. */
    cut(n?: number) { [...pairs].forEach((p, i) => { if (n === undefined || i === n) { p.a.terminate(); p.b.terminate(); } }); },
    close: () => (closing ??= (async () => { for (const p of pairs) { p.a.terminate(); p.b.terminate(); } await new Promise((r) => server.close(r)); })()),
  };
}
