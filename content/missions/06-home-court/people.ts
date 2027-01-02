import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { areas, held, seat, sides, start, type Side } from './places.ts';
import { gatePiece, SLIDES } from './pens.ts';
import { host, mark, since } from './host.ts';
import { lines } from './lines.ts';
import { gather, rounds, toBench } from './lead.ts';

// Four pens. Whoever comes out of one does something for you at once and something else in the dark, and each pen is answered from another
// side. So the order is a decision: the coach has the dogs, the janitor has the front door, the nurse has a bag and the student the microphone.
type C = MissionContext;
export const open = (c: C, side: Side) => c.used('cell/' + side);
export const opened = (c: C) => sides.filter((s) => open(c, s)).length;
export const cue = (signal: string): Action => ({ signal });
export const crew = (c: C) => Math.min(4, Math.max(1, c.players.length));
/** Who carries out which idea of src/sim/groups in here. */
export const COMPANY = {
  drum: ['drummer', 'sergeant', 'levy', 'levy', 'levy'],
  hooks: ['hookman', 'manAtArms', 'manAtArms', 'levy'],
  smoke: ['censer', 'penitent', 'penitent', 'penitent'],
  shields: ['pavise', 'crossbowman', 'manAtArms', 'levy'],
} satisfies Record<string, UnitId[]>;
export type Plan = keyof typeof COMPANY;
/** Of these the one that has been away longest, so that nobody meets the same one twice running. */
export const another = (c: C, ...plans: Plan[]) => plans.reduce((a, b) => ((c.counters['plan/' + b] ?? -1) < (c.counters['plan/' + a] ?? -1) ? b : a));
export const came = (c: C, plan?: string) => { if (plan) c.counters['plan/' + plan] = c.tick; };
const send = (c: C, from: string, units: UnitId[], more: UnitId[], group: string, plan?: Plan) => came(c, plan) ?? c.act({ send: [...units, ...more.slice(0, (crew(c) - 1) * 2)], from, group, ...(plan && { plan }) });

/** Everybody of theirs stops, looks up, and waits for the rest of the order. */
export function halt(c: C, seconds: number) { c.counters['halt/until'] = c.tick + Math.round(seconds * 30); }
export const halted = (c: C) => (c.counters['halt/until'] ?? 0) > c.tick;
/** No step and no blow: they brace, and look round for the others, as after a bang (src/sim/nerve.ts). */
export function halts(c: C) {
  const { s } = host(c), a = s.army;
  if (!halted(c)) return;
  const until = Math.min(c.counters['halt/until'], c.tick + 22);
  for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && !a.boss[i]) { a.deaf[i] = Math.max(a.deaf[i], until); a.wind[i] = 0; }
}

/** Each pen has its own idea to beat, not just more men. The plans are those of src/sim/groups. */
const answers: Record<Side, (c: C) => void> = {
  // From the tunnel, in a cloud of their own making, and out of it at a run.
  NW: (c) => send(c, 'concourse', ['censer', 'penitent', 'penitent', 'sergeant'], ['penitent', 'manAtArms', 'penitent', 'penitent', 'manAtArms', 'penitent'], 'west', 'smoke'),
  // From the weight room, slowly, behind shields that open for one volley.
  SW: (c) => send(c, 'weights', ['pavise', 'crossbowman', 'manAtArms'], ['manAtArms', 'crossbowman', 'sergeant', 'pavise', 'spearman', 'crossbowman'], 'south', 'shields'),
  // The kennel.
  NE: (c) => (open(c, 'NW') ? c.act(cue('dogs/home')) : (c.act(cue('dogs/loose')), send(c, 'northGate', ['falconer', 'dog', 'dog'], ['dog', 'spearman', 'dog', 'manAtArms', 'dog', 'spearman'], 'dogs'))),
  // Everybody who was in the forecourt, in step. No big shields: their bearers stop at shooting range and the drum never gathers its men.
  SE: (c) => (open(c, 'NE') ? c.act(cue('front/locked')) : send(c, 'lobby', ['drummer', 'sergeant', 'manAtArms', 'levy', 'levy', 'levy'], ['levy', 'manAtArms', 'levy', 'levy', 'levy', 'levy'], 'front', 'drum')),
};
const helps: Record<Side, (c: C) => void> = {
  NW: (c) => { c.act(lines.coach); c.act(cue('help/coach')); },
  SW: (c) => { c.act(lines.nurse); c.act(cue('help/nurse')); c.act({ reward: 'heal', at: 'gateSW' }); },
  NE: (c) => { c.act(lines.janitor); c.act(cue('help/janitor')); c.act({ give: 'ammo', by: 'cell/NE', at: 'gateNE' }); },
  // Their own order, in her voice.
  SE: (c) => { c.act(lines.student); c.act(cue('help/student')); halt(c, 4); },
};
/** Something to take, up in the stand. It lies on the step, not on the slope: sunk in by a hand's breadth nobody can pick it up. And one is enough until somebody has it. */
export function bag(c: C, reward: 'heal' | 'ammo', x: number, z: number) {
  const { s, world } = host(c), at = seat(x, z);
  at[1] = world.groundHeight(at[0], at[2], at[1] + 0.6) + 0.02;
  if (!s.pickups.some((q) => q.reward === reward && Math.hypot(q.position[0] - at[0], q.position[2] - at[2]) < 1)) c.act({ reward, at });
}
/** Seconds for what somebody says as he comes out, before the next one does. */
const SPEAKS = 3;
/** Every tick of the acts in the hall. */
export function pens(c: C) {
  for (const s of sides) {
    // They find their way once there is one: asked while the gate still moved, two ran against the back of their pen.
    if (since(c, 'pen/' + s) > SLIDES && mark(c, 'pen/out/' + s)) for (const id of held[s]) gather(c, id);
    if (!open(c, s) || !mark(c, 'pen/' + s)) continue;
    c.act({ piece: gatePiece(s), do: 'start' });
    // Whoever begins at a later act finds them on their way already. Sent after the gate, they would drop what that act has just told them.
    if (c.id !== 'pens' && c.id !== 'out' && mark(c, 'pen/out/' + s)) for (const id of held[s]) toBench(c, id);
    // The last one calls nobody: the eight go out now, and whoever came would run into them in the passage.
    if (c.id === 'pens' && !sides.every((q) => open(c, q))) answers[s](c);
  }
  // One after the other: with four at the four gates in the same moment, eight people spoke at once and half of it was lost, the front door with it.
  const next = sides.find((s) => c.counters['pen/' + s] !== undefined && c.counters['pen/helps/' + s] === undefined);
  if (next && (since(c, 'pen/helps') < 0 || since(c, 'pen/helps') > SPEAKS)) { mark(c, 'pen/helps/' + next); c.counters['pen/helps'] = c.tick; helps[next](c); }
  halts(c);
  rounds(c);
  // As long as somebody of theirs has a bag, there is always something by the bench.
  if (open(c, 'SW') && c.id !== 'star' && c.id !== 'pens' && c.id !== 'out' && c.tick % 30 === 0 && (since(c, 'nurse/last') < 0 || since(c, 'nurse/last') > 40)) { c.counters['nurse/last'] = c.tick; bag(c, 'heal', -24.6, 8.6); }
  if (open(c, 'NE') && c.id === 'dark' && c.tick % 30 === 0 && (since(c, 'ammo/last') < 0 || since(c, 'ammo/last') > 35)) { c.counters['ammo/last'] = c.tick; bag(c, 'ammo', -24.6, 3); }
}
/** Skipped over: they are out, and nobody has to see or hear how. What each of them said at his gate was said then: begun at a later act by its name alone, all four talked at once. */
export function freeAll(c: C) {
  const { used } = host(c).s;
  for (const s of sides) if (!open(c, s)) {
    used.push('cell/' + s);
    c.act({ setProp: 'cell/' + s, active: false });
    c.act({ piece: gatePiece(s), do: 'done' });
    mark(c, 'pen/' + s);
    mark(c, 'pen/helps/' + s);
    if (c.id !== 'pens' && c.id !== 'out' && mark(c, 'pen/out/' + s)) for (const id of held[s]) toBench(c, id);
  }
}
/** All of them to the star, one after another. */
export function leave(c: C) {
  sides.flatMap((s) => held[s]).forEach((id, i) => { if (since(c, 'zero') > 2 + i * 0.8 && mark(c, 'leave/' + id)) c.act({ person: id, to: [areas.star.center[0] - 1.6 + (i % 4) * 1.1, areas.star.center[1], areas.star.center[2] - 2 + Math.floor(i / 4) * 3.4] as Vec3, pace: 'walk' }); });
}
/** Sixty metres and more from the hall there is nothing. Whoever has been on one spot out there for forty seconds has fallen into something, or has gone to make tea. */
export function strays(c: C) {
  const { s, events, world } = host(c), k = c.counters;
  if (c.big !== '' || c.tick % 15) return;
  s.players.forEach((p, i) => {
    const [x, , z] = p.position, key = `stray${i}/`;
    // Whoever waits where the mission has sent him is not lost: he was the first at the wave, and was carried off to the front door.
    const to = s.objective?.target, sent = !!to && Math.hypot(x - to[0], z - to[2]) < 12;
    if (p.health <= 0 || p.vehicle !== null || sent || Math.hypot(x - areas.court.center[0], z - areas.court.center[2]) < 60) { delete k[key + 't']; return; }
    if (k[key + 't'] === undefined || Math.hypot(x - k[key + 'x'], z - k[key + 'z']) > 9) { k[key + 't'] = c.tick; k[key + 'x'] = x; k[key + 'z'] = z; return; }
    if (c.tick - k[key + 't'] < 40 * 30) return;
    delete k[key + 't'];
    const at: Vec3 = [start[0] + i * 1.2, start[1], start[2] - 3];
    p.position = [at[0], world.groundHeight(at[0], at[2], start[1] + 1), at[2]];
    p.velocity = [0, 0, 0];
    delete p.stunt;
    p.yaw = s.kit[i].frame.yaw = Math.PI / 2;
    events.push({ type: 'brought', player: p.id, yaw: p.yaw });
  });
}
