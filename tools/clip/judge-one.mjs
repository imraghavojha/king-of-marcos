// One recording, from the first picture to the last: finds, joins what belongs together, writes the table, the numbers and the pictures.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { records } from './raw.mjs';
import { apply, World } from './world.mjs';
import { closed, DEEP, flesh, floor, HOVER, inside, jointAt, LEAST, plan, pose, skin, solidPoints } from './measure.mjs';

const home = join(fileURLToPath(new URL('../../', import.meta.url)), 'reports/clip'), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Faster than this from one moment to the next is a jump, metres a second. */
const FAST = { player: 14, person: 9, soldier: 14, loose: 20, horse: 19, dog: 16 }, LIMB = 17;
const LIES = /lie|lying|fall|dead|down|sleep|floor|crawl|prone|knock|collapse|carried|faint/i, SITS = /sit|chair|ride|seat|squat|kneel|crouch|bench|drive|row|bed/i;

/** Measures the pictures `from` to `to` of a recording. The fifteen before are looked at too, so that a clip or a slide that is under way is known. */
export async function measure(name, start = 0, stop = Infinity) {
  const dir = join(home, 'raw', name), job = JSON.parse(readFileSync(join(dir, 'job.json'), 'utf8')), world = new World(), dt = 1 / job.fps, open = new Map(), events = [], begun = Date.now(); let frames = 0, seenBodies = 0, before = null, cam = null, skipped = 0; const lost = new Map(), cars = new Map(), history = new Map(), cuts = [];
  let first = -1, dark = false, stride = job.every;

  /** One sight of something wrong. Sights of the same thing in following pictures become one clip. */
  const see = (n, kind, who, part, what, depth, at, more = {}) => {
    const key = `${kind}|${who}|${part}|${what}`; let e = open.get(key); if (e && n - e.last > Math.max(job.every * 3, stride)) { events.push(e); e = null; }
    if (!e) open.set(key, (e = { kind, who, part, what, from: n, last: n, count: 0, run: 0, longest: 0, deep: 0, seen: 0, ...more })); if (e.count && e.last === n) { if (depth > e.deep) Object.assign(e, { deep: depth, at, n, ...more }); return e; }
    e.run = n - e.last <= stride && e.count ? e.run + (n - e.last) / job.every : 1; e.longest = Math.max(e.longest, e.run); e.last = n; e.count++; e.stride = stride / job.every; const eye = world.frame.eye, look = inView(at); let clear = false;
    if (look && (depth > e.deep || e.count % 5 === 1)) { const h = world.first(eye, at.map((v, k) => eye[k] + (v - eye[k]) * Math.max(0, 1 - 0.12 / Math.max(0.3, dist(at, eye))))); clear = !h; e.clear = clear; } if (look && e.clear) e.seen += stride / job.every;
    const worth = depth * (clear ? 1 : 0.3); if (!(worth <= (e.worth ?? -1))) Object.assign(e, { worth, at, n, tick: world.frame.tick, act: world.frame.act, film: world.frame.film, picture: look, open: clear }); if (depth > e.deep) Object.assign(e, { deep: depth, ...more }); return e;
  };
  const inView = (p) => { if (dark) return false; const q = project(p, world.frame.camera); return !!q && q[0] > 0 && q[0] < 1 && q[1] > 0 && q[1] < 1; };
  const thingName = (it, tri) => { if (it.body) return it.name; if (it.town) { const house = tri === undefined || !it.shape.slot ? null : world.levels.get(it.shape.slot[it.shape.index[tri * 3] * 2])?.source; return `${/Window/.test(it.name) ? 'window' : it.name === 'Rooms' ? 'room' : 'wall'} of house ${house ?? '?'}`; } return /Survey and pavement/.test(it.name) ? 'the ground' : it.car ? `${it.car}` : it.name; };

  for (const r of records(join(dir, 'raw.bin'))) {
    if (r.kind === 'lost') { lost.set(r.what, 1); continue; } if (!world.take(r)) continue;
    const n = r.n, eye = r.eye; if (n >= stop) break; if (n < start - 15 * job.every) continue; const mine = n >= start; if (first < 0) first = n; if (mine) { frames++; skipped += r.skipped; }
    const c = r.camera.inverse, ahead = [-c[2], -c[6], -c[10]], cut = !cam || dist(eye, cam.eye) > 1.2 || ahead[0] * cam.ahead[0] + ahead[1] * cam.ahead[1] + ahead[2] * cam.ahead[2] < 0.86; cam = { eye, ahead }; if (cut) { if (mine) cuts.push(n); }
    const list = [], now = new Map(); let o = 0; for (const b of r.bodies) { const rig = world.rigs.get(b.rig), from = o; o += b.bones * 12; const joints = []; if (rig) for (let k = 0; k < Math.min(28, b.bones); k++) joints.push(jointAt(rig, r.rows, from, k)); const e = { b, rig, from, joints, hip: joints[0] ?? b.at }; now.set(b.who, e); e.far = dist(e.hip, eye); e.stride = e.far > 18 ? 3 * job.every : job.every; if (b.in && rig && !b.thin && (n % e.stride === 0 || before && !before.has(b.who))) list.push(e); } dark = await black(join(dir, `${String(n).padStart(5, '0')}.jpg`));

    // ---- People, horses, dogs ----
    for (const e of list) {
      stride = e.stride; const { b, rig, from } = e, st = b.state, body = (e.pose = pose(rig, r.rows, from, b.sort, b.floor)), who = b.who; if (mine) seenBodies++; const own = b.sort === 'person' ? `stage/${b.id}` : null, last = before?.get(who), speed = last ? flat(e.hip, last.hip) / dt : 0; e.speed = speed; if (!body.pts.length) continue;
      const lies = !!(st.floored || st.falls || st.tipped || st.physics || st.dying || st.fall > 0.1 || st.alive === false || LIES.test(`${st.pose} ${st.clip} ${st.stance}`)), rides = st.vehicle != null && st.vehicle !== false || / \(mount\)/.test(who) || !!st.seat, sits = rides || SITS.test(`${st.pose} ${st.clip} ${st.stance}`); Object.assign(e, { lies, sits, rides });
      const min = body.min.map((v, k) => v - (k === 1 ? 0.6 : 0.05)), max = body.max.map((v) => v + 0.05);
      const tris = (e.tris = world.near(min, max, (it) => it.air || it.shape.size < 0.09 || it.held !== undefined && it.held === b.id || own !== null && (it.name.includes(`${own} >`) || it.name.endsWith(own)) || /^Stage > held/.test(it.name)));
      for (const f of inside(body, tris).values()) { if (f.depth < DEEP) continue;
        // A small thing (a phone at the cheek, a cup) is measured the other way round: how much of it is in the flesh.
        if (!f.it.town && f.it.shape.size < 0.7 && f.it.shape.size > 0) { const own = f.it.points?.n === n ? f.it.points : (f.it.points = { n, ...solidPoints(f.it, 0.02, 'part') }), back = [...inside(own, flesh(rig, r.rows, from, b.sort, own.min, own.max, who, b.floor)).values()].reduce((m, g) => Math.max(m, g.depth), 0); f.depth = Math.min(f.depth, back); if (f.depth < DEEP) continue; }
        const level = Math.abs(f.n[1]) > 0.8 && !/hand|arm|head|held|shield/.test(f.part) && !/ground/.test(thingName(f.it, f.tri)), what = `${level ? 'floor or top of ' : ''}${thingName(f.it, f.tri)}`, v = allowed(f, e, false); see(n, v ? 'allowed' : 'body in world', who, f.part, what, f.depth, f.at, { why: v || undefined, through: !!f.through, sort: b.sort, thing: f.it.name, moving: f.it.moved > 0 || undefined }); }
      // Wholly inside something closed: no limb crosses anything then.
      if (n % 3 === 0 && b.sort !== 'horse') for (const [k, part] of [[0, 'hips'], [3, 'chest'], [5, 'head']]) { const p = e.joints[k]; if (!p) continue; const h = closed(world, p, 1.5, (it) => it.air || it.soft || it.held === b.id || own && it.name.includes(own) || e.rides && it.car); if (h && h.depth > DEEP) see(n, 'body in world', who, `whole ${part}`, thingName(h.hit.item, h.hit.tri), h.depth, p, { sort: b.sort, thing: h.hit.item.name, whole: true }); }
      feet(e, last, n, cut);
      if (last && !cut) jumps(e, last, n);
    }
    // ---- Each other ----
    for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
      if (i === j) continue; const a = list[i], d = list[j]; stride = Math.max(a.stride, d.stride); if (!a.pose?.pts.length || !d.pose?.pts.length) continue; let apart = false; for (let k = 0; k < 3; k++) apart ||= a.pose.min[k] > d.pose.max[k] || a.pose.max[k] < d.pose.min[k]; if (apart || !a.joints.some((p) => d.joints.some((q) => dist(p, q) < (a.b.sort === 'horse' || d.b.sort === 'horse' ? 1 : a.b.sort === 'soldier' ? 1.4 : 0.5)))) continue;
      const tris = flesh(d.rig, r.rows, d.from, d.b.sort, a.pose.min, a.pose.max, d.b.who, d.b.floor); for (const f of inside(a.pose, tris).values()) { if (f.depth < DEEP) continue; const pair = [a.b.who, d.b.who], v = allowed(f, a, true, d); see(n, v ? 'allowed' : 'body in body', pair[0], f.part, pair[1], f.depth, f.at, { why: v || undefined, through: !!f.through, sort: a.b.sort }); }
    }
    stride = job.every;
    // ---- What players hold (soldiers' weapons are part of their body) ----
    const hands = new Map(); for (const it of world.items.values()) if (it.held !== undefined && it.shape.size > 0.12 && dist(center(it), eye) < 40) { const l = hands.get(it.held); if (l) l.push(it); else hands.set(it.held, [it]); }
    for (const [id, parts] of hands) { const holder = list.find((e) => e.b.sort === 'player' && e.b.id === id); if (!holder) continue; const who = holder.b.who; for (const it of parts) { const points = solidPoints(it, 0.04, 'weapon'), min = points.min, max = points.max; if (min[0] > 1e8) continue; for (const f of inside(points, world.near(min, max, (o) => o.held !== undefined || o.air || o.soft || o.shape.size < 0.09)).values()) if (f.depth >= DEEP) see(n, 'weapon', who, 'weapon', thingName(f.it, f.tri), f.depth, f.at, { thing: f.it.name, sort: 'player' }); for (const d of list) if (d !== holder && d.pose?.pts.length && !min.some((v, k) => v > d.pose.max[k] || max[k] < d.pose.min[k])) for (const f of inside(points, flesh(d.rig, r.rows, d.from, d.b.sort, min, max, d.b.who, d.b.floor)).values()) if (f.depth >= DEEP) see(n, 'weapon', who, 'weapon', d.b.who, f.depth, f.at, { sort: 'player' }); } }
    // ---- Cars and set pieces that move ----
    for (const it of world.items.values()) {
      if (it.held !== undefined || it.air || it.soft || it.cloth || it.shape.size < 0.35 || it.shape.size > 60) continue; const middle = center(it); if (dist(middle, eye) - it.shape.size / 2 > 40) continue;
      if (it.car) { if (/glass|wheel|steering|wiper|mirror|light|seat/i.test(it.name)) continue; if (!it.live && cars.get(it.key) === it.matrix) continue; cars.set(it.key, it.matrix); } else if (it.last !== n || !it.was || it.shape.index.length < 12) continue; else if (dist(apply(it.was.elements, [0, 0, 0]), apply(it.matrix.elements, [0, 0, 0])) < 0.002) continue;
      if (!inView(middle)) continue; const points = solidPoints(it, it.car ? 0.2 : 0.12, it.car ? it.name.slice(it.car.length + 1) : 'part'), top = it.name.split(' > ').slice(0, 2).join(' > '); if (points.min[0] > 1e8) continue;
      const tris = world.near(points.min, points.max, (o) => o === it || o.air || o.soft || o.held !== undefined || o.shape.size < 0.2 || (it.car ? o.car === it.car : !o.town && !o.car && o.name.startsWith(top) && !/Survey/.test(o.name))); for (const f of inside(points, tris).values()) { const least = it.car ? 0.08 : 0.05; if (f.depth < least) continue; const what = thingName(f.it, f.tri); see(n, it.car && !it.live ? 'parked car' : it.car ? 'car' : 'set piece', it.car ?? it.name, f.l ?? f.part, what, Math.min(f.depth, it.shape.size), f.at, { thing: f.it.name, sort: 'thing', still: it.car && !it.live }); }
    }
    // ---- The camera ----
    { const inv = invert(r.camera.projection), corners = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([x, y]) => { const v = apply4(inv, [x, y, 0.5, 1]), d = [v[0] / v[3], v[1] / v[3], v[2] / v[3]], k = r.camera.near / Math.max(1e-6, -d[2]); return toWorld(c, d.map((q) => q * k)); });
      for (const to of corners) { const h = world.first(eye, to, (it) => it.air); if (h) { see(n, 'camera', 'camera', 'near plane', thingName(h.item, h.tri), r.camera.near, to, { thing: h.item.name }); break; } }
      if (n % 2 === 0) { const h = closed(world, eye, 1.2, (it) => it.air || it.soft); if (h) see(n, 'camera', 'camera', 'inside', thingName(h.hit.item, h.hit.tri), h.depth, eye, { thing: h.hit.item.name }); } 
      for (const e of list) if (e.pose?.pts.length && !eye.some((v, k) => v < e.pose.min[k] - 0.02 || v > e.pose.max[k] + 0.02)) { const near = Math.min(...e.joints.map((j) => dist(j, eye))); if (near < 0.1) see(n, 'camera', 'camera', 'inside', e.b.who, 0.1 - near + 0.03, eye, {}); } }
    // ---- There and gone ----
    if (before && !cut) { for (const e of list) if (!before.has(e.b.who) && !e.b.thin && visible(e)) see(n, 'pop', e.b.who, 'appears', 'in view', dist(e.hip, eye), e.hip, { sort: e.b.sort, once: true }); for (const [who, e] of before) if (!now.has(who) && e.b.in && !e.b.thin && r.skipped === 0 && visible(e)) see(n, 'pop', who, 'vanishes', 'in view', dist(e.hip, eye), e.hip, { sort: e.b.sort, once: true }); }
    before = now;
  }
  for (const e of open.values()) events.push(e);

  function visible(e) { if (dist(e.hip, world.frame.eye) > 35) return false; const p = e.joints[3] ?? e.hip; return inView(p) && !world.first(world.frame.eye, p, (it) => it.name.includes('glass') || it.held !== undefined); }
  function center(it) { return [(it.box.min.x + it.box.max.x) / 2, (it.box.min.y + it.box.max.y) / 2, (it.box.min.z + it.box.max.z) / 2]; }
  /** Contact that is meant: the reason, or '' when it is a clip. */
  function allowed(f, e, people, other) {
    const d = f.depth, { part, it } = f, back = /hips|belly|chest|thigh|whole|gear|pack|shin|shoulder|arm/.test(part);
    if (/clothes|gear|pack/.test(part) && d < 0.12) return 'loose clothes and gear'; if (part === 'prop') return 'prop bone';
    if (people) { if (e.rides && other.b.sort === 'horse' || other.rides && e.b.sort === 'horse' || other.b.who === `${e.b.who} (mount)` || e.b.who === `${other.b.who} (mount)`) return d < 0.14 || /thigh|hips|shin|trunk/.test(part) && d < 0.2 ? 'rider and horse' : ''; if ((e.b.state.carried || other.b.state.carried || e.b.state.dragged || other.b.state.dragged || e.b.state.carries || other.b.state.carries || /child/.test(e.b.who + other.b.who)) && d < 0.1) return 'carried'; if (/hand/.test(part) && d < 0.05) return 'touching'; if (e.lies && other.lies && d < 0.08) return 'fallen on each other'; return ''; }
    if (it.soft) return 'something soft'; if (e.rides && it.car) return d < 0.12 ? 'in a seat' : ''; if (e.sits && d < 0.09 && (Math.abs(f.n[1]) > 0.7 ? back : !/crouch|kneel|squat/i.test(`${e.b.state.pose} ${e.b.state.clip} ${e.b.state.stance}`) && d < 0.06 && /hips|belly|chest|thigh|shin/.test(part))) return 'sitting'; if (e.lies && d < 0.06) return 'lying'; if (/hand/.test(part) && d < 0.045) return 'touching'; return '';
  }
  function feet(e, last, n, cut) {
    const { b, rig, from } = e, p = plan(rig, b.sort), st = b.state; if (!p.human || !e.tris || e.lies || e.sits && !/crouch|kneel|squat/i.test(`${st.pose} ${st.stance} ${st.clip}`) || e.rides || st.swims || st.stunt || st.carried || (st.stance && !/stand|crouch|walk|run|sprint/.test(st.stance))) { e.soles = null; return; }
    const at = (v) => { const q = skin(rig, world.frame.rows, from, v); q[1] = Math.max(q[1], b.floor ?? -1e9); return q; }, soles = { left: p.soles.left.map(at), right: p.soles.right.map(at) }, gap = {}, under = {}; for (const side of ['left', 'right']) { let least = 9, it = null; for (const q of soles[side]) { const f = floor(e.tris, q, 0.12, 1); if (f && q[1] - f.y < least) { least = q[1] - f.y; it = f.it; } } gap[side] = least; under[side] = it; }
    e.soles = soles; e.gap = gap; if (!soles.left.length || !soles.right.length) return; const low = Math.min(gap.left, gap.right), h = history.get(b.who) ?? {}; history.set(b.who, h);
    if (low < 9 && low > HOVER && !e.sits && e.speed < 1 && last && Math.abs(e.hip[1] - last.hip[1]) / dt < 0.4 && !cut) see(n, 'feet', b.who, 'hovers over', thingName(under[gap.left < gap.right ? 'left' : 'right']), low, soles[gap.left < gap.right ? 'left' : 'right'][0], { sort: b.sort });
    // Sliding: the stillest corner of a sole that is on the ground still moves over it. Rolling over heel and toes keeps one still.
    for (const side of ['left', 'right']) { const s = (h[side] ??= { way: 0, n: 0 }), was = last?.soles?.[side]; let least = 9; if (was && !cut && gap[side] < 0.025 && last.gap?.[side] < 0.025) { const it = under[side]; soles[side].forEach((q, i) => { let w = was[i]; if (!w) return; if (it?.was && it.last === n) w = apply(it.matrix.elements, apply(it.matrix.clone().copy(it.was).invert().elements, w)); const f = floor(e.tris, q, 0.05, 0.05); if (f && Math.abs(q[1] - f.y) < 0.03) least = Math.min(least, flat(q, w)); }); } if (least < 9 && least / dt > 0.25 && least / dt < 12) { s.way += least; s.n++; if (s.way > 0.1 && s.n > LEAST) see(n, 'slide', b.who, `${side} foot slides over`, thingName(under[side]), s.way, soles[side][0], { sort: b.sort, metres: s.way, speed: +e.speed.toFixed(1) }); } else { s.way = 0; s.n = 0; } }
  }
  function jumps(e, last, n) {
    const { b } = e, most = FAST[b.sort] ?? 14, way = dist(e.hip, last.hip), usual = last.way ?? 0; e.way = way; if (e.rides || last.b.state.vehicle !== b.state.vehicle) return;
    if (way / dt > most && way > usual * 1.8 + 0.1) { see(n, 'jump', b.who, 'jumps', `${way.toFixed(2)} m in one picture`, way, e.hip, { sort: b.sort, once: true }); return; }
    if (b.sort === 'horse' || b.sort === 'dog') return; let worst = 0, at = null, limb = 0; for (let k = 4; k < Math.min(28, e.joints.length); k++) { if (k >= 10 && k <= 12 || k >= 17 && k <= 19) continue; const a = e.joints[k], w = last.joints[k]; if (!w) continue; const m = Math.hypot(a[0] - e.hip[0] - w[0] + last.hip[0], a[1] - e.hip[1] - w[1] + last.hip[1], a[2] - e.hip[2] - w[2] + last.hip[2]); if (m > worst) { worst = m; at = a; limb = k; } } if (worst / dt > LIMB && worst > (last.limb ?? 0) * 2 && at) see(n, 'jump', b.who, `pose jumps (${{ 5: 'head', 9: 'left hand', 16: 'right hand', 22: 'left foot', 26: 'right foot' }[limb] ?? 'limb'})`, `${worst.toFixed(2)} m in one picture`, worst, at, { sort: b.sort, once: true }); e.limb = worst;
  }

  return { events: events.filter((e) => e.last >= start), frames, seenBodies, skipped, cuts, lost: [...lost.keys()], ms: Date.now() - begun };
}

/** Puts the parts of one recording together again and writes the report. */
export async function report(name, slices, pictures = 12) {
  const dir = join(home, 'raw', name), job = JSON.parse(readFileSync(join(dir, 'job.json'), 'utf8')), dt = 1 / job.fps, events = [], sum = (k) => slices.reduce((n, s) => n + s[k], 0), frames = sum('frames'), seenBodies = sum('seenBodies'), skipped = sum('skipped'), cuts = slices.flatMap((s) => s.cuts), lost = new Set(slices.flatMap((s) => s.lost));
  // A clip that goes on over the border between two parts is one.
  const ends = new Map(); for (const s of slices) for (const e of s.events.sort((a, b) => a.from - b.from)) { const key = `${e.kind}|${e.who}|${e.part}|${e.what}`, had = ends.get(key); if (had && e.from <= had.last + job.every * 3) { if (e.last <= had.last) continue; had.count += Math.max(0, e.count - 15); had.seen += Math.max(0, e.seen - 15); had.longest = Math.max(had.longest, e.longest, e.last - had.from); had.last = e.last; had.deep = Math.max(had.deep, e.deep); if (e.worth > had.worth) for (const k of ['worth', 'at', 'n', 'tick', 'act', 'film', 'picture', 'open', 'through', 'thing', 'why']) had[k] = e[k]; } else { events.push(e); ends.set(key, e); } }

  // ---- What belongs together: limbs of one body in one thing at one time ----
  const raw = events.filter((e) => e.once || e.longest >= LEAST && e.count >= 2 || e.still).sort((a, b) => a.from - b.from), clips = [];
  for (const e of raw) { const what = e.kind === 'slide' ? 'slide' : e.once ? e.kind + e.part : e.kind === 'body in body' ? [e.who, e.what].sort().join('|') : e.what, had = clips.findLast((c) => c.kind === e.kind && c.key === what && (e.kind === 'body in body' || c.who === e.who) && e.from <= c.last + job.fps / 2 && c.why === e.why); if (!had) { clips.push({ ...e, key: what, parts: [{ part: e.part, deep: +e.deep.toFixed(3) }], sum: e.count }); continue; } had.parts.push({ part: e.kind === 'body in body' ? `${e.who}: ${e.part}` : e.part, deep: +e.deep.toFixed(3) }); had.last = Math.max(had.last, e.last); had.seen = Math.max(had.seen, e.seen); had.count = Math.max(had.count, e.count); had.from = Math.min(had.from, e.from); const deep = Math.max(had.deep, e.deep); if (e.worth > had.worth) Object.assign(had, { part: e.part, at: e.at, n: e.n, tick: e.tick, act: e.act, film: e.film, picture: e.picture, open: e.open, worth: e.worth, through: e.through, thing: e.thing }); had.deep = deep; }
  // The same thing at the same person, interrupted by a cut or a step, is one line with the number of times.
  const cases = new Map(); for (const c of clips.splice(0)) { const key = `${c.kind}|${c.who}|${c.key}|${c.why ?? ''}|${c.once ? c.part : ''}`, had = cases.get(key); if (!had) { cases.set(key, Object.assign(c, { times: 1, long: c.last - c.from + job.every, stretches: [[c.from, c.last]] })); continue; } had.times++; had.long += c.last - c.from + job.every; had.stretches.push([c.from, c.last]); had.seen += c.seen; for (const p of c.parts) { const q = had.parts.find((x) => x.part === p.part); if (q) q.deep = Math.max(q.deep, p.deep); else had.parts.push(p); } const deep = Math.max(had.deep, c.deep); if (c.worth > had.worth) Object.assign(had, { part: c.part, at: c.at, n: c.n, tick: c.tick, act: c.act, film: c.film, picture: c.picture, open: c.open, worth: c.worth, through: c.through, thing: c.thing, what: c.what }); had.deep = deep; } clips.push(...cases.values());
  const tidy = (c) => ({ scene: name, act: c.act, kind: c.kind, who: c.who, part: c.part, what: c.what, thing: c.thing, sort: c.sort, why: c.why, deep: +c.deep.toFixed(3), seconds: +(c.long / 30).toFixed(2), times: c.times, seen: +(c.seen * dt).toFixed(2), from: c.from, to: c.last, stretches: c.stretches.length > 1 ? c.stretches : undefined, n: c.n, tick: c.tick, film: c.film, open: c.open, picture: c.picture, through: c.through || undefined, parts: c.parts.length > 1 ? c.parts.sort((a, b) => b.deep - a.deep).slice(0, 12) : undefined, at: c.at.map((v) => +v.toFixed(2)) });
  const weight = (c) => (c.once ? 3 : 1) * Math.min(c.deep, 0.6) * Math.min(3, 0.3 + c.seen * dt) * (c.open ? 1 : 0.2); const all = clips.filter((c) => c.kind !== 'allowed').sort((a, b) => weight(b) - weight(a)), meant = clips.filter((c) => c.kind === 'allowed').sort((a, b) => b.deep - a.deep);
  const out = join(home, 'out', name); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); const result = { name, file: job.file, mission: job.mission, film: job.film, seconds: +(frames * dt).toFixed(1), frames, bodies: seenBodies, apart: job.apart, skipped, errors: job.errors, lost: [...lost.keys()], cuts, clips: all.map(tidy), meant: meant.map(tidy) };
  let k = 0; for (const [i, c] of all.entries()) { if (k >= pictures) break; const file = join(dir, `${String(c.n).padStart(5, '0')}.jpg`); if (!existsSync(file) || !c.picture) continue; result.clips[i].image = `${String(k + 1).padStart(2, '0')}.jpg`; k++; }
  // The camera of each picture that is wanted is found again in the recording.
  const wanted = new Map(); for (const c of result.clips) if (c.image) { const l = wanted.get(c.n); if (l) l.push(c); else wanted.set(c.n, [c]); }
  if (wanted.size) for (const r of records(join(dir, 'raw.bin'))) if (r.kind === 'frame' && wanted.has(r.n)) for (const c of wanted.get(r.n)) { const q = project(c.at, r.camera); if (q) await crop(join(dir, `${String(c.n).padStart(5, '0')}.jpg`), q, join(out, c.image), dist(c.at, r.eye)); }
  writeFileSync(join(out, 'result.json'), JSON.stringify(result, null, 1)); const text = table(result); writeFileSync(join(out, 'table.md'), text);
  return { name, text, clips: result.clips.length };
}
const project = (p, c) => { const v = apply4(c.inverse, [...p, 1]), q = apply4(c.projection, v); return q[3] <= 0.01 ? null : [(q[0] / q[3] * 0.5 + 0.5), (0.5 - q[1] / q[3] * 0.5)]; };
const apply4 = (m, v) => [0, 1, 2, 3].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3]);
/** From the camera's own space to the world: the inverse of a matrix that only turns and moves. */
const toWorld = (m, p) => { const q = [p[0] - m[12], p[1] - m[13], p[2] - m[14]]; return [m[0] * q[0] + m[1] * q[1] + m[2] * q[2], m[4] * q[0] + m[5] * q[1] + m[6] * q[2], m[8] * q[0] + m[9] * q[1] + m[10] * q[2]]; };
function invert(m) { const a = Array.from({ length: 4 }, (_, r) => [0, 1, 2, 3].map((c) => m[c * 4 + r]).concat([0, 1, 2, 3].map((c) => +(c === r)))); for (let i = 0; i < 4; i++) { let p = i; for (let r = i + 1; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i] || 1e-12; a[i] = a[i].map((v) => v / d); for (let r = 0; r < 4; r++) if (r !== i) { const k = a[r][i]; a[r] = a[r].map((v, c) => v - k * a[i][c]); } } const out = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out.push(a[r][4 + c]); return out; }
/** A film fades to black and out of it: nothing can be seen then. */
async function black(file) { if (!existsSync(file)) return false; const d = await sharp(file).resize(32, 18, { fit: 'fill' }).greyscale().raw().toBuffer(); return Math.max(...d) < 14; }
async function crop(file, q, to, far) {
  const W = 1280, H = 720, size = Math.round(Math.max(200, Math.min(640, 1500 / Math.max(1.5, far)))), x = q[0] * W, y = q[1] * H, w = Math.min(H, size), left = Math.round(Math.max(0, Math.min(W - w * 1.4, x - w * 0.7))), top = Math.round(Math.max(0, Math.min(H - w, y - w / 2))), width = Math.min(W - left, Math.round(w * 1.4)), k = 560 / width;
  const ring = Buffer.from(`<svg width="560" height="${Math.round(w * k)}"><circle cx="${(x - left) * k}" cy="${(y - top) * k}" r="26" fill="none" stroke="#000" stroke-width="5"/><circle cx="${(x - left) * k}" cy="${(y - top) * k}" r="26" fill="none" stroke="#ff2bd6" stroke-width="2.5"/></svg>`); await sharp(file).extract({ left, top, width, height: w }).resize(560, Math.round(w * k)).modulate({ brightness: 1.5 }).composite([{ input: ring }]).jpeg({ quality: 82 }).toFile(to);
}
export function table(r, most = 40) {
  const cm = (c) => (c.kind === 'pop' ? `${c.deep.toFixed(0)} m away` : c.kind === 'jump' || c.kind === 'slide' ? `${c.deep.toFixed(2)} m` : `${Math.round(c.deep * 100)} cm`), rows = r.clips.slice(0, most).map((c, i) => `| ${i + 1} | ${c.kind} | ${c.who} | ${c.part}${c.parts ? ` +${c.parts.length - 1}` : ''} | ${c.what}${c.through ? ' (right through)' : ''} | ${cm(c)} | ${c.seconds} s${c.times > 1 ? ` (${c.times} times)` : ''} | ${c.seen} s | ${c.act ?? ''} | ${c.tick} | ${c.n} | ${c.image ?? ''} |`), count = {}; for (const c of r.clips) count[c.kind] = (count[c.kind] ?? 0) + 1; const meant = {}; for (const c of r.meant) { const m = (meant[c.why] ??= [0, 0]); m[0]++; m[1] = Math.max(m[1], c.deep); }
  return [`## ${r.name}: ${r.clips.length} clips in ${r.seconds} s (${r.file ?? r.mission})`, `${Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', ')}. Seen: ${r.clips.filter((c) => c.open).length}.${r.skipped ? ` ${r.skipped} far soldiers not measured.` : ''}${r.lost.length ? ` Could not be read: ${r.lost.join('; ')}.` : ''}`, '', '| # | kind | who | where | in what | how deep | how long | seen | act | tick | picture | crop |', '|---|---|---|---|---|---|---|---|---|---|---|---|', ...rows, r.clips.length > most ? `\n${r.clips.length - most} more in result.json.` : '', `Meant contact, not counted: ${Object.entries(meant).map(([k, [n, d]]) => `${k} ${n} (up to ${Math.round(d * 100)} cm)`).join(', ') || 'none'}.`].join('\n');
}
