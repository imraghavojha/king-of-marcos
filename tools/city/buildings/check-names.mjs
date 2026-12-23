// node --experimental-strip-types tools/city/buildings/check-names.mjs [--source-only]
// Match lettering at its authoring site, before geometry is baked into triangles.
// Also compare the actual sign strings in every packed city tile to the survey.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAMES } from '../../../content/names.ts';
import { readLooks } from '../../../src/client/world/buildings/look.ts';
import { loadCityTile } from '../../../src/shared/city-load.ts';
import { loadCity } from './compile.ts';
import { signText } from './names.ts';

const normalize = (s) =>
  s
    .toUpperCase()
    .replace(/[’]/g, "'")
    .replace(/[\s/]+/g, ' ')
    .trim();
const approved = new Set(Object.values(NAMES));
const index = new Map();
for (const [a, b] of Object.entries(NAMES)) {
  if (a === b) continue;
  const n = a.split(' ').length,
    words = index.get(n) ?? [];
  words.push([a, b]);
  index.set(n, words);
}
function near(a, b) {
  let changes = 0;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++changes > 1) return false;
  return true;
}
export function violation(label) {
  const t = normalize(label);
  if (!t || approved.has(t) || /^(?:BOBCAT TRAIL|FORT STREET)(?: |$)/.test(t)) return;
  if (/^THE LONE STAR |^DANGER\b/.test(t)) return;
  const words = t.split(' ');
  for (const [n, brands] of index) {
    for (let j = 0; j <= words.length - n; j++) {
      const candidate = words.slice(j, j + n).join(' ');
      if (approved.has(candidate)) continue;
      const pair =
        brands.find(([a]) => candidate === a) ??
        brands.find(([a]) => (a.length >= 6 || ['TXST', 'H-E-B', 'FORD', 'UFCU'].includes(a)) && near(candidate, a));
      if (pair) return candidate + ' → ' + pair[1];
    }
  }
  if (/^TXST[A-Z]+$/.test(t)) return t + ' → ' + NAMES.TXST;
  for (const place of [
    'TOWER HALL',
    'JACKSON HALL',
    'SAN JACINTO HALL',
    '430 MOON',
    'SAN MARCOS',
    'J.C. KELLAM',
    'LBJ STUDENT CENTER',
    'ALBERT B. ALKEK LIBRARY',
    'STRAHAN ARENA',
  ]) {
    if (t !== place && near(t, place)) return t + ' → ' + place;
  }
}
const literal = /(["'`])((?:\\.|(?!\1).)*?)\1/g;
export function* sources(folder) {
  for (const ent of fs.readdirSync(folder, { withFileTypes: true })) {
    const f = path.join(folder, ent.name);
    if (ent.isDirectory() && !ent.name.startsWith('.') && ent.name !== '__pycache__') yield* sources(f);
    if (
      /^(?:OFL-|LICENSE)/.test(ent.name) ||
      f.startsWith('assets/built/audio/') ||
      !ent.isFile() ||
      !/\.(m?js|ts|py|json|svg|html|txt|csv|xml|gltf)$/i.test(f) ||
      /(?:\.test\.[^.]+|check-names.mjs|names.ts)$/.test(f)
    )
      continue;
    if (/\.(json|gltf)$/.test(f)) {
      const visit = function* (o, display = false) {
        if (Array.isArray(o)) for (const v of o) yield* visit(v, display);
        else if (typeof o === 'object' && o)
          for (const [k, v] of Object.entries(o))
            yield* visit(v, display || /^(?:text|texts|brand|signs?|badges?|label|lettering|decals?|stickers?)$/i.test(k));
        else if (display && typeof o === 'string') yield [f, o];
      };
      const data = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (Array.isArray(data?.badges))
        for (const row of data.badges) {
          const badge = Array.isArray(row) ? row[0] : row;
          if (typeof badge === 'string' && badge !== '4X4' && !approved.has(normalize(badge)) && !violation(badge))
            yield [f, 'unregistered badge ' + badge];
        }
      yield* visit(data);
      continue;
    }
    const source = fs.readFileSync(f, 'utf8').replace(/export const sources\s*=\s*\{[^}]*\}/g, (m) => m.replace(/[^\n]/g, ' '));
    for (const [i, line] of source.split('\n').entries()) {
      if (/^\s*(?:#|\/\/|\*|import\s)/.test(line)) continue;
      const where = f + ':' + (i + 1);
      if (/\.(svg|html|xml|csv|txt)$/.test(f)) {
        for (const item of line.split(/<[^>]*>|[,\t]/g)) if (item.trim()) yield [where, item.trim()];
        continue;
      }
      const sign =
        /\b(text|sign|blade|badge\w*|label|words|fit|fillText|strokeText|sticker|letters|wordmark|lettering|headline|logo)\s*(?:[:=(]|in )/i.test(
          line,
        );
      for (const match of line.matchAll(literal)) {
        const t = match[2];
        if (
          /gameName\(\s*$/.test(line.slice(0, match.index)) ||
          !t ||
          t.length > 80 ||
          !/[A-Za-z]/.test(t) ||
          /NAMES\[\s*$/.test(line.slice(0, match.index)) ||
          /[#{}=]/.test(t)
        )
          continue;
        if (!sign && (t !== t.toUpperCase() || !/[A-Z]{2}/.test(t))) continue;
        yield [where, t];
      }
    }
  }
}
async function main() {
  const issues = new Set();
  let total = 0,
    packed = 0;
  for (const dir of ['tools/city', 'tools/models', 'assets']) {
    for (const [where, t] of sources(dir)) {
      const v = t.startsWith('unregistered badge ') ? t : violation(t);
      total++;
      if (v) issues.add(where + '  ' + v);
    }
  }
  if (!process.argv.includes('--source-only')) {
    const { buildings } = await loadCity(),
      base = 'assets/built/city/buildings/tiles/';
    for (const name of fs.readdirSync(base).filter((n) => n.endsWith('.bin'))) {
      const tile = loadCityTile(new Uint8Array(fs.readFileSync(base + name)).buffer);
      for (const [i, look] of readLooks(tile.extra).looks.entries()) {
        const source = buildings[tile.buildings[i].id];
        for (const t of look.texts) {
          const expected = signText(source.name);
          packed++;
          if (t !== expected) issues.add(base + name + ' ' + source.id + ' ' + t + ' → ' + expected);
          else if (
            /^(retail|fast_food|restaurant|cafe|hotel|bank|motel|mall|fuel|bar)$/.test(source.use) &&
            !/^(JEWELERS|NAIL SALON|HAIR SALON|FURNITURE AND GIFTS DECOR|MAIN STREET|VODKA STREET|BAND|FORT STREET PRESBYTERIAN|ANNA LEE'S VIOLA STREET)$/.test(
              t,
            ) &&
            ![...approved].some((a) => t === a || t.startsWith(a + ' '))
          )
            issues.add(base + name + ' ' + source.id + ' new brand? ' + t);
        }
      }
    }
  }
  console.log(total, 'source labels and constants,', packed, 'compiled signs,', issues.size, 'conflicts');
  for (const entry of issues) console.log(entry);
  if (issues.size) process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
