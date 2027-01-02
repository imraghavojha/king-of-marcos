import type { Big, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { across, stagePoint, STAGE } from './machines.ts';
import { bossIndex, pose } from '../../../src/sim/roles.ts';
import { strike } from '../../../src/shared/movement.ts';
import { company } from './fight.ts';
import { bars, building } from './places.ts';
import { BLADE, GATE } from './sets.ts';
import { onBoards, stop } from './show.ts';
import { haunted } from './wardrobe.ts';
import { lines } from './lines.ts';

// The two moments everybody in the house will talk about. In the first the party dies, for sixty people who have paid with
// their turnips to see it, and gets up again. In the second the theatre does.
type C = MissionContext;
const SPOTS = (at: [number, number][]): Vec3[] => at.map(([u, v]) => stagePoint(u, v));
const cue = (signal: string) => ({ signal });
const light = (c: C, at: Vec3 | null) => {
  const p = c.prop('mark');
  if (at && p && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) > 0.02) { c.act({ moveProp: 'mark', at }); c.act(cue('mark/waits')); }
  if (p && p.active !== !!at) c.act({ setProp: 'mark', active: !!at });
};
const upon = (c: C) => host(c).s.players.filter((p) => p.health > 0 && Math.abs(p.position[1] - STAGE) < 1.3);
const inLight = (c: C, r = 1.5) => { const l = c.prop('mark'); return !!l?.active && upon(c).some((p) => Math.hypot(p.position[0] - l.position[0], p.position[2] - l.position[2]) < r); };

// ---- One: how they died ----
const front = SPOTS([[-1.6, 3], [1.6, 3], [-3.2, 3.2], [3.2, 3.2]]), back = (half: Vec3 = [1.7, 1.9, 0.3], high = 2.3) => ({ at: stagePoint(0, -3.1, high), half, pull: 0.9, wider: 9, back: 0.8 });
/** Where the light is in each part of it. The blade comes through every one of them. */
const LIGHTS: Record<string, [number, number]> = { king: [2.4, 2.2], first: [-1.7, BLADE.lane], second: [1.7, BLADE.lane], fall: [0, BLADE.lane], cut: [0, BLADE.lane], rise: [0.9, 2.8], theirs: [-0.9, 2.8] };
/** Nobody is hurried past it: the next part begins when somebody looks. */
const acted = { behind: 'below', truce: true, drawn: 'rise', men: 'look', stand: front, faces: true, atMost: 16 } as const, swings = (n: number, next: string[] = []) => [...next.map(cue), { piece: 'blade/' + n, do: 'then' as const, in: n ? 0.2 : 0 }], swaps = (n: number) => [{ piece: 'blade/' + (n - 1), do: 'remove' as const }, { piece: 'blade/' + n, do: 'start' as const }];
export const death: Big = {
  place: 'moment', fromHereAfter: 45,
  late: front,
  steps: [
    { id: 'king', behind: 'below', matters: back(), truce: true, drawn: 'rise', men: 'look', stand: front, actions: [cue('death/king'), { piece: 'king', do: 'start' }, { piece: 'blade/0', do: 'start' }, lines.ends] },
    { id: 'first', ...acted, after: 6, matters: back(), actions: [lines.duck, ...swings(0, ['death/swing'])] },
    { id: 'second', ...acted, after: 6, matters: back(), actions: [...swaps(1), ...swings(1, ['death/swing'])] },
    { id: 'fall', ...acted, after: 8.5, matters: back(), actions: [lines.fall, ...swaps(2)] },
    { id: 'cut', ...acted, after: 3.5, when: (c) => since(c, 'big/light') > 0.7, matters: back(), actions: swings(2, ['death/cut']) },
    // And then lie still. He walks round you, and reads the last page. Whoever cannot stand it any longer gets up.
    { id: 'rise', after: 9, when: (c) => c.counters['big/stirred'] !== undefined, faces: true, atMost: 15, matters: back([2.6, 2.1, 0.4], 2.1), stand: front, truce: true, men: 'look', actions: [cue('death/rise'), { piece: 'king', do: 'then' }, lines.getUp] },
    // Sixty people on their feet, and nobody has hit anybody yet.
    { id: 'theirs', after: 6.5, faces: true, atMost: 18, matters: { ...back([4, 2.1, 0.4], 2.1), pull: 0.9 }, stand: front, truce: true, men: 'look', lasts: 6 },
  ],
};
/** What goes with it, every tick of that act. */
export function dying(c: C) {
  if (c.id !== 'death') return;
  const m = c.counters, g = host(c), step = c.big, spot = LIGHTS[step];
  light(c, step === '' || step === 'over' || !spot ? null : stagePoint(...spot, 0.05));
  if (spot && inLight(c)) { if (since(c, 'big/in') < 0) { m['big/in'] = c.tick; m['big/light'] = c.tick; c.act(cue('mark/full')); } } else { delete m['big/in']; delete m['big/light']; }
  // The blade. Whoever is on their feet in its way has died too early, and the house has never seen anything so funny.
  const swung = (step === 'first' || step === 'second' || step === 'cut') && mark(c, 'blade/' + step) ? 0 : since(c, 'blade/' + step), now = Math.abs(swung - BLADE.waits - 0.2 - BLADE.takes / 2) < 0.2;
  if (now && step !== 'cut') for (const p of upon(c)) {
    const [u, v] = across(p.position[0], p.position[2]), key = 'cut/' + step + '/' + p.id;
    if (Math.abs(u) > 2.5 || Math.abs(v - BLADE.lane) > 0.75 || p.stance === 'crouch' || p.stance === 'dive' || !mark(c, key)) continue;
    const to = stagePoint(step === 'first' ? -1 : 1, 0.4), from = stagePoint(0, 0);
    strike(p, p.velocity[0] + (to[0] - from[0]) * 5, p.velocity[2] + (to[2] - from[2]) * 5); p.velocity[1] = Math.max(p.velocity[1], 2.4);
    if (p.health > 30) { p.health -= 6; g.events.push({ type: 'playerHurt', player: p.id, from, amount: 6 }); }
    p.floored = 20;
    c.act(cue('house/laugh')); c.act(cue('death/early'));
  }
  // The third time everybody goes down who is up there, light or no light. It is the only thing they were ever good at.
  if (step === 'cut' && now && since(c, 'big/cut') < 0) { m['big/cut'] = c.tick; for (const p of c.players) if (onBoards(p)) p.floored = 66; c.act(cue('death/down')); }
  if (step === 'cut' && since(c, 'big/cut') > 1.6 && mark(c, 'big/still')) { c.act(cue('death/still')); c.act(lines.ours); }
  if (step === 'cut' && since(c, 'big/cut') > 3 && c.players.some((p) => onBoards(p) && !p.floored && Math.hypot(p.velocity[0], p.velocity[2]) > 1)) mark(c, 'big/stirred');
  if (step === 'rise' && mark(c, 'big/risen')) { m['house'] = (m['house'] ?? 0) + 2; c.act(cue('house/roars')); }
  // They have clapped long enough. Now his company wants its evening back, and the house does not want to give it.
  if (step === 'over' && mark(c, 'big/company')) { const ghosts = haunted(c) > 0; if (ghosts) c.act(lines.ghosts); stop(c, false, ghosts); company(c, 3, 2, 3); }
}

// ---- Two: how the theatre did ----
const wide = SPOTS([[-1, 3.9], [1, 3.9], [-2.6, 4], [2.6, 4]]), hole = stagePoint(GATE.u, GATE.foot + (GATE.low + GATE.high) / 2, 0.05), hot = { behind: 'below', men: 'flee', stand: wide, faces: true, atMost: 15 } as const;
const RUN: Record<string, Vec3> = { sparks: stagePoint(-3, 1.2, 0.05), mast: stagePoint(3, 1.6, 0.05), trees: stagePoint(-1.6, 2.6, 0.05), castle: hole, grid: stagePoint(0, 4.2, 0.05), 'look back': stagePoint(3.4, 4, 0.05) };
const at = (u: number, v: number, up: number, half: Vec3, pull = 0.9) => ({ at: stagePoint(u, v, up), half, pull, wider: 9, back: 0.8 });
export const fall: Big = {
  place: 'moment', fromHereAfter: 45,
  late: wide,
  steps: [
    { id: 'sparks', behind: 'below', matters: at(3.4, -3.4, 2.2, [2.2, 2.2, 0.4]), stand: wide, men: 'flee', actions: [cue('fall/sparks'), { collapse: building, panels: [bars[1], bars[2]] }, { piece: 'wreck/batten', do: 'start', in: 1.2 }, lines.burns] },
    { id: 'mast', ...hot, after: 10, matters: at(-3.4, -3.6, 2.2, [2.8, 2.2, 0.4]), actions: [cue('fall/mast'), { piece: 'wreck/mast', do: 'start' }] },
    { id: 'trees', ...hot, after: 6.5, matters: at(0, -1.5, 2.1, [5, 2.1, 0.4]), actions: [cue('fall/trees'), { piece: 'wreck/tree0', do: 'start' }, { piece: 'wreck/tree1', do: 'start' }] },
    { id: 'castle', ...hot, behind: 'upstage', after: 6.8, matters: { on: 'wreck/castle', at: [0, GATE.top / 2, 0], half: [GATE.wide + 1.8, GATE.top / 2, 0.15], pull: 0.9, wider: 9, back: 0.8 }, actions: [cue('fall/castle'), { piece: 'wreck/castle', do: 'start' }, lines.light2] },
    { id: 'grid', ...hot, after: GATE.falls + 3.8, matters: at(0, -4, 2.2, [4, 2.2, 0.6]), actions: [cue('fall/grid'), { piece: 'wreck/grid', do: 'start' }] },
    { id: 'look back', after: 8, stand: wide, matters: at(0, -3.4, 2.2, [4, 2.2, 0.6], 0.9), men: 'flee', lasts: 6 },
  ],
};
/** Everybody who works in the house. They came down on him in the middle of the fire, five of them, and one struck him while he looked up at the castle. */
const STAFF = ['lobby', 'carpenters', 'wings', 'props', 'studio'];
export function falling(c: C) {
  if (c.id !== 'fall') return;
  // Nobody fights with somebody who is watching this, and nobody is left to run after.
  for (const group of ['company', 'herald/company', 'extras', 'ushersWest', 'ushersEast', 'ushersNorth', 'ushersSouth', ...STAFF]) if (c.alive(group)) c.act({ group, pose: 'flee' });
  // He has lost, and he stays on his knees whoever still shoots at him. A shot would make a fighting man of him again.
  const g = host(c), him = bossIndex(g, 'herald');
  if (him >= 0 && !g.s.army.view.pose[him]) pose(g, him, 'sit');
  const step = c.big, to = RUN[step] ?? null, t = c.piece('wreck/castle');
  if (step !== '' && mark(c, 'house/out')) c.act(cue('house/leaves'));
  light(c, to);
  // It comes down round whoever stands in the light. Whoever does not is hit by a painted wall, and by nothing worse.
  if (t > GATE.falls - 0.35 && mark(c, 'gate/down')) for (const p of upon(c)) {
    const [u, v] = across(p.position[0], p.position[2]), d = v - GATE.foot;
    if (Math.abs(u - GATE.u) > GATE.wide + 1.9 || d < 0 || d > GATE.top + 0.5) continue;
    if (Math.abs(u - GATE.u) < GATE.wide && d > GATE.low && d < GATE.high) { c.act(cue('gate/stood')); continue; }
    if (p.health > 25) { const amount = Math.min(25, p.health - 25); p.health -= amount; host(c).events.push({ type: 'playerHurt', player: p.id, from: stagePoint(u, GATE.foot, 3), amount }); }
    // The moving boards own foot contact throughout the fall.
    p.floored = 30;
  }
}
