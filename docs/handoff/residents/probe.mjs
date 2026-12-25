// Loaded into every process of the lab: watches what shock.ts does in real missions. The lab plays from a copy of the project, so the class is taken from there. Writes one file per process into $OUT_DIR.
// Use: P=docs/handoff/residents; OUT_DIR=$(mktemp -d); export OUT_DIR; NODE_OPTIONS="--import=$PWD/$P/probe.mjs" npm run -s lab -- blocked 13; node $P/probe-sum.mjs
import { realpathSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
if (/tools\/lab\//.test(process.argv[1] ?? '')) {
  const { Shock } = await import(new URL('../../src/client/stage/shock.ts', pathToFileURL(realpathSync(process.argv[1])))), { apply } = Shock.prototype;
  const DEAD = (await import(new URL('../../src/shared/constants.ts', pathToFileURL(realpathSync(process.argv[1]))))).ANIMS.indexOf('death');
  const o = { frames: 0, ms: 0, worst: 0, over2: 0, pulls: 0, leaves: 0, hidden: 0, back: 0, called: 0, asked: 0, steps: 0, wall: 0, people: 0, soldiers: 0, near: 0, stops: 0, longest: 0, held: 0, jumps: 0, onChairs: 0, chairNews: 0, chairFrights: 0, seats: [], examples: [], ways: [] }, say = (x) => o.examples.length < 14 && o.examples.push(x);
  const r = (v) => v.map((x) => +x.toFixed(1)).join(' ');
  // The chair: who sits on a loose one, what reaches them, how strongly, and what they do.
  const { strike } = Shock.prototype, seat = (f, n) => n.pose === 'sit' && f.notes.find((c) => c.model === 'chair' && Math.abs(c.pitch ?? 0) + Math.abs(c.roll ?? 0) < 0.2 && Math.hypot(c.position[0] - n.position[0], c.position[2] - n.position[2]) < 0.45 && Math.abs(c.position[1] - n.position[1]) < 0.7);
  Shock.prototype.strike = function (f, n, p, x, level) {
    const c = seat(f, n), was = p.fright; strike.call(this, f, n, p, x, level);
    if (!c) return;
    const d = Math.hypot(n.position[0] - x.at[0], n.position[2] - x.at[2]);
    if (d < 24) o.chairNews++;
    if (p.fright !== was) { if ((n.nerve ?? f.nerve) !== 'eyes') o.chairFrights++; if (o.seats.length < 14) o.seats.push(`${n.key} on ${c.key}: ${x.what} ${d.toFixed(1)} m, force ${p.fright.force.toFixed(2)}, ${p.fright.how}, nerve ${n.nerve ?? f.nerve ?? '-'}, t ${f.t.toFixed(0)}`); }
  };
  Shock.prototype.apply = function (f, level) {
    const a = performance.now(); apply.call(this, f, level); const ms = performance.now() - a;
    o.frames++; o.ms += ms; if (o.frames > 300) { o.worst = Math.max(o.worst, ms); if (ms > 2) o.over2++; }
    const me = (this.zz ??= { hand: new Set(), on: new Map(), was: new Map() }), at = new Map(f.notes.filter((n) => n.model === 'actor').map((n) => [n.key, n]));
    for (const [k, e] of this.eyes) if (e.hand) { if (!me.hand.has(k + e.hand)) { me.hand.add(k + e.hand); o.pulls++; } } else for (const h of me.hand) if (h.startsWith(k)) me.hand.delete(h);
    if (o.frames % 30 === 0) for (const n of f.notes) if (n.model === 'actor' && n.pose === 'sit' && !(me.sat ??= new Set()).has(n.key) && seat(f, n)) { me.sat.add(n.key); o.onChairs++; }
    for (const [key, p] of this.people) {
      const n = at.get(key), l = p.leave, w = me.on.get(key), q = n?.position;
      if (p.fright?.asked && !p.fright.zz) { p.fright.zz = 1; o.asked++; }
      if (l && !w) { me.on.set(key, { hid: false }); o.leaves++; if (o.ways.length < 12) o.ways.push(`${key} ${l.long.toFixed(1)} m, ${r(l.way[0])} -> ${r(l.way.at(-1))}, t ${f.t.toFixed(0)}`); }
      if (!l && w) { me.on.delete(key); o.back++; }
      if (!l || !n) { me.was.delete(key); continue; }
      if (l.gone > l.long - 0.05 && !w?.hid) { const x = me.on.get(key); if (!x.hid) { x.hid = true; o.hidden++; } }
      o.steps++;
      const before = me.was.get(key), dt = f.t - (before?.t ?? f.t); me.was.set(key, { t: f.t, q: [...q] });
      if (before && Math.hypot(q[0] - before.q[0], q[2] - before.q[2]) > 4 * dt + 0.05) { o.jumps++; say(`jump ${key} ${r(before.q)} -> ${r(q)} t ${f.t.toFixed(1)}`); }
      if (l.gone > 0.4 && level?.blocked(q[0], q[1] + 0.36, q[2], 0.15, 1.2)) { o.wall++; if (o.wall % 40 === 1) say(`wall ${key} ${r(q)} t ${f.t.toFixed(1)} gone ${l.gone.toFixed(1)}/${l.long.toFixed(1)} home ${l.home}`); }
      if (l.stop) { if (!l.zz) { l.zz = { t: f.t, at: r(q) }; o.stops++; } const long = f.t - l.zz.t; if (long > o.longest) o.longest = long; if (long > 20 && !l.zz.told) { l.zz.told = 1; o.held++; say(`waits over 20 s: ${key} ${l.zz.at} for ${l.stop.id}, t ${f.t.toFixed(0)}, home ${l.home}`); } } else l.zz = null;
      if (before && Math.hypot(q[0] - before.q[0], q[2] - before.q[2]) > 0.2 * dt) { const s = f.s.soldiers; for (let i = 0; i < s.count; i++) if (s.anim[i] !== DEAD && Math.abs(s.y[i] - q[1]) < 1.5) { const d = Math.hypot(s.x[i] - q[0], s.z[i] - q[2]); if (d < 1.5 && d < Math.hypot(s.x[i] - before.q[0], s.z[i] - before.q[2]) - 0.01) { o.near++; if (o.near % 40 === 1) say(`nearer than 1.5 m: ${key} ${d.toFixed(2)} t ${f.t.toFixed(1)}, home ${l.home}, pace ${l.pace.toFixed(1)}`); } } }
      if (before && Math.hypot(q[0] - before.q[0], q[2] - before.q[2]) > 0.2 * dt) {
        for (const m of f.notes) if (m !== n && m.model === 'actor' && Math.abs(m.position[1] - q[1]) < 1 && Math.hypot(m.position[0] - q[0], m.position[2] - q[2]) < 0.35) { o.people++; if (o.people % 40 === 1) say(`through ${m.key} by ${key} t ${f.t.toFixed(1)} home ${l.home}`); }
        const s = f.s.soldiers; for (let i = 0; i < s.count; i++) if (s.anim[i] !== DEAD && Math.abs(s.y[i] - q[1]) < 1.5 && Math.hypot(s.x[i] - q[0], s.z[i] - q[2]) < 0.6) { o.soldiers++; if (o.soldiers % 40 === 1) say(`soldier ${key} t ${f.t.toFixed(1)}, home ${l.home}`); }
      }
    }
  };
  process.on('exit', () => { if (o.frames && process.env.OUT_DIR) writeFileSync(`${process.env.OUT_DIR}/probe-${process.pid}.json`, JSON.stringify(o)); });
}
