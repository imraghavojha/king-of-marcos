import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { checkListener, share } from '../../server/lan.ts';
import { firewallHelp } from '../../src/client/ui/friends.ts';

test('the host checks its network address, shows a block after 3 seconds, and clears it without reopening', async t => {
  const calls: string[] = [];
  // No packets off the machine. Only the probe sees this example address.
  const host = share('ABCDE', (_, client) => client.destroy(), 43788,
    () => [{ address:'192.0.2.10', broadcast:'127.0.0.1' }], [0],
    async (address, port, signal) => {
      calls.push(address);
      if (calls.length === 1) return new Promise(resolve => signal.addEventListener('abort', () => resolve(false)));
      return checkListener('127.0.0.1', port, signal);
    });
  t.after(() => host.close());
  const wait = async (check: () => boolean) => {
    for (let i = 0; i < 140 && !check(); i++) await delay(50);
    assert.ok(check());
  };
  await wait(() => calls.length > 0);
  assert.equal(host.game().blocked, undefined);
  await wait(() => !!host.game().blocked);
  assert.equal(host.game().blocked, process.platform);
  await wait(() => calls.length >= 2 && !host.game().blocked);
  assert.deepEqual(calls.slice(0, 2), ['192.0.2.10', '192.0.2.10']);
});

test('a completed TCP handshake alone does not prove macOS let the request through', async t => {
  let accepted = false;
  const listener = createServer(socket => { accepted = true; socket.resume(); });
  t.after(() => listener.close());
  await new Promise<void>(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = (listener.address() as {port:number}).port;
  assert.equal(await checkListener('127.0.0.1', port, AbortSignal.timeout(500)), false);
  assert.ok(accepted);
});

test('guidance names the Helper, the private profile and the real fallback port', () => {
  assert.match(firewallHelp('darwin', 43870), /King of Marcos Helper.*Firewall.*Local Network/);
  assert.match(firewallHelp('win32', 43870), /Windows Defender Firewall.*Private.*King of Marcos/);
  assert.match(firewallHelp('linux', 43874), /TCP port 43874.*UDP port 43871/);
});
