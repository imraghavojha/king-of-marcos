// What does the score of a mission draw, where, and on what does that depend?
//
// A score is a function of the snapshot. So nobody has to play to find out: every act is begun, and the score is asked again with one thing
// changed each time, a signal that has been given, a prop that is on or off or somewhere else, a car that has driven away, a later minute.
// What stays where it is under all of that is furniture. What goes with a signal says so. What follows a prop, a car or a person is no furniture
// where it is now, and is only there as long as that prop lies there.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { common } from '../../src/client/stage/common.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { uses } from '../../src/client/core/uses.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../lab/level.ts';
import { PIECE } from '../../src/shared/stage-set.ts';
import { Stage } from '../lab/witness.ts';

/** Seconds after which a scene that a signal has begun is over, and moments of it that are looked at. */
export const OVER = 600;
const MOMENTS = [0.1, 1, 2, 4, 7, 12, 20, 40];
/** Later in the same act, in seconds: whatever is somewhere else by then is on its way or in somebody's hand.
 * Seven minutes, because a neighbour in mission 1 fetches his goods one by one. */
const LATER = [3.7, 17.3, 61.1, 183.1, 421.3];
/** Ticks from the beginning of an act in which a signal belongs to it. */
const RECENT = 45;
const NEAR = 0.05,
  TURN = 0.05;

export const missionId = (n) => CAMPAIGN.find((m) => m.startsWith(n));

/** `change`: another score in its place, for the test that breaks one. */
export async function open(mission, change = (f) => f) {
  const load = await levelFor(mission),
    score = change(await loadScore(mission));
  if (!score) throw Error('No score for ' + mission);
  // The stage as it is without what was worked out last time. Some missions are made anew for every game, so it is taken out here and not there.
  const fresh = () => {
      const level = load();
      return new Game(
        { mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] },
        { ...level, mission: { ...level.mission, set: undefined } },
      );
    },
    g = fresh();
  return { g, score, fresh };
}

/** Somebody in every room of the act at once, and of the one before it, where they come from: a score draws a camp only while a player is near it, and with friends the last one is still there as the
 * next act begins. Seen only from where a start by name puts him, the chairs of the ballroom of 13 had no body in `tower` any more, though they are drawn. */
function crowd(g, index, player) {
  const cells = new Map();
  for (const id of [...(g.land?.of[index] ?? []), ...(g.land?.of[index - 1] ?? [])]) {
    const position = g.land.point(id),
      cell = position.map((v, k) => Math.floor(v / (k === 1 ? 3 : 12))).join('/');
    if (!cells.has(cell)) cells.set(cell, { ...player, id: 1000 + cells.size, position });
  }
  return [player, ...cells.values()];
}

/** The signals a score asks about. */
class Asked extends Map {
  asked = new Set();
  has(k) {
    this.asked.add(k);
    return super.has(k);
  }
  get(k) {
    this.asked.add(k);
    return super.get(k);
  }
}
const same = (a, b) =>
  a.position.every((v, k) => Math.abs(v - b.position[k]) < NEAR) &&
  Math.abs(Math.sin((a.yaw - b.yaw) / 2)) * 2 < TURN &&
  Math.abs((a.pitch ?? 0) - (b.pitch ?? 0)) < TURN &&
  Math.abs((a.roll ?? 0) - (b.roll ?? 0)) < TURN &&
  Math.abs((a.size ?? 1) - (b.size ?? 1)) < 0.03;

/**
 * Every act of a mission: `rows` of { note, act, until, from, props }. `solid` says of a model whether anybody has to care, so that
 * hundreds of flames and hands are not followed.
 */
export function survey({ g: first, score, fresh: another }, solid, each, only = () => true) {
  const rows = [],
    models = new Set();
  for (const [index, act] of first.mission.acts.entries()) {
    if (!only(index)) continue;
    // A new game for every act: one that was restored still knew signals of the act before it, and the answer hung on the order.
    const g = another();
    startAt(g, act.id);
    const stage = new Stage(() => {}),
      events = [...g.events];
    let frame, snapshot;
    for (let t = 1; t <= 12; t++) {
      const step = g.tick();
      events.push(...step.events);
      if (t !== 1 && t !== 12) continue;
      snapshot = step.snapshot;
      frame = stage.read(g, snapshot, events.splice(0));
    }
    const s = structuredClone({ ...snapshot, soldiers: undefined });
    s.soldiers = snapshot.soldiers;
    s.players = crowd(g, index, s.players[0]);
    const cues = new Asked(frame.cues),
      asked = cues.asked;
    // A score also looks whether a piece of the course has begun to move: the deck that comes down on a camp. That beginning is asked about like
    // a signal, by a name shared/stage-set.ts knows too.
    const { course } = s,
      pieces = g.world.course?.def.pieces ?? [];
    let listens = false;
    const begins = (told) => {
      if (!course) return {};
      const starts = [...course.starts];
      for (const [id, age] of told)
        if (id.startsWith(PIECE)) starts[pieces.findIndex((p) => PIECE + p.id === id)] = age === null ? 0 : s.tick - Math.round(age * 30);
      return {
        course: {
          ...course,
          starts: new Proxy(starts, {
            get(all, k) {
              if (listens && typeof k === 'string' && pieces[k]) asked.add(PIECE + pieces[k].id);
              return Reflect.get(all, k);
            },
          }),
        },
      };
    };
    /** `told`: signals and how many seconds ago each came, or null for one that never came. */
    const ask = (change = {}, told = [], later = 0) => {
      // A piece that began long ago: rather a moment ago and much later now, because a tick below nought would be no beginning.
      const lag = Math.max(0, ...told.filter(([id]) => id.startsWith(PIECE)).map(([, age]) => age));
      if (lag) {
        later += lag;
        told = told.map(([id, age]) => [id, age === null ? null : age - lag]);
      }
      const c = new Asked(cues);
      c.asked = asked;
      for (const [id, age] of told)
        if (age === null) c.delete(id);
        else if (!id.startsWith(PIECE)) c.set(id, s.tick - Math.round(age * 30));
      const f = new Frame(
        g.mission,
        { ...s, tick: s.tick + Math.round(later * 30), ...begins(told), ...change },
        c,
        act.id,
        frame.elapsed + later,
      );
      f.eye = [...s.players[0].position];
      // What a hand moves takes its time over it. Here it is asked where it is before and after, as by somebody who comes later.
      uses.reset();
      try {
        common(f, null, 1, g.world.course ?? null);
        listens = true;
        score(f);
      } catch (error) {
        // A signal in an act it never comes in. What it had drawn by then is no answer.
        return null;
      } finally {
        listens = false;
      }
      const out = new Map();
      for (const n of f.notes) {
        models.add(n.model);
        if (n.model !== 'actor' && n.carrier === undefined && n.size !== 0 && solid(n)) out.set(n.key + '|' + n.model, n);
      }
      return out;
    };
    const base = ask();
    if (!base) throw Error(act.id + ' cannot be drawn');
    each?.(act, index, base, g);
    // What stays where it is under all of that is furniture. What goes with a car, a person or by itself says so, and what lies on a prop is tied to it.
    const props = s.props ?? [];
    const apart = (list) =>
      list.map((o) => ({
        ...o,
        position: [o.position[0] + 1.7, o.position[1], o.position[2] + 1.1],
        ...(o.yaw === undefined ? {} : { yaw: o.yaw + 0.7 }),
      }));
    const differs = (then, k, note) => !then.has(k) || !same(then.get(k), note);
    const judge = (list, change, told) => {
      if (!list.length) return;
      for (const later of LATER) {
        const then = ask(change, told, later);
        if (then) for (const row of list) if (differs(then, row.k, row.note)) row.moves = true;
      }
      for (const [name, those] of [
        ['vehicles', s.vehicles],
        ['people', s.people],
      ]) {
        const then = those?.length && ask({ ...change, [name]: apart(those) }, told);
        if (then) for (const row of list) if (differs(then, row.k, row.note)) row.cars = true;
      }
      const all = change.props ?? props,
        away = all.length && ask({ ...change, props: apart(all) }, told),
        tied = away ? list.filter((row) => differs(away, row.k, row.note)) : [];
      // One after the other only where there is something to find.
      if (tied.length)
        for (const [i, p] of all.entries()) {
          const then = ask(
            {
              ...change,
              props: all.map((o, j) => (j === i ? apart([o])[0] : o)),
            },
            told,
          );
          if (then) for (const row of tied) if (differs(then, row.k, row.note)) row.props.push({ at: p.id, position: [...p.position] });
        }
    };
    const fresh = (k, note, more = {}) => ({
      k,
      note,
      index,
      act: act.id,
      until: [],
      ends: [],
      with: [],
      from: undefined,
      props: [],
      cars: false,
      moves: false,
      ...more,
    });
    const known = new Map([...base].map(([k, note]) => [k, fresh(k, note)])),
      late = [];
    judge([...known.values()], {}, []);
    /** What is somewhere else than at the start of the act, under one more condition. */
    const turned = (then, gone, here) => {
      const found = [];
      for (const [k, row] of known) if (differs(then, k, row.note)) gone(row);
      for (const [k, note] of then) if (!known.has(k) || !same(known.get(k).note, note)) found.push(fresh(k, note, here(k)));
      late.push(...found);
      return found;
    };
    const flips = props.length && ask({ props: props.map((p) => ({ ...p, active: !p.active })) });
    if (flips && ([...known].some(([k, r]) => differs(flips, k, r.note)) || [...flips].some(([k, n]) => differs(base, k, n))))
      for (const [i, p] of props.entries()) {
        const change = {
            props: props.map((o, j) => (j === i ? { ...o, active: !o.active } : o)),
          },
          then = ask(change);
        if (then)
          judge(
            turned(
              then,
              (row) => row.props.push({ id: p.id, active: p.active }),
              () => ({ props: [{ id: p.id, active: !p.active }] }),
            ),
            change,
            [],
          );
      }
    // Signals, one at a time.
    const affects = new Map(),
      byCue = new Map();
    const since = (list, told) => {
      // How long after the last of these signals it has come to rest: first roughly, from the end, and then to the second.
      if (!list.length) return;
      const when = (after) => ask({}, [...told.slice(0, -1), [told.at(-1)[0], after]]),
        settle = (some, low, high) => {
          for (const row of some) row.from.after = high;
          if (!some.length || high - low <= 1) return;
          const middle = (low + high) / 2,
            at = when(middle),
            late = some.filter((row) => !at || differs(at, row.k, row.note));
          settle(late, middle, high);
          settle(
            some.filter((row) => !late.includes(row)),
            low,
            middle,
          );
        };
      let open = [...list];
      for (let m = MOMENTS.length - 1; m >= 0 && open.length; m--) {
        const at = when(MOMENTS[m]),
          late = open.filter((row) => !at || differs(at, row.k, row.note));
        // Whatever still moves after the last of them comes to rest much later, or never.
        if (m === MOMENTS.length - 1) for (const row of late) row.from.after = OVER;
        else settle(late, MOMENTS[m], MOMENTS[m + 1]);
        open = open.filter((row) => !late.includes(row));
      }
    };
    // What came with the act itself and is still on its way: the board falls as the lights go out, and its wreck lies there for the rest of it.
    const started = (cue) => (cue.startsWith(PIECE) ? course.starts[pieces.findIndex((p) => PIECE + p.id === cue)] : frame.cues.get(cue));
    if ([...known.values()].some((row) => row.moves))
      for (const cue of [...asked]) {
        const at = started(cue);
        if (!(at > 0) || s.tick - at > RECENT) continue;
        const then = ask({}, [], OVER),
          never = then && ask({}, [[cue, null]], OVER);
        if (!never) continue;
        const found = [...then]
          .filter(([k, note]) => differs(never, k, note) && differs(base, k, note))
          .map(([k, note]) => fresh(k, note, { from: { cue, after: 0 } }));
        judge(found, {}, [[cue, OVER]]);
        since(found, [[cue, OVER]]);
        late.push(...found);
      }
    for (const cue of [...asked]) {
      if (frame.cues.has(cue)) continue;
      if (cue.startsWith(PIECE)) {
        // What stood in its way or lay on it has gone from here. Where it has got to is the business of the piece, which has a body of its own.
        // What it tears off and leaves behind lies there from then on.
        const at = pieces.findIndex((p) => PIECE + p.id === cue),
          told = [[cue, OVER]],
          still = !(course.starts[at] > 0) && ask({}, [], OVER),
          then = still && ask({}, told);
        if (!then) continue;
        for (const [k, row] of known) if (!differs(still, k, row.note) && differs(then, k, row.note)) row.until.push(cue);
        const found = [...then]
          .filter(([k, note]) => differs(still, k, note) && differs(base, k, note))
          .map(([k, note]) => fresh(k, note, { from: { cue, after: 0 } }));
        judge(found, {}, told);
        since(found, told);
        late.push(...found);
        continue;
      }
      const told = [[cue, OVER]],
        then = ask({}, told);
      if (!then) continue;
      const touched = (k) => (affects.has(k) ? affects.get(k).push(cue) : affects.set(k, [cue]));
      const found = turned(
        then,
        (row) => (row.until.push(cue), touched(row.k)),
        (k) => (known.has(k) || touched(k), { from: { cue, after: 0 } }),
      );
      judge(found, {}, told);
      since(found, told);
      byCue.set(cue, new Map(found.map((row) => [row.k, row])));
    }
    // And two of them, in either order, where both have to do with the same thing: the cart is lifted, and then it falls over.
    const pairs = new Map();
    for (const [k, cues] of affects)
      if (cues.length < 9)
        for (const x of cues)
          for (const y of cues)
            if (x !== y) {
              const id = x + '|' + y;
              if (!pairs.has(id)) pairs.set(id, { x, y, keys: [] });
              pairs.get(id).keys.push(k);
            }
    const kills = new Map();
    for (const { x, y, keys } of pairs.values()) {
      const told = [
          [x, OVER * 2],
          [y, OVER],
        ],
        then = ask({}, told);
      if (!then) continue;
      const found = [];
      for (const k of keys) {
        const X = byCue.get(x)?.get(k),
          Y = byCue.get(y)?.get(k),
          note = then.get(k);
        // x, then y. What stood after x alone is gone, or what stands after y alone is not there because x had been.
        for (const [row, other, order] of [
          [X, y, 'after'],
          [Y, x, 'before'],
        ])
          if (row && (!note || !same(note, row.note))) {
            const id = other + '|' + order;
            if (!kills.has(row)) kills.set(row, new Set());
            kills.get(row).add(id);
          }
        if (
          note &&
          !(X && same(X.note, note)) &&
          !(Y && same(Y.note, note)) &&
          !(known.has(k) && same(known.get(k).note, note) && !known.get(k).until.some((c) => c === x || c === y))
        )
          found.push(fresh(k, note, { from: { cue: y, after: 0 }, with: [x] }));
      }
      judge(found, {}, told);
      since(found, told);
      late.push(...found);
    }
    for (const [row, set] of kills)
      for (const id of set) {
        const [other, order] = id.split('|');
        if (order === 'before') row.until.push(other);
        else if (!set.has(other + '|before')) row.ends.push(other);
      }
    for (const row of known.values()) rows.push(row);
    rows.push(...late);
  }
  return { rows, models };
}
