// npm run lab -- beside 01                      The stills of the newest film next to the reference frames for that mission.
// npm run lab -- beside ours.jpg theirs.mp4@72.5   Any two pictures. A film with @ and a second gives that frame.
// npm run lab -- beside <film folder> <film folder>   The same recording on two builds, moment by moment.
// References for each mission: refs/references.json, { "01": [{ "file": "refs/...", "at": 12.5, "text": "a room before dawn" }] }
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { chromium } from 'playwright';

export interface Panel { image: string; text: string }
interface Reference { file: string; at?: number; text: string; for?: string; /** The step of the big moment it is like. */ step?: string }
interface Film { steps?: unknown[]; stills: { file: string; text: string }[]; build: string; tier: string; mission: string; moments: { tick: number }[]; rows: [number, number][] }

/** Draws a page of pictures. No GPU and no turn needed. */
async function draw(html: string, out: string, width: number) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu', '--mute-audio'] });
  try {
    const page = await browser.newPage({ viewport: { width, height: 800 } }), folder = mkdtempSync(join(tmpdir(), 'king-of-marcos-page-')), file = join(folder, 'page.html');
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#0b0c0e;color:#eee9dd;font:600 17px 'Avenir Next',sans-serif}figure{margin:0}img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#17191c}figcaption{padding:7px 0 0;color:#b9b4a8}.grid{display:grid;gap:18px 14px}</style>${html}`);
    await page.goto(`file://${file}`, { waitUntil: 'load' });
    await page.screenshot({ path: out, type: 'jpeg', quality: 88, fullPage: true });
    rmSync(folder, { recursive: true, force: true });
  } finally { await browser.close(); }
}
const safe = (s: string) => s.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`), figure = (p: Panel) => `<figure><img src="file://${encodeURI(resolve(p.image))}"><figcaption>${safe(p.text)}</figcaption></figure>`;
export const sheet = (list: Panel[], out: string, columns = 3) => draw(`<div class="grid" style="grid-template-columns:repeat(${columns},1fr)">${list.map(figure).join('')}</div>`, out, 1920);
export const pairs = (list: [Panel, Panel][], out: string) => draw(`<div class="grid" style="grid-template-columns:1fr 1fr">${list.flatMap(([a, b]) => [figure(a), figure(b)]).join('')}</div>`, out, 2200);

export async function beside(args: string[], project: string): Promise<number> {
  const at = args.indexOf('--out'), option = (_: 'out') => (at < 0 ? '' : args[at + 1]), [a, b] = at < 0 ? args : args.filter((_, i) => i !== at && i !== at + 1), films = join(process.env.LAB_REPORTS || join(project, 'reports'), 'films'), folder = mkdtempSync(join(tmpdir(), 'king-of-marcos-frames-'));
  let n = 0;
  const frame = (what: string, at?: number): string => {
    const [path, second] = what.split('@'), file = existsSync(path) ? path : join(project, path), t = at ?? (second === undefined ? undefined : Number(second));
    if (!existsSync(file)) throw new Error(`There is no ${path}`);
    if (!/\.(mp4|webm|mov|mkv)$/i.test(file)) return file;
    const out = join(folder, `${n++}.jpg`);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(t ?? 0), '-i', file, '-frames:v', '1', '-q:v', '2', out]);
    return out;
  };
  const read = (home: string) => JSON.parse(readFileSync(join(home, 'film.json'), 'utf8')) as Film;
  try {
    if (!a) { console.error('npm run lab -- beside 01, or two pictures, or two films'); return 2; }
    if (b && existsSync(join(b, 'film.json')) && existsSync(join(a, 'film.json'))) {
      const one = read(a), two = read(b), at = (f: Film, tick: number) => f.rows.find((r) => r[1] >= tick)?.[0] ?? 0, out = join(b, 'builds.jpg');
      await pairs(one.moments.map((m): [Panel, Panel] => [{ image: frame(join(a, 'film.mp4'), at(one, m.tick)), text: `${one.tier}, build ${one.build}, ${basename(a)}` }, { image: frame(join(b, 'film.mp4'), at(two, m.tick)), text: `${two.tier}, build ${two.build}, ${basename(b)}` }]), out);
      console.log(out);
      return 0;
    }
    if (b) { const out = resolve(args[2] ?? 'beside.jpg'); await pairs([[{ image: frame(a), text: 'ours' }, { image: frame(b), text: basename(b) }]], out); console.log(out); return 0; }
    const own = existsSync(join(a, 'film.json')), mission = own ? read(a).mission : readdirSync(films).find((m) => m === a || m.startsWith(`${a.padStart(2, '0')}-`)), home = own ? a : mission && readdirSync(join(films, mission)).filter((f) => existsSync(join(films, mission, f, 'film.json'))).sort().map((f) => join(films, mission, f)).at(-1);
    if (!mission || !home) { console.error(`No film of ${a} yet. npm run lab -- film ${a}`); return 2; }
    const here = home, out = option('out') || join(here, 'beside.jpg'), { stills } = read(here), list = join(project, 'refs/references.json');
    const refs_ = existsSync(list) ? ((JSON.parse(readFileSync(list, 'utf8')) as Record<string, Reference[]>)[mission.slice(0, 2)] ?? []) : [];
    if (!refs_.length) { console.error(`No references for ${mission}. Add some to refs/references.json`); return 2; }
    // Each reference says what kind of moment it is for. Otherwise in turn.
    // A film of the big moment has references of its own, if somebody has chosen any.
    const own_ = refs_.filter((r) => r.for === 'moment'), refs = read(here).steps && own_.length ? own_ : refs_.filter((r) => r.for !== 'moment');
    const used = new Set<number>(), take = (i: number) => { if (i >= 0) used.add(i); return i; };
    const match = refs.map((r) => take(stills.findIndex((s, k) => !used.has(k) && (r.step ?? r.for) && s.text.includes(r.step ?? r.for!)))).map((i) => (i >= 0 ? i : take(stills.findIndex((_, k) => !used.has(k)))));
    // A short film has few pictures. The same one twice says nothing new.
    const rows = refs.flatMap((r, n): [Panel, Panel][] => {
      const i = match[n];
      if (i < 0) return [];
      return [[{ image: join(here, stills[i].file), text: `ours  ${stills[i].text}` }, { image: frame(r.file, r.at), text: r.text }]];
    });
    await pairs(rows, out);
    console.log(out);
    return 0;
  } finally { rmSync(folder, { recursive: true, force: true }); }
}
