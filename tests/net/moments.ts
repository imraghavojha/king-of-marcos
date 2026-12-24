// One short scene for each thing that two machines can disagree about, with fixed hands instead of bots.
//
//   node --experimental-strip-types --no-warnings tests/net/moments.ts [ping] [case ...]
import type { CourseDef } from '../../src/shared/course.ts';
import { HANG } from '../../src/shared/stunts.ts';
import { Button as B, type InputFrame, type Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/index.ts';
import { polygon } from '../../src/sim/region.ts';
import { arena } from '../sim/arenas.ts';
import { Evening, LINES, type Friend } from './friends.ts';

type Hand = (t: number) => Partial<InputFrame>;
type Wrong = (what: string) => void;
interface Case { mission: Partial<Mission>; crew?: number; /** Largest correction anybody may feel, in metres. */ most?: number; play(e: Evening, wrong: Wrong): Promise<void> }
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]), far = (a: Vec3, b: Vec3) => Math.hypot(...a.map((v, i) => v - b[i]));

const put = (e: Evening, n: number, at: Vec3) => { e.game.s.players[n].position = [...at]; e.friends[n].brought = e.time.now; };
/** Everybody has stood where he was put for a second and a half. From here on every correction counts. */
async function begin(e: Evening, hands: Record<number, Hand> = {}) {
  for (const f of e.friends) f.hand = () => ({});
  await e.run(1.7);
  for (const f of e.friends) { f.pulls.length = f.shots.length = f.worst.length = f.steps = 0; f.heard.clear(); f.hand = hands[f.n] ?? (() => ({})); }
}
const heard = (f: Friend, what: RegExp) => [...f.heard].reduce((n, [key, ticks]) => n + (what.test(key) ? ticks.length : 0), 0);
/** What a friend's screen shows of somebody. */
const seen = (f: Friend, id: number) => f.snapshot!.players.find((p) => p.id === id)!;

const tower = (at: Vec3, half: Vec3) => ({ at: [0, -half[1], 0] as Vec3, half });
const gap: CourseDef = {
  pieces: [{ id: 'here', at: [0, 20, 5], blocks: [tower([0, 0, 0], [4, 5, 5])], keys: [] }, { id: 'there', at: [0, 20, -8], blocks: [tower([0, 0, 0], [4, 5, 4])], keys: [] }],
  edges: [{ id: 'near', a: [-4, 20, 0], b: [4, 20, 0], out: [0, -1], reach: 2.5 }, { id: 'far', a: [-4, 20, -4], b: [4, 20, -4], out: [0, 1] }],
};
const needsHand: CourseDef = { ...gap, edges: [{ ...gap.edges![0], alone: false }] };
/** Three metres of run-up, and he jumps. */
const run = (t: number) => B.sprint | (t > 23 && t < 27 ? B.jump : 0);
/** Steps backwards off the edge and hangs from it. */
const hanging: Hand = (t) => (t < 14 ? { yaw: 0, moveY: 0.4 } : { yaw: Math.PI });
const plain = (more: Partial<Mission> = {}): Partial<Mission> => ({ weapons: ['pumpShotgun', 'pistol'], ...more });

export const MOMENTS: Record<string, Case> = {
  /** Runs up, jumps where the edge is, however fast he has become, catches the lip, moves along it and pulls himself up. A friend watches. */
  hang: {
    mission: { start: [0, 20, 3], course: gap }, most: 0.3,
    async play(e, wrong) {
      put(e, 0, [0, 20, 7]); put(e, 1, [2, 20, 8]);
      const kinds = new Set<string>();
      await begin(e, { 0: (t) => (t < 75 ? { moveY: t < 60 ? 1 : 0, buttons: t < 60 ? B.sprint | (e.friends[0].me!.position[2] < 0.5 ? B.jump : 0) : 0 } : t < 105 ? { moveX: 1 } : { moveY: t < 150 ? 1 : 0 }) });
      for (let i = 0; i < 60; i++) { await e.run(0.1); const k = seen(e.friends[1], 0).stunt?.kind; if (k) kinds.add(k); }
      const { position } = e.game.s.players[0];
      if (position[1] !== 20 || position[2] > -4) wrong(`he did not get up on the other side: ${position}`);
      if (!kinds.has('hang')) wrong(`his friend never sees him hang, only ${[...kinds]}`);
      if (far(e.friends[0].me!.position, position) > 0.05) wrong('he does not believe to be where he is');
    },
  },
  /** He hangs and cannot get up alone. A friend takes his wrist. */
  lift: {
    mission: { start: [0, 20, 0.4], course: needsHand }, most: 0.75,
    async play(e, wrong) {
      put(e, 0, [0, 20, 0.4]); put(e, 1, [1.5, 20, 6]);
      await begin(e, { 0: hanging });
      await e.run(1.5);
      if (e.game.s.players[0].stunt?.kind !== 'hang') wrong('he does not hang');
      put(e, 1, [0, 20, 0.5]);
      await e.run(1);
      e.friends[1].hand = () => ({ buttons: B.use });
      await e.run(3.5);
      const [p, q] = e.game.s.players;
      if (p.position[1] !== 20 || p.stunt) wrong(`he is not up: ${p.position}, ${p.stunt?.kind}`);
      if (q.stunt) wrong(`his friend is still ${q.stunt.kind}`);
      for (const f of e.friends) if (f.me!.stunt) wrong(`friend ${f.n} still believes in ${f.me!.stunt.kind}`);
    },
  },
  /** The friend lets go in the middle of it, and then falls down himself. */
  'let go': {
    mission: { start: [0, 20, 0.4], course: needsHand }, most: 0.75,
    async play(e, wrong) {
      put(e, 0, [0, 20, 0.4]); put(e, 1, [0.9, 20, 3]);
      await begin(e, { 0: hanging });
      await e.run(1.5);
      put(e, 1, [0, 20, 0.5]);
      await e.run(1);
      e.friends[1].steps = 0;
      e.friends[1].hand = (t) => (t < 14 ? { buttons: B.use } : {});
      await e.run(2);
      const p = e.game.s.players[0];
      if (p.stunt?.kind !== 'hang') wrong(`he does not hang again, but ${p.stunt?.kind ?? p.stance}`);
      else if (Math.abs(p.position[1] - 20 + HANG) > 0.05) wrong(`he hangs at ${p.position[1]}`);
      if (e.friends[0].me!.stunt?.kind !== p.stunt?.kind) wrong(`he believes in ${e.friends[0].me!.stunt?.kind}`);
    },
  },
  /** One lies on the ground, the other drags him off backwards. Both machines move him. */
  drag: {
    mission: plain(), most: 0.35,
    async play(e, wrong) {
      put(e, 0, [0, 0, 0]); put(e, 1, [0, 0, -1.4]);
      Object.assign(e.game.s.players[1], { health: 0, stance: 'downed' });
      e.game.s.kit[1].bleed = 900;
      // The big gun in hand: while he drags he shoots with the pistol.
      await begin(e, { 0: (t) => ({ weaponSlot: 0, moveY: -1, buttons: B.use | (t > 40 && t % 10 < 5 ? B.fire : 0) }) });
      await e.run(4);
      const [p, q] = e.game.s.players, real = e.friends[1].heard;
      if (p.dragging !== 1 || flat(p.position, q.position) > 1.3) wrong(`he does not drag him: ${p.dragging}, ${flat(p.position, q.position).toFixed(2)} m apart`);
      if (q.position[2] < 3) wrong(`he only got to ${q.position[2].toFixed(1)}`);
      const wrongGun = e.friends[0].shots.filter((s) => s.weapon !== 'pistol').length;
      if (wrongGun) wrong(`he sees and hears ${wrongGun} shots of a gun he does not hold`);
      if (!e.friends[0].shots.length || !real) wrong('he never shot');
      if (Math.abs(flat(seen(e.friends[0], 1).position, e.friends[0].me!.position) - flat(p.position, q.position)) > 0.9) wrong('on his screen the friend lies somewhere else');
    },
  },
  /** The hookman drags one off, and the friend frees him. */
  hook: {
    mission: plain({ weapons: ['pistol', 'knife'], setup: [{ spawn: { unit: 'hookman', at: [0, 0, -9], yaw: Math.PI, count: 1, fixed: true } }] as Mission['setup'] }), most: 0.45,
    async play(e, wrong) {
      put(e, 0, [0, 0, 60]); put(e, 1, [30, 0, 70]);
      await begin(e);
      put(e, 0, [0, 0, 0]);
      await e.run(16, () => !!e.game.s.hook);
      if (!e.game.s.hook) { wrong('he never throws'); return; }
      e.friends[0].hand = () => ({ moveY: -1, moveX: 1, buttons: B.sprint });
      await e.run(1.5);
      const p = e.game.s.players[0], q = e.friends[0].me!;
      if (q.hooked === undefined || far(q.position, p.position) > 1) wrong(`on his own screen he is not on the rope, ${far(q.position, p.position).toFixed(2)} m from where he is`);
      if (seen(e.friends[1], 0).hooked === undefined) wrong('his friend does not see it');
      put(e, 1, [p.position[0] + 1, 0, p.position[2]]);
      e.friends[1].hand = () => ({ buttons: B.use });
      await e.run(3);
      if (e.game.s.hook || p.hooked !== undefined) wrong('nobody could free him');
      if (e.friends[0].me!.hooked !== undefined) wrong('he still believes to be on the rope');
      for (const f of e.friends) for (const what of ['hook', 'unhook']) if (heard(f, new RegExp(`^${what} `)) !== 1) wrong(`friend ${f.n} heard ${what} ${heard(f, new RegExp(`^${what} `))} times`);
    },
  },
  /** Picks a bottle up and throws it, while his line is stuck. One bottle flies, and no grenade. */
  throw: {
    mission: plain(), most: 0.2,
    async play(e, wrong) {
      put(e, 0, [0, 0, 0]); put(e, 1, [6, 0, 0]);
      e.game.runtime.act({ reward: 'bottle', at: [0, 0, 0] });
      await begin(e, { 0: (t) => ({ weaponSlot: 1, buttons: t > 5 && t < 9 ? B.use : t > 30 && t < 45 ? B.throwItem : 0 }) });
      await e.run(0.9);
      if (e.friends[0].me!.holding !== 'bottle') wrong(`in his hand: ${e.friends[0].me!.holding}`);
      if (seen(e.friends[1], 0).holding !== 'bottle') wrong('his friend does not see the bottle');
      e.stall(e.friends[0], 400);
      await e.run(3);
      if (e.game.s.players[0].holding) wrong('he still has it');
      if (e.game.s.kit[0].grenades !== 3) wrong(`${3 - e.game.s.kit[0].grenades} grenades went with it`);
      for (const f of e.friends) if (heard(f, /^projectile .*bottle/) !== 1) wrong(`friend ${f.n} saw ${heard(f, /^projectile .*bottle/)} bottles fly`);
      if (e.friends[0].shots.length) wrong(`his own machine showed a ${e.friends[0].shots[0].weapon} that he never threw`);
    },
  },
  /** Weapons are down. Whoever presses the trigger must not see or hear a shot. Then they are up again. */
  truce: {
    mission: plain({ weapons: ['pistol', 'pumpShotgun'] }), most: 0.2,
    async play(e, wrong) {
      put(e, 0, [0, 0, 0]); put(e, 1, [6, 0, 0]);
      await begin(e, { 0: (t) => ({ buttons: t % 12 < 4 ? B.fire : 0 }) });
      await e.run(1);
      const before = e.friends[0].shots.length;
      if (!before) wrong('he cannot shoot at all');
      e.game.runtime.act({ weaponsLowered: true, allowRaise: false });
      await e.run(0.7);
      const from = e.friends[0].shots.length, rounds = e.game.s.players[0].ammo;
      if (!e.friends.every((f) => f.snapshot!.weaponsLowered)) wrong('not everybody knows that weapons are down');
      await e.run(2);
      if (e.friends[0].shots.length > from) wrong(`${e.friends[0].shots.length - from} shots on his screen that nobody fired`);
      if (e.game.s.players[0].ammo !== rounds) wrong('rounds are gone');
      e.game.runtime.act({ weaponsLowered: false });
      await e.run(1.5);
      if (e.friends[0].shots.length === from) wrong('he cannot shoot any more');
      if (e.friends[0].shots.some((s, i) => !s.early && i > 2 && i < from)) wrong('some of his own shots came only from the server');
    },
  },
  /** A big moment brings in the three who are elsewhere, one of them with a line that is stuck. */
  gather: {
    crew: 4, most: 0.3,
    mission: {
      start: [0, 0, 30],
      areas: { field: polygon([[-40, -40], [40, -40], [40, 40], [-40, 40]], 0, 2), beyond: polygon([[60, -10], [80, -10], [80, 10], [60, 10]], 0, 2), spot: { center: [0, 0, 0], radius: 4 } } as Mission['areas'],
      course: { pieces: [{ id: 'mast', at: [0, 0, -14], blocks: [{ at: [0, 8, 0], half: [0.5, 8, 0.5] }], keys: [{ t: 2, turn: [0, 1.4, 0], ease: 'fall' }] }] },
      acts: [{ id: 'one', region: ['field'], beacon: null, quiet: true, done: () => true, big: { place: 'spot', steps: [
        { id: 'warning', matters: { on: 'mast', at: [0, 8, 0] }, stand: [[0, 0, 0], [2, 0, 0], [-2, 0, 0], [0, 0, 2]] },
        { id: 'hit', after: 5, matters: { on: 'mast', at: [0, 8, 0] }, actions: [{ piece: 'mast', do: 'start' }] },
        { id: 'back', after: 4, matters: { at: 'spot' }, lasts: 3 }] } }, { id: 'two', region: ['beyond'], beacon: null, quiet: true, done: () => false }] as unknown as Mission['acts'],
    },
    async play(e, wrong) {
      put(e, 0, [0, 0, 0]); put(e, 1, [20, 0, 30]); put(e, 2, [-20, 0, 30]); put(e, 3, [0, 0, 38]);
      // They run about elsewhere.
      await begin(e, { 1: (t) => ({ yaw: t / 20, moveY: 1 }), 2: (t) => ({ yaw: -t / 20, moveY: 1 }) });
      let stuck = false;
      await e.run(20, () => { if (!stuck && e.game.s.acts.big?.since) { stuck = true; e.time.at(e.time.now + 3300, () => e.stall(e.friends[3], 900)); } return e.game.runtime.big === 'warning'; });
      if (e.game.runtime.big !== 'warning') { wrong('it never begins'); return; }
      const t = e.time.now;
      await e.run(1);
      for (const f of e.friends) f.hand = () => ({});
      await e.run(1.5);
      for (const f of e.friends) {
        const p = e.game.s.players[f.n], times = heard(f, /^brought/);
        if (times !== 3) wrong(`friend ${f.n} heard ${times} of 3 times that somebody is brought`);
        if (f.brought < t - 700 && f.n) wrong(`friend ${f.n} was not told that he was put somewhere`);
        // Whoever keeps on running has left it again by now, and that is his right.
        if (f.n === 3 && flat(p.position, [0, 0, 0]) > 5) wrong(`friend 3 stands ${flat(p.position, [0, 0, 0]).toFixed(0)} m away from it`);
        if (far(f.me!.position, p.position) > 0.6) wrong(`friend ${f.n} believes to be ${far(f.me!.position, p.position).toFixed(1)} m from where he is`);
        if (f.snapshot!.course?.gaze?.step !== 'warning') wrong(`friend ${f.n} is not led to it`);
      }
      await e.run(9);
      const starts = e.friends.map((f) => f.snapshot!.course!.starts[0] - f.snapshot!.players[0].clock!), poses = e.friends.map((f) => { const c = f.level.world.course!; return c.pose(0, e.game.s.time + (e.room['tick'] - e.game.s.time)).p.map((v) => v.toFixed(2)).join(); });
      if (new Set(poses).size > 1) wrong(`the mast lies in ${new Set(poses).size} places, ${starts}`);
    },
  },
  /** The slab under both of them breaks, and an edge opens just as he jumps for it. */
  ground: {
    mission: { start: [0, 20, 3], course: { ...gap, pieces: [...gap.pieces!, { id: 'slab', at: [0, 20, -2], blocks: [{ at: [0, -0.2, 0], half: [4, 0.2, 2] }], keys: [] }], edges: [gap.edges![0], { ...gap.edges![1], shut: true }] } }, most: 0.3,
    async play(e, wrong) {
      put(e, 0, [0, 20, -1.5]); put(e, 1, [2, 20, -1.5]);
      await begin(e, { 0: () => ({ yaw: 0 }), 1: () => ({ yaw: 0 }) });
      await e.run(0.5);
      e.game.runtime.act({ piece: 'slab', do: 'remove' } as never);
      // It is told 0.4 s ahead.
      await e.run(0.75);
      const p = e.game.s.players[0], mine = e.friends[0].me!;
      if (p.position[1] > 19.95) wrong('he does not fall');
      if (Math.abs(mine.position[1] - p.position[1]) > 3) wrong(`he believes to be ${(mine.position[1] - p.position[1]).toFixed(1)} m above`);
      await e.run(1);
      put(e, 0, [0, 20, 3]); put(e, 1, [2, 20, 3]);
      e.game.s.players[0].velocity = [0, 0, 0];
      e.friends[0].steps = 0;
      e.friends[0].hand = () => ({});
      await e.run(1.6);
      e.friends[0].steps = 0;
      e.friends[0].hand = (t) => (t < 40 ? { moveY: 1, buttons: run(t) } : {});
      await e.run(0.75);
      e.game.runtime.act({ course: 'far', open: true } as never);
      await e.run(2);
      const q = e.game.s.players[0], own = e.friends[0].me!;
      if ((q.stunt?.kind ?? '') !== (own.stunt?.kind ?? '')) wrong(`the server says ${q.stunt?.kind ?? 'falling'}, he believes ${own.stunt?.kind ?? 'falling'}`);
    },
  },
};

export async function moment(name: string, ping: number, seed = 1) {
  const { mission, crew = 2, most = 0.3, play } = MOMENTS[name], e = new Evening(LINES[ping], seed, { mission: arena(mission) }), wrong: string[] = [], say = (what: string) => { if (!wrong.includes(what)) wrong.push(what); };
  let worst = 0;
  try {
    await e.arrive('arena');
    for (let i = 1; i < crew; i++) await e.arrive();
    await play(e, say);
    for (const f of e.friends) for (const p of f.pulls) if (!['put somewhere', 'dead'].includes(p.why)) { worst = Math.max(worst, p.metres); if (p.metres > most) say(`friend ${f.n} is pulled by ${p.metres.toFixed(2)} m, ${p.why}: ${p.first?.slice(0, 260)}`); }
    // Nothing in the game changes his speed by 18 m/s from one picture to the next.
    for (const f of e.friends) for (const w of f.worst) if (w.jerk > 0.3) say(`the picture of friend ${f.n} jerks by ${w.jerk.toFixed(2)} m, ${w.what}`);
  } catch (error) { say((error as Error).stack!.split('\n').slice(0, 5).join(' ')); }
  e.end();
  return { wrong, worst };
}

if (import.meta.url === new URL(process.argv[1], 'file://').href) {
  const args = process.argv.slice(2), pings = /^\d+$/.test(args[0] ?? '') ? [+args.shift()!] : [80, 150];
  for (const name of args.length ? args : Object.keys(MOMENTS)) for (const ping of pings) { const { wrong, worst } = await moment(name, ping); console.log(`${name} ${ping} ms: ${wrong.length ? '\n  ' + wrong.join('\n  ') : 'good'} (worst ${worst.toFixed(2)} m)`); }
  process.exit(0);
}
