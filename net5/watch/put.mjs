// Only reads: where the server moves a friend on foot by more than a step could in one tick, and whether it said so.
const T = process.env.KOM_TREE, { Evening, Friend } = await import(`${T}/tests/net/friends.ts`), r = (v) => v.map((x) => x.toFixed(2)).join(','), A = +process.env.A, B = +process.env.B, W = (process.env.W ?? '').split(',').filter(Boolean).map(Number);
let e; const was = [], arrive = Evening.prototype.arrive, sent = Friend.prototype.watch;
Friend.prototype.watch = function (at, b) { const t = this.evening.time.now / 1000, n = this.pulls.length; sent.call(this, at, b); if (W.includes(this.n) && t >= A && t <= B && (this.k = (this.k ?? 0) + 1) % 6 === 0) console.log(`${t.toFixed(2)}    screen fr${this.n} ${r([...at])}`); };
Evening.prototype.arrive = function (...a) { if (!e) { e = this; const note = this.note.bind(this); this.note = (...x) => { note(...x); const t = this.time.now / 1000, s = this.game.s; if (t > B) process.exit(0);
  const ev = this.truths.get(this.room.tick)?.events ?? [];
  s.players.forEach((p, i) => { const q = was[i]; if (q && t >= A && p.vehicle === null && q.v === null) { const d = Math.hypot(...p.position.map((x, k) => x - q.p[k])); const said = ev.filter((x) => (x.type === 'moved' || x.type === 'brought') && x.player === p.id).map((x) => x.type).join();
    if (d > 1 || said) console.log(`${t.toFixed(2)} SERVER fr${i} ${r(q.p)} ${q.s} -> ${r(p.position)} ${p.stance} way ${d.toFixed(2)} steps ${s.kit[i]?.moves?.length ?? '-'} said ${said || 'NOTHING'}`); }
    if (W.includes(i) && t >= A && this.room.tick % 3 === 0) console.log(`${t.toFixed(2)} server fr${i} ${r(p.position)} ${p.stance} v ${r(p.velocity)}`);
    was[i] = { p: [...p.position], v: p.vehicle, s: p.stance }; }); }; } return arrive.apply(this, a); };
