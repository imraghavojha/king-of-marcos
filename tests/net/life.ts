// The life of a room, on a real mission: who comes late, leaves, comes back, falls asleep, and what the others see of it.
//
//   node --experimental-strip-types --no-warnings tests/net/life.ts [mission] [case ...]
import { acts, startAt } from '../../src/lab/adapter.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { hurt } from '../../src/sim/combat.ts';
import { Evening, LINES, type Friend } from './friends.ts';

const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
type Case = (e: Evening, wrong: (what: string) => void) => Promise<void>;
const seconds = (e: Evening, t: number) => Math.round((e.time.now - t) / 100) / 10;

/** What has to be true whenever nothing has happened for a moment: everybody is there, sees the same act and stands where the server has them. */
export async function settled(e: Evening, wrong: (what: string) => void, when: string, crew = e.friends.filter((f) => f.net.status === 'connected')) {
  // Something may have happened this very moment and be on its way. What is still wrong after two seconds is wrong.
  let found: string[] = [];
  for (let n = 0; n < 5; n++) {
    found = [];
    compare(e, (what) => found.push(what), when, crew);
    if (!found.length) return;
    await e.run(0.5);
  }
  found.forEach(wrong);
}
function compare(e: Evening, wrong: (what: string) => void, when: string, crew: Friend[]) {
  const s = e.game.s;
  if (s.players.length !== crew.length) wrong(`${when}: ${s.players.length} players in the game, ${crew.length} at home`);
  for (const f of crew) {
    const p = s.players.find((q) => q.id === f.net.playerId), shown = f.snapshot;
    if (!p || !shown) { wrong(`${when}: friend ${f.n} ${p ? 'sees nothing' : 'is not in the game'}`); continue; }
    if (shown.players.length !== s.players.length) wrong(`${when}: friend ${f.n} sees ${shown.players.length} players of ${s.players.length}`);
    if (shown.objective?.id !== s.objective?.id) wrong(`${when}: friend ${f.n} is in ${shown.objective?.id}, the game in ${s.objective?.id}`);
    if (e.room['tick'] - shown.tick > 30) wrong(`${when}: friend ${f.n} sees what was ${e.room['tick'] - shown.tick} ticks ago`);
    const far = f.me ? flat(f.me.position, p.position) : 99;
    if (far > 3 && p.vehicle === null) wrong(`${when}: friend ${f.n} believes to be ${far.toFixed(1)} m from where he is`);
    const mine = f.level.world, its = e.game.world;
    let apart = 0;
    for (let i = 0; i < its.hp.length; i++) if (mine['standing'](i) !== its['standing'](i)) apart++;
    if (apart > 3) wrong(`${when}: ${apart} panels stand differently for friend ${f.n}`);
    const gone = JSON.stringify(shown.course?.gone ?? []) !== JSON.stringify(s.course?.gone ?? []) || (shown.course?.starts ?? []).some((t, i) => !!t !== !!s.course!.starts[i]);
    if (gone) wrong(`${when}: a moving piece is not where it is for friend ${f.n}`);
    if ((shown.told?.length ?? 0) !== (s.told?.length ?? 0)) wrong(`${when}: friend ${f.n} knows ${shown.told?.length ?? 0} of ${s.told?.length ?? 0} things that were told`);
  }
}
/** The act in which most of the town moves, or the middle one. */
const middle = (e: Evening) => { const list = acts(e.game.mission), big = e.game.mission.acts?.findIndex((a) => a.big) ?? -1; return list[big > 0 ? big : list.length >> 1].id; };
const jump = (e: Evening, id: string) => { startAt(e.game, id); for (const f of e.friends) f.brought = e.time.now + 500; };
const crew = async (e: Evening, mission: string, n: number) => { await e.arrive(mission); for (let i = 1; i < n; i++) await e.arrive(); };
const unplug = (f: Friend) => (f.net as unknown as { socket: { close(): void } }).socket.close();

export const CASES: Record<string, (mission: string) => Case> = {
  /** Two play, two more come: one in the middle of an act, one in the middle of what it leads to. */
  late: (mission) => async (e, wrong) => {
    await crew(e, mission, 2);
    await e.run(8);
    const third = await e.arrive();
    await e.run(3);
    await settled(e, wrong, 'three seconds after the third came');
    const near = Math.min(...e.game.s.players.filter((p) => p.id !== third.net.playerId).map((p) => flat(p.position, third.me!.position)));
    if (near > 12) wrong(`the third stands ${near.toFixed(0)} m from the nearest friend`);
    jump(e, middle(e));
    await e.run(7);
    const fourth = await e.arrive();
    await e.run(3);
    await settled(e, wrong, 'three seconds after the fourth came');
    const p = e.game.s.players.find((q) => q.id === fourth.net.playerId)!;
    if (e.game.world.blocked(p.position[0], p.position[1], p.position[2], 0.25, 1.2) && p.vehicle === null) wrong('the fourth stands in a wall');
  },
  /** One machine is slow. While it loads, the others knock down a wall. */
  loading: (mission) => async (e, wrong) => {
    await crew(e, mission, 2);
    await e.run(3);
    const { world } = e.game, tick = e.game.tick.bind(e.game), [x, , z] = e.game.s.players[0].position;
    const near = world.boxes.map((b, i) => ({ i, d: Math.hypot(b.panel.center[0] - x, b.panel.center[2] - z) })).filter(({ i, d }) => d < 40 && world.hp[i] > 0 && world.boxes[i].panel.kind === 'wall').sort((a, b) => a.d - b.d).slice(0, 12);
    // Some missions begin in the open.
    if (near.length < 5) return;
    let left = near.length;
    e.time.at(e.time.now + 8000, () => { e.game.tick = () => { const out = tick(); if (left) world.damage(e.game, near[--left].i, 1e6, [0, 1, 0], world.boxes[near[left].i].panel.center); return out; }; });
    const slow = await e.arrive(undefined, 20);
    if (left) wrong('the wall did not come down in time');
    await e.run(3);
    await settled(e, wrong, 'after twenty seconds of loading');
    const still = near.filter(({ i }) => slow.level.world.hp[i] > 0 && !(world.hp[i] > 0)).length;
    if (still) wrong(`${still} panels stand only for the one who was loading`);
  },
  /** The line breaks and comes back. The same player, the same place, the same gun. */
  back: (mission) => async (e, wrong) => {
    await crew(e, mission, 3);
    await e.run(6);
    const f = e.friends[1], id = f.net.playerId, was = structuredClone(e.game.s.players.find((p) => p.id === id)!);
    f.idle = true;
    unplug(f);
    const t = e.time.now;
    await e.run(10, () => f.net.status === 'connected' && f.statuses.length > 0);
    if (seconds(e, t) > 3) wrong(`it takes ${seconds(e, t)} s to come back`);
    await e.run(2);
    await settled(e, wrong, 'after the line broke');
    const now = e.game.s.players.find((p) => p.id === f.net.playerId);
    if (f.net.playerId !== id || !now || now.character !== was.character) wrong('somebody else came back');
    else if (now.weapon !== was.weapon || now.ammo + now.reserve < was.ammo + was.reserve - 40) wrong('the weapon is not the same');
    // Away for a minute, and the others go on.
    f.hidden = true;
    unplug(f);
    (f.net as unknown as { open(): void }).open = () => {};
    await e.run(40);
    const [one, , three] = e.friends;
    if (e.game.s.players.length !== 2) wrong('somebody without a line is still in the game after 40 s');
    if (one.net.roster.length !== 3) wrong('a place is not kept for 40 s');
    if ([one, three].some((x) => x.net.roster.find((r) => r.id === id)?.connected !== false)) wrong('the others are not told that somebody is away');
    await e.run(90);
    await settled(e, wrong, 'somebody has been away for more than two minutes', [one, three]);
  },
  /** Whoever opened the room goes. The next one takes over, and may choose the next mission. */
  host: (mission) => async (e, wrong) => {
    await crew(e, mission, 3);
    await e.run(5);
    const [host, next, other] = e.friends;
    host.leave();
    await e.run(3);
    await settled(e, wrong, 'the host has left', [next, other]);
    const to = mission === '13-bus-loop' ? '14-office-hours' : '13-bus-loop';
    other.net.startMission(to);
    await e.run(3);
    if (e.room.mission === to) wrong('somebody who is not the host changed the mission');
    next.net.startMission(to);
    await e.run(6, () => next.missions.length > 1 && other.missions.length > 1 && !next.busy && !other.busy);
    await e.run(3);
    if (e.room.mission !== to) wrong('the new host cannot change the mission');
    for (const f of [next, other]) if (f.missions.at(-1) !== to) wrong(`friend ${f.n} is still in ${f.missions.at(-1)}`);
    await settled(e, wrong, 'in the next mission', [next, other]);
    const chars = e.game.s.players.map((p) => p.character).sort().join();
    if (chars !== [next, other].map((f) => f.net.roster.find((r) => r.id === f.net.playerId)!.character).sort().join()) wrong('not the same characters');
  },
  /** The host's line breaks after the mission, and does not come back. Somebody else must be able to go on. */
  lost: (mission) => async (e, wrong) => {
    await crew(e, mission, 3);
    await e.run(4);
    const [host, next, other] = e.friends;
    if (!host.net.leads || next.net.leads || other.net.leads) wrong('not only the host may choose the mission');
    host.hidden = true;
    (host.net as unknown as { open(): void }).open = () => {};
    unplug(host);
    await e.run(2);
    if (!next.net.leads || other.net.leads) wrong('nobody can choose the next mission, or two can');
    const to = mission === '13-bus-loop' ? '14-office-hours' : '13-bus-loop';
    next.net.startMission(to);
    await e.run(8, () => [next, other].every((f) => f.missions.at(-1) === to && !f.busy));
    if (e.room.mission !== to || other.missions.at(-1) !== to) wrong('they do not get to the next mission');
  },
  /** Everybody goes down. Then all of them stand at the same checkpoint again, with the same walls. */
  down: (mission) => async (e, wrong) => {
    await crew(e, mission, 4);
    jump(e, middle(e));
    await e.run(8);
    const epoch = e.room['epoch'], heard = () => e.friends.map((f) => [...f.heard].filter(([k]) => k.endsWith('restore')).reduce((n, [, t]) => n + t.length, 0)), before = heard();
    for (const p of [...e.game.s.players]) hurt(e.game, p, 1e4, [p.position[0] + 1, p.position[1] + 1, p.position[2]]);
    await e.run(20, () => e.room['epoch'] !== epoch);
    if (e.room['epoch'] === epoch) wrong('nothing starts again after everybody went down');
    await e.run(3);
    await settled(e, wrong, 'after the checkpoint');
    heard().forEach((n, i) => { if (n !== before[i] + 1) wrong(`friend ${i} heard ${n - before[i]} times that it starts again`); });
    if (e.game.s.players.some((p) => p.health <= 0)) wrong('somebody is still on the ground');
  },
  /** Nobody at the keys, and a browser tab in the background: no pictures, and a timer that wakes once a second. */
  asleep: (mission) => async (e, wrong) => {
    await crew(e, mission, 3);
    await e.run(4);
    const [, idle, tab] = e.friends;
    idle.idle = true;
    tab.hidden = true;
    await e.run(45);
    if (tab.net.status !== 'connected' || tab.statuses.length) wrong(`the tab in the background lost its room: ${tab.statuses.join(' ')}`);
    if (idle.statuses.length) wrong('whoever does nothing is thrown out');
    if (e.friends[0].statuses.length) wrong('the one who plays was disturbed');
    tab.hidden = false;
    const t = e.time.now;
    await e.run(5, () => e.room['tick'] - (tab.snapshot?.tick ?? 0) < 15);
    if (seconds(e, t) > 1.5) wrong(`the tab needs ${seconds(e, t)} s to be back in the present`);
    await e.run(2);
    await settled(e, wrong, 'the tab is in front again');
  },
  /** The line is dead for three seconds, and then everything comes at once. */
  stall: (mission) => async (e, wrong) => {
    await crew(e, mission, 2);
    await e.run(6);
    const f = e.friends[1];
    e.stall(f, 3000);
    await e.run(3.2);
    const t = e.time.now;
    await e.run(6, () => e.room['tick'] - (f.snapshot?.tick ?? 0) < 20);
    if (seconds(e, t) > 2) wrong(`${seconds(e, t)} s until the picture is in the present again`);
    await e.run(2);
    await settled(e, wrong, 'after three dead seconds');
    if (f.statuses.length) wrong(`three seconds cost the connection: ${f.statuses.join(' ')}`);
  },
};

/** Everything that was wrong. An empty list is a good evening. */
export async function life(name: string, mission: string, ping = 80, seed = 1): Promise<string[]> {
  const e = new Evening(LINES[ping], seed), wrong: string[] = [];
  try { await CASES[name](mission)(e, (what) => { if (!wrong.includes(what)) wrong.push(what); }); } catch (error) { wrong.push((error as Error).stack!.split('\n').slice(0, 4).join(' ')); }
  e.end();
  return wrong;
}

if (import.meta.url === new URL(process.argv[1], 'file://').href) {
  const [mission = '13-bus-loop', ...names] = process.argv.slice(2);
  for (const name of names.length ? names : Object.keys(CASES)) { const from = Date.now(), wrong = await life(name, mission); console.log(`${mission} ${name}: ${wrong.length ? '\n  ' + wrong.join('\n  ') : 'good'} (${((Date.now() - from) / 1000).toFixed(0)} s)`); }
  process.exit(0);
}
