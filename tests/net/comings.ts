// Coming and going around the big moment of each mission: who joins, leaves, loses the line or lies on the ground just then.
//
//   node --experimental-strip-types --no-warnings tests/net/comings.ts <mission[,mission]> [case ...]
import { acts } from '../../src/lab/adapter.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { hurt } from '../../src/sim/combat.ts';
import { Evening, LINES, type Friend } from './friends.ts';
import { settled } from './life.ts';

type Case = (e: Evening, wrong: (what: string) => void, note: (what: string) => void) => Promise<void>;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const bigOf = (e: Evening) => { const list = acts(e.game.mission), i = e.game.mission.acts?.findIndex((a) => a.big) ?? -1; return list[i >= 0 ? i : list.length >> 1].id; };
const unplug = (f: Friend) => (f.net as unknown as { socket: { close(): void } }).socket.close();
/** The line of this friend is dead until the returned function is called. */
function dead(f: Friend) {
  const net = f.net as unknown as { open(): void }, open = net.open;
  net.open = () => {};
  unplug(f);
  return () => { net.open = open; net.open.call(f.net); };
}
const down = (e: Evening, f: Friend) => { const p = e.game.s.players.find((q) => q.id === f.net.playerId); if (p) hurt(e.game, p, 1e4, [p.position[0] + 1, p.position[1] + 1, p.position[2]]); };
/** Everybody who is there can be seen by everybody once, has a goal, and is not in a wall. */
function whole(e: Evening, wrong: (what: string) => void, when: string) {
  const here = e.friends.filter((f) => f.net.status === 'connected');
  for (const f of here) {
    const ids = (f.snapshot?.players ?? []).map((p) => p.id);
    if (new Set(ids).size !== ids.length) wrong(`${when}: friend ${f.n} sees somebody twice`);
    for (const g of here) if (!ids.includes(g.net.playerId)) wrong(`${when}: friend ${f.n} does not see friend ${g.n}`);
    if (!f.snapshot?.objective) wrong(`${when}: friend ${f.n} has no goal`);
    const p = e.game.s.players.find((q) => q.id === f.net.playerId);
    if (p && p.health > 0 && p.vehicle === null && !p.stunt && e.game.world.blocked(p.position[0], p.position[1] + 0.1, p.position[2], 0.2, 1.0)) wrong(`${when}: friend ${f.n} stands in a wall`);
  }
}
async function begin(e: Evening, mission: string, n: number) {
  await e.arrive(mission);
  for (let i = 1; i < n; i++) await e.arrive();
  const id = bigOf(e);
  await e.restart(id);
  return id;
}

const of = (mission: string): Record<string, Case> => ({
  /** Three play. The fourth comes five seconds into the big moment. */
  joins: async (e, wrong, note) => {
    await begin(e, mission, 3);
    await e.run(5);
    const f = await e.arrive();
    await e.run(3);
    await settled(e, wrong, 'three seconds after he came'); whole(e, wrong, 'three seconds after he came');
    const p = e.game.s.players.find((q) => q.id === f.net.playerId)!, near = Math.min(...e.game.s.players.filter((q) => q !== p).map((q) => flat(q.position, p.position)));
    note(`${near.toFixed(0)} m from the nearest, health ${p.health}`);
    if (near > 15) wrong(`he stands ${near.toFixed(0)} m from the nearest friend`);
    if (p.position[1] < Math.min(...e.game.s.players.filter((q) => q !== p).map((q) => q.position[1])) - 8) wrong('he is far below the others');
  },
  /** One of four has no line for ten seconds and comes back. */
  cut: async (e, wrong, note) => {
    await begin(e, mission, 4);
    await e.run(4);
    const f = e.friends[2], id = f.net.playerId, back = dead(f);
    await e.run(10);
    whole(e, wrong, 'while he is away');
    back();
    const t = e.time.now;
    await e.run(10, () => f.net.status === 'connected');
    note(`back after ${((e.time.now - t) / 1000).toFixed(1)} s`);
    if (f.net.status !== 'connected') { wrong('he does not come back'); return; }
    if (f.net.playerId !== id) wrong('he comes back as somebody else');
    await e.run(3);
    await settled(e, wrong, 'three seconds after he is back'); whole(e, wrong, 'three seconds after he is back');
    const p = e.game.s.players.find((q) => q.id === id)!, others = e.game.s.players.filter((q) => q !== p), near = Math.min(...others.map((q) => flat(q.position, p.position)));
    note(`${near.toFixed(0)} m from the nearest, health ${p.health}`);
  },
  /** Two of three lie on the ground and the third leaves. Somebody has to put them on their feet. */
  downed: async (e, wrong, note) => {
    await begin(e, mission, 3);
    await e.run(4);
    const [a, b, c] = e.friends, games = e.room['epoch'], hurtAll = () => { down(e, b); down(e, c); };
    hurtAll();
    await e.run(1);
    a.leave();
    const t = e.time.now, up = () => e.game.s.players.length === 2 && e.game.s.players.every((p) => p.health > 0);
    await e.run(40, up);
    note(`on their feet after ${((e.time.now - t) / 1000).toFixed(0)} s, ${e.room['epoch'] !== games ? 'from the checkpoint' : 'helped up'}`);
    if (!up()) wrong('forty seconds later somebody still lies there');
    await e.run(3);
    await settled(e, wrong, 'after the third left', [b, c]); whole(e, wrong, 'after the third left');
  },
  /** The same, but the third only loses his line. His place is kept, and he lies or stands there. */
  downcut: async (e, wrong, note) => {
    await begin(e, mission, 3);
    await e.run(4);
    const [a, b, c] = e.friends;
    down(e, b); down(e, c);
    await e.run(1);
    a.hidden = true; dead(a);
    const t = e.time.now, up = () => [b, c].every((f) => (e.game.s.players.find((p) => p.id === f.net.playerId)?.health ?? 0) > 0);
    await e.run(60, up);
    note(`on their feet after ${((e.time.now - t) / 1000).toFixed(0)} s`);
    if (!up()) wrong('a minute later they still lie there, and the only one standing has no line');
  },
  /** Two play on after the third has lost his line for good: how long do they need, and do they get on at all? */
  waits: async (e, wrong, note) => {
    const id = await begin(e, mission, 3);
    await e.run(3);
    const [, , c] = e.friends;
    c.hidden = true; dead(c);
    const t = e.time.now, on = () => e.game.s.objective?.id !== id || !!e.game.s.next;
    await e.run(200, on);
    const took = (e.time.now - t) / 1000, body = e.game.s.players.find((p) => p.id === c.net.playerId);
    note(on() ? `the act ends ${took.toFixed(0)} s after his line broke, ${body ? 'his place still kept' : 'he is taken out'}` : 'the act does not end in 200 s');
    if (!on()) wrong('the act does not end in 200 s');
  },
  /** The line of the third breaks when the big moment itself has begun and all three are in it. OLD_ABSENT=1: as it was. */
  inside: async (e, wrong, note) => {
    const id = await begin(e, mission, 3), big = () => e.game.s.acts.big, on = () => e.game.s.objective?.id !== id || !!e.game.s.next;
    await e.run(150, () => on() || (big()?.step ?? -1) >= 0);
    if ((big()?.step ?? -1) < 0) { note('the big moment has not begun in 150 s'); return; }
    await e.run(1);
    const c = e.friends[2], step = big()!.step, body = () => e.game.s.players.find((p) => p.id === c.net.playerId);
    c.hidden = true; dead(c);
    const t = e.time.now, steps: string[] = [];
    let last = step;
    await e.run(110, () => { const now = big()?.step ?? -1; if (now !== last) { last = now; steps.push(`${now}@${((e.time.now - t) / 1000).toFixed(0)}s`); } return on(); });
    note(`from step ${step}: ${steps.join(' ') || 'no step'}, ${on() ? `over after ${((e.time.now - t) / 1000).toFixed(0)} s` : 'not over in 110 s'}, his body ${body()?.stunt?.kind ?? body()?.stance} ${body()?.health.toFixed(0)}`);
    if (!on()) wrong('not over while his place is kept');
  },
  /** The third leaves for good at the same moment, and his place is free at once: what two alone need. */
  left: async (e, _wrong, note) => {
    const id = await begin(e, mission, 3);
    await e.run(3);
    e.friends[2].leave();
    const t = e.time.now, on = () => e.game.s.objective?.id !== id || !!e.game.s.next;
    await e.run(200, on);
    note(on() ? `the act ends after ${((e.time.now - t) / 1000).toFixed(0)} s` : 'the act does not end in 200 s');
  },
  /** The same evening with all three there, to compare. */
  all: async (e, _wrong, note) => {
    const id = await begin(e, mission, 3);
    await e.run(3);
    const t = e.time.now, on = () => e.game.s.objective?.id !== id || !!e.game.s.next;
    await e.run(200, on);
    note(on() ? `the act ends after ${((e.time.now - t) / 1000).toFixed(0)} s` : 'the act does not end in 200 s');
  },
});

export async function comings(name: string, mission: string, seed = 1) {
  const e = new Evening(LINES[80], seed), wrong: string[] = [], notes: string[] = [];
  try { await of(mission)[name](e, (w) => { if (!wrong.includes(w)) wrong.push(w); }, (n) => notes.push(n)); } catch (error) { wrong.push((error as Error).stack!.split('\n').slice(0, 4).join(' ')); }
  e.end();
  return { wrong, notes };
}
if (import.meta.url === new URL(process.argv[1], 'file://').href) {
  const [missions, ...names] = process.argv.slice(2);
  for (const mission of missions.split(',')) for (const name of names.length ? names : Object.keys(of(mission))) {
    const from = Date.now(), { wrong, notes } = await comings(name, mission, Number(process.env.SEED ?? 1));
    console.log(`${mission} ${name}: ${wrong.length ? 'WRONG ' + wrong.join(' | ') : 'good'} (${notes.join(', ')}) ${((Date.now() - from) / 1000).toFixed(0)} s`);
  }
  process.exit(0);
}
