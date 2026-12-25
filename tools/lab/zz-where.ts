// Who stands where in each act, above all while nobody is near, and who wounds. The same game as curve.ts plays.
//   node --experimental-strip-types --no-warnings tools/lab/zz-where.ts <mission id> <crew> <seed> [minutes] > file.json
//   node --experimental-strip-types --no-warnings tools/lab/zz-where.ts table file.json …
// near: a free man (awake, on foot or mounted, no pose) within 10 m of a player on his feet. danger: one within 25 m. alone: danger or nobody, but nobody within 10 m.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { UNITS } from '../../src/shared/constants.ts';
const args = process.argv.slice(2);
if (args[0] === 'table') for (const f of args.slice(1)) table(JSON.parse(readFileSync(f, 'utf8'))); else await go();

async function go() {
  const { play } = await import('./curve.ts'), { levelFor } = await import('./level.ts'), { startAt } = await import('../../src/lab/adapter.ts');
  const [mission, crew, seed, minutes] = [args[0], +args[1], +args[2], +(args[3] ?? 25)];
  const men0 = new Map<number, any>(), A: any[] = [], hash = createHash('sha1'), last = new Map<number, string>(); let cur: any = null, set = false, seconds = 0; const downs: number[] = [];
  let c: any; try { c = play({ mission, crew, seed, minutes } as any, await levelFor(mission), 4000, (g: any, ev: any[]) => {
    // START=<act>: the same people, set down at the beginning of this act. UNTIL=<act>: it ends when that one begins.
    if (process.env.START && !set) { set = true; startAt(g, process.env.START); return; }
    const s = g.s, a = s.army, b = a.view, t = s.time, P = s.players, id = g.mission.acts?.[s.step]?.id ?? 'end';
    seconds = t / 30; if (process.env.UNTIL === id && cur) throw new Error('until');
    for (const e of ev) if (e.type === 'playerDowned') downs.push(Math.round(seconds));
    if (cur?.id !== id) A.push(cur = { id, from: t, n: 0, up: 0, danger: 0, near: 0, enough10: 0, enough25: 0, way: 0, truce: 0, big: 0, off: 0, mood: {}, lost: {}, hurt: {}, hits: {}, down: {}, blows: 0, where: {}, dead: 0, trace: [] });
    const name = (i: number) => (a.groups?.[a.group[i]] ?? '?') + '/' + (a.boss[i] ? 'BOSS' : UNITS[b.unit[i]]) + (b.engine[i] ? '*' : '');
    const add = (o: any, k: string, n = 1) => { o[k] = (o[k] ?? 0) + n; };
    for (const e of ev) {
      if (e.type === 'playerHurt') { let w = 'nobody', bd = 2; for (let i = 0; i < b.count; i++) { const q = Math.hypot(b.x[i] - e.from[0], b.z[i] - e.from[2]); if (q < bd && Math.abs(b.y[i] - e.from[1]) < 3) { bd = q; w = name(i); } }
        add(cur.hurt, w, e.amount); add(cur.hits, w); const p = P.find((q: any) => q.id === e.player); if (p) last.set(p.id, w); }
      if (e.type === 'playerDowned') add(cur.down, last.get(e.player) ?? 'fall');
      if (e.type === 'soldierDeath') { cur.dead++; const m = men0.get(e.soldier); if (m) (cur.lost[m.name] ??= []).push([m.free ? 1 : 0, +m.d.toFixed(1), +m.least.toFixed(1), Math.round((t - m.from) / 30), +m.d0.toFixed(1), ...m.at0, m.struck]); }
    }
    // Everybody who is on his way: where he began, how near he ever came, and how far he had got when he fell.
    for (let i = 0; i < b.count; i++) { if (!(a.hp[i] > 0)) continue; let d = 999; for (const p of P) if (p.health > 0) d = Math.min(d, Math.hypot(b.x[i] - p.position[0], b.z[i] - p.position[2])); let m = men0.get(b.id[i]);
      if (!m) men0.set(b.id[i], m = { name: name(i), from: t, d0: d, least: d, at0: [Math.round(b.x[i]), Math.round(b.z[i])], struck: 0, wind: 0 }); m.d = d; m.least = Math.min(m.least, d); m.free = !b.pose[i] && !a.passive[i]; if (a.wind[i] > 0 && !m.wind) m.struck++; m.wind = a.wind[i]; }
    if (t % 30 === 0) hash.update(P.map((p: any) => [...p.position, p.health].join()).join() + b.count + a.hp.slice(0, b.count).join());
    if (t % 6) return;
    cur.n++; add(cur.mood, s.acts?.mood ?? '-');
    if (s.weaponsLowered) cur.truce++; if (s.acts?.big && s.acts.big.step >= 0 && !s.acts.big.over) cur.big++; if (!s.director.enabled) cur.off++;
    const up = P.filter((p: any) => p.health > 0); if (up.length) cur.up++;
    let n10 = 0, n25 = 0, way = 0; const men: [string, number][] = [];
    for (let i = 0; i < b.count; i++) { if (!(a.hp[i] > 0)) continue; let d = 999; for (const p of up) d = Math.min(d, Math.hypot(b.x[i] - p.position[0], b.z[i] - p.position[2]) + Math.max(0, Math.abs(b.y[i] - p.position[1]) - 3) * 2);
      const free = !b.pose[i] && !a.passive[i] && !a.panic[i]; if (free) { if (d < 10) n10++; if (d < 25) n25++; if (a.cast[i] || a.sent?.[i]) way++; }
      if (d < 120) men.push([name(i) + (free ? a.orders?.[i] ? ' order' : a.cast[i] || a.sent?.[i] ? ' called' : (a.glance[i] & 1) ? ' unseen' : ' free' : b.pose[i] === 6 ? ' staged' : b.pose[i] ? ' pose' + b.pose[i] : ' passive'), d]); }
    cur.way += way; if (n25) cur.danger++; if (n10) cur.near++; if (n10 >= up.length + 1) cur.enough10++; if (n25 >= up.length + 1) cur.enough25++;
    if (!n10) for (const [k, d] of men) { const w = cur.where[k] ??= [0, 0, 0, 0, 0]; w[d < 10 ? 0 : d < 25 ? 1 : d < 45 ? 2 : d < 70 ? 3 : 4]++; }
    if (t % 150 === 0) cur.trace.push([Math.round(t / 30), n10, n25, men.filter(([k, d]) => d < 45 && !/staged|pose|passive/.test(k)).length, men.length, ...up.slice(0, 1).map((p: any) => p.position.map((v: number) => Math.round(v)).join())].join(' '));
  });
  } catch (e) { if ((e as Error).message !== 'until') throw e; c = { seconds: Math.round(seconds), finished: false, downs, fell: [], restarts: [], helped: [] }; }
  console.log(JSON.stringify({ mission, crew, seed, s: c.seconds, fin: c.finished, downs: c.downs, fell: c.fell, restarts: c.restarts, helped: c.helped, hash: hash.digest('hex'), A }));
}
function table(g: any) {
  const sec = (n: number) => (n / 5).toFixed(0), downs = g.downs.length;
  console.log(`\n${g.mission} crew ${g.crew} seed ${g.seed}: ${g.s} s, ${g.fin ? 'finished' : 'NOT FINISHED'}, downs ${downs} (${(downs / g.crew / g.s * 600).toFixed(2)} in ten min), restarts ${g.restarts.length}, helped ${g.helped.length}, ${g.hash.slice(0, 12)}`);
  console.log('act | s | danger | near<10 | enough<10 | enough<25 | called avg | dead | truce/big/off s | downs | hurt');
  for (const a of g.A) {
    console.log([a.id, sec(a.n), sec(a.danger), sec(a.near), sec(a.enough10), sec(a.enough25), (a.way / a.n).toFixed(1), a.dead, [a.truce, a.big, a.off].map(sec).join('/'), Object.entries(a.down).map(([k, v]) => `${v}x ${k}`).join(', ') || 0, Object.entries(a.hurt).sort((x: any, y: any) => y[1] - x[1]).slice(0, 4).map(([k, v]: any) => `${k} ${Math.round(v)}`).join(', ')].join(' | '));
    if (process.env.WHERE) for (const [k, w] of Object.entries(a.where).sort((x: any, y: any) => y[1].reduce((m: number, n: number) => m + n) - x[1].reduce((m: number, n: number) => m + n)).slice(0, +process.env.WHERE) as any) console.log('      ' + k + ': ' + w.map((n: number) => (n / Math.max(1, a.n - a.near)).toFixed(1)).join(' / '));
    // state (free/posed) and distance at his death, nearest ever, seconds he lived, distance and place where he began, blows he began
    if (process.env.LOST?.split(',').includes(a.id)) for (const [k, l] of Object.entries(a.lost) as any) console.log('   lost ' + k + ': ' + l.map((m: any) => `${m[0] ? 'free' : 'posed'} ${m[1]} (least ${m[2]}) ${m[3]}s from ${m[4]}m ${m[5]},${m[6]}${m[7] ? ' struck ' + m[7] : ''}`).join(' | '));
    if (process.env.TRACE === a.id) console.log(a.trace.join('\n'));
  }
}
