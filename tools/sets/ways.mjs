// One mission per run. Reuse stage scans when collecting both lists.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { Stage } from '../lab/witness.ts';
import { Game } from '../../src/sim/index.ts';
import { forgetEngine } from '../../src/sim/authority.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../lab/level.ts';
import { inside } from '../../src/sim/region.ts';
import { spot } from '../../src/sim/big.ts';
import { feet, walking, radius, height } from './walk.mjs';

const same = (a, b) => a.every((x, j) => x === b[j]);
const dir = 'reports/ways';

// The stage culls entire rooms and camps by player distance. Sample every
// occupied 12 m cell on every walkable storey, without moving a player in the sim.
// Retain the real snapshot's notes and only add previously unseen placements.
function visit(g, index, score, f) {
  const cells = new Set(),
    seen = new Set(f.notes.map((n) => n.key + '|' + n.model));
  const player = f.s.players[0],
    cues = new Map(f.cues);
  for (const id of g.land.of[index]) {
    const position = g.land.point(id),
      [x, y, z] = position;
    const cell = Math.floor(x / 12) + '/' + Math.floor(y / 3) + '/' + Math.floor(z / 12);
    if (cells.has(cell)) continue;
    cells.add(cell);
    const frame = new Frame(f.m, { ...f.s, players: [{ ...player, position }] }, cues, f.id, f.elapsed);
    frame.eye = [x, y + 1.6, z];
    score(frame);
    for (const note of frame.notes) {
      const key = note.key + '|' + note.model;
      if (seen.has(key)) continue;
      seen.add(key);
      f.notes.push(note);
    }
  }
  return cells.size;
}

export function* samplesFor(g, score, index, ground = true) {
  const act = g.mission.acts[index],
    events = [...g.events],
    paths = new Map();
  // Observe the actual authored endpoints as well as the interpolated pose.
  function record(f) {
    const route = f.route;
    f.route = function (key, role, a, b, ...rest) {
      const from = f.at(a),
        to = f.at(b);
      if (from.every(Number.isFinite) && to.every(Number.isFinite)) paths.set(key + '/' + from + '/' + to, { key, from, to });
      return route.call(f, key, role, a, b, ...rest);
    };
    try {
      score(f);
    } finally {
      f.route = route;
    }
  }
  const stage = new Stage(record);
  for (let t = 1; t <= 12; t++) {
    const step = g.tick();
    events.push(...step.events);
    if (t !== 1 && t !== 12) continue;
    const real = stage.read(g, step.snapshot, events.splice(0));
    const f = real.id === act.id ? real : new Frame(g.mission, step.snapshot, real.cues, act.id, t / 30);
    if (f !== real) record(f);
    const cells = t === 12 && ground ? visit(g, index, record, f) : 0;
    f.paths = paths;
    yield { t, real, f, cells };
  }
}

export function destinations(g) {
  const m = g.mission,
    w = g.world,
    rows = [],
    names = Object.entries(m.areas);
  const areaName = (p) => names.find(([, a]) => same(a.center, p))?.[0] ?? p.map((v) => v.toFixed(2)).join(',');
  function observe(act, entry, frames) {
    const walk = walking(w, g.land),
      places = new Map(),
      routes = new Map();
    const get = (p) => {
      const k = p.join();
      if (!places.has(k)) places.set(k, feet(w, p));
      return places.get(k);
    };
    function add(kind, name, p, from = entry, note) {
      if (p == null) return;
      p = spot(g, p);
      if (!p.every(Number.isFinite)) throw Error(name + ' has no finite place');
      const a = get(from),
        b = get(p),
        k = a.at.join() + '>' + b.at.join();
      if (!routes.has(k)) routes.set(k, b.issue ? 'destination occupied or unsupported' : a.issue ? 'origin ' + a.issue : walk(a.at, b.at));
      const route = routes.get(k);
      rows.push({ act: act.id, kind, name, requested: p, from, ...b, route, note });
      return p;
    }
    const index = m.acts.indexOf(act);
    if (index === 0) {
      add('start', 'mission', m.start, m.start);
      m.starts?.forEach((p, i) => add('start', 'player ' + i, p, p));
    }
    if (act.resumeAt) add('start', 'resume', act.resumeAt, act.resumeAt);
    add('start', 'entry', entry, entry);
    for (const [key, a] of names) {
      const region = act.region.includes(key);
      if (
        region ||
        act.region.some((n) => inside(m.areas[n], ...a.center)) ||
        (!index && !m.acts.some((o) => o.region.some((n) => inside(m.areas[n], ...a.center))))
      )
        add(region ? 'region' : 'area', key, a.center);
    }
    // Re-evaluate the actual beacon at the preceding mark. This is how
    // turn201 -> inside201 is exposed even though only turn201 is in the HUD at entry.
    const player = g.s.players[0],
      saved = player.position,
      seen = new Set();
    let origin = entry;
    try {
      for (;;) {
        player.position = [...origin];
        const result = typeof act.beacon === 'function' ? act.beacon(g.runtime) : act.beacon;
        if (!result) break;
        const at = spot(g, result);
        if (seen.has(at.join())) break;
        seen.add(at.join());
        origin = add('objective', areaName(at), at, origin);
        if (seen.size >= 32) break;
      }
    } finally {
      player.position = saved;
    }
    for (const f of frames) {
      const target = f.s.objective?.target;
      if (target && !seen.has(target.join())) {
        add('objective', areaName(target), target);
        seen.add(target.join());
      }
    }
    const persons = new Map();
    const check = (o, key) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) {
        if (typeof o[0] !== 'number') o.forEach((a, i) => check(a, key + '[' + i + ']'));
        return;
      }
      if (o.target && (Array.isArray(o.target) || (typeof o.target === 'string' && m.areas[o.target])))
        add('objective', key + '.target', o.target);
      if (o.person) {
        const name = o.person;
        if (o.at) persons.set(name, add('person', name + ' at', o.at));
        if (o.to) persons.set(name, add('person', name + ' to', o.to, persons.get(name)));
        if (o.hideAt) add('person', name + ' hide', o.hideAt, persons.get(name));
      }
      if (o.unit || o.boss || o.units || ['patrol', 'camp', 'guard', 'looters', 'stragglers', 'prisoners', 'horses'].includes(o.kind))
        add('group', o.id ?? o.group ?? key, o.at, entry, o.perch ? 'perch' : o.pose);
      if (Array.isArray(o.route)) {
        let last = o.at ? spot(g, o.at) : entry;
        for (const [i, p] of o.route.entries()) last = add('patrol', (o.id ?? o.patrol ?? key) + ' ' + i, p, last);
      }
      for (const [k, v] of Object.entries(o)) check(v, key + '.' + k);
    };
    check(act, act.id);
    if (act.big) {
      let previous = [add('film', 'place', act.big.place)];
      for (const [i, p] of (act.big.late ?? []).entries()) add('film', 'late ' + i, p, previous[0]);
      for (const [i, s] of act.big.steps.entries()) {
        if (s.place) add('film', i + ' place', s.place, previous[0]);
        for (const [j, p] of (s.late ?? []).entries()) add('film', i + ' late ' + j, p, previous[j] ?? previous[0]);
        if (s.stand) previous = s.stand.map((p, j) => add('film', i + ' stand ' + j, p, previous[j] ?? previous[0]));
      }
    }
    for (const p of g.s.people) {
      add('person', p.id, p.position, entry, p.mode);
      if (p.hideAt) add('person', p.id + ' hide', p.hideAt, p.position);
      if (Array.isArray(p.to)) add('person', p.id + ' to', p.to, p.position);
    }
    for (const { key, from, to } of frames[0].paths.values()) {
      add('stage', key + ' from', from);
      add('stage', key + ' to', to, from);
    }
    const actors = new Map();
    for (const f of frames)
      for (const n of f.notes) {
        if (n.model !== 'actor') continue;
        const before = actors.get(n.key),
          p = n.position.slice();
        if (n.ground) {
          const h = w.groundHeight(p[0], p[2], p[1] + 0.65);
          if (Math.abs(h - p[1]) < 2.5) p[1] = h + 0.015;
        }
        if (before && same(p, before)) continue;
        actors.set(n.key, add('stage', n.key, p, before, n.pose));
      }
  }
  function save() {
    const id = m.id.slice(0, 2);
    mkdirSync(dir, { recursive: true });
    writeFileSync(dir + '/' + id + '.json', JSON.stringify({ mission: m.id, radius, height, rows }, null, 1));
    const bad = rows.filter((o) => o.issue || o.route !== 'walk');
    console.log(
      m.id,
      rows.length,
      'destinations',
      bad.length,
      'to inspect',
      bad.filter((o) => o.kind === 'objective').map((r) => r.name + ' ' + (r.issue ?? r.route)),
    );
    if (process.argv.includes('--strict') && bad.length) process.exitCode = 1;
  }
  return { observe, save };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mission = CAMPAIGN.find((m) => m.slice(0, 2) === process.argv[2]);
  if (!mission) throw Error('Specify one mission number, e.g. 16');
  const load = await levelFor(mission),
    score = await loadScore(mission);
  const g = new Game({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, load()),
    start = g.copy(),
    out = destinations(g);
  for (const [i, act] of g.mission.acts.entries()) {
    if (i) g.restore(start);
    startAt(g, act.id);
    const entry = [...g.s.players[0].position],
      frames = [...samplesFor(g, score, i)].map((o) => o.f);
    out.observe(act, entry, frames);
  }
  out.save();
  forgetEngine(g);
}
