// Is everything there that a browser needs to play this build offline? Asks a running server for every file on its own list.
//   node tools/pack/whole.mjs [http://localhost:8080]     Ends with 1 and names what is missing or different.
import { createHash } from 'node:crypto';
const at = (process.argv[2] ?? 'http://localhost:8080').replace(/\/$/, ''), wrong = [];
const list = await (await fetch(`${at}/packs/manifest.json`, { cache: 'no-store' })).json();
const all = async (items, work) => { const left = [...items]; await Promise.all(Array.from({ length: 8 }, async () => { for (let i = left.pop(); i; i = left.pop()) await work(i).catch((e) => wrong.push(`${i.path ?? i.id}: ${e.message}`)); })); };
await all(list.shell, async (f) => {
  const r = await fetch(at + f.path), body = Buffer.from(await r.arrayBuffer());
  if (!r.ok) wrong.push(`${f.path} answered ${r.status}`);
  else if (!createHash('sha256').update(body).digest('hex').startsWith(f.hash)) wrong.push(`${f.path} is from another version`);
});
await all(list.shards, async (s) => {
  const r = await fetch(`${at}/packs/${s.id}.pack`, { method: 'HEAD' }), size = Number(r.headers.get('content-length'));
  if (!r.ok) wrong.push(`package ${s.id} answered ${r.status}`); else if (size && size !== s.size) wrong.push(`package ${s.id} has ${size} bytes, the list says ${s.size}`);
});
const used = new Set(list.packs.flatMap((p) => p.shards));
for (const [name, f] of Object.entries(list.files)) if (!list.shards[f.s] || f.o + f.n > list.shards[f.s].size) wrong.push(`${name} lies outside its package`); else if (!used.has(f.s)) wrong.push(`${name} is in no package that is ever loaded`);
console.log(`Build ${list.build}: ${list.shell.length} page files, ${list.shards.length} packages, ${Object.keys(list.files).length} files. ${wrong.length ? `${wrong.length} wrong:\n  ${wrong.slice(0, 20).join('\n  ')}` : 'All there.'}`);
process.exitCode = wrong.length ? 1 : 0;
