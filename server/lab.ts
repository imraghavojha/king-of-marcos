import { randomBytes } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** A released copy of the game is thrown away one day. Its reports belong to the project it was built from. */
export const REPORTS = process.env.LAB_REPORTS || fileURLToPath(new URL('../reports/', import.meta.url));
const ID = /^[\w-]{4,80}$/, LIMIT = 60e6;

/** Only for someone at this computer. A tunnel also connects from here, but it says for whom, and under another name. */
export function atThisComputer(req: IncomingMessage): boolean {
  const address = (req.socket.remoteAddress ?? '').replace(/^::ffff:/, '');
  if (address !== '::1' && !address.startsWith('127.')) return false;
  if (['cf-connecting-ip', 'x-forwarded-for', 'forwarded', 'x-real-ip'].some((h) => req.headers[h] !== undefined)) return false;
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? '')) return false;
  const { origin } = req.headers;
  return !origin || /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);
}

export interface ReportMeta {
  id: string; when: string; by: string; mission: string; act: string; note: string; ticks: number; build: string; at: number[]; picture: string | null; [more: string]: unknown;
}

/** Writes one report as a folder of plain files. Also used by the machine players. */
export async function saveReport(report: { meta: Omit<ReportMeta, 'id' | 'when' | 'picture'> & { id?: string }; recording: unknown; state?: unknown; picture?: string | null }, folder = REPORTS): Promise<ReportMeta> {
  const now = new Date(), id = report.meta.id ?? `${now.toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-')}-${randomBytes(2).toString('hex')}`;
  if (!ID.test(id)) throw new Error('Bad report name');
  const dir = join(folder, id), found = /^data:image\/(jpeg|svg\+xml);base64,(.+)$/s.exec(report.picture ?? '');
  await mkdir(dir, { recursive: true });
  const picture = found ? (found[1] === 'jpeg' ? 'picture.jpg' : 'picture.svg') : null;
  if (found) await writeFile(join(dir, picture!), Buffer.from(found[2], 'base64'));
  const meta = { ...report.meta, id, when: now.toISOString(), picture } as ReportMeta;
  await Promise.all([writeFile(join(dir, 'recording.json'), JSON.stringify(report.recording)), report.state !== undefined && writeFile(join(dir, 'state.json'), JSON.stringify(report.state))]);
  await writeFile(join(dir, 'meta.json'), JSON.stringify(meta, null, 1));
  return meta;
}

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of req) { if ((size += part.length) > LIMIT) throw new Error('Too large'); parts.push(part as Buffer); }
  const data = JSON.parse(Buffer.concat(parts).toString()) as unknown;
  if (!data || typeof data !== 'object') throw new Error('Not a report');
  return data as Record<string, unknown>;
}

/** Answers /lab/... and returns true, or returns false for everything else. */
export async function handleLab(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const path = (req.url ?? '').split('?')[0];
  if (!path.startsWith('/lab/')) return false;
  const reply = (status: number, data: unknown) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }).end(JSON.stringify(data)); return true; };
  if (!atThisComputer(req)) return reply(404, { error: 'Not found' });
  const [, , what, id, file] = path.split('/');
  if (what !== 'reports' || (id !== undefined && !ID.test(id))) return reply(404, { error: 'Not found' });
  try {
    if (req.method === 'GET' && !id) {
      const names = await readdir(REPORTS).catch(() => [] as string[]);
      const all = await Promise.all(names.filter((n) => ID.test(n)).map((n) => readFile(join(REPORTS, n, 'meta.json'), 'utf8').then((t) => JSON.parse(t) as ReportMeta, () => null)));
      return reply(200, all.filter((m) => m !== null).sort((a, b) => (a.when < b.when ? 1 : -1)));
    }
    if (req.method === 'GET' && ['recording.json', 'state.json', 'meta.json', 'picture.jpg', 'picture.svg'].includes(file)) {
      const data = await readFile(join(REPORTS, id, file)).catch(() => null);
      if (!data) return reply(404, { error: 'Not found' });
      const type = file.endsWith('.jpg') ? 'image/jpeg' : file.endsWith('.svg') ? 'image/svg+xml' : 'application/json';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" }).end(data);
      return true;
    }
    // A page on another site cannot send this header without being asked first, so it cannot write here.
    if (req.method === 'POST' && req.headers['x-lab'] === '1') {
      const data = await body(req);
      if (!id) {
        const meta = data.meta as ReportMeta | undefined, recording = data.recording as { v?: number } | undefined;
        if (!meta || recording?.v !== 1) return reply(400, { error: 'Not a report' });
        delete (meta as Partial<ReportMeta>).id;
        return reply(200, await saveReport({ meta, recording, state: data.state, picture: typeof data.picture === 'string' ? data.picture : null }));
      }
      if (file === 'note') {
        const at = join(REPORTS, id, 'meta.json'), meta = JSON.parse(await readFile(at, 'utf8')) as ReportMeta;
        meta.note = String(data.note ?? '').slice(0, 500);
        await writeFile(at, JSON.stringify(meta, null, 1));
        return reply(200, meta);
      }
    }
    return reply(405, { error: 'Not allowed' });
  } catch (error) { return reply(400, { error: error instanceof Error ? error.message : 'Failed' }); }
}
