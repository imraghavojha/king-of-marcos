import type { Snapshot } from '../src/shared/types.ts';

/**
 * A room's clock never runs back. The simulation's does, each time a checkpoint is loaded. Everything in a snapshot that
 * names a tick has to be on the same clock as the snapshot itself, or whoever asks "how long ago" gets a wrong answer.
 * Anything new that names a tick belongs in here. The simulation reuses its objects, so nothing is changed in place.
 */
export function onRoomClock(snapshot: Snapshot, tick: number): Snapshot {
  const by = tick - snapshot.tick, out = { ...snapshot, tick };
  if (!by) return out;
  // 0 stands for "not yet".
  const later = (n: number) => (n ? n + by : 0), { objective, told, phones, course } = snapshot;
  if (objective?.startTick !== undefined) out.objective = { ...objective, startTick: objective.startTick + by };
  if (told) out.told = told.map(({ id, at }) => ({ id, at: at + by }));
  if (phones?.length) out.phones = phones.map((p) => ({ ...p, until: p.until + by }));
  if (course) out.course = { ...course, starts: course.starts.map(later), thens: course.thens.map(later), sweeps: course.sweeps.map((s) => ({ ...s, at: s.at + by })), ...(course.throws && { throws: course.throws.map((h) => ({ ...h, at: h.at + by, ...(h.until !== undefined && { until: h.until + by }) })) }), ...(course.streams && { streams: course.streams.map(([on, from, until, share]) => [on, from + by, until && until + by, share] as import('../src/shared/stream.ts').Running) }), ...(course.ends && { ends: course.ends.map(([piece, at]) => [piece, later(at)] as [number, number]) }) };
  // A call can be made at tick zero. Both of its times are real ticks.
  if (course?.calls && out.course) out.course.calls = course.calls.map((c) => ({ ...c, from: c.from + by, hit: c.hit + by }));
  if (snapshot.players.some((p) => p.clock !== undefined || p.hookedAt !== undefined))
    out.players = snapshot.players.map((p) => ({ ...p, ...(p.clock !== undefined && { clock: p.clock + by }), ...(p.hookedAt !== undefined && { hookedAt: p.hookedAt + by }) }));
  if (snapshot.vehicles.some((v) => v.clock !== undefined || v.runaway !== undefined))
    out.vehicles = snapshot.vehicles.map((v) => ({ ...v, ...(v.clock !== undefined && { clock: v.clock + by }), ...(v.runaway !== undefined && { runaway: later(v.runaway) }) }));
  return out;
}
