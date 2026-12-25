import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { areas, benches, building, gates, held, seat, sides, start, type Side } from './places.ts';
import { host, mark, since } from './host.ts';
import { lines } from './lines.ts';
import { gather } from './lead.ts';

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
  NE: (c) => { c.act(lines.janitor); c.act(cue('help/janitor')); c.act({ reward: 'ammo', at: 'gateNE' }); },
  // Their own order, in her voice.
  SE: (c) => { c.act(lines.student); c.act(cue('help/student')); halt(c, 4); },
};
/** Somebody of theirs is on his feet and close to one of us. Nobody lays out bandages then: health comes back between two fights, not in the middle of one. */
const CLOSE = 18;
export const pressing = (c: C) => {
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i] && !a.panic[i] && c.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < CLOSE)) return true;
  return false;
};
/** Something to take, up in the stand. It lies on the step, not on the slope: sunk in by a hand's breadth nobody can pick it up. And one is enough until somebody has it. */
export function bag(c: C, reward: 'heal' | 'ammo', x: number, z: number) {
  const { s, world } = host(c), at = seat(x, z);
  at[1] = world.groundHeight(at[0], at[2], at[1] + 0.6) + 0.02;
  // Of bandages one for the whole end of the stand. Three lay there on the same few steps, and each of them gives back everything.
  const apart = reward === 'heal' ? 8 : 1;
  if (!s.pickups.some((q) => q.reward === reward && Math.hypot(q.position[0] - at[0], q.position[2] - at[2]) < apart)) c.act({ reward, at });
}
/** Every tick of the acts in the hall. */
export function pens(c: C) {
  for (const s of sides) {
    if (!open(c, s) || !mark(c, 'pen/' + s)) continue;
    c.act({ collapse: building, panels: [gates[s]] });
    for (const id of held[s]) if (c.id === 'pens') gather(c, id); else c.act({ person: id, to: benches[id], pace: 'run' });
    helps[s](c);
    if (c.id === 'pens') answers[s](c);
  }
  halts(c);
  // As long as somebody of theirs has a bag, there is always something by the bench.
  if (open(c, 'SW') && c.id !== 'star' && c.id !== 'pens' && c.id !== 'out' && c.tick % 30 === 0 && (since(c, 'nurse/last') < 0 || since(c, 'nurse/last') > 40) && !pressing(c)) { c.counters['nurse/last'] = c.tick; bag(c, 'heal', -24.6, 8.6); }
  if (open(c, 'NE') && c.id === 'dark' && c.tick % 30 === 0 && (since(c, 'ammo/last') < 0 || since(c, 'ammo/last') > 35)) { c.counters['ammo/last'] = c.tick; bag(c, 'ammo', -24.6, 3); }
}
/** Skipped over: they are out, and nobody has to see how. */
export const freeAll = (c: C) => { const { used } = host(c).s; for (const s of sides) if (!open(c, s)) { used.push('cell/' + s); c.act({ setProp: 'cell/' + s, active: false }); } };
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
    if (p.health <= 0 || p.vehicle !== null || Math.hypot(x - areas.court.center[0], z - areas.court.center[2]) < 60) { delete k[key + 't']; return; }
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
