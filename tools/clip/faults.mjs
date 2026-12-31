// node tools/clip/faults.mjs fault-15-stampede shape-15-stampede [...] [--md file]     What the judge made of the faults built in by tools/clip/faults.sh: found or not, how deep, and what it says about the clean scenes between them.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { records } from './raw.mjs';
import { World } from './world.mjs';
import { SHAPES } from './faults-shape.js';
const home = join(fileURLToPath(new URL('../../', import.meta.url)), 'reports/clip'), args = process.argv.slice(2), md = args.includes('--md') ? args.splice(args.indexOf('--md'), 2)[1] : null, read = (...p) => JSON.parse(readFileSync(join(home, ...p), 'utf8')), out = ['| recording | built in | placed | found | how deep | what the meter says | besides |', '|---|---|---|---|---|---|---|'], cm = (v) => `${Math.round(v * 100)} cm`; let missed = 0, wrong = 0, faults = 0, clean = 0;
const is = (name, who) => name === who || who === 'player' && /^player /.test(name) || who === 'horse' && /^horse /.test(name), say = (k) => `${k.part} in ${k.what.replace(/^floor or top of /, '')}${k.kind === 'slide' || k.kind === 'jump' ? ` (${k.kind})` : ''}, ${cm(k.deep)}`;
for (const name of args) {
  const { clips } = read('out', name, 'result.json'), job = read('raw', name, 'job.json');
  if (name.startsWith('fault-')) for (const c of job.proof.faults) {
    // What began before the figure was placed and goes on after it is not this fault; the picture in which it is moved there is a jump and is left out.
    const near = clips.filter((k) => !/jump|pop|slide|camera/.test(k.kind) && (k.stretches ?? [[k.from, k.to]]).some(([a, b]) => b > c.from + 2 && a < c.to - 2) && (c.who.some((w) => is(k.who, w)) || c.who.some((w) => is(k.what, w))) && (c.who[0] !== 'horse' || Math.hypot(k.at[0] - c.at[0], k.at[2] - c.at[2]) < 3)), hit = near.filter((k) => k.kind === c.kind && (c.kind !== 'body in body' || c.who.some((w) => is(k.who, w)) && c.who.some((w) => is(k.what, w)) && k.who !== k.what)).sort((a, b) => b.deep - a.deep), rest = near.filter((k) => !hit.includes(k)), tell = (l) => [...new Set(l.map(say))].slice(0, 3).join('; ') + (l.length > 3 ? ` and ${l.length - 3} more` : '');
    if (c.kind) { faults++; if (!hit.length) missed++; } else { clean++; if (near.length) wrong++; }
    out.push(`| ${name.slice(6)} | ${c.name} | ${c.deep ? cm(c.deep) : c.kind ? 'by the shape' : 'nothing'} | ${c.kind ? (hit.length ? 'yes' : '**no**') : near.length ? '**reported**' : 'nothing, right'} | ${hit.length ? cm(hit[0].deep) : ''} | ${hit.length ? tell(hit) : ''} | ${tell(rest)} |`);
  } else {
    const world = new World(), men = new Map(); for (const r of records(join(home, 'raw', name, 'raw.bin'))) { if (!world.take(r)) continue; for (const b of r.bodies) if (b.in && !b.thin && b.sort === 'soldier' && world.rigs.get(b.rig)) { const m = men.get(b.who) ?? { n: 0, parts: world.rigs.get(b.rig).groups.map(([g]) => g) }; m.n++; men.set(b.who, m); } }
    for (const [what, part, about, has] of [['the head through the helmet', SHAPES.head, 'own helmet', (p) => p.some((g) => /^helmet_/.test(g)) && p.some((g) => /^head_/.test(g))], ['the coat through the legs', SHAPES.coat, 'own coat', (p) => p.some((g) => /^(over_|cloak|body_)/.test(g))], ['the weapon through the chest', SHAPES.weapon, 'own body', (p) => p.some((g) => /^held_/.test(g))]]) {
      const all = [...men].filter(([, m]) => m.n >= 9 && has(m.parts)), bad = all.filter(([, m]) => m.parts.some((g) => part.test(g))), good = all.filter((x) => !bad.includes(x)), found = (l) => l.map(([who]) => clips.filter((k) => k.kind === 'own body' && k.who === who && k.what === about && (about !== 'own body' || k.part.startsWith('held'))).sort((a, b) => b.deep - a.deep)[0]).filter(Boolean), f = found(bad), g = found(good), span = (l) => (l.length ? `${cm(Math.min(...l.map((k) => k.deep)))} to ${cm(Math.max(...l.map((k) => k.deep)))}` : ''); if (bad.length) { faults++; if (f.length < bad.length) missed++; } if (good.length) { clean++; if (g.length) wrong++; }
      out.push(`| ${name.slice(6)} | ${what}, ${bad.length} soldiers | by the shape | ${f.length} of ${bad.length} | ${span(f)} | ${f[0] ? say(f[0]) : ''} | |`, `| ${name.slice(6)} | clean: ${good.length} soldiers whose ${what.split(' ')[1]} was left alone | nothing | ${g.length ? `**${g.length} reported**` : 'nothing, right'} | ${span(g)} | ${g[0] ? `${g[0].who}: ${say(g[0])}` : ''} | |`);
    }
  }
}
out.push('', `${faults - missed} of ${faults} faults found; ${wrong} of ${clean} clean scenes reported.`); const text = out.join('\n'); if (md) writeFileSync(md, text); console.log(text);
