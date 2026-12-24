// node tools/audio/listen/rooms.mjs [01,05,...] : the room sound of every indoor mission area, and what each reverb measures.
import { readdirSync } from 'node:fs';
import { open as start, options } from './pages.mjs';
const only = process.argv[2]?.split(','), ids = readdirSync('content/missions').filter((d) => /^\d\d-/.test(d) && (!only || only.includes(d.slice(0, 2)))).sort();
const room = await start('rooms.html', options(process.argv.slice(3)));
try {
  const seen = {}, open = async () => { const page = await room.page('', '__rooms'); await page.load(); return page; };
  const first = await open();
  for (const [k, v] of Object.entries(await first.evaluate(() => window.__rooms.measure()))) console.log(k.padEnd(10), `low ${v.decay[0]} s  mid ${v.decay[1]} s  high ${v.decay[2]} s  first echo ${v.gapMs} ms  clarity ${v.clarity} dB  level ${v.level}  gun tail ${v.tail}`);
  await Promise.all([0, 1, 2].map(async () => { const page = await open(); for (let id; (id = ids.shift());) for (const [hero, name, place, roof] of await page.evaluate((i) => window.__rooms.places(i), id)) ((seen[hero] ??= {})[place] ??= []).push(`${name} ${roof}`); }));
  for (const [hero, p] of Object.entries(seen).sort()) console.log(hero.padEnd(16), Object.entries(p).map(([k, v]) => `${k} ×${v.length} (${v.slice(0, 4).join(', ')})`).join('; '));
} finally { await room.close(); }
