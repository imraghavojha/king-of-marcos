// Looks at the branches of the mission authors, so that their signals have a sound before they come into `build`.
// node --experimental-strip-types --no-warnings tools/audio/listen/ahead.mjs FOLDER       FOLDER/<branch>/ holds src and content of cloud/<branch>, from git archive
import fs from 'node:fs';
import { signals } from './known.mjs';
import { sent } from './sent.mjs';
const dir = process.argv[2], WHO = { '01': 'education-commons', '02': 'toll-road', '03': 'dine-in', '07': 'high-water', '08': 'command-performance', '09': 'top-down', 10: 'epiphany', 11: 'streets', 12: 'river-side', 13: 'hines-chem-health', 14: 'mitte-joann', 15: 'blanco' }, out = {}, have = new Set(signals().map((s) => s[0] + ' ' + s[1]));
const now = sent();
for (const [m, branch] of Object.entries(WHO).sort()) {
  const at = `${dir}/${branch}/content/missions/`, id = fs.readdirSync(at).find((f) => f.startsWith(m)), mission = await (await import(`${at}index.ts`)).loadMission(id);
  const names = Object.fromEntries(signals(fs.readFileSync(at + 'SIGNALS.md', 'utf8')).filter((s) => s[0] === m && !have.has(s[0] + ' ' + s[1])).map((s) => [s[1], s[2]]));
  // Names that so far stand only in the code. Its own `life/` in front is known already.
  for (const [n] of sent(`${dir}/${branch}/`)[m] ?? []) if (!now[m]?.has(n) && !(n in names) && !have.has(m + ' ' + n) && !have.has(m + ' life/' + n) && !('life/' + n in names)) names[n] = 'sent by the code';
  out[m] = { signals: names, places: [...new Set([...Object.keys(mission.areas), ...(mission.props ?? []).map((p) => p.id), ...(mission.course?.pieces ?? []).map((p) => '@' + p.id)])] };
}
fs.writeFileSync(new URL('ahead.json', import.meta.url), JSON.stringify(out, null, 0).replace(/("\d\d":)/g, '\n$1') + '\n'); console.log(Object.entries(out).map(([m, o]) => `${m}: ${Object.keys(o.signals).length} signals, ${o.places.length} places`).join('\n'));
