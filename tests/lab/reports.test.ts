import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

process.env.LAB_REPORTS = mkdtempSync(join(tmpdir(), 'lab-reports-'));
const { handleLab, REPORTS } = await import('../../server/lab.ts');

test('reports are kept, listed and annotated, and only for this computer', async (t) => {
  const server = createServer((req, res) => void handleLab(req, res).then((done) => { if (!done) res.writeHead(418).end(); }));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => { server.close(); server.closeAllConnections(); });
  const { port } = server.address() as { port: number };
  const ask = (method: string, path: string, headers: Record<string, string> = {}, body?: unknown) => new Promise<{ status: number; data: any }>((resolve, reject) => {
    const req = request({ port, host: '127.0.0.1', method, path, headers: { host: `localhost:${port}`, ...headers } }, (res) => { let text = ''; res.on('data', (d) => { text += d; }); res.on('end', () => { let data: unknown = text; try { data = JSON.parse(text); } catch { /* a picture */ } resolve({ status: res.statusCode!, data }); }); });
    req.on('error', reject);
    req.end(body === undefined ? undefined : JSON.stringify(body));
  });
  const report = { meta: { id: '../../evil', by: 'person', mission: '01-quiet-hours', act: 'home', note: '', ticks: 3, build: 'x', at: [1, 2, 3] }, recording: { v: 1 }, state: {}, picture: `data:image/jpeg;base64,${Buffer.from('jpeg').toString('base64')}` };
  const lab = { 'x-lab': '1' };

  assert.equal((await ask('POST', '/lab/reports', {}, report)).status, 405, 'another website cannot send the header');
  assert.equal((await ask('POST', '/lab/reports', { ...lab, origin: 'https://example.com' }, report)).status, 404);
  assert.equal((await ask('GET', '/lab/reports', { host: 'game.example.com' })).status, 404, 'through a tunnel under its own name');
  assert.equal((await ask('GET', '/lab/reports', { 'cf-connecting-ip': '203.0.113.9' })).status, 404, 'through a tunnel for somebody else');
  assert.equal((await ask('POST', '/lab/reports', lab, { meta: {} })).status, 400);
  assert.equal(readdirSync(REPORTS).length, 0);

  const { status, data } = await ask('POST', '/lab/reports', lab, report);
  assert.equal(status, 200);
  assert.match(data.id, /^\d{8}-\d{6}-[0-9a-f]{4}$/, 'the server chooses the name');
  assert.equal((await ask('POST', `/lab/reports/${data.id}/note`, lab, { note: 'the door' })).status, 200);
  const list = await ask('GET', '/lab/reports');
  assert.deepEqual(list.data.map((r: { note: string }) => r.note), ['the door']);
  assert.equal((await ask('GET', `/lab/reports/${data.id}/picture.jpg`)).data, 'jpeg');
  for (const path of ['/lab/reports/..%2f..%2fpackage.json/meta.json', `/lab/reports/${data.id}/../../../package.json`, '/lab/reports/../server/meta.json']) assert.ok([404, 405].includes((await ask('GET', path)).status), path);
  assert.equal((await ask('GET', '/index.html')).status, 418, 'everything else is left alone');
});
