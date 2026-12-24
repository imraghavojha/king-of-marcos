// Who and what puts the player of mission 11 on the ground, one line of JSON for each game.
//
//   node --experimental-strip-types --no-warnings tools/lab/m11-downs.ts 11-last-mile 1 1        <mission> <crew> <seed>
//   LAB_GAIT=1 node … the same with the old walk        ROOT=<checkout> node … m11-downs.ts        from outside of a checkout
//
// It plays play() of tools/lab/curve.ts, untouched, and only listens: every blow is taken down at the moment it falls, with the line of
// the engine it comes from. So a game is the same game as in curve.ts and zz-acts.ts, which the first numbers of each line prove.
import { pathToFileURL } from 'node:url';

const ROOT = process.env.ROOT ?? new URL('../../', import.meta.url).pathname, from = (path: string) => import(pathToFileURL(`${ROOT.replace(/\/$/, '')}/${path}`).href);
const { play } = await from('tools/lab/curve.ts'), { levelFor } = await from('tools/lab/level.ts'), { Session } = await from('src/lab/session.ts');
const { UNITS, ANIMS } = await from('src/shared/constants.ts'), { eyeHeight } = await from('src/shared/movement.ts'), USE = (await from('src/shared/types.ts')).Button.use;
const [mission = '11-last-mile', crew = '1', seed = '1'] = process.argv.slice(2);

/** Half of the picture's width and how far one notices anybody: the numbers of person.ts. */
const VIEW = 0.72, FAR = 75, WHOLE = 300;
interface Blow { tick: number; amount: number; what: string; line: string; by: string; id: number; group: string; metres: number; behind: boolean; seen: number; first: number; anim: string; speed: number; drives: number | null }
interface Man { trace: number[]; seen: Map<number, number>; since: Map<number, number>; blows: Blow[]; up: number; help: boolean; lost: number; was: number; seat: number | null; car: number; left: string; pace: number }
/** Ticks of each player in each act: at the wheel, on the bed or beside the driver, on foot, on the ground. */
const spent: Record<string, Record<string, number>> = {};
const cars: object[] = [], outside: Record<string, number> = {}, horns: [number, string][] = [];
const men = new Map<number, Man>(), downs: object[] = [], acts: [number, string][] = [], restarts: number[] = [], hurts: Record<string, Record<string, number>> = {};
let session: any, tick = 0, act = '', begun = 0, yaws: number[] = [], again = -1;
const man = (id: number): Man => { let m = men.get(id); if (!m) men.set(id, (m = { trace: [], seen: new Map(), since: new Map(), blows: [], up: 0, help: false, lost: -9999, was: 100, seat: null, car: 100, left: '', pace: 0 })); return m; };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), round = (n: number, d = 1) => +n.toFixed(d);
/** A vehicle has a number of its own here, so that it cannot be taken for a soldier. */
const CAR = 1e6;
/** Who has let go of a bolt. The mission's own volleys do not write it on the bolt, so it is noted when one appears. */
const shooters = new Map<number, { id: number; unit: string; group: string; metres: number }>();
/** With which sentence of the director somebody came. */
const came = new Map<number, string>(); let sentence = '';
const groupOf = (s: any, i: number) => { const a = s.army, name = a.groups[a.group[i]] || '(none)', with_ = came.get(a.view.id[i]); return with_ ? `${name}: ${with_}` : name; };

/** Where a blow comes from: the first line of the engine above hurt(). */
function origin(): string {
  const lines = (new Error().stack ?? '').split('\n').slice(1).map((l) => l.trim()), at = lines.findIndex((l) => /\bhurt\b/.test(l) && /combat\.ts/.test(l));
  return (lines[at + 1] ?? lines[2] ?? '').replace(/^at /, '').replace(/\(?(file:\/\/)?\S*\/(src|content)\//, '($2/').replace(/:\d+\)?$/, ')');
}
function kindOf(line: string): string {
  if (/cars\.ts/.test(line)) return 'run over';
  if (/crew\.ts/.test(line)) return 'brushed by a car nobody of the players drives';
  if (/bed\.ts/.test(line)) return 'blow from the bed of the car';
  if (/army\.ts/.test(line)) return 'melee';
  if (/heave|index\.ts/.test(line)) return 'crushed';
  return '';
}
function blow(g: any, e: any) {
  const { s } = g, a = s.army, v = a.view, p = s.players[g.playerIndex(e.player)], m = man(e.player), line = origin();
  const shot = s.missiles.find((x: any) => x.from === e.from), wave = g.events.findLast?.((x: any) => x.type === 'explosion' && x.position === e.from);
  let what = shot ? `shot: ${shot.kind}` : wave ? `blast: ${wave.kind}` : kindOf(line) || `other: ${line}`, id = -1, i = -1, by = '', group = '', speed = 0;
  let [x, , z] = e.from as number[];
  if (/car|run over/.test(what) && !/bed/.test(what)) {
    let near = 2.5, car: any;
    for (const c of s.vehicles) { const d = Math.hypot(c.position[0] - x, c.position[2] - z); if (d < near) [near, car] = [d, c]; }
    if (car) {
      const at = men.get(p.id)!.lost, own = car.id === m.seat, tag = car.tag ?? '';
      id = CAR + car.id; speed = Math.hypot(car.velocity[0], car.velocity[2]); by = car.kind + (car.kind === 'horse' ? '' : car.occupants.length ? ' (a player drives)' : car.route ? ' (drives by itself)' : ' (nobody drives)');
      group = [tag, own ? `the one he left ${round((tick - at) / 30)} s ago` : ''].filter(Boolean).join(', ');
    }
  } else {
    if (shot?.owner !== undefined) i = v.id.indexOf(shot.owner);
    if (i < 0 || i >= v.count) { i = -1; let near = shot ? 3 : 2.2; for (let n = 0; n < v.count; n++) { const d = Math.hypot(v.x[n] - x, v.z[n] - z); if (d < near) [near, i] = [d, n]; } }
    const archer = shot && shooters.get(shot.id);
    if (archer) { ({ id, group } = archer); by = archer.unit; i = v.id.indexOf(id); if (i >= v.count) i = -1; }
    else if (i >= 0) {
      id = v.id[i]; by = UNITS[v.unit[i]]; group = groupOf(s, i);
      [x, z] = shot ? [x, z] : [v.x[i], v.z[i]];
    }
  }
  const dx = x - p.position[0], dz = z - p.position[2], yaw = yaws[g.playerIndex(p.id)] ?? p.yaw, metres = Math.hypot(dx, dz);
  m.blows.push({ tick, amount: e.amount, what, line, by, id, group, metres: round(metres), behind: metres > 0.5 && Math.abs(wrap(Math.atan2(-dx, -dz) - yaw)) > VIEW, seen: id < 0 ? -1 : round((tick - (m.seen.get(id) ?? -99999)) / 30, 2), first: id < 0 || !m.since.has(id) ? -1 : round((tick - m.since.get(id)!) / 30, 1), anim: i >= 0 ? ANIMS[v.anim[i]] : '', speed: round(speed), drives: p.vehicle === null ? null : round(m.pace) });
  const sum = (hurts[act] ??= {}), key = `${what} | ${by || '?'} | ${group}`; sum[key] = (sum[key] ?? 0) + e.amount;
}
function down(g: any, e: any) {
  const { s } = g, p = s.players[g.playerIndex(e.player)], m = man(e.player), v = s.army.view, last = m.blows.filter((b) => tick - b.tick <= WHOLE), end = m.blows.at(-1);
  let near = 0, foes = 0;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && !v.pose[i] && !s.army.passive[i]) { const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]); if (d < 8) near++; if (d < 25) foes++; }
  const doing = [m.seat !== null && m.lost > tick - 2 ? 'thrown out of the car in the same moment' : '', p.vehicle !== null || (m.was !== 0 && m.seat !== null && m.lost < 0) ? 'driving' : '', p.carrying ? `carrying ${p.carrying}` : '', p.dragging !== undefined ? `dragging ${p.dragging}` : '', p.floored ? 'lying, knocked off his feet' : '', p.hooked !== undefined ? 'on the rope' : '', p.reloading ? 'reloading' : '', p.stunt ? `stunt ${p.stunt.kind}` : ''].filter(Boolean);
  if (!doing.some((d) => /driving|thrown/.test(d))) doing.unshift('on foot');
  downs.push({ player: e.player, at: tick, second: round(tick / 30, 0), act, inAct: round((tick - begun) / 30, 0), sinceRestart: again < 0 ? null : round((tick - again) / 30, 0), sinceCar: m.lost < 0 ? null : round((tick - m.lost) / 30), sinceUp: m.up ? round((tick - m.up) / 30) : null, upBy: m.up ? (m.help ? 'himself' : 'restart') : null,
    place: p.position.map((n: number) => round(n)), objective: s.objective?.target ? round(Math.hypot(p.position[0] - s.objective.target[0], p.position[2] - s.objective.target[2]), 0) : null, health: [...m.trace.slice(-10), p.health], doing, near, foes, weapon: p.weapon, moves: round(Math.hypot(p.velocity[0], p.velocity[2])), carPace: round(m.pace), carHealth: round(m.car, 0), left: m.left, director: !!s.director.enabled, outside: s.acts?.outside?.[p.id] === undefined ? null : round((s.time - s.acts.outside[p.id]) / 30, 0), blows: last, end });
}
const step = Session.prototype.step;
Session.prototype.step = function (this: any, frames: any, ...looks: any[]) {
  const g = this.game;
  if (session !== this) {
    session = this;
    // The engine empties this list and never replaces it. Not enumerable, so that no copy of it carries it along.
    Object.defineProperty(g.events, 'push', { enumerable: false, configurable: true, value(...list: any[]) {
      const n = Array.prototype.push.apply(this, list);
      for (const e of list) { if (e.type === 'playerHurt') blow(g, e); if (e.type === 'playerDowned') down(g, e); }
      return n;
    } });
  }
  yaws = looks.map((l) => l[0]); tick = this.tick;
  // What he has in view before this step, as person.ts sees it: inside of the picture, and nothing in between.
  const see = (state: any) => {
    const v = state.army.view;
    state.players.forEach((p: any, k: number) => {
      const m = man(p.id), yaw = yaws[k] ?? p.yaw, eye = [p.position[0], p.position[1] + eyeHeight(p) - 0.09, p.position[2]];
      const look = (id: number, x: number, y: number, z: number) => {
        const dx = x - eye[0], dz = z - eye[2], d = Math.hypot(dx, dz);
        if (d > FAR || (d > 0.5 && Math.abs(wrap(Math.atan2(-dx, -dz) - yaw)) > VIEW) || g.world.covered(eye[0], eye[1], eye[2], x, y, z)) return;
        if (tick - (m.seen.get(id) ?? -99999) > 45) m.since.set(id, tick);
        m.seen.set(id, tick);
      };
      for (let i = 0; i < v.count; i++) if (state.army.hp[i] > 0) look(v.id[i], v.x[i], v.y[i] + (UNITS[v.unit[i]] === 'dog' ? 0.45 : 1.15), v.z[i]);
      for (const c of state.vehicles) if (c.id !== p.vehicle) look(CAR + c.id, c.position[0], c.position[1] + 0.9, c.position[2]);
      if (tick % 30 === 0) m.trace.push(p.health);
      if (p.vehicle !== null) { m.seat = p.vehicle; m.lost = -1; const c = state.vehicles[p.vehicle]; m.car = c.health; m.pace = Math.hypot(c.velocity[0], c.velocity[2]); }
    });
  };
  if (tick % 3 === 0) see(g.s);
  const before = g.s.players.map((p: any) => p.health), seats = g.s.players.map((p: any) => p.vehicle), id = g.mission.acts?.[g.s.step]?.id ?? 'end';
  if (id !== act) { act = id; begun = tick; acts.push([round(tick / 30, 0), id]); }
  const out = step.call(this, frames, ...looks);
  if (out.events.some((e: any) => e.type === 'mission' && e.phase === 'restore')) { restarts.push(round(tick / 30, 0)); again = tick; shooters.clear(); came.clear(); sentence = ''; for (const m of men.values()) { m.blows = []; m.lost = -9999; m.seat = null; m.left = ''; m.seen.clear(); m.since.clear(); } }
  for (const e of out.events) if (e.type === 'mission' && e.phase.startsWith('encounter/')) sentence = e.phase.slice(10);
  const { army } = g.s, v = army.view;
  for (let i = 0; i < v.count; i++) if (!came.has(v.id[i])) came.set(v.id[i], army.groups[army.group[i]] === 'director' ? sentence : '');
  for (const m of g.s.missiles) if (m.enemy && !shooters.has(m.id)) {
    let i = m.owner === undefined ? -1 : v.id.indexOf(m.owner), near = 1.6;
    if (i < 0 || i >= v.count) { i = -1; for (let n = 0; n < v.count; n++) { const d = Math.hypot(v.x[n] - m.from[0], v.z[n] - m.from[2]); if (d < near) [near, i] = [d, n]; } }
    if (i >= 0) shooters.set(m.id, { id: v.id[i], unit: UNITS[v.unit[i]], group: groupOf(g.s, i) + (m.owner === undefined ? (m.damage === 14 ? ', volley from the wagon wall' : m.damage === 7 ? ', from the bed of a car' : ', the mission lets him shoot') : ''), metres: 0 });
  }
  if (act) for (const p of g.s.players) {
    const t = (spent[act] ??= { wheel: 0, bed: 0, foot: 0, down: 0 });
    t[!(p.health > 0) ? 'down' : p.vehicle === null ? 'foot' : g.s.vehicles[p.vehicle].occupants[0] === p.id ? 'wheel' : 'bed']++;
  }
  // How long he counts as somebody who has left the ground of the mission, and what is sent after him for it.
  if (tick % 30 === 0 && g.s.players.some((p: any) => g.s.acts?.outside?.[p.id] !== undefined)) outside[act] = (outside[act] ?? 0) + 1;
  for (const e of out.events) if (e.type === 'mission' && e.phase === 'special/horn') horns.push([round(tick / 30, 0), act]);
  // Whoever is no longer in a car: is it broken, or has he got out?
  g.s.players.forEach((p: any, k: number) => {
    const m = man(p.id), now = p.vehicle, was = seats[k];
    if (was !== null && now === null && again !== tick) {
      const c = g.s.vehicles[was]; m.lost = tick; m.left = !(p.health > 0) ? 'he went down in it' : !(c?.health > 0) ? 'the car was broken' : frames[k].buttons & USE ? 'he got out himself' : 'taken out of it';
      cars.push({ outside: g.s.acts?.outside?.[p.id] === undefined ? null : round((g.s.time - g.s.acts.outside[p.id]) / 30, 0), second: round(tick / 30, 0), act, how: m.left, kind: c?.kind, tag: c?.tag ?? '', health: round(c?.health ?? 0, 0), before: round(m.car, 0), pace: round(m.pace), place: p.position.map((n: number) => round(n, 0)) });
    }
  });
  g.s.players.forEach((p: any, k: number) => { const m = man(p.id); if (p.health > 0 && !(before[k] > 0)) { m.up = tick; m.help = again !== tick; } m.was = p.health; });
  return out;
};
const c = play({ mission, crew: +crew, seed: +seed, minutes: Number(process.env.MINUTES ?? 20) }, await levelFor(mission), 1200);
console.log(JSON.stringify({ mission, crew: +crew, seed: +seed, walk: process.env.LAB_GAIT === '1' ? 'old' : 'new', seconds: c.seconds, finished: c.finished, fell: c.fell, helped: c.helped, restarts: c.restarts, acts: c.acts, spent, outside, horns, cars, downs, hurts }));
