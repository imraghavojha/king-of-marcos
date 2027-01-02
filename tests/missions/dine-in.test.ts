import { thumb } from '../fixtures/thumb.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { later } from '../sim/clock.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { anim as A } from '../../src/sim/state.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { problems } from '../../src/sim/population.ts';
import { poses } from '../../src/sim/roles.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Lens, sight } from '../../tools/lab/view.ts';
import { mattersNow } from '../../src/lab/adapter.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { cloudy } from '../../content/missions/03-dine-in/boss.ts';
import { free } from '../../content/missions/03-dine-in/hall.ts';
import { lines, questions } from '../../content/missions/03-dine-in/lines.ts';
import { group, scenes } from '../../content/missions/03-dine-in/life.ts';
import { beside, down, lane as laneOf, leaks, stew, stoves, areas, bay, bowls, depthOf, eaters, glow, HEAD, indoors, leavers, letter, nets, room, speaker, till, tooth, wagon, doors, laundry, tins, counted, GAP, HOOK } from '../../content/missions/03-dine-in/places.ts';
import { BOWLS, bowl, goes, kitchen, served, wanted, type Bowl } from '../../content/missions/03-dine-in/kitchen.ts';
import { asked, KNOWS, POST, warmProps } from '../../content/missions/03-dine-in/fires.ts';
import { BOILS } from '../../content/missions/03-dine-in/chores.ts';
import { PUSH } from '../../content/missions/03-dine-in/boy.ts';
import { waiting, along, BELT, heading } from '../../content/missions/03-dine-in/ride.ts';
import { T } from '../../content/missions/03-dine-in/sign.ts';
import { askRound, how, over, plan, spoons, credit } from '../../content/missions/03-dine-in/table.ts';
import { needs } from '../../content/missions/03-dine-in/voice.ts';
import { handed } from './handed.ts';

// Mission 3 in the real taco place. One test for every way supper can go, the wrong ones included.
const level = await levelFor('03-dine-in');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
/** Everybody says at once whatever he wants to say, so that a test can hear who that is. `voices`: one after the other, as in the game. */
const start = (players = 1, seed = 3, voices = false) => { const g = new Game({ seed, mission: '03-dine-in', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level()); if (!voices) g.s.counters['mouth/off'] = 1; return g; };
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const line = (events: SimEvent[], a: object) => events.some((e) => e.type === 'line' && 'line' in a && e.id === a.line);
const deep = (() => { const a = room(0, 0), b = room(0, 1); return Math.atan2(a[0] - b[0], a[2] - b[2]); })();
const across = (p: Vec3) => { const o = room(0, 0), e = room(1, 0); return (p[0] - o[0]) * (e[0] - o[0]) + (p[2] - o[2]) * (e[2] - o[2]); };
type Head = 'nod' | 'shake' | 'still';
/** What one guest does with every question. Left out: nothing at all. */
interface Guest { say?(ask: string): Head; eats?: true; look?: Vec3; stays?: Vec3; buttons?(t: number): number; walk?: (g: Game, i: number) => { yaw: number } | null }
/** Plays supper with these guests until something is true. Everybody sits down first, on the long bench. */
function dine(g: Game, seconds: number, guests: Guest[], until?: (e: SimEvent[]) => boolean) {
  const events: SimEvent[] = [];
  let asked = -999, ask = '';
  for (let k = 0; k < seconds * 30; k++) {
    g.s.players.forEach((p, i) => {
      const who = guests[i] ?? {}, t = g.s.time - asked, talk = who.say?.(ask) ?? 'still';
      if (who.stays) { p.position = [who.stays[0], g.world.groundHeight(who.stays[0], who.stays[2], who.stays[1] + 0.6), who.stays[2]]; p.velocity = [0, 0, 0]; delete p.stunt; }
      const face = who.look ?? HEAD, aims = Math.hypot(face[0] - p.position[0], face[2] - p.position[2]) > 0.6;
      let yaw = p.stunt || who.stays ? (aims ? Math.atan2(p.position[0] - face[0], p.position[2] - face[2]) : deep) : deep, pitch = 0, moveY = 0, buttons = who.buttons?.(g.s.time) ?? 0;
      if (!who.stays && !who.walk && (!p.stunt || depthOf(p.position) < -5.4 - (i >> 1) * 1.4) && !over(ctx(g))) { moveY = 1; const door = room(i % 2 ? -1.11 : -1.99, -8.5), wide = Math.abs(across(p.position) - (i % 2 ? -1.11 : -1.99)) > 0.25; yaw = p.stunt || !wide ? deep : Math.atan2(p.position[0] - door[0], p.position[2] - door[2]); }
      const w = who.walk?.(g, i);
      if (w) { yaw = w.yaw; moveY = 1; }
      if (ask && t > 75 && t < 115) { if (talk === 'nod') pitch = Math.sin((t - 75) / 4) * 0.2; if (talk === 'shake') yaw += Math.sin((t - 75) / 4) * 0.3; }
      if (who.eats && g.s.time % 90 < 3) buttons |= Button.use;
      p.health = 100;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY, yaw, pitch, buttons, weaponSlot: 0 });
    });
    const now = g.tick().events;
    events.push(...now);
    for (const e of now) if (e.type === 'line') { const q = Object.entries(questions).find(([, v]) => 'line' in v.ask && v.ask.line === e.id); if (q || ('line' in lines.door && lines.door.line === e.id)) { ask = q?.[0] ?? 'door'; asked = g.s.time; } }
    if (until?.(events)) break;
  }
  return events;
}
/** Everybody just inside the door, a step from the benches. */
function inside(players = 1, seed = 3, voices = false) {
  const g = start(players, seed, voices);
  g.s.players.forEach((p, i) => { const at = room(-2 + (i % 2) * 1.25, -8.9 - (i >> 1) * 0.8); p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.5), at[2]]; });
  return g;
}
const honest = (ask: string): Head => (ask === 'all' || ask === 'terms' ? 'shake' : 'nod'), ended = (e: SimEvent[]) => said(e, 'truce/over') || said(e, 'truce/broken');
const count = (g: Game, group: RegExp, awake = false) => { const a = g.s.army, v = a.view; let n = 0; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && group.test(a.groups[a.group[i]] ?? '') && (!awake || !v.pose[i])) n++; return n; };

test('a camp of three hundred lets you through, and everybody in it has room to stand', () => {
  const g = start();
  assert.deepEqual(problems(g), []);
  assert.ok(g.s.army.view.count > 250 && g.s.army.view.count < 330, String(g.s.army.view.count));
  assert.equal(count(g, /./, true), 0, 'somebody is not in a pose');
});

test('the company waits for a long time: now and then one of them sees to his boot, drinks or has a word, never a sergeant, and at a shot they are there', () => {
  const g = start(), a = g.s.army, v = a.view, file = [...Array(v.count).keys()].filter((i) => /^company/.test(a.groups[a.group[i]] ?? '')), was = file.map((i) => [v.x[i], v.z[i], v.yaw[i]]), did = new Set<number>();
  let most = 0;
  const stands: Vec3 = [2666, -32.3, -398], hands = () => (v as unknown as { gesture?: Uint8Array }).gesture;
  for (let t = 0; t < 60 * 30; t++) { stay(g, 1 / 30, [stands]); const now = file.filter((i) => hands()?.[i]); now.forEach((i) => did.add(i)); most = Math.max(most, now.length); }
  assert.equal(ctx(g).id, 'among');
  assert.equal(file.length, 32);
  assert.ok(did.size >= 8 && did.size < 28, `${did.size} of them in a minute`);
  assert.ok(most >= 2 && most <= 8, `${most} at once`);
  assert.ok(file.every((i) => UNITS[v.unit[i]] !== 'sergeant' || !did.has(i)));
  file.forEach((i, n) => assert.ok(Math.hypot(v.x[i] - was[n][0], v.z[i] - was[n][1]) < 0.3 && v.pose[i] === 3, `man ${n} has left his place`));
  stay(g, 0.2, [stands], Button.fire);
  stay(g, 6, [stands]);
  assert.ok(file.every((i) => !hands()?.[i]), 'somebody still sees to his boot');
});
test('nobody says a word: the spoons go down one after the other, and the last one ends it', () => {
  const g = inside(), seen = new Set<number>(), events = dine(g, 100, [{}], (e) => (seen.add(spoons(ctx(g))), ended(e)));
  assert.equal(how(ctx(g)), 'spoons');
  assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(line(events, lines.silence) && said(events, 'truce/over'));
});
test('when the table breaks up, the picture stays what it was until the roof groans, and questions nobody hears do not begin', () => {
  for (const at of ['count', 'boy', 'knock']) {
    const g = inside(2), lasts: Record<string, number> = {};
    dine(g, 100, [{}, {}], () => {
      // His patience is at an end in the middle of this question.
      if (ctx(g).big === at && (g.s.counters['tb/q0'] !== undefined || at !== 'count')) g.s.counters.unease = 9;
      if (g.s.counters['tb/end'] !== undefined) lasts[ctx(g).big] = (lasts[ctx(g).big] ?? 0) + 1;
      return (lasts.groan ?? 0) > 3;
    });
    assert.ok(lasts.groan > 3 && lasts[at] > 25 && lasts[at] < 45, JSON.stringify([at, lasts]));
    for (const id of ['count', 'boy', 'knock', 'terms']) if (id !== at) assert.ok((lasts[id] ?? 0) <= 5, `${at}: ${JSON.stringify(lasts)}`);
  }
});
test('whoever stands in the dead end by the cabinets is back at the table before the roof groans, and nobody who walks past it', () => {
  for (const [from, moved] of [[room(-2.8, -0.35), true], [room(-3, -1.3), false]] as const) {
    const g = inside(2), p = g.s.players[0];
    let brought = 0;
    dine(g, 60, [{}, {}], () => ctx(g).big === 'knock');
    p.position = [from[0], g.world.groundHeight(from[0], from[2], from[1] + 0.5), from[2]];
    p.velocity = [0, 0, 0];
    delete p.stunt;
    // He stands there and does nothing. The other one goes on as before.
    for (let k = 0; k < 150; k++) { g.s.players.forEach((q) => g.input(q.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: deep, pitch: 0, buttons: 0, weaponSlot: 0 })); brought += g.tick().events.filter((e) => e.type === 'brought' && e.player === p.id).length; }
    assert.equal(brought, moved ? 1 : 0, `${moved}: ${ctx(g).big}`);
    assert.ok(depthOf(p.position) < -1, String(depthOf(p.position)));
  }
});
test('wherever somebody is put who has wandered off, he sees the table and does not look at it through the front of the house', () => {
  const g = inside();
  dine(g, 20, [{}], () => ctx(g).big === 'seat');
  const p = g.s.players[0], [table] = mattersNow(g);
  for (const at of beside) for (const turn of [-0.3, 0, 0.3]) {
    const yaw = Math.atan2(at[0] - table.middle[0], at[2] - table.middle[2]) + turn, lens = new Lens(g.world);
    p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.5), at[2]];
    p.velocity = [0, 0, 0];
    delete p.stunt;
    g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: -0.1, buttons: 0, weaponSlot: 0 });
    const { snapshot } = g.tick();
    let eye = lens.step(snapshot, p, [yaw, -0.1]);
    for (let k = 0; k < 30; k++) eye = lens.step(snapshot, p, [yaw, -0.1]);
    assert.ok(sight(g.world, eye, p, table).reached > 0.65 && indoors(eye.at), `${beside.indexOf(at)}, turned ${turn}: ${sight(g.world, eye, p, table).reached.toFixed(2)}`);
  }
});
test('the truth, a clean bowl and a no: he understands, and most of the room goes on eating', () => {
  const g = inside(), events = dine(g, 90, [{ say: honest, eats: true }], ended);
  assert.equal(how(ctx(g)), 'refused');
  assert.ok(line(events, questions.loaded.yes) && line(events, questions.road.yes) && line(events, questions.all.no) && line(events, lines.refused));
  assert.ok(spoons(ctx(g)) <= 2, `${spoons(ctx(g))} spoons down`);
  dine(g, 22, [{ stays: room(3, -1.4) }]);
  assert.ok(count(g, /^eater/, true) <= 2, 'they had made up their minds');
  assert.ok(count(g, /^eater/) >= 6, 'whoever kept his seat is out of the way of it');
});
test('no answer to the last question is an answer, and never having sat down is one too', () => {
  const g = inside(), events = dine(g, 90, [{ say: (q) => (q === 'terms' ? 'still' : honest(q)), eats: true }], ended);
  assert.equal(how(ctx(g)), 'silent');
  assert.ok(line(events, questions.terms.none) && said(events, 'truce/over'));
  const late = start();
  enterAct(late, late.mission.acts!.findIndex((a) => a.id === 'house'));
  dine(late, 5, [{ stays: room(3, -4) }]);
  assert.equal(how(ctx(late)), 'late');
  assert.equal(count(late, /^eater/, true), count(late, /^eater/), 'nobody has eaten with him, so nobody stays seated');
});
test('nearly away: everybody says yes, he puts the pen down, and then he hears the roof', () => {
  const g = inside(), events = dine(g, 90, [{ say: (a) => (a === 'terms' ? 'nod' : honest(a)), eats: true }], ended);
  assert.equal(how(ctx(g)), 'deal');
  assert.ok(line(events, lines.deal) && said(events, 'truce/broken'));
  assert.ok(said(dine(g, 11, [{}]), 'sign/through'), 'it comes all the same');
});
test('a lie he can check costs two spoons, a lie nobody contradicts costs none', () => {
  const lied = inside(), told = inside();
  dine(lied, 60, [{ say: (a) => (a === 'loaded' ? 'shake' : 'still') }], (e) => said(e, 'answer/no'));
  dine(told, 60, [{ say: (a) => (a === 'loaded' ? 'nod' : 'still') }], (e) => said(e, 'answer/yes'));
  assert.ok(lied.s.counters.unease - told.s.counters.unease > 1.9);
  const g = inside(), before = dine(g, 90, [{ say: (a) => (a === 'all' ? 'nod' : a === 'others' ? 'shake' : 'nod') }], (e) => said(e, 'big/terms'));
  assert.ok(line(before, questions.all.yes) && line(before, questions.others.no) && !line(before, lines.self));
  assert.equal(g.s.counters['tb/told'], undefined, 'he does not know that there is anybody else');
});
test('"nobody else" and "somebody is waiting": alone you contradict yourself, together each other', () => {
  const g = inside(), events = dine(g, 90, [{ say: () => 'nod', eats: true }], ended);
  assert.ok(line(events, lines.self) && !line(events, lines.apart));
  const two = inside(2), both = dine(two, 90, [{ say: () => 'nod', eats: true }, { say: () => 'nod', eats: true }], ended);
  assert.ok(line(both, lines.apart) && !line(both, lines.self));
  assert.equal(two.s.counters['tb/told'], 1);
});
test('a hand that moves is seen, and a gun that is drawn ends it at once', () => {
  const g = inside();
  dine(g, 8, [{}], (e) => said(e, 'ask/0'));
  const was = g.s.counters.unease ?? 0, t = g.s.time, twitch = dine(g, 1, [{ buttons: (k) => (k - t < 9 ? Button.fire : 0) }]);
  assert.ok(said(twitch, 'hand/0') && line(twitch, lines.hand) && !ended(twitch));
  assert.ok(g.s.counters.unease > was + 1.3);
  const drawn = dine(g, 2, [{ buttons: () => Button.aim }], ended);
  assert.equal(how(ctx(g)), 'drawn');
  assert.ok(said(drawn, 'truce/broken') && line(drawn, lines.drawn) && !g.s.weaponsLowered);
  assert.ok(!ctx(g).boss('quartermaster'), 'nobody has had time to get up yet');
});
test('while he writes he does not see the hand', () => {
  const g = inside();
  dine(g, 30, [{ say: honest }], (e) => said(e, 'ledger/tally'));
  const t = g.s.time;
  assert.ok(!said(dine(g, 1, [{ buttons: (k) => (k - t < 9 ? Button.fire : 0) }]), 'hand/0'));
});
test('looking somewhere else while he asks: he says so', () => {
  const g = inside(), events = dine(g, 30, [{ look: room(6, -6) }], (e) => line(e, lines.eyes));
  assert.ok(line(events, lines.eyes));
});
test('four spoonfuls each, and with every one somebody goes on eating', () => {
  const g = inside();
  dine(g, 20, [{}], () => spoons(ctx(g)) >= 2);
  const was = spoons(ctx(g)), events = dine(g, 9, [{ eats: true }]);
  assert.ok(said(events, 'bowl/0') && said(events, 'spoon/up') && spoons(ctx(g)) < was);
  dine(g, 12, [{ eats: true }]);
  assert.ok(g.s.counters['bites/0'] <= 4);
});
test('out of the front door in the middle of it: he is called, nobody fetches him, and supper is soon over', () => {
  const g = inside(), porch = areas.porch.center;
  dine(g, 6, [{}]);
  const events = dine(g, 30, [{ stays: porch }], (e) => said(e, 'truce/end') || said(e, 'supper/spoons') || said(e, 'supper/silent'));
  assert.ok(line(events, lines.stay) && !events.some((e) => e.type === 'brought'));
  assert.ok(over(ctx(g)) || how(ctx(g)), 'they wait for him for ever');
});
test('two of you: one says the other is washing hands, and the cook is out before the soup is cold', () => {
  const g = inside(2), pin = areas.ice.center;
  dine(g, 5, [{}, {}]);
  const at: Vec3 = [pin[0], pin[1] - 0.8, pin[2]], asked = dine(g, 25, [{ say: () => 'nod', eats: true }, { stays: at }], (e) => line(e, questions.absent.yes));
  assert.ok(line(asked, questions.absent.ask) && line(asked, questions.absent.yes));
  assert.ok(!asked.some((e) => e.type === 'brought' && e.player === 1), 'he asks before he sends somebody');
  const events = dine(g, 16, [{ say: () => 'nod', eats: true }, { stays: at, buttons: () => Button.use }], ended);
  assert.equal(how(ctx(g)), 'slipped');
  assert.ok(line(events, lines.slipped));
  assert.ok(free(ctx(g)), 'she is still in there');
});
test('one of you says no, he is not washing hands: he is told so, it costs, and nobody puts him anywhere', () => {
  const g = inside(2), pin = areas.ice.center;
  dine(g, 5, [{}, {}]);
  const events = dine(g, 25, [{ say: (a) => (a === 'absent' ? 'shake' : 'still') }, { stays: [pin[0], pin[1] - 0.8, pin[2]] }], (e) => line(e, lines.kitchen));
  assert.ok(line(events, lines.kitchen) && !events.some((e) => e.type === 'brought' && e.player === 1) && !free(ctx(g)));
});
test('three and four people are each asked something of their own', () => {
  for (const n of [2, 3, 4]) {
    const asked = plan(n).flat(), whom = new Set(asked.map(([, i]) => i));
    for (let i = 0; i < n; i++) assert.ok(whom.has(i), `${i} of ${n} is never asked`);
    assert.equal(new Set(asked.map(([q]) => q)).size, asked.length);
  }
  const g = inside(4), events = dine(g, 130, Array.from({ length: 4 }, () => ({ say: honest, eats: true })), ended);
  assert.ok(g.s.players.every((_, i) => said(events, 'ask/' + i)));
  assert.ok(g.s.players.every((_, i) => g.s.counters['sat/' + i] !== undefined), 'not everybody found a seat');
  assert.equal(how(ctx(g)), 'refused');
});

test('the sign: it leans, lies down on the roof, comes through and tears loose, and nobody has to die under it', () => {
  const g = inside(), clear = room(3, -1.4);
  dine(g, 20, [{ buttons: (t) => (t > 200 ? Button.aim : 0) }], ended);
  const at: Record<string, number> = {}, from = g.s.time, hurt: SimEvent[] = [];
  const events = dine(g, 26, [{ stays: clear }], (e) => { for (const x of e) if (x.type === 'mission' && at[x.phase] === undefined) at[x.phase] = (g.s.time - from) / 30; return said(e, 'big/over'); });
  for (const e of events) if (e.type === 'playerHurt') hurt.push(e);
  assert.ok(at['sign/lean'] < at['sign/roof'] && at['sign/roof'] < at['sign/through'] && at['sign/through'] < at['sign/down'], JSON.stringify(at));
  assert.ok(at['sign/roof'] > 6, 'there is a warning of three seconds, after everybody has finished his sentence');
  assert.ok(T.through - T.roof >= 3.5 && T.tears - T.through >= 3.5, 'whoever looked elsewhere needs up to 2.3 s to turn round');
  assert.ok(said(events, 'big/over') && ctx(g).id !== 'among');
  assert.equal(hurt.length, 0);
  // It lies where the table was, and the sky is over it.
  const c = g.world.course!, pose = c.pose(c.piece('sign'));
  assert.ok(Math.abs(depthOf(pose.p) + 6.5) < 2, String(depthOf(pose.p)));
  assert.equal(g.world.covered(...room(-1, -5, 3), ...room(-1, -5, 9)), false, 'the roof is still there');
});
test('the sign: as long as it comes down nobody within eight metres is awake, whoever was at the table', () => {
  for (const n of [1, 4]) {
    const g = inside(n), near = new Map<string, number>();
    dine(g, 130, Array.from({ length: n }, () => ({ say: honest, eats: true })), ended);
    assert.ok(ctx(g).person('boy'), 'the boy was never brought, and nobody with him');
    let ticks = 0;
    for (let t = 0; t < 26 * 30 && ctx(g).big !== 'over'; t++) {
      stay(g, 1 / 30, g.s.players.map((_, i) => room(3, -1.4 - i)));
      if (!['groan', 'roof', 'through', 'down', 'look back'].includes(ctx(g).big)) continue;
      ticks++;
      const a = g.s.army, v = a.view, awake = new Set<string>();
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && g.s.players.some((p) => apart(p.position, [v.x[i], v.y[i], v.z[i]]) < 8)) awake.add(a.groups[a.group[i]]);
      for (const k of awake) near.set(k, (near.get(k) ?? 0) + 1);
    }
    assert.ok(ticks > 300, `only ${ticks} ticks of it were looked at`);
    // Those who fall in with the roof need a moment until they sit. They are part of the picture.
    assert.ok((near.get('riggers') ?? 0) <= 45, `riggers for ${near.get('riggers')} ticks`);
    near.delete('riggers');
    assert.deepEqual([...near], [], String(n));
    stay(g, 14, g.s.players.map((_, i) => room(3, -1.4 - i)));
    assert.ok(g.s.counters['boy/loose'] !== undefined, 'afterwards he is one of them again');
  }
});
test('the roof comes in: everybody in the hall jumps, eater4 pulls eater3 down, nobody gets between you and the hole, and all have their seats again before the rest of it falls', () => {
  const spots = [room(3, -1.4), room(2.6, -3.2), room(1.9, -0.9), room(3, -5.2)], hole = room(-0.4, -5.8);
  /** Metres beside the straight way from a place to the hole. */
  const beside = (p: Vec3, from: Vec3) => { const x = hole[0] - from[0], z = hole[2] - from[2], k = Math.max(0, Math.min(1, ((p[0] - from[0]) * x + (p[2] - from[2]) * z) / (x * x + z * z))); return Math.hypot(p[0] - from[0] - x * k, p[2] - from[2] - z * k); };
  for (const kind of ['refused', 'drawn'] as const) {
    const g = inside(), a = g.s.army, v = a.view, name = (i: number) => a.groups[a.group[i]] ?? '', where = (i: number): Vec3 => [v.x[i], v.y[i], v.z[i]];
    if (kind === 'refused') dine(g, 100, [{ say: honest, eats: true }], ended);
    else dine(g, 20, [{ buttons: (t) => (t > 200 ? Button.aim : 0) }], ended);
    dine(g, 20, [{ stays: spots[0] }], () => ctx(g).piece('sign') > T.roof - 0.1);
    const hall = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && /^eater/.test(name(i)) && v.pose[i] !== 7), seats = new Map(hall.map((i) => [i, where(i)])), seen = new Map(hall.map((i) => [i, new Set<number>()])), life = new Map(hall.map((i) => [i, a.hp[i]]));
    assert.ok(hall.length >= 7, `${kind}: ${hall.length} men in the hall`);
    dine(g, 9, [{ stays: spots[0] }], () => {
      const t = ctx(g).piece('sign');
      for (const [i, s] of seen) {
        if (!(a.hp[i] > 0)) continue;
        if (t < T.roof + 1.5) s.add(v.anim[i]);
        if (t < T.through) assert.equal(a.hp[i], life.get(i), `${kind}: ${name(i)} is hurt before the sign is there`);
        for (const from of spots) { const now = beside(where(i), from); assert.ok(now > 0.75 || now > beside(seats.get(i)!, from) - 0.1, `${kind}: ${name(i)} stands in the way at ${t.toFixed(1)} s, ${now.toFixed(2)} m beside it`); }
      }
      return t >= T.down;
    });
    const who = (n: number) => seen.get(hall.find((i) => name(i) === 'eater' + n)!)!, does = (...anims: number[]) => [...seen.values()].filter((s) => anims.some((x) => s.has(x))).length;
    assert.equal(does(A.flinch, A.knockdown), hall.length, `${kind}: all of them jump`);
    assert.ok(does(A.knockdown) >= 1 && does(A.cower) >= 3, `${kind}: ${does(A.knockdown)} over, ${does(A.cower)} covered`);
    assert.ok(who(4).has(A.grab) && who(3).has(A.cower), `${kind}: he pulls him down`);
    for (const [i, seat] of seats) if (a.hp[i] > 0) assert.ok(apart(where(i), seat) < 0.3, `${kind}: ${name(i)} is ${apart(where(i), seat).toFixed(2)} m from his seat when the rest falls`);
  }
});
test('somebody who stays under it is hurt, and plays on from beside it', () => {
  const g = inside(), under = room(-1.4, -4.6);
  dine(g, 20, [{ buttons: (t) => (t > 200 ? Button.aim : 0) }], ended);
  const events = dine(g, 19, [{ stays: under }]);
  assert.ok(events.some((e) => e.type === 'playerHurt'));
});

test('a shot in the car park: they fight, he says leave them, and supper is served', () => {
  const g = start();
  const events = dine(g, 12, [{ stays: [2700, -32.2, -380], buttons: (t) => (t % 10 ? 0 : Button.fire) }]);
  assert.ok(said(events, 'camp/rude') && line(events, lines.rude) && ctx(g).id === 'among');
  assert.ok(count(g, /^(pikes|guard)$/, true) > 0);
  const p = g.s.players[0], at = room(-2, -8.9);
  p.position = at;
  const table = dine(g, 10, [{}]);
  assert.ok(line(table, lines.seatRude) && spoons(ctx(g)) >= 3 && g.s.weaponsLowered);
  assert.equal(count(g, /^(pikes|guard|door|hunt)$/, true), 0, 'they have not been called off');
});
test('through the kitchen he is a guest as well', () => {
  const g = start();
  const events = dine(g, 3, [{ stays: room(0.4, 5) }]);
  assert.ok(said(events, 'kitchen') && g.s.weaponsLowered);
  assert.ok(line(events, lines.helpBack));
});
test('supper begins wherever in the house somebody stops, and puts nobody on a bench', () => {
  for (const [where, buttons] of [[room(0, -8.6), 0], [room(0.4, 5), 0], [room(0, -8.6), Button.aim]] as const) {
    const g = inside();
    enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'supper'));
    const events = dine(g, 18, [{ stays: where, buttons: () => buttons }], (e) => said(e, 'big/seat'));
    assert.ok(said(events, 'big/seat') && !events.some((e) => e.type === 'brought'), 'he stands there for ever');
  }
});
test('the man at the door teaches the nod, and knows one from the other', () => {
  for (const [head, answer] of [['nod', lines.doorYes], ['shake', lines.doorNo], ['still', lines.doorNone]] as const) {
    const g = start(), events = dine(g, 14, [{ stays: areas.porch.center, look: HEAD, say: () => head }], (e) => said(e, 'door/told'));
    assert.ok(line(events, lines.door) && line(events, answer), head);
    assert.equal(ctx(g).id, 'among');
  }
});
test('whoever walks off is fetched by riders and set down again, from the camp and from the fight', () => {
  const g = start(), away: Vec3 = [2800, -31.7, -500];
  const events = dine(g, 7, [{ stays: away }], (e) => said(e, 'stray/back'));
  assert.ok(line(events, lines.back) && said(events, 'stray/back') && events.some((e) => e.type === 'brought'));
  assert.ok(Math.hypot(g.s.players[0].position[0] - areas.booth.center[0], g.s.players[0].position[2] - areas.booth.center[2]) < 40);
  enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'house'));
  const fight = dine(g, 7, [{ stays: away }], (e) => said(e, 'stray/back'));
  assert.ok(said(fight, 'stray/back') && line(fight, lines.back2));
});

/** After supper, with him behind his flour. */
function fight(players = 1) {
  const g = start(players);
  enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'house'));
  dine(g, 6, g.s.players.map((_, i) => ({ stays: room(2.5 + i * 0.7, -4 - i) })));
  assert.ok(ctx(g).boss('quartermaster'));
  return g;
}
test('he counts what is in the gun, stays where no bullet comes, and comes out when it is empty', () => {
  const g = fight(), p = g.s.players[0], at = { stays: room(2.5, -4) };
  p.ammo = 7;
  dine(g, 0.2, [at]);
  assert.equal(g.s.counters.host, 1);
  for (const [left, says] of [[5, lines.five], [2, lines.two]] as const) { p.ammo = left; assert.ok(line(dine(g, 2.2, [at]), says), String(left)); }
  const v = g.s.army.view, i = v.id.indexOf(ctx(g).boss('quartermaster')!.id);
  assert.ok(g.world.covered(...room(-1.5, -5, 1.5), v.x[i], v.y[i] + 1.2, v.z[i]), 'he can be shot from the table');
  assert.ok(!g.world.covered(...room(3, -2, 1.5), v.x[i], v.y[i] + 1.2, v.z[i]), 'nobody can get round him');
  p.ammo = 0;
  p.reserve = 0;
  const events = dine(g, 3, [at], (e) => said(e, 'host/out'));
  assert.ok(line(events, lines.none));
  assert.equal(+g.s.counters.host, 2);
});
test('when he comes out he comes out: off his corner, onto the floor, and towards you, wherever you stand', () => {
  for (const [x, d] of [[-4.8, 5.1], [3, -2], [-1.4, -0.3], [2.4, 5.3]] as const) {
    const g = fight(), at = { stays: room(x, d) };
    g.s.players[0].ammo = g.s.players[0].reserve = 0;
    dine(g, 6, [at], (e) => said(e, 'host/out'));
    assert.equal(+g.s.counters.host, 2, `${x} ${d}`);
    let stuck = 0;
    for (let k = 0; k < 8; k++) {
      dine(g, 1, [at]);
      const a = g.s.army, i = a.view.id.indexOf(ctx(g).boss('quartermaster')!.id);
      stuck = Math.max(stuck, a.jam[i]);
    }
    assert.ok(stuck < 100, `he walks on the spot at ${x} ${d}: ${stuck}`);
  }
});
const beaten = (g: Game, events: SimEvent[]) => said(events, 'host/beaten') && !ctx(g).boss('quartermaster');
test('a blocked exit from cover hands back to combat without moving him across the room', () => {
  const g = fight(), p = g.s.players[0], at = { stays: room(3, -4) };
  p.ammo = p.reserve = 0;
  dine(g, 6, [at], (e) => said(e, 'host/out'));
  const n = g.s.counters, v = g.s.army.view, id = ctx(g).boss('quartermaster')!.id;
  assert.ok(n['host/walks'] !== undefined);
  const i = v.id.indexOf(id), x = v.x[i], z = v.z[i];
  // The route timed out while he was still behind the trolley.
  n['host/walks'] -= 91;
  dine(g, 1 / 30, [at]);
  assert.equal(n['host/walks'], undefined);
  const j = v.id.indexOf(id);
  assert.ok(Math.hypot(v.x[j] - x, v.z[j] - z) < 0.3);
});
test('stepping back behind his flour he does not end up inside his own shield', () => {
  const g = fight();
  let same = 0, most = 0;
  dine(g, 40, [{ stays: room(3, -4) }], () => {
    const him = ctx(g).boss('quartermaster'), a = g.s.army, v = a.view, i = him ? v.id.indexOf(him.id) : -1;
    // The worst that can happen: one of them stands exactly where he wants to be.
    if (g.s.time % 300 === 0 && i >= 0) for (let j = 0; j < v.count; j++) if (a.hp[j] > 0 && a.groups[a.group[j]] === 'shields') { v.x[j] = v.x[i]; v.z[j] = v.z[i]; v.y[j] = v.y[i]; break; }
    let close = false;
    if (i >= 0) for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0 && Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i]) < 0.25) close = true;
    most = Math.max(most, (same = close ? same + 1 : 0));
    return false;
  });
  assert.ok(most < 45, `${most / 30} s in one place`);
});
test('his book in your hands: he gives up without a shot', () => {
  const g = fight(), book = areas.book.center, prop = () => g.s.props.find((p) => p.id === 'book')!;
  assert.ok(!prop().active, 'first he has to have come out once');
  dine(g, 40, [{ stays: room(3, -4) }], (e) => said(e, 'host/out'));
  dine(g, 0.1, [{ stays: room(3, -4) }]);
  assert.ok(prop().active);
  const events = dine(g, 9, [{ stays: [book[0], book[1] - 0.6, book[2]], buttons: () => Button.use }], (e) => said(e, 'host/beaten'));
  assert.ok(said(events, 'book/taken') && line(events, lines.ledger) && line(events, lines.bookBeaten) && beaten(g, events));
});
test('the strap: his cover comes down with him behind it', () => {
  const g = fight(), was = ctx(g).boss('quartermaster')!.health;
  assert.ok(g.runtime.activate(g.mission.props!.findIndex((q) => q.id === 'cutBand')));
  const events = dine(g, 1, [{ stays: room(2.5, -4) }]);
  assert.ok(said(events, 'cases/spill') && (ctx(g).boss('quartermaster')?.health ?? 0) < was - 100);
});
test('under half he opens the flour, and one shot into it is enough', () => {
  const g = fight(), a = g.s.army, i = a.view.id.indexOf(ctx(g).boss('quartermaster')!.id), at = { stays: room(3, -3) };
  g.s.counters.host = 2;
  g.s.counters['host/at'] = g.s.counters['host/came'] = g.s.time;
  a.hp[i] = a.max[i] * 0.5;
  const events = dine(g, 14, [at], (e) => said(e, 'dust/up'));
  assert.ok(said(events, 'dust/up') && line(events, lines.dust) && cloudy(ctx(g)));
  dine(g, 1.5, [at]);
  g.s.players[0].ammo = 7;
  const lit = dine(g, 4, [{ stays: room(2.4, 5.3), look: [g.s.counters['dust/x'], 0, g.s.counters['dust/z']], buttons: (t) => (t % 12 ? 0 : Button.fire) }], (e) => said(e, 'host/beaten'));
  assert.ok(said(lit, 'dust/lit') && beaten(g, lit) && line(lit, lines.beaten));
});

test('somebody who joins in the middle of any act sees the same place, and it goes on with him', () => {
  for (const act of ['among', 'supper', 'house', 'keys', 'lane', 'home']) {
    const g = act === 'supper' ? inside() : start();
    if (act !== 'supper' && act !== 'among') enterAct(g, g.mission.acts!.findIndex((a) => a.id === act));
    dine(g, 9, [act === 'supper' ? {} : { stays: act === 'house' || act === 'keys' ? room(3, -2.4) : areas.homeward.center }]);
    g.join({ id: 1, name: '', character: 'aadin' });
    if (act === 'supper') {
      const p = g.s.players[1];
      assert.ok(!g.world.blocked(...p.position, 0.31, 1.75), 'a late guest has room to stand');
    }
    const events = dine(g, act === 'supper' ? 90 : 4, [{}, {}], act === 'supper' ? ended : undefined);
    assert.equal(g.s.players.length, 2, act);
    if (act === 'supper') assert.ok(ended(events) && said(events, 'ask/1'), 'he is never asked anything');
  }
});
test('save and restore in the middle of every act: the same game goes on', () => {
  for (const act of ['among', 'supper', 'house', 'keys', 'lane', 'home']) {
    const g = act === 'supper' ? inside() : start();
    if (act !== 'supper' && act !== 'among') enterAct(g, g.mission.acts!.findIndex((a) => a.id === act));
    const guest = act === 'supper' ? { say: honest } : { stays: act === 'house' || act === 'keys' ? room(3, -2.4) : areas.homeward.center };
    dine(g, act === 'supper' ? 22 : 9, [guest]);
    const saved = g.save(), print = () => JSON.stringify([g.s.players.map((p) => p.position.map((v) => +v.toFixed(3))), g.runtime.id, g.runtime.big, spoons(ctx(g)), g.s.counters['tb/q0'], g.s.army.view.count]);
    dine(g, 6, [guest]);
    const first = print();
    g.restore(saved);
    dine(g, 6, [guest]);
    assert.equal(print(), first, act);
  }
});
test('it always ends in the net, alone and with four', () => {
  for (const n of [1, 4]) {
    const g = start(n);
    enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'home'));
    const events = dine(g, 66, g.s.players.map((_, i) => ({ stays: [areas.homeward.center[0] + i * 1.4, areas.homeward.center[1], areas.homeward.center[2]] as Vec3 })), (e) => said(e, 'complete'));
    assert.equal(events.filter((e) => e.type === 'mission' && e.phase === 'film/caught').length, 1);
    assert.ok(said(events, 'complete'));
  }
});
void eaters;

// ---- Life in the camp, content/missions/03-dine-in/life.ts
const at = (g: Game, p: Vec3): Vec3 => [p[0], g.world.groundHeight(p[0], p[2], p[1] + 1), p[2]];
/** Everybody stands where he is told, and presses what he is told to press. */
function stay(g: Game, seconds: number, spots: Vec3[] = [], buttons = 0, each?: () => void) {
  const events: SimEvent[] = [];
  for (let k = 0; k < seconds * 30; k++) {
    g.s.players.forEach((p, i) => {
      if (spots[i]) { p.position = at(g, spots[i]); p.velocity = [0, 0, 0]; }
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: buttons & Button.use ? (buttons & ~Button.use) | thumb(g, i) : buttons, weaponSlot: 0 });
    });
    events.push(...g.tick().events);
    each?.();
  }
  return events;
}
const slot = (g: Game, name: string) => { const a = g.s.army; for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === name) return i; return -1; };
const where = (g: Game, id: string, k = 0): Vec3 => { const i = slot(g, group(id, k)), v = g.s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
const apart = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** How many of a group stand along the front of the hall. */
const slotsAt = (g: Game, name: string, within: number) => { const a = g.s.army, v = a.view; let n = 0; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === name && apart([v.x[i], 0, v.z[i]], room(0, -14.5)) < within + 4) n++; return n; };
const part = (g: Game, id: string) => Object.keys(scenes.find((s) => s.id === id)!.parts)[g.s.counters['life/' + id] ?? 0];

/** Whoever sits, sits on something, and since 31 December that is solid. Only a seat of the stage counts, as high as a seat and right under him. */
const hisChair = (g: Game, [x, y, z]: Vec3) => { const b = g.world.boxes[g.world.stopped]; return b?.b === SET_ID && Math.hypot(b.panel.center[0] - x, b.panel.center[2] - z) < 0.5 && g.world.groundHeight(x, z, y + 0.7) - y < 0.6; };
test('life: thirteen situations go through all they do while nobody is anywhere near', () => {
  const g = start(), seen = new Map<string, Set<string>>();
  assert.equal(scenes.length, 13);
  assert.deepEqual(problems(g), []);
  const events = stay(g, 115, [], 0, () => {
    if (g.s.time % 15) return;
    for (const s of scenes) s.men.forEach((_, k) => { const i = slot(g, group(s.id, k)); if (i < 0) return; const v = g.s.army.view, p: Vec3 = [v.x[i], v.y[i], v.z[i]]; assert.ok(!g.world.blocked(...p, 0.2, 1.6) || (v.pose[i] === poses.indexOf('sit') && hisChair(g, p)), `${s.id} ${k} stands in something at ${p.map((x) => x.toFixed(1))}`); const key = group(s.id, k); if (!seen.has(key)) seen.set(key, new Set()); seen.get(key)!.add(`${v.pose[i]}/${v.anim[i]}`); });
  });
  for (const s of scenes) for (const k of s.parts.first.keys) if (k.cue) assert.ok(said(events, `life/${s.id}/${k.cue}`), `${s.id}: ${k.cue}`);
  // Each of them does at least two different things, and nobody has noticed that there is a player.
  for (const [who, what] of seen) assert.ok(what.size > 1, who + ' only does ' + [...what]);
  assert.equal(count(g, /^life/, true), 0);
  assert.equal(count(g, /^life\/leave/), 0, 'the two who had enough have gone by themselves');
  {
    const a = g.s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (!(a.hp[i] > 0) && /^life/.test(a.groups[a.group[i]] ?? '')) assert.equal(v.pose[i], 0, 'and are not left standing there');
  }
  assert.ok(said(events, 'life/leave/go'));
  assert.equal(g.s.counters.unease ?? 0, 0);
});

test('life: whoever only watches changes nothing, and whoever stands in the way is waited for', () => {
  for (const s of scenes) {
    if (s.id === 'leave' || s.id === 'stew') continue;
    const g = start(), key = `life/${s.id}/t`, p = Object.values(s.first)[0] ?? till.front, watcher: Vec3 = [p[0] + 3.4, p[1], p[2] + 3.4];
    stay(g, 12, [watcher]);
    assert.ok(g.s.counters[key] > 200, `${s.id} has stopped at ${g.s.counters[key]}`);
    assert.equal(part(g, s.id), 'first', s.id);
    assert.equal(count(g, new RegExp('^life/' + s.id), true), 0, s.id);
    assert.equal(g.s.counters.rude, undefined, s.id);
  }
  // In front of the one with the bowl. He does not walk through anybody, and goes on when the way is free.
  const g = start(), half: Vec3 = [(glow.under[0] + glow.friend[0]) / 2, -32.2, (glow.under[2] + glow.friend[2]) / 2];
  stay(g, 25, [half]);
  assert.ok(apart(where(g, 'glow'), half) > 0.5 && apart(where(g, 'glow'), glow.friend) > 2.5, 'he waits');
  stay(g, 12, [[glow.under[0], -32.2, glow.under[2] + 5]]);
  assert.ok(apart(where(g, 'glow'), glow.friend) < 1.6, 'and then he goes on');
});

test('life: the speaker tells whoever listens how the bolt goes, and the cooler is open sooner', () => {
  const g = start();
  assert.ok(!line(stay(g, 12, [areas.fire.center]), lines.bolt), 'not across the car park');
  assert.ok(line(stay(g, 24, [[speaker.front[0] + 3, speaker.front[1], speaker.front[2] + 3]]), lines.bolt), 'they ask, she answers');
  const h = start(), e = stay(h, 2, [speaker.front], Button.use);
  assert.ok(line(e, lines.bolt) && said(e, 'speak'), 'or somebody presses the button');
  assert.ok(h.s.pickups.some((o) => apart(o.position, till.front) < 1), 'and the till opens');
  const seconds = (knows: boolean) => { const q = start(); enterAct(q, q.mission.acts!.findIndex((a) => a.id === 'house')); if (knows) q.s.counters['knows/bolt'] = 1; let n = 0; while (q.s.counters['cooler/out'] === undefined && n < 20) { stay(q, 0.5, [areas.ice.center], Button.use); q.s.players[0].health = 100; n += 0.5; } return n; };
  const slow = seconds(false), quick = seconds(true);
  assert.ok(slow <= 5 && slow - quick >= 1, `${slow} s, and ${quick} s for whoever has listened`);
});

test('life: a penny taken and a bowl kicked cost something at the table, a bowl turned over is a credit', () => {
  const g = start();
  stay(g, 2, [till.front], Button.use);
  assert.ok(g.s.counters.unease >= 1);
  stay(g, 0.2, [room(-2, -8.9)]);
  // Supper begins as soon as he has come to rest on the bench.
  assert.ok(line(dine(g, 6, [{}]), lines.pennies), 'he has counted them');
  const k = start(), kick = stay(k, 1, [bowls[4]]);
  assert.ok(said(kick, 'life/bowls/kick') && k.s.counters.unease > 0.5 && part(k, 'bowls') === 'kicked');
  stay(k, 12, [areas.fire.center]);
  assert.equal(part(k, 'bowls'), 'first', 'he sets it right and goes on');
  const down = (turned: boolean) => { const q = start(); if (turned) { const e = stay(q, 3, [[bowls[5][0] - 0.4, bowls[5][1], bowls[5][2] - 0.9]], Button.use); assert.ok(said(e, 'life/bowls/turned')); assert.equal(q.s.counters['bowls/kicked'], undefined); } stay(q, 0.2, [room(-2, -8.9)]); dine(q, 36, [{}]); return spoons(ctx(q)); };
  assert.equal(down(false) - down(true), 1, 'one spoon fewer is down after the same time');
});

test('life: a hand lent is remembered', () => {
  // The friend gets up and sees it for himself.
  let g = start();
  stay(g, 4, [glow.friend], Button.use);
  assert.equal(part(g, 'glow'), 'lift');
  stay(g, 20, [[glow.friend[0] + 6, -32.2, glow.friend[2]]]);
  assert.ok(part(g, 'glow') === 'both' && apart(where(g, 'glow', 1), glow.beside) < 0.5);
  // Under the shield: they send the riders the wrong way.
  g = start();
  stay(g, 5, [letter.holds], Button.use);
  assert.equal(part(g, 'letter'), 'three');
  enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'lane'));
  const events = stay(g, 14, [areas.van.center], 0, () => (g.s.players[0].health = 100));
  assert.equal(part(g, 'letter'), 'wrongWay');
  assert.ok(said(events, 'life/letter/point') && !g.s.acts.beats['lane/chase']);
  // The second bowl.
  g = start();
  stay(g, 2, [wagon.pot], Button.use);
  // Check the box where he leaves it. The next tick collects it automatically.
  let atDoor = false;
  const bowlEvents = stay(g, 1, [wagon.door], 0, () => {
    atDoor ||= g.s.pickups.some((o) => o.reward === 'ammo' && apart(o.position, wagon.door) < 1.6);
  });
  assert.ok(said(bowlEvents, 'life/car/given') && part(g, 'car') === 'together');
  assert.ok(atDoor && bowlEvents.some((e) => e.type === 'supply' && e.player === 0 && e.reward === 'ammo' && e.amount === 15));
  // Not carried there: he gets himself another one, and it can be tried again.
  g = start();
  stay(g, 2, [wagon.pot], Button.use);
  const lost = stay(g, 40, [areas.fire.center]);
  assert.ok(said(lost, 'life/car/lost') && g.s.props.find((p) => p.id === 'secondBowl')!.active && !g.s.used.includes('secondBowl'));
  // A light for the one who pulls teeth.
  g = start();
  assert.deepEqual(handed(g, () => assert.ok(said(stay(g, 5, [tooth.light], Button.use), 'life/tooth/thanks'))), { heal: [60], ammo: [], lies: 0 });
});

test('life: two who want to go are seen, wait, and leave what they do not need', () => {
  const g = start(), events = stay(g, 3, [[leavers.bundle[0] + 3, leavers.bundle[1], leavers.bundle[2]]]);
  assert.ok(line(events, lines.leavers) && part(g, 'leave') === 'seen');
  stay(g, 40, [areas.fire.center]);
  assert.equal(count(g, /^life\/leave/), 0);
  assert.ok(g.s.pickups.some((o) => o.reward === 'crossbow'));
});

test('life: a net whose cords are cut gives once, and then the others hold', () => {
  const g = start(2);
  stay(g, 5, [nets.heap], Button.use);
  assert.ok(g.s.counters['nets/cut'] !== undefined);
  enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'home'));
  stay(g, 1);
  for (const p of g.s.players) p.netTicks = 60;
  assert.ok(said(stay(g, 0.2), 'life/nets/gives'));
  assert.ok(g.s.players.every((p) => !p.netTicks));
  g.s.players[0].netTicks = 60;
  stay(g, 0.2);
  assert.ok(g.s.players[0].netTicks! > 0, 'once');
});

test('life: the man at the pot goes on when the roof is down, shares, and tips it only when somebody shoots', () => {
  const g = start();
  enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'house'));
  g.s.players[0].health = 100;
  const events = stay(g, 3, [room(4.3, 3.6)], Button.use, () => { g.s.players[0].health = 100; });
  assert.ok(line(events, lines.stew) && said(events, 'life/stew/share'));
  assert.equal(count(g, /^life\/stew/, true), 0, 'he is not in this fight');
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'spill'));
  assert.ok(said(stay(g, 0.3, [room(4.3, 3.6)]), 'life/stew/spilt'));
  assert.ok(!g.s.props.find((p) => p.id === 'taste')!.active);
});

test('life: a tin turned round, a cart that keeps its books, and the other end of a line', () => {
  const g = start();
  g.s.counters.unease = 1;
  assert.ok(line(stay(g, 9, [[tins.shelf[0] - 0.5, tins.shelf[1], tins.shelf[2] + 1.2]]), lines.dog));
  assert.ok(said(stay(g, 2, [tins.shelf], Button.use), 'life/tins/shown') && part(g, 'tins') === 'sorted' && g.s.counters.unease === 0.5);
  const h = start();
  h.tick();
  act(h, 'ride');
  const cart = () => h.s.props.find((p) => p.id === 'cart')!.position;
  assert.ok(line(stay(h, 26, [[doors[0][0] - 4, doors[0][1], doors[0][2] - 5]]), lines.home), 'they knock where the sign goes out');
  assert.deepEqual(handed(h, () => assert.ok(said(stay(h, 2, [cart()], Button.use), 'life/doors/receipt'))), { heal: [], ammo: [15], lies: 0 });
  assert.equal(count(h, /^life\/doors/), 2, 'and nobody minds');
  const { g: w } = washing();
  assert.ok(count(w, /^life\/shirts/) === 1);
  // Out of the car first, and the same press does nothing else.
  const e = [...stay(w, 0.2, [laundry.line], Button.use), ...stay(w, 0.1, [laundry.line]), ...stay(w, 6, [laundry.line], Button.use)];
  assert.ok(said(e, 'life/shirts/held') && line(e, lines.warm) && part(w, 'shirts') === 'thanks');
  stay(w, BELT.out + 1, [laundry.line]);
  assert.ok(w.s.counters['life/shirts/off'] !== undefined || ctx(w).id === 'hide', 'when the riders come he is gone');
});

test('life: what nobody is there for any more is not offered', () => {
  const g = start(), open = (id: string) => g.s.props.find((p) => p.id === id)!.active, hands = ['pennies', 'turnBowl', 'liftFriend', 'holdShield', 'turnTin', 'cart'];
  stay(g, 1);
  assert.deepEqual(hands.filter((id) => !open(id)), [], 'before the shot all of it');
  g.s.players[0].position = at(g, areas.fire.center);
  stay(g, 1, [areas.fire.center], Button.aim | Button.fire);
  stay(g, 1, [areas.fire.center], 0, () => { g.s.players[0].health = 100; });
  // Most have run. The button of the speaker and the cords of the net give something without them.
  assert.deepEqual(['liftFriend', 'holdShield', 'turnTin'].filter(open), []);
  assert.ok(open('speak') && open('cutCords'));
});

test('life: a shot. Most run, one does not leave his friend, and nobody from the town is hurt by it', () => {
  const g = start();
  stay(g, 3);
  g.s.players[0].position = at(g, areas.fire.center);
  stay(g, 1, [areas.fire.center], Button.aim | Button.fire);
  assert.ok(g.s.counters.rude !== undefined);
  stay(g, 1, [areas.fire.center]);
  for (const id of ['speaker', 'bowls', 'letter', 'nets', 'leave', 'tooth']) assert.ok(g.s.counters[`life/${id}/off`] !== undefined, id + ' run');
  assert.equal(part(g, 'glow'), 'hide');
  assert.ok(apart(where(g, 'glow'), glow.friend) < 9);
  stay(g, 14, [areas.fire.center], 0, () => { g.s.players[0].health = 100; });
  assert.ok(apart(where(g, 'glow'), glow.friend) < 1.6, 'beside him');
  assert.ok(g.s.people.some((p) => p.id === 'old') && g.s.people.some((p) => p.id === 'dentist'));
  assert.equal(count(g, /^life/, true), 0, 'none of them fights');
});

test('life: save and restore in the middle of it, alone and with four', () => {
  for (const players of [1, 4]) {
    const g = start(players);
    stay(g, 17);
    const print = () => JSON.stringify(scenes.map((s) => [part(g, s.id), g.s.counters[`life/${s.id}/t`], s.men.map((_, k) => where(g, s.id, k).map((v) => +v.toFixed(2)))])), saved = g.save();
    stay(g, 21);
    const first = print();
    g.restore(saved);
    stay(g, 21);
    assert.equal(print(), first);
  }
});

// ---- Help in the kitchen
/** Free asphalt in front of the house, 16 m of it, and which way he runs there. */
const TRACK = room(4, -12), ALONG = Math.atan2(TRACK[0] - room(-20, -12)[0], TRACK[2] - room(-20, -12)[2]);
/** Takes the kitchen's word for everything: this player goes to the counter, takes what stands there and brings it where it belongs. */
function serve(g: Game, seconds: number, until: () => boolean, opts: { runs?: true; only?: number; head?: Head } = {}) {
  const events: SimEvent[] = [], c = ctx(g), walked = g.s.players.map(() => 0);
  for (let k = 0; k < seconds * 30 && !until(); k++) {
    g.s.players.forEach((p, i) => {
      if (p.health > 0 && c.id === 'kitchen' && (opts.only === undefined || opts.only === i)) {
        const has = BOWLS.find((id) => bowl(c, id) === 2 && g.s.counters[`tray/${id}/by`] === i), up = BOWLS.findIndex((id) => bowl(c, id) === 1), waits = served(c, 'cold') && g.s.counters['cold/sends'] === undefined && g.s.counters['tray/cold/by'] === i;
        const to = has ? goes[has].at : waits ? goes.cold.at : up >= 0 ? room(4.7, 3.5 + up * 0.6) : room(3.6, 3.4), d = Math.hypot(to[0] - p.position[0], to[2] - p.position[2]);
        // As long as it takes to walk there, and then there: the ways of the house are the business of the lab.
        walked[i] = d > 0.8 ? walked[i] + 1 : 0;
        if (walked[i] * 1.5 > d * 30) p.position = [to[0], g.world.groundHeight(to[0], to[2], room(0, 0)[1] + 0.4), to[2]];
        // Whoever runs into a wall stands. So he runs outside, over and over, until it is time to be there.
        else if (opts.runs && has && (indoors(p.position, 1) || Math.hypot(p.position[0] - TRACK[0], p.position[2] - TRACK[2]) > 14)) p.position = [TRACK[0], g.world.groundHeight(TRACK[0], TRACK[2], room(0, 0)[1] + 0.4), TRACK[2]];
        delete p.stunt;
        const asked = g.s.time - (g.s.counters['asks/at'] ?? 1e9), pitch = opts.head === 'nod' && asked > 40 && asked < 80 ? Math.sin(asked / 4) * 0.2 : 0, yaw = (opts.runs && has ? ALONG : deep) + (opts.head === 'shake' && asked > 40 && asked < 80 ? Math.sin(asked / 4) * 0.3 : 0);
        g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: opts.runs && has ? 1 : 0, yaw, pitch, buttons: (d < 0.8 && g.s.time % 20 === 0 ? Button.use : 0) | (opts.runs && has ? Button.sprint : 0), weaponSlot: 0 });
      } else g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: deep, pitch: 0, buttons: 0, weaponSlot: 0 });
    });
    events.push(...g.tick().events);
  }
  return events;
}
/** At the back door, with the act begun. */
function helping(players = 1, seed = 3, voices = false) {
  const g = start(players, seed, voices);
  g.s.players.forEach((p, i) => { const at = room(0.4 + (i % 2) * 0.9, 7.6 - (i >> 1)); p.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.5), at[2]]; });
  g.tick();
  g.tick();
  assert.equal(ctx(g).id, 'kitchen');
  return g;
}
const reach = (id: string) => (g: Game) => () => ctx(g).id === id;

test('kitchen keeps a bowl with its carrier when either guest leaves', () => {
  for (const carrier of [0, 1]) {
    const g = helping(2), c = ctx(g), p = g.s.players[carrier];
    p.position = [...c.prop('take/window')!.position];
    c.counters['tray/window'] = 1;
    g.s.used.push('take/window');
    kitchen(c);
    assert.equal(c.counters['tray/window/by'], carrier);
    g.leave(0);
    kitchen(c);
    if (!carrier) assert.equal(bowl(c, 'window'), 1);
    else {
      assert.equal(bowl(c, 'window'), 2);
      assert.equal(c.counters['tray/window/by'], 0);
      assert.ok(said(g.events, 'tray/window/0'));
    }
  }
});

test('kitchen returns a bowl when another guest gets the same slot before the next tick', () => {
  const g = helping(2), c = ctx(g), p = g.s.players[1];
  p.position = [...c.prop('take/window')!.position];
  c.counters['tray/window'] = 1;
  g.s.used.push('take/window');
  kitchen(c);
  assert.equal(c.counters['tray/window/by'], 1);
  g.s.used.length = 0;
  g.leave(p.id);
  assert.ok(g.join({ id: p.id, name: 'replacement', character: p.character }));
  kitchen(c);
  assert.equal(bowl(c, 'window'), 1);
});

test('kitchen: alone the one for the cooler and his, with four all four, and then he says sit', () => {
  for (const n of [1, 4]) {
    const g = helping(n), events = serve(g, 150, reach('supper')(g));
    assert.equal(ctx(g).id, 'supper', `${n}: ${JSON.stringify(BOWLS.map((id) => bowl(ctx(g), id)))}`);
    // Whoever is alone has stood before the cooler and heard her in it, and carries nothing that teaches him nothing.
    assert.deepEqual([...wanted(ctx(g))], n === 1 ? ['cold', 'his'] : [...BOWLS]);
    for (const id of BOWLS) assert.equal(served(ctx(g), id), wanted(ctx(g)).includes(id), id);
    for (const l of [lines.toCold, lines.hatch2, lines.toHim, lines.notMine, ...(n === 4 ? [lines.toWindow, lines.list, lines.toWall, lines.wall] : [])]) assert.ok(line(events, l), JSON.stringify(l));
    assert.ok(g.s.weaponsLowered && !over(ctx(g)));
    // With four hands more than one bowl is on its way at once.
    const at = (phase: string) => events.findIndex((e) => e.type === 'mission' && e.phase === phase);
    if (n === 4) assert.ok(at('tray/up/wall') < at('tray/down/window'));
    // With four somebody ought to have stood at the pot.
    const word = (g.s.counters['pot/burnt'] ?? 0) > 1 ? lines.seatBurnt : n === 4 ? lines.seatServed : lines.seat, then = dine(g, 16, [{}], (e) => line(e, word));
    assert.ok(line(then, word));
  }
});
test('kitchen: what somebody was told there is asked for at the table, and never of a table that knows nothing', () => {
  for (const [head, eaten, van] of [['nod', 'wall/covered', 'van/watched'], ['shake', 'wall/betrayed', 'van/believed'], ['still', 'wall/betrayed', 'van/watched']] as const) {
    const g = helping(3), say = (ask: string): Head => (ask === 'eaten' || ask === 'van' ? head : honest(ask));
    serve(g, 150, reach('supper')(g));
    const events = dine(g, 110, [{ say, eats: true }, { say, eats: true }, { say, eats: true }], ended);
    assert.ok(line(events, questions.eaten.ask) && line(events, questions.van.ask), 'he has not asked');
    assert.ok(!line(events, questions.heard.ask), 'she is no news to somebody who brought her soup');
    assert.ok(g.s.counters[eaten] !== undefined && g.s.counters[van] !== undefined, head);
  }
  const g = inside();
  enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'supper'));
  const events = dine(g, 100, [{ say: honest, eats: true }], ended);
  assert.ok(line(events, questions.heard.ask) && !line(events, questions.eaten.ask) && !line(events, questions.van.ask));
  // It is somebody else he asks about her van: those two should have talked to each other.
  for (const n of [2, 3, 4]) for (let by = 0; by < n; by++) assert.notEqual(plan(n, { van: by })[2][0][1], by);
});
test('kitchen: whoever has lied to him twice is not believed about the van', () => {
  const g = helping();
  serve(g, 150, reach('supper')(g));
  const events = dine(g, 110, [{ say: (ask) => (ask === 'loaded' ? 'shake' : ask === 'road' || ask === 'van' ? 'shake' : 'nod'), eats: true }], ended);
  assert.ok(line(events, lines.doubt) && g.s.counters['van/watched'] !== undefined && g.s.counters['van/believed'] === undefined);
});
test('kitchen: what he was told has its price afterwards, at the van and in the house', () => {
  for (const [told, watched] of [[['wall/covered', 'van/believed'], false], [['wall/betrayed', 'van/watched'], true]] as const) {
    const g = start(2);
    g.tick();
    for (const key of told) g.s.counters[key] = g.s.time;
    // By then he sits outside in the rain.
    enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'kitchen'));
    g.s.counters['wall/told'] = g.s.time;
    stay(g, 14, [room(3, 4), room(2, 5)]);
    enterAct(g, g.mission.acts!.findIndex((a) => a.id === 'house'));
    const spots = [room(3, -1.4), room(2.6, -3.2)];
    stay(g, 4.5, spots);
    assert.equal(count(g, /^mourner$/, true) > 0, watched);
    const events = stay(g, 29.5, spots, 0, () => g.s.players.forEach((q) => (q.health = 100)));
    assert.equal(count(g, /^posted$/) > 0, watched);
    assert.equal(line(events, lines.wrongWay), !watched);
  }
});
test('kitchen: running spills it, three times at most, and it costs soup and not the mission', () => {
  const g = helping(), events = serve(g, 200, reach('supper')(g), { runs: true });
  const spilt = events.filter((e) => e.type === 'mission' && e.phase.startsWith('tray/spilt')).length;
  assert.equal(spilt, 3);
  assert.ok(events.some((e) => e.type === 'mission' && e.phase.startsWith('tray/slides')), 'it falls without having slid');
  assert.ok(line(events, lines.spilt) && line(events, lines.spilt2));
  assert.equal(ctx(g).id, 'supper');
});
test('kitchen: with a bowl a walk is safe, and a sprint shows it sliding and then loses it on the way', () => {
  /** From a standstill, at a real pace: after how many metres it slides, and after how many it falls. */
  const run = (buttons: number) => {
    const g = helping(), p = g.s.players[0], c = ctx(g);
    serve(g, 30, () => BOWLS.some((id) => bowl(c, id) === 2));
    p.position = [TRACK[0], g.world.groundHeight(TRACK[0], TRACK[2], room(0, 0)[1] + 0.4), TRACK[2]];
    p.velocity = [0, 0, 0];
    const seen: Record<string, number> = {};
    let gone = 0;
    for (let k = -60; k < 600 && gone < 16; k++) {
      // Turning round fast slides it as well, so he stands and has turned before he runs.
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: k < 0 ? 0 : 1, yaw: ALONG, pitch: 0, buttons: k < 0 ? 0 : buttons, weaponSlot: 0 });
      for (const e of g.tick().events) if (k > 0 && e.type === 'mission' && /^tray\/(slides|spilt)/.test(e.phase)) seen[e.phase.split('/')[1]] ??= gone;
      gone = Math.hypot(p.position[0] - TRACK[0], p.position[2] - TRACK[2]);
    }
    assert.ok(gone >= 15.9, `he was stopped after ${gone.toFixed(1)} m`);
    return seen;
  };
  const sprint = run(Button.sprint);
  // W alone is a walk in this act.
  assert.deepEqual(run(0), {}, 'walking');
  // The shortest way is 9 m, and an arm reaches the last 2.7 of them. In between there is time to let go of the key.
  assert.ok(sprint.slides < 4 && sprint.spilt < 6.3 && sprint.spilt - sprint.slides > 2, `sprinting ${JSON.stringify(sprint)}`);
});
test('kitchen: the two who have run off. A nod, a shake of the head, or nothing', () => {
  for (const [head, answer] of [['nod', lines.missingYes], ['shake', lines.missingNo], ['still', lines.missingNone]] as const) {
    const g = helping(3), events = serve(g, 60, () => g.s.counters['asks/done'] !== undefined, { head });
    assert.ok(line(events, lines.missing) && line(events, answer), head);
    assert.equal(g.s.counters['leavers/told'] !== undefined, head === 'nod');
  }
});
test('kitchen: nobody has to. Sit down, wait, have a gun up, come in at the front: supper begins all the same', () => {
  const sat = inside(), first = dine(sat, 14, [{}], (e) => said(e, 'supper'));
  assert.ok(said(first, 'supper') && line(first, lines.helpBack), 'sitting down');
  const slow = helping(), late = serve(slow, 100, reach('supper')(slow), { only: 9 });
  assert.ok(ctx(slow).id === 'supper' && line(late, lines.enough), 'waiting');
  const armed = helping();
  dine(armed, 3, [{ stays: room(0.4, 5), buttons: () => Button.aim }], (e) => said(e, 'supper'));
  assert.equal(ctx(armed).id, 'supper', 'a gun');
  // One sits, three do nothing.
  const one = inside(4);
  dine(one, 25, [{}, { stays: room(3, 4) }, { stays: room(2, 5) }, { stays: room(1, 6) }], (e) => said(e, 'supper'));
  assert.equal(ctx(one).id, 'supper', 'one of four');
});
test('kitchen: a bowl in the hands of somebody who goes down, leaves or is loaded again', () => {
  const g = helping(2);
  serve(g, 40, () => BOWLS.some((id) => bowl(ctx(g), id) === 2 && g.s.counters[`tray/${id}/by`] === 0), { only: 0 });
  const id = BOWLS.find((b) => bowl(ctx(g), b) === 2) as Bowl;
  const saved = g.save();
  serve(g, 6, () => false, { only: 0 });
  g.restore(saved);
  assert.equal(bowl(ctx(g), id), 2);
  g.s.players[0].health = 0;
  stay(g, 0.2);
  assert.equal(bowl(ctx(g), id), 1, 'it stands on the counter again');
});

// ---- The boy, the van, the light and the wash
const phases = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'mission' ? [e.phase] : []));
const act = (g: Game, id: string) => enterAct(g, g.mission.acts!.findIndex((a) => a.id === id));
const car = (g: Game, tag = 'delivery') => g.s.vehicles.find((v) => v.tag === tag)!;

test('ride: whose is the boy. Yes costs a spoon and gives him a seat, no costs nothing and he peels', () => {
  for (const [head, key, answer] of [['nod', 'boy/ours', questions.boy.yes], ['shake', 'boy/theirs', questions.boy.no]] as const) {
    const g = inside(), say = (q: string): Head => (q === 'boy' ? head : honest(q)), events = dine(g, 120, [{ say, eats: true }], (e) => said(e, 'big/terms'));
    assert.ok(line(events, lines.finder) && line(events, questions.boy.ask) && line(events, answer), head);
    assert.ok(g.s.counters[key] !== undefined && ctx(g).person('boy'), key);
    const after = dine(g, 40, [{ say, eats: true }], ended);
    assert.ok(ended(after));
    dine(g, 12, [{ stays: room(3, -1.4) }]);
    const at = ctx(g).person('boy')?.position;
    if (head === 'nod') assert.ok(at && apart(at, room(0, -5)) > 9, 'he sits under it');
  }
});
test('ride: her van has to be pushed, half as far with the boy at the wheel, faster with four, and nobody is stuck with it', () => {
  const takes = (n: number, boy: boolean, use = true) => {
    const g = start(n);
    g.tick();
    if (boy) g.s.counters['boy/ours'] = 1;
    act(g, 'lane');
    const from = [...car(g, 'van').position] as Vec3;
    let events: SimEvent[] = [];
    for (let t = 0; t < 130 && !said(events, 'van/catches'); t++) {
      const p = g.s.props.find((q) => q.id === 'push')!;
      events = events.concat(stay(g, 0.5, g.s.players.map((_, i): Vec3 => (p.active ? [p.position[0] + i * 0.5, p.position[1], p.position[2]] : areas.van.center)), use ? Button.use : 0, () => g.s.players.forEach((q) => (q.health = 100))));
    }
    assert.ok(said(events, 'push/at') && said(events, 'van/catches') && line(events, lines.catches));
    if (use) assert.ok(Math.abs(apart(from, car(g, 'van').position) - PUSH.far) < 2.5, String(apart(from, car(g, 'van').position)));
    return (g.s.counters['van/go'] - g.s.counters['push/at']) / 30;
  };
  const one = takes(1, false), helped = takes(1, true), four = takes(4, false), late = takes(1, false, false);
  assert.ok(Math.abs(one - PUSH.work) < 3 && Math.abs(helped - PUSH.work * PUSH.wheel) < 2, `${one} ${helped}`);
  assert.ok(four < one * 0.55, String(four));
  assert.ok(Math.abs(late - PUSH.late) < 2, 'nobody pushed: ' + late);
});
test('quiet: after the sign he has them count off, and only then comes for them. No gun goes off into it', () => {
  const run = (shoots: boolean) => {
    const g = inside(1);
    let events = dine(g, 100, [{ say: honest, eats: true }], ended), t = 0;
    const heard = new Map<string, number>(), n = g.s.counters;
    for (; t < 40 && n.risen === undefined; t += 0.2) {
      const now = stay(g, 0.2, [], shoots && t > 20 ? Button.fire : 0, () => (g.s.players[0].health = 100));
      for (const e of now) if (e.type === 'line' && !heard.has(e.id)) heard.set(e.id, t);
      events = events.concat(now);
    }
    const when = (l: object) => ('line' in l ? heard.get(l.line as string) ?? -1 : -1);
    return { said: [lines.countOff, lines.countOne, lines.countTwo, lines.countFour, lines.countThree].map(when), up: (n.risen - n['truce/end']) / 30, down: (n['sign/down'] ?? 0) };
  };
  const calm = run(false), hasty = run(true);
  assert.ok(calm.said.every((t, i, all) => t > 0 && (!i || t > all[i - 1])), calm.said.join());
  assert.ok(calm.up > 30 && calm.up < 33, String(calm.up));
  assert.ok(Math.abs(hasty.up - calm.up) < 2.2 && hasty.said[4] > 0, hasty.up + ' ' + hasty.said.join());
});
test('house: she does not walk past him. He is beaten, or drawn away, or she has had enough', () => {
  const g = start();
  g.tick();
  act(g, 'house');
  const n = g.s.counters, events: SimEvent[] = [];
  // Whoever is quick has her out before he comes. Here he is let come first, and only then the bolt is drawn.
  const near = () => { const him = ctx(g).boss('quartermaster'), v = g.s.army.view, i = him ? v.id.indexOf(him.id) : -1; return i >= 0 && Math.hypot(v.x[i] - areas.ice.center[0], v.z[i] - areas.ice.center[2]) < 7; };
  for (let t = 0; t < 120 && !near(); t++) stay(g, 0.5, [areas.ice.center], 0, () => (g.s.players[0].health = 100));
  assert.ok(near(), 'he comes for whoever stands at her door');
  // Until the door is open, and five seconds more: she says why she does not come. Twelve, and she has had enough.
  for (let t = 0; t < 40 && (n['cooler/out'] === undefined || g.s.time - n['cooler/out'] < 150); t++) events.push(...stay(g, 0.5, [areas.ice.center], Button.use, () => (g.s.players[0].health = 100)));
  assert.ok(n['cooler/out'] !== undefined && !free(ctx(g)) && line(events, lines.pastHim), 'the door is open, and she is in it');
  const saved = g.save(), him = ctx(g).boss('quartermaster')!, a = g.s.army, i = a.view.id.indexOf(him.id);
  // He has shown all he can do, the flour too. Before that nobody is through with him.
  n.dust = n['host/came'] = g.s.time - 600;
  a.hp[i] = 40;
  stay(g, 1);
  assert.ok(n.beaten !== undefined && free(ctx(g)));
  g.restore(saved);
  assert.ok(!free(ctx(g)));
  stay(g, 11, [], 0, () => (g.s.players[0].health = 100));
  assert.ok(free(ctx(g)), 'and nobody has to');
});
test('keys: one, two, and somebody has to be three. What he says about it was decided at the table', () => {
  const sits = (before: Record<string, number>, players = 1) => {
    const g = start(players);
    g.tick();
    Object.assign(g.s.counters, before);
    act(g, 'keys');
    const n = g.s.counters, heal = () => g.s.players.forEach((p) => (p.health = 100));
    let events = stay(g, 3, g.s.players.map(() => areas.pass.center), 0, heal);
    assert.ok(g.s.props.find((q) => q.id === 'keys')!.active && n['party/at'] === undefined, 'first everybody runs out');
    events = events.concat(stay(g, 2, [[HOOK[0], GAP[1], HOOK[2]], ...g.s.players.slice(1).map(() => GAP)], Button.use, heal));
    assert.ok(said(events, 'keys/have'));
    events = events.concat(stay(g, 60, g.s.players.map((_, i): Vec3 => [GAP[0] + i * 0.4, GAP[1], GAP[2]]), Button.crouch, heal));
    return { g, n, events };
  };
  const plain = sits({}), fed = sits({ ate: 1 }), lied = sits({ 'tb/lies': 2 }), robbed = sits({ 'book/taken': 1 }), two = sits({ ate: 1 }, 2);
  for (const { events } of [plain, fed, robbed, two]) {
    const order = [lines.whoLives, lines.countOne, lines.countTwo, lines.three, lines.isThree, lines.countFour].map((l) => events.findIndex((e) => e.type === 'line' && e.id === ('line' in l ? l.line : '')));
    assert.ok(order.every((k, i) => k >= 0 && (!i || k > order[i - 1])), order.join());
    assert.ok(said(events, 'party/gone') && !said(events, 'party/seen'));
  }
  assert.ok(line(plain.events, lines.hisSilence) && line(fed.events, lines.hisThree) && line(robbed.events, lines.noBook));
  assert.ok(line(fed.events, lines.called) && !line(plain.events, lines.called), 'his word counts at the van as well');
  assert.ok(line(two.events, lines.isFive) && line(two.events, lines.tooMany) && !line(plain.events, lines.isFive));
  assert.ok(line(lied.events, lines.notThree) && said(lied.events, 'party/seen') && lied.n['lane/loud'] !== undefined, 'whoever has lied to him twice is not three');
  assert.ok(fed.n['lane/at'] !== undefined && (fed.n['lane/loud'] ?? Infinity) > fed.n['lane/at'] + 60, 'they are still looking in front');
});
test('keys: whoever has only walked round him finds him sitting there all the same', () => {
  const g = start();
  g.tick();
  act(g, 'house');
  const n = g.s.counters;
  for (let t = 0; t < 100 && ctx(g).id === 'house'; t++) stay(g, 1, [areas.ice.center], n['cooler/out'] === undefined ? Button.use : 0, () => (g.s.players[0].health = 100));
  assert.equal(ctx(g).id, 'keys');
  stay(g, 3, [areas.pass.center], 0, () => (g.s.players[0].health = 100));
  assert.ok(n.beaten !== undefined && !ctx(g).boss('quartermaster'));
  const events = stay(g, 2.4, [[HOOK[0], GAP[1], HOOK[2]]], Button.use, () => (g.s.players[0].health = 100)).concat(stay(g, 60, [GAP], Button.crouch, () => (g.s.players[0].health = 100)));
  assert.ok(said(events, 'keys/have') && line(events, lines.isThree) && said(events, 'party/gone'));
});
test('keys: in the light he does as the others do, out of it he can move', () => {
  // Low and still in the middle of the way, or on his feet and walking where no light falls: one is one of theirs, the other is not there.
  const run = (spot: (t: number) => Vec3, buttons: number, before: Record<string, number> = {}) => {
    const g = start();
    g.tick();
    Object.assign(g.s.counters, before);
    act(g, 'keys');
    let events: SimEvent[] = [], lit = 0;
    for (let t = 0; t < 38; t += 0.25) {
      events = events.concat(stay(g, 0.25, [spot(t)], buttons, () => (g.s.players[0].health = 100)));
      const a = g.s.army, v = a.view, p = g.s.players[0].position;
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === 'party' && Math.hypot(v.x[i] - p[0], v.z[i] - p[2]) < 3) { lit++; break; }
    }
    return { events, lit, n: g.s.counters };
  };
  const low = run(() => room(3.9, -5), Button.crouch), dark = run((t) => room(-2.6 + 1.5 * Math.sin(t), -2.6), 0), up = run(() => room(3.9, -5), 0), liar = run(() => room(3.9, -5), 0, { 'tb/lies': 2 });
  assert.ok(low.lit > 8 && !said(low.events, 'party/warned'), 'the light was on him');
  assert.ok(!dark.lit && !said(dark.events, 'party/warned'));
  assert.ok(up.lit > 8 && said(up.events, 'party/warned'));
  assert.ok(!said(liar.events, 'party/vouched') && said(liar.events, 'party/seen'), 'nobody speaks up for somebody who has lied to him');
  // Twice along the row, and in between his back is turned.
  const order = [0, 2, 3, 6, 8].map((k) => low.n[`round/${k}`]);
  assert.ok(order.slice(0, 4).every((t, k) => t > 0 && (!k || t > order[k - 1])), order.join());
});
test('keys: whoever was still on his way runs as well, and nobody has a reason to shoot', () => {
  const g = start();
  g.tick();
  act(g, 'keys');
  stay(g, 1, [areas.pass.center], 0);
  ctx(g).act({ spawn: { unit: 'levy', at: room(0.4, -11), group: 'house/street', count: 3, contingent: 'redBoar' } });
  // And whoever still had something to settle in there.
  ctx(g).act({ spawn: { unit: 'levy', at: room(2, 3), group: 'mourner', fixed: true, contingent: 'redBoar' } });
  const v = g.s.army.view;
  let hostile = 0, came = 0;
  for (let t = 0; t < 90; t++) {
    g.tick();
    for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && /^(house|mourner)/.test(g.s.army.groups[g.s.army.group[i]])) { came++; if (!v.pose[i] && t > 1) hostile++; }
  }
  assert.ok(came > 20, 'they did arrive');
  assert.equal(hostile, 0);
});
test('keys: the lanterns get in, somebody who stands about in the light is told once, then the one with the sacks speaks up for him, and a shot, a dash or no keys at all go on as well', () => {
  const run = (spot: (t: number) => Vec3 | null, buttons: (t: number) => number, seconds = later(60)) => {
    const g = start();
    g.tick();
    act(g, 'keys');
    let events: SimEvent[] = [], within = 0;
    for (let t = 0; t < seconds && ctx(g).id === 'keys'; t += 0.5) {
      const to = spot(t);
      events = events.concat(stay(g, 0.5, to ? [to] : [], buttons(t), () => (g.s.players[0].health = 100)));
      const a = g.s.army, v = a.view;
      let k = 0;
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.groups[a.group[i]] === 'party' && indoors([v.x[i], v.y[i], v.z[i]])) k++;
      within = Math.max(within, k);
    }
    return { g, events, within, n: g.s.counters, t: (g.s.time - g.s.counters['keys/at']) / 30 };
  };
  const hook: Vec3 = [HOOK[0], GAP[1], HOOK[2]], takes = (t: number) => (t < 5 ? Button.use : 0);
  const about = run((t) => (t < 5 ? hook : room(3.3, -5.6)), takes), hides = run((t) => (t < 5 ? hook : room(2.4, 7)), takes), shoots = run((t) => (t < 5 ? hook : GAP), (t) => (t < 5 ? Button.use : t > 16 ? Button.fire : 0)), dash = run((t) => (t < 4 ? hook : room(0, 14)), takes), idle = run(() => room(9, 27), () => 0, 130);
  assert.equal(about.within, 3, 'all three come in');
  assert.ok(line(about.events, lines.sitDown) && said(about.events, 'party/seen'), 'he is told, and then he is not one of theirs');
  assert.ok(about.n['party/vouched'] - about.n['party/warned'] >= 75 && about.n['keys/seen'] - about.n['party/vouched'] >= 75);
  assert.ok(!line(hides.events, lines.isThree) && line(hides.events, lines.nobodyThree), 'nobody is three');
  assert.ok(said(shoots.events, 'party/seen') && shoots.t < 20);
  assert.ok(dash.n['keys/early'] !== undefined && dash.t < 8, 'out before anybody counts');
  stay(dash.g, 20, [room(9, 27)], 0, () => (dash.g.s.players[0].health = 100));
  assert.ok(dash.n['lane/loud'] - dash.n['lane/at'] < 16 * 30, 'and somebody finds the open door');
  assert.ok(line(idle.events, lines.without) && ctx(idle.g).id === 'lane', 'she does it without');
});
test('lane: two who are sent to one place do not stand in each other', () => {
  const g = start();
  g.tick();
  act(g, 'lane');
  g.tick();
  const a = g.s.army, v = a.view, row = Array.from({ length: v.count }, (_, i) => i).filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'company1' && v.pose[i]);
  assert.ok(row.length > 1);
  g.s.players[0].position = [v.x[row[0]] + 9, v.y[row[0]], v.z[row[0]]];
  const [p, q] = row, k = a.groups.indexOf('house') < 0 ? a.groups.push('house') - 1 : a.groups.indexOf('house');
  for (const i of [p, q]) { a.group[i] = k; v.pose[i] = 8; }
  for (let t = 0; t < 60; t++) { g.s.players[0].health = 100; g.tick(); }
  assert.ok(Math.hypot(v.x[p] - v.x[q], v.z[p] - v.z[q]) >= 0.38);
});
test('lane: they search the wrong house until somebody shoots, is looked at for a second, or the van coughs', () => {
  const loudAfter = (what: 'waits' | 'shoots' | 'stands' | 'pushes') => {
    const g = start();
    g.tick();
    for (let k = 0; k < 14; k++) ctx(g).act({ spawn: { unit: 'levy', at: areas.behind.center, count: 1, group: 'hunt' } });
    act(g, 'lane');
    const c = ctx(g), n = g.s.counters, back = room(8, 27);
    let events: SimEvent[] = [];
    for (let t = 0; t < 40 && n['lane/loud'] === undefined; t += 0.5) {
      const spot = what === 'stands' && t > 14 ? room(0, -11) : what === 'pushes' && t > 14 ? g.s.props.find((q) => q.id === 'push')!.position : what === 'pushes' && t > 13 ? areas.van.center : back;
      events = events.concat(stay(g, 0.5, [spot], what === 'pushes' ? Button.use : what === 'shoots' && t > 14 ? Button.fire : 0, () => (g.s.players[0].health = 100)));
      if (t === 12) assert.ok(slotsAt(g, 'house', 6) > 5, 'they stand before the house: ' + slotsAt(g, 'house', 6));
    }
    assert.ok(line(events, lines.inside));
    assert.equal(line(events, lines.there) || line(events, lines.outHere), n['lane/loud'] !== undefined);
    assert.equal(c.id, 'lane');
    return n['lane/loud'] === undefined ? Infinity : (n['lane/loud'] - n['lane/at']) / 30;
  };
  const [waits, shoots, stands, pushes] = [loudAfter('waits'), loudAfter('shoots'), loudAfter('stands'), loudAfter('pushes')];
  assert.equal(waits, Infinity);
  for (const [who, t] of Object.entries({ shoots, stands, pushes })) assert.ok(t > 13.5 && t < 30, who + ' ' + t);
});
/** Drives the way there. What happens on it is up to `each`. */
function drive(g: Game, seconds: number, until: (e: SimEvent[]) => boolean, each?: (events: SimEvent[]) => number, heal = true) {
  const events: SimEvent[] = [];
  for (let k = 0; k < seconds * 30 && !until(events); k++) {
    const v = car(g), to = heading(ctx(g)), extra = each?.(events) ?? 0;
    g.s.players.forEach((p, i) => {
      if (heal) p.health = 100;
      const inside = p.vehicle !== null, off = Math.atan2(Math.sin(Math.atan2(v.position[0] - to[0], v.position[2] - to[2]) - v.yaw), Math.cos(Math.atan2(v.position[0] - to[0], v.position[2] - to[2]) - v.yaw));
      // Whoever is on his way to the door of his seat walks there by himself (src/shared/boards.ts), and whoever comes to the wheel first drives.
      if (!inside && !p.boards && !p.stunt && ctx(g).id === 'ride' && Math.abs(v.speed) < 0.5 && !g.s.props.find((q) => q.id === 'plug')!.active) p.position = at(g, [v.position[0] + 2 * Math.cos(v.yaw) * (i % 2 ? -1 : 1), v.position[1], v.position[2] - 2 * Math.sin(v.yaw) * (i % 2 ? -1 : 1)]);
      const enters = !inside && !p.boards && ctx(g).id === 'ride' && k % 8 === 0 ? Button.use : 0;
      g.input(p.id, { seq: g.s.time + 1, moveX: inside ? Math.max(-1, Math.min(1, -off * 2.5)) : 0, moveY: inside && v.occupants[0] === p.id ? 1 : 0, yaw: p.yaw, pitch: 0, buttons: extra || enters, weaponSlot: 0 });
    });
    events.push(...g.tick().events);
  }
  return events;
}
/** The first press gets him out of the car, and is spent with that. So he lets go for a moment and presses again. */
const again = (g: Game) => (g.s.time % 90 < 4 ? 0 : Button.use);
/** With the light on, just before the wash. */
function washing(players = 1) {
  const g = start(players);
  g.tick();
  act(g, 'ride');
  g.tick();
  const v = car(g), to = bay(-19);
  v.position = [to[0], v.position[1], to[2]];
  v.position[1] = g.world.groundHeight(to[0], to[2], -27) + 0.33;
  v.yaw = Math.atan2(0.293, -0.956);
  for (const key of ['light/out', 'light/on', 'ride/on']) g.s.counters[key] = g.s.time;
  g.s.counters['ride/leg'] = 10;
  return { g, events: drive(g, 20, (e) => said(e, 'wash/in')) };
}
test('ride: they run after her until the light moves, the sign goes out at the shops, and somebody puts the plug back', () => {
  const g = start(2);
  g.tick();
  act(g, 'lane');
  stay(g, 6, [room(3, 4), room(2, 5)], 0, () => g.s.players.forEach((q) => (q.health = 100)));
  act(g, 'ride');
  let plugged = false;
  const events = drive(g, 90, (e) => said(e, 'wash/in'), () => {
    const p = g.s.props.find((q) => q.id === 'plug')!;
    if (!p.active) return 0;
    plugged = true;
    g.s.players[0].position = at(g, p.position);
    return again(g);
  });
  const list = phases(events);
  for (const [a, b] of [['ride/on', 'ride/horn'], ['ride/horn', 'light/out'], ['light/out', 'light/on'], ['light/on', 'wash/in']]) assert.ok(list.includes(a) && list.indexOf(a) < list.indexOf(b), `${a} before ${b}: ${list.join(' ')}`);
  assert.ok(plugged && line(events, lines.again) && ctx(g).id === 'wash');
  assert.equal(car(g).health > 0, true);
});
test('ride: two ride beside the light, one hooks the mirror, the ford throws them off, and at the narrow place one of them falls', () => {
  // Straight on, as somebody drives who does not look round. And somebody who has next to nothing left.
  const run = (health: number, players = 1) => {
    const g = start(players);
    g.tick();
    act(g, 'ride');
    let near = 0, driven = 0, far = 0, dark = 0, lit: number | undefined;
    const n = g.s.counters, list = g.s.players, a = g.s.army, v = a.view;
    list.forEach((p) => (p.health = health));
    const events = drive(g, 90, (e) => said(e, 'wash/in'), (e) => {
      const p = g.s.props.find((q) => q.id === 'plug')!, [x, , z] = car(g).position, close = Math.min(99, ...[...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'hounds').map((i) => Math.hypot(v.x[i] - x, v.z[i] - z)));
      if (n['ride/on'] !== undefined && n['light/out'] === undefined) { driven++; if (close < 25) near++; }
      if (n['ride/ford'] !== undefined && n['light/out'] === undefined) far = Math.max(far, close);
      if (n['light/out'] !== undefined && n['light/on'] === undefined) dark = Math.max(dark, phases(e).filter((q) => q === 'ride/lance').length - (lit ??= phases(e).filter((q) => q === 'ride/lance').length));
      if (!p.active) return 0;
      list[0].position = at(g, p.position);
      return again(g);
    }, false);
    return { events, near: near / driven, far, dark, left: list.map((p) => p.health), blows: events.filter((e) => phases([e])[0] === 'ride/lance').length };
  };
  const one = run(100), low = run(28), four = run(100, 4), when = (id: string) => phases(one.events).indexOf(id);
  const order = ['ride/horn', 'mirror/left', 'ride/ford', 'light/out', 'light/on', 'ride/horn2', 'ride/falls'].map(when);
  assert.ok(order.every((k, i) => k >= 0 && (!i || k > order[i - 1])), order.join());
  assert.ok(one.near > 0.6, `beside him ${one.near}`);
  assert.ok(one.far > 22, `the ford ${one.far}`);
  assert.equal(one.dark + four.dark, 0, 'in the dark nobody wants anything from them');
  assert.ok(one.blows >= 2 && one.left[0] >= 40 && one.left[0] <= 85, `${one.blows} blows, ${one.left}`);
  assert.ok(low.left[0] === 28 && said(low.events, 'ride/door'), 'whoever is nearly down has the door hit instead');
  assert.ok(four.blows > one.blows && four.left.every((h) => h > 30), String(four.left));
});
test('ride: whoever has got rid of all of them beside the car meets one more before the narrow place, and only one', () => {
  const g = start();
  g.tick();
  act(g, 'ride');
  const n = g.s.counters, a = g.s.army, riders = () => [...Array(a.view.count).keys()].filter((k) => a.hp[k] > 0 && a.groups[a.group[k]] === 'hounds');
  let most = 0;
  const events = drive(g, 90, (e) => said(e, 'wash/in'), () => {
    if (n['light/on'] !== undefined && n['posts/2'] === undefined) for (const i of riders()) a.hp[i] = 0;
    if (n['posts/2'] !== undefined) most = Math.max(most, riders().length);
    const p = g.s.props.find((q) => q.id === 'plug')!;
    if (!p.active) return 0;
    g.s.players[0].position = at(g, p.position);
    return again(g);
  });
  assert.equal(most, 1);
  assert.ok(phases(events).lastIndexOf('ride/horn2') < phases(events).indexOf('ride/falls'), phases(events).join(' '));
});
test('ride: whoever steers away in time is not hit', () => {
  const g = start();
  g.tick();
  act(g, 'ride');
  const v = car(g), a = g.s.army, p = g.s.players[0];
  const events = drive(g, 60, (e) => said(e, 'light/out'), () => {
    // He sees a lance drawn back, and is somewhere else when it comes.
    const i = [...Array(a.view.count).keys()].find((k) => a.hp[k] > 0 && a.wind[k] > 0 && a.wind[k] < 24 && a.groups[a.group[k]] === 'hounds');
    if (i !== undefined && p.vehicle !== null) { const side = (a.view.x[i] - v.position[0]) * Math.cos(v.yaw) - (a.view.z[i] - v.position[2]) * Math.sin(v.yaw) > 0 ? -1 : 1; v.position[0] += side * Math.cos(v.yaw) * 0.12; v.position[2] -= side * Math.sin(v.yaw) * 0.12; }
    return 0;
  });
  assert.ok(said(events, 'ride/misses') && !said(events, 'ride/lance') && !said(events, 'mirror/left'));
});
test('ride: nobody sits in the family\u2019s car and waits, and the marker does not run to and fro', () => {
  const g = start();
  g.tick();
  act(g, 'ride');
  const old = car(g, 'wagon'), own = car(g), p = g.s.players[0];
  old.occupants.push(0);
  p.vehicle = old.id;
  stay(g, 0.2);
  assert.equal(p.vehicle, null);
  // Beside the car the marker is ahead of it. A few steps back, and it is still there. Then it is the car again.
  const away = (m: number): Vec3 => { const d = apart(old.position, own.position); return [own.position[0] + ((old.position[0] - own.position[0]) / d) * m, own.position[1], own.position[2] + ((old.position[2] - own.position[2]) / d) * m]; };
  const far = (m: number) => { stay(g, 0.3, [away(m)], 0, () => (p.health = 100)); return apart(heading(ctx(g)), own.position); };
  assert.ok(far(16) < 1 && far(7) < 1 && far(3) > 60 && far(10) > 60 && far(-14) < 1);
});
test('ride: in the dark they go back to her, and it does not end there', () => {
  const g = start();
  g.tick();
  act(g, 'ride');
  const events = drive(g, 60, (e) => said(e, 'light/out'));
  assert.ok(said(events, 'light/out'));
  const rest = stay(g, 74, [areas.streetWest.center], 0, () => (g.s.players[0].health = 100));
  assert.ok(said(rest, 'her/followed') && line(rest, lines.onHer));
  assert.equal(ctx(g).id, 'home');
});
test('ride: on foot, in the wrong car, with a wreck: it goes on without the light', () => {
  const foot = start();
  foot.tick();
  act(foot, 'ride');
  stay(foot, 88, [areas.homeward.center], 0, () => (foot.s.players[0].health = 100));
  assert.equal(ctx(foot).id, 'home');
  const wreck = start();
  wreck.tick();
  act(wreck, 'ride');
  drive(wreck, 20, (e) => said(e, 'ride/gate'));
  car(wreck).health = 0;
  stay(wreck, 5, [areas.streetEast.center], 0, () => (wreck.s.players[0].health = 100));
  assert.equal(ctx(wreck).id, 'home');
  // Before she has given them the key it is a parked car.
  const early = start();
  early.tick();
  car(early).occupants.push(0);
  early.s.players[0].vehicle = car(early).id;
  early.tick();
  assert.equal(early.s.players[0].vehicle, null);
});
test('wash: the belt takes the car, nobody can see, the doors open, and the light goes on without them', () => {
  for (const n of [1, 4]) {
    const { g, events } = washing(n);
    assert.ok(said(events, 'wash/in') && ctx(g).id === 'wash');
    const first = stay(g, BELT.idea + 0.5);
    assert.ok(said(first, 'wash/foam') && g.s.smoke.filter((o) => o.soldier >= 60200).length >= 5);
    assert.ok(g.s.players.every((p) => p.stunt?.kind === 'squeeze' && p.vehicle === null), 'they sit where they sat');
    assert.ok(Math.abs(along(g.s.players[0].position)[1]) < 1.2);
    // Low and still until it is out.
    stay(g, 2.2, [], Button.use);
    assert.ok(g.s.players.every((p) => !p.stunt), 'the doors stay shut');
    const crouched = stay(g, 28, [], Button.crouch, () => g.s.players.forEach((p) => (p.health = 100)));
    assert.ok(!said(crouched, 'wash/found') && line(crouched, lines.good), phases(crouched).join(' '));
    assert.ok(along(car(g).position)[0] > 18, 'it stands at ' + along(car(g).position)[0]);
    assert.equal(ctx(g).id, 'hide');
  }
});
test('wash: whoever stays in his seat, or fights, is in it, and it goes on', () => {
  const { g } = washing(), events = stay(g, 40, [], 0, () => (g.s.players[0].health = 100));
  assert.ok(said(events, 'wash/kept') && ctx(g).id === 'hide');
  const loud = washing().g, heard = stay(loud, 45, [], Button.use | Button.fire, () => (loud.s.players[0].health = 100));
  assert.ok(said(heard, 'wash/found') && line(heard, lines.found) && ctx(loud).id === 'hide');
});
test('wash: saved in the foam and loaded again, and whoever falls there does not drive the whole way again', () => {
  const { g } = washing();
  stay(g, 6);
  const saved = g.save(), was = along(g.s.players[0].position)[0];
  stay(g, 5);
  g.restore(saved);
  assert.ok(Math.abs(along(g.s.players[0].position)[0] - was) < 0.2 && g.s.players[0].stunt?.kind === 'squeeze');
  stay(g, 7, [], Button.use);
  g.s.players[0].health = 0;
  for (let k = 0; k < 30 * 30 && !(g.s.players[0].health > 0); k++) g.tick();
  stay(g, 0.5);
  assert.ok(ctx(g).id === 'wash' && along(g.s.players[0].position)[0] > -25, `${ctx(g).id} ${along(g.s.players[0].position)[0]}`);
});
test('wash: slipping away ends it, and so does winning. Only whoever sits there waits for the belt', () => {
  const took = (kind: 'sits' | 'slips' | 'wins') => {
    const { g } = washing(), p = g.s.players[0], from = g.s.counters['wash/in'], a = g.s.army;
    while (ctx(g).id === 'wash' && g.s.time - from < 1800) {
      const t = (g.s.time - from) / 30;
      if (kind === 'wins' && t > 14) for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === 'gropers') a.hp[i] = 0;
      stay(g, 1 / 30, [], kind === 'sits' ? 0 : t < 11.5 ? Button.use : kind === 'slips' ? Button.crouch : t < 12 ? Button.fire : 0, () => (p.health = 100));
    }
    return (g.s.time - from) / 30;
  };
  const sits = took('sits'), slips = took('slips'), wins = took('wins');
  assert.ok(slips < 22 && wins < 22 && sits > 32 && sits < 42, [sits, slips, wins].join(' '));
});
test('home: whoever walks up to the empty car afterwards is not sitting in it again', () => {
  const { g } = washing(), p = g.s.players[0];
  stay(g, BELT.idea + 1.2);
  for (let t = 0; t < 50 && ctx(g).id === 'wash'; t++) stay(g, 1, [], Button.crouch | Button.use, () => (p.health = 100));
  stay(g, 1, [bay(20, 12)]);
  while ((g.s.time - g.s.counters['wash/in']) / 30 < BELT.ends + 1) stay(g, 1, [bay(20, 12)], 0, () => (p.health = 100));
  const rest = [...car(g).position] as Vec3;
  for (let k = 0; k < 12; k++) {
    const yaw = (k * Math.PI) / 6;
    p.position = at(g, [rest[0] + Math.sin(yaw) * 3, rest[1], rest[2] + Math.cos(yaw) * 3]);
    p.velocity = [0, 0, 0];
    for (let t = 0; t < 45; t++) { g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw, pitch: 0, buttons: 0, weaponSlot: 0 }); g.tick(); p.health = 100; assert.equal(p.stunt ?? null, null, 'from ' + k * 30); }
  }
  stay(g, 3, [bay(20, 12)]);
  assert.ok(apart(rest, car(g).position) < 0.1, 'and the car stays where it is');
});
test('home: low under the roof nobody finds them, in the open one of them comes, and either way the lamp is gone', () => {
  for (const [spot, buttons] of [[waiting, Button.crouch], [bay(16), 0]] as const) {
    const { g } = washing(), seen = buttons === 0, a = g.s.army;
    stay(g, BELT.idea + 1.2);
    for (let t = 0; t < 50 && ctx(g).id === 'wash'; t++) stay(g, 1, [], Button.crouch | Button.use, () => (g.s.players[0].health = 100));
    assert.equal(ctx(g).id, 'hide');
    let foes = 0;
    const events: SimEvent[] = [];
    for (let t = 0; t < 80 && ctx(g).id === 'hide'; t++) {
      events.push(...stay(g, 1, [typeof spot === 'function' ? spot(ctx(g)) : spot], buttons, () => (g.s.players[0].health = 100)));
      const found = [...a.view.pose!].map((p, i) => i).filter((i) => i < a.view.count && a.groups[a.group[i]] === 'found' && a.hp[i] > 0);
      foes = Math.max(foes, found.length);
      if (t > 20) for (const i of found) a.hp[i] = 0;
    }
    assert.ok(said(events, 'home/seen') === seen && foes === (seen ? 1 : 0), `${foes} came`);
    assert.ok(said(events, 'home/past') && (said(events, 'light/taken') || said(events, 'light/dead')));
    if (!seen) assert.ok(line(events, lines.empty) && line(events, lines.takeIt));
    assert.equal(ctx(g).id, 'home');
  }
});
/** Low under the roof until they have ridden off with the lamp. */
/** Low, and out of the way of the one on foot: where the marker is. */
function waited(spot: Vec3 | ((c: ReturnType<typeof ctx>) => Vec3) = waiting, buttons: number = Button.crouch) {
  const { g } = washing(), alive = () => (g.s.players[0].health = 100);
  stay(g, BELT.idea + 1.2);
  for (let t = 0; t < 50 && ctx(g).id === 'wash'; t++) stay(g, 1, [], Button.crouch | Button.use, alive);
  const events: SimEvent[] = [];
  for (let t = 0; t < 160 && ctx(g).id === 'hide'; t++) events.push(...stay(g, 0.5, [typeof spot === 'function' ? spot(ctx(g)) : spot], buttons, alive));
  return { g, events };
}
const slots = (g: Game, name: string) => { const a = g.s.army, out: number[] = []; for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === name && a.hp[i] > 0) out.push(i); return out; };
test('hide: he with the soap answers for them once, and then two lights come', () => {
  const { g, events } = waited();
  assert.ok(line(events, lines.whoIsIt) && line(events, lines.onlyMe) && !said(events, 'home/seen'));
  assert.equal(ctx(g).id, 'home');
  assert.equal(slots(g, 'soaped').length, 1);
  const end = stay(g, 60, [bay(1)], 0, () => (g.s.players[0].health = 100));
  for (const x of [lines.promised, lines.hers, lines.morning, lines.noHer]) assert.ok(line(end, x), JSON.stringify(x));
  assert.ok(said(end, 'film/caught') && said(end, 'complete') && !line(end, lines.quiet));
});
test('hide: one of them gets down, his boots go past the gap, and nobody hears a step while the horse makes a noise', () => {
  // Low, and on the other side as soon as he turns round: nobody has been there, and nobody has fired a shot.
  const { g, events } = waited(), n = g.s.counters, list = phases(events);
  for (const [a, b] of [['home/search', 'soap/told'], ['soap/told', 'hide/down'], ['hide/down', 'horse/blows'], ['horse/blows', 'hide/round'], ['hide/round', 'light/taken'], ['light/taken', 'home/past']]) assert.ok(list.includes(a) && list.indexOf(a) < list.indexOf(b), `${a} before ${b}: ${list.join(' ')}`);
  assert.ok(!list.includes('home/seen') && !list.includes('hide/spared'), list.join(' '));
  const long = (n['hide/over'] - n['hide/at']) / 30;
  assert.ok(long > 26 && long < 46, 'seconds: ' + long);
  assert.ok(!g.s.vehicles.some((v) => v.tag === 'mare' && v.position[1] > -100), 'he has taken her with him');
  // Whoever lies right in his way has the horse on his side, and he goes past.
  const inWay = phases(waited(bay(1, 2.3)).events);
  assert.ok(inWay.includes('hide/spared') && !inWay.includes('home/seen') && inWay.includes('light/taken'), inWay.join(' '));
  // But only once. Whoever is in his way on the way back as well is found.
  const twice = phases(waited((c) => bay(1, (c.counters['hide/leg'] ?? 0) >= 2 ? 2.3 : -2.3)).events);
  assert.ok(twice.includes('hide/spared') && twice.indexOf('hide/spared') < twice.indexOf('home/seen'), twice.join(' '));
});
test('hide: a step in the quiet makes him stop, the same step under the noise of the horse does not', () => {
  const step = (loud: boolean) => {
    const { g } = washing(), alive = () => (g.s.players[0].health = 100), n = g.s.counters;
    stay(g, BELT.idea + 1.2);
    for (let t = 0; t < 50 && ctx(g).id === 'wash'; t++) stay(g, 1, [], Button.crouch | Button.use, alive);
    const quiet = () => { const t = (g.s.time - (n['horse/blows'] ?? Infinity)) / 30; return loud ? t > 0.1 && t < 0.6 : t > 3.6 && t < 5; };
    for (let t = 0; t < 60 * 30 && !(n['hide/down'] !== undefined && quiet()); t++) stay(g, 1 / 30, [bay(1, 4)], Button.crouch, alive);
    const had = n['hide/hears'];
    // `stay` puts him somewhere. A step is something he has to take himself.
    const events: SimEvent[] = [], p = g.s.players[0], to = bay(6, 4), yaw = Math.atan2(p.position[0] - to[0], p.position[2] - to[2]);
    for (let k = 0; k < 27; k++) { alive(); g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw, pitch: 0, buttons: 0, weaponSlot: 0 }); events.push(...g.tick().events); }
    return { heard: said(events, 'hide/hears') && had === undefined };
  };
  assert.ok(step(false).heard);
  assert.ok(!step(true).heard);
});
test('hide: if the one on foot does not come back, the other takes the lamp all the same', () => {
  const { g } = washing(), alive = () => (g.s.players[0].health = 100), n = g.s.counters;
  stay(g, BELT.idea + 1.2);
  for (let t = 0; t < 50 && ctx(g).id === 'wash'; t++) stay(g, 1, [], Button.crouch | Button.use, alive);
  for (let t = 0; t < 60 && n['hide/down'] === undefined; t++) stay(g, 0.5, [bay(1, 2.4)], Button.crouch, alive);
  // Nobody rides off on his horse.
  const mare = car(g, 'mare'), p = g.s.players[0];
  mare.occupants.push(p.id);
  p.vehicle = mare.id;
  stay(g, 0.2);
  assert.equal(p.vehicle, null);
  for (const i of slots(g, 'search')) if (UNITS[g.s.army.view.unit[i]] === 'sergeant') g.s.army.hp[i] = 0;
  const events: SimEvent[] = [];
  for (let t = 0; t < 120 && ctx(g).id === 'hide'; t++) events.push(...stay(g, 0.5, [bay(1, 2.4)], Button.crouch, alive));
  assert.ok(said(events, 'light/taken') && ctx(g).id === 'home' && (n['hide/over'] - n['hide/at']) / 30 < 60);
  mare.occupants.push(p.id);
  p.vehicle = mare.id;
  stay(g, 0.2);
  assert.equal(p.vehicle, null, 'not in the last act either');
});
test('hide: whoever stands in the open has a few seconds more, because of him, and not if he has been hurt', () => {
  const when = (hurt: boolean) => {
    const { g } = washing(), alive = () => (g.s.players[0].health = 100);
    stay(g, BELT.idea + 1.2);
    for (let t = 0; t < 50 && ctx(g).id === 'wash'; t++) stay(g, 1, [], Button.crouch | Button.use, alive);
    stay(g, 0.6, [bay(16)], 0, alive);
    if (hurt) for (const i of slots(g, 'soaped')) g.s.army.hp[i] -= 1;
    const from = g.s.time;
    for (let t = 0; t < 1500 && g.s.counters['hide/seen'] === undefined; t++) stay(g, 1 / 30, [bay(16)], 0, alive);
    return (g.s.counters['hide/seen'] - from) / 30;
  };
  const vouched = when(false), alone = when(true);
  assert.ok(vouched - alone > 4 && vouched - alone < 7, vouched + ' ' + alone);
});

test('among: ten men get up for a lantern, stop when it stops, and sit down round it', () => {
  const g = start(), a = g.s.army, v = a.view, lantern = () => g.s.props.find((p) => p.id === 'lantern')!.position;
  const from = [...lantern()] as Vec3, far = () => slots(g, 'moths').map((i) => apart([v.x[i], 0, v.z[i]], [lantern()[0], 0, lantern()[2]]));
  const events = stay(g, 20), mid = [...lantern()] as Vec3;
  assert.ok(said(events, 'moths/up') && said(events, 'moths/turn') && apart(from, mid) > 7, 'at 0:20 it is on its way');
  assert.ok(Math.min(...far()) < 3 && Math.max(...far()) < 8, 'and they are behind it: ' + far().map((x) => x.toFixed(1)));
  const rest = stay(g, 30);
  assert.ok(said(rest, 'moths/down') && far().every((d) => d < 3.6) && slots(g, 'moths').every((i) => v.pose[i] === 1), far().map((x) => x.toFixed(1)).join(' '));
  const h = start();
  stay(h, 16);
  h.s.counters.rude = h.s.time;
  stay(h, 1);
  assert.ok(!said(stay(h, 20), 'moths/down'), 'nobody follows a light while there is shooting');
});
test('lane: it runs, take that one, and where to: one after the other, and only then she drives', () => {
  const g = start();
  g.tick();
  act(g, 'lane');
  const at0: Record<string, number> = {}, van = g.s.vehicles.find((v) => v.tag === 'van')!;
  g.s.counters['van/go'] = g.s.time;
  let left = 0;
  const from = [...van.position] as Vec3;
  for (let t = 0; t < 12 * 30; t++) {
    for (const e of g.tick().events) if (e.type === 'line') at0[e.id] ??= t / 30;
    if (!left && apart(van.position, from) > 1) left = t / 30;
  }
  const id = (x: object) => (x as { line: string }).line, two = at0[id(lines.van2)], three = at0[id(lines.van3)];
  assert.ok(two > 1 && three - two > 3.5 && left > three, [two, three, left].join(' '));
});

test('house: four rifles do not get through with him before he has come out and opened the flour, and then they do', () => {
  const g = fight(4), a = g.s.army, i = a.view.id.indexOf(ctx(g).boss('quartermaster')!.id), n = g.s.counters, spots = [2.5, 3.2, 3.9, 4.6].map((x, k) => ({ stays: room(x, -4 - k) }));
  const events: SimEvent[] = [];
  // Whatever hits him, all the time, as hard as four of them do it in earnest.
  for (let k = 0; k < 60 && n.beaten === undefined; k++) {
    if (a.hp[i] > 0) a.hp[i] = Math.max(1, a.hp[i] - 150);
    events.push(...dine(g, 0.5, spots));
    if (n.dust === undefined) assert.ok(n.beaten === undefined && a.hp[i] >= a.max[i] * 0.39, `${k}: ${a.hp[i]}`);
    if (k === 6 && n['host/came'] === undefined) g.s.players[0].ammo = 0;
  }
  assert.ok(said(events, 'host/out') && said(events, 'dust/up') && said(events, 'host/beaten'));
  assert.equal(a.max[i], 340);
});
test('house: whoever shoots the wooden counter does not bring the rest of the roof down on anybody', () => {
  const g = fight(), w = g.world, base = w.panelBase(1965)!, roof = () => [48, 49, 50, 51, 53, 54, 59].filter((i) => w.hp[base + i] > 0).length, was = roof();
  assert.ok(was > 4);
  for (const i of [36, 37, 200, 202, 206, 215, 216, 218, 219]) if (w.hp[base + i] > 0) w.damage(g, base + i, 900, [0, 0, 1], w.boxes[base + i].panel.center);
  stay(g, 3, [room(2.5, -4)]);
  assert.equal(roof(), was);
});
test('ride: her van drives off although somebody stands beside it, but over nobody, and the marker waits at the car', () => {
  const run = (forward: number, right: number) => {
    const g = start(2);
    g.tick();
    act(g, 'lane');
    const van = car(g, 'van'), from = [...van.position] as Vec3, turn = 2 * Math.atan2(van.rotation[1], van.rotation[3]);
    g.s.counters['van/go'] = g.s.time;
    const spot: Vec3 = [from[0] - Math.sin(turn) * forward + Math.cos(turn) * right, from[1], from[2] - Math.cos(turn) * forward - Math.sin(turn) * right];
    stay(g, 13, [spot, spot]);
    return { g, gone: apart(van.position, from) };
  };
  const beside = run(0, 1.9);
  assert.ok(beside.gone > 4, `beside ${beside.gone}`);
  assert.ok(run(4, 0).gone < 1);
  const { g } = beside, c = car(g).position;
  assert.equal(g.runtime.id, 'ride');
  // One of them comes past. The marker does not run ahead of the other for that.
  stay(g, 1, [[c[0] + 7, c[1], c[2]], [c[0] + 30, c[1], c[2] + 5]]);
  assert.ok(apart(heading(ctx(g)), c) < 1);
});

// ---- One mouth
/** Everything that is said, and whether anybody was cut short. */
function talk(g: Game, seconds: number, step: (g: Game) => SimEvent[], until?: (e: SimEvent[]) => boolean) {
  const events: SimEvent[] = [], said: { at: number; who: string; text: string }[] = [];
  for (let k = 0; k < seconds * 30 && !until?.(events); k++) for (const e of step(g)) { events.push(e); if (e.type === 'line') said.push({ at: g.s.time / 30, who: e.speaker, text: e.id }); }
  const cut = said.filter((x, i) => said[i + 1] && said[i + 1].at - x.at < needs(x.text) - 0.05);
  return { events, said, cut, heard: (l: object) => said.find((x) => 'line' in l && x.text === l.line)?.at ?? -1 };
}
test('voices: from the last answer to the last man he misses nobody talks into anybody, and the roof comes down without a word', () => {
  for (const n of [1, 4]) {
    const g = inside(n, 3, true), guests = Array.from({ length: n }, () => ({ say: honest, eats: true as const }));
    const first: { at: number; text: string }[] = [];
    let seen = 0;
    dine(g, 130, guests, (list) => { for (; seen < list.length; seen++) { const e = list[seen]; if (e.type === 'line') first.push({ at: g.s.time / 30, text: e.id }); } return ended(list); });
    const { said: after, heard } = talk(g, 34, (x) => stay(x, 1 / 30, x.s.players.map((_, i) => room(3, -1.4 - i)), 0, () => x.s.players.forEach((p) => (p.health = 100))));
    const all = [...first, ...after];
    for (const [i, x] of all.entries()) if (all[i + 1] && x.text !== (lines.whole as { line: string }).line) assert.ok(all[i + 1].at - x.at > needs(x.text) - 0.1, `${n}: "${x.text}" has ${(all[i + 1].at - x.at).toFixed(1)} s before "${all[i + 1].text}"`);
    const order = [lines.up1, lines.up2, lines.countOff, lines.countOne, lines.countTwo, lines.countFour, lines.countThree].map(heard);
    assert.ok(order.every((t, i) => t > 0 && (!i || t > order[i - 1])), order.join());
    // Nothing between the order to get up and "it is not done": that is what the picture is for.
    const through = after.filter((x) => x.at > order[0] && x.at < order[1]);
    assert.equal(through.length, 0, through.map((x) => x.text).join(' '));
    assert.ok(order[1] - order[0] > 7, String(order[1] - order[0]));
    assert.equal(after.filter((x) => x.at > order[2] && x.at < order[6]).length, 3, 'nobody talks into the count');
  }
});
test('voices: what somebody has to know waits for its turn, what is said by the way is not said', () => {
  const g = start(1, 3, true);
  stay(g, 2);
  // The van, a friend who will not fight, and the man in front of the house, all in one tick: before, only the last could be read.
  act(g, 'lane');
  stay(g, 12, [areas.behind.center]);
  g.s.counters['van/go'] = g.s.time;
  const { said: heard, cut } = talk(g, 14, (x) => stay(x, 1 / 30, [areas.behind.center]));
  assert.deepEqual([heard.some((x) => x.text === (lines.van2 as { line: string }).line), heard.some((x) => x.text === (lines.van3 as { line: string }).line), cut.length], [true, true, 0], heard.map((x) => x.text).join(' '));
  assert.ok(!heard.some((x) => x.text === (lines.friend as { line: string }).line));
});
test('voices: nobody hears about something twice after a saved game, and a sentence that waited still comes', () => {
  const g = helping(1, 3, true);
  const a = talk(g, 60, (x) => serve(x, 1 / 30, () => false)), saved = g.save();
  assert.ok(a.cut.length === 0, a.cut.map((x) => x.text).join(' '));
  const b = talk(g, 8, (x) => x.tick().events).said.map((x) => x.text);
  g.restore(saved);
  assert.deepEqual(talk(g, 8, (x) => x.tick().events).said.map((x) => x.text), b);
});

// ---- A part for the third and the fourth friend
const warm = (g: Game, k: number) => g.s.props.find((p) => p.id === 'warm/' + k)!, hint = (g: Game, ask: string) => g.s.counters['hint/' + ask] !== undefined;
const keeper = (g: Game) => { const a = g.s.army, i = [...a.group].findIndex((q, k) => a.groups[q] === 'warden' && a.hp[k] > 0), v = a.view; return { i, at: [v.x[i], v.y[i], v.z[i]] as Vec3 }; };
const HINT = { loaded: lines.hintLoaded, all: lines.hintAll, order: lines.hintOrder, road: lines.hintRoad } as const;
test('among: as many fires call as he has questions, and whoever stays by one hears his', () => {
  for (const n of [1, 2, 3, 4]) {
    const g = start(n), want = plan(n)[0].map(([ask]) => ask);
    stay(g, 0.2);
    assert.deepEqual(KNOWS.filter((_, k) => asked(ctx(g), k)).sort(), [...want].sort(), String(n));
    assert.deepEqual(KNOWS.filter((_, k) => warm(g, k).active).sort(), want.filter((ask) => Math.abs(stoves[KNOWS.indexOf(ask)].s - POST) > 4.5).sort());
    const e = stay(g, 6, [stoves[0].guest], Button.use);
    assert.ok(line(e, lines.comeWarm) && line(e, lines.hintLoaded) && hint(g, 'loaded') && g.s.weaponsLowered);
    assert.equal(line(e, lines.askRow), n > 1);
    assert.equal(count(g, /./, true), 0, 'nobody minds');
    // Whoever only walks by has missed it, and nothing else.
    assert.ok(!hint(g, 'road'));
  }
});
test('among: four at four fires. The sergeant can only be at one, he stops for whoever stands in his way, and nobody is hurt', () => {
  const g = start(4), e = stay(g, 6, stoves.map((q) => q.guest), Button.use), got = KNOWS.filter((ask) => hint(g, ask));
  assert.ok(line(e, lines.shoo) && got.length === 3, got.join());
  // The one who was chased off comes back, and a friend asks the sergeant the way meanwhile.
  const k = KNOWS.findIndex((ask) => !hint(g, ask)), late = stay(g, 40, [stoves[k].guest], Button.use);
  assert.ok(line(late, HINT[KNOWS[k] as 'all']) && KNOWS.every((ask) => hint(g, ask)));
  assert.ok(g.s.players.every((p) => p.health === 100) && g.s.weaponsLowered);
  const h = start(2);
  stay(h, 0.2);
  // In front of him: he stands and points, and the fire next to him burns on.
  const held = stay(h, 5.6, [stoves[1].guest, down(POST - 1, 0.9)], Button.use);
  assert.ok(line(held, lines.warden) && line(held, lines.hintAll) && !line(held, lines.shoo));
  const free = start(2), alone = stay(free, 5.6, [stoves[1].guest], Button.use), [s] = laneOf(keeper(free).at);
  // Without that he is on his way there at once.
  assert.ok(line(alone, lines.shoo) || s < POST - 5, String(s));
});
test('among: a gun up, and the four run like everybody else. Nobody is left warming his hands', () => {
  const g = start(2);
  stay(g, 1, [stoves[0].guest]);
  stay(g, 1.5, [], Button.aim);
  assert.ok(g.s.counters.rude !== undefined && g.s.props.every((p) => !p.id.startsWith('warm/') || !p.active));
  assert.ok(warmProps.length === 4 && KNOWS.every((_, k) => g.s.counters[`life/told${k}/off`] !== undefined));
});
test('supper: what somebody has heard by a fire is worth a spoon if the answer is true, and nothing if it is a lie', () => {
  const play = (heard: boolean, head: Head) => {
    const g = inside();
    g.tick();
    if (heard) g.s.counters['hint/loaded'] = 1;
    const e = dine(g, 40, [{ say: (ask) => (ask === 'loaded' ? head : 'still') }], (e) => line(e, questions.road.ask));
    return { said: line(e, lines.ready), credit: g.s.counters.credit ?? 0, ends: g };
  };
  assert.deepEqual([play(true, 'nod'), play(false, 'nod'), play(true, 'shake'), play(true, 'still')].map((r) => [r.said, r.credit]), [[true, 1], [false, 0], [false, 0], [false, 0]]);
  // It is there afterwards as well, when time has begun to put the spoons down.
  const g = inside(), h = inside();
  for (const q of [g, h]) q.tick();
  for (let k = 0; k < 4; k++) credit(ctx(h));
  const quiet = (q: Game) => { dine(q, 26, [{}]); return spoons(ctx(q)); };
  assert.ok(quiet(h) < quiet(g));
});
test('kitchen: with three there is a ladle, with four a bucket too, with one or two neither', () => {
  for (const n of [1, 2, 3, 4]) {
    const g = helping(n), seen = new Set<string>();
    stay(g, 30, [], 0, () => { for (const id of ['stir', 'catch', 'catch2']) if (g.s.props.find((p) => p.id === id)!.active) seen.add(id); });
    assert.deepEqual([...seen].sort(), n < 3 ? [] : n < 4 ? ['stir'] : ['catch', 'catch2', 'stir'], String(n));
  }
});
test('kitchen: stirred it does not burn and that counts, left alone he shouts, and either way supper begins', () => {
  const g = helping(4), pot: Vec3 = room(4.4, 1.6), e: SimEvent[] = [];
  for (let k = 0; k < 60 && !line(e, lines.stirred); k++) e.push(...stay(g, 1, [pot], Button.use));
  assert.ok(line(e, lines.stirred) && !said(e, 'pot/over') && g.s.counters.credit! >= 1);
  const h = helping(4), left = stay(h, 2 * BOILS + 12);
  assert.ok(said(left, 'pot/over') && line(left, lines.burns) && line(left, lines.burns2) && !g.s.counters['pot/burnt']);
  serve(h, 150, reach('supper')(h));
  assert.equal(ctx(h).id, 'supper');
  assert.ok(line(dine(h, 16, [{}], (x) => line(x, lines.seatBurnt)), lines.seatBurnt));
  assert.ok(h.s.props.every((p) => !['stir', 'catch', 'catch2'].includes(p.id) || !p.active) && h.s.props.find((p) => p.id === 'taste')!.active, 'his pot is his own again');
});
test('kitchen: the rain comes through in one place after the other, and the third bucket is worth a spoon', () => {
  const g = helping(4), e: SimEvent[] = [], where = new Set<number>();
  for (let k = 0; k < 90 && !line(e, lines.leakDone); k++) { const on = g.s.props.find((p) => p.id.startsWith('catch') && p.active); if (on) where.add(leaks.findIndex((q) => apart(q, on.position) < 0.1)); e.push(...stay(g, 1, on ? [[...on.position]] : [], Button.use)); }
  assert.ok(line(e, lines.leak) && line(e, lines.leak2) && line(e, lines.leakDone) && where.size >= 3 && g.s.counters.credit! >= 1);
  // Nobody is pushed onto a bench by it, and it does not hang over a place where a bowl is wanted.
  assert.ok(!g.s.players[0].stunt && leaks.every((q) => apart(q, stew.pot) > 4));
});
test('kitchen: one sits down early, and three who are still busy are not called to the table', () => {
  const g = helping(4);
  stay(g, 12);
  const seat = room(-1.99, -5), e = stay(g, 14, [seat], Button.use);
  assert.ok(!e.some((x) => x.type === 'mission' && x.phase === 'supper'), 'fourteen seconds are not enough');
});
test('ride: whoever does not drive has a bottle in his hand, and a horse does not like glass', () => {
  const g = start(2);
  g.tick();
  act(g, 'ride');
  stay(g, 0.5);
  const v = car(g);
  g.s.players.forEach((p) => { p.position = [...v.position]; p.vehicle = v.id; v.occupants.push(p.id); p.stance = 'driving'; });
  const e = stay(g, 3, [], 0, () => (v.speed = 0));
  assert.equal(g.s.players[0].holding, undefined, 'he has a wheel');
  assert.equal(g.s.players[1].holding, 'bottle');
  assert.ok(line(e, lines.crate) && said(e, 'crate/1'));
  // A rider beside where it lands.
  const [x, , z] = v.position, i = [...g.s.army.group].findIndex((k, j) => g.s.army.groups[k] === 'hounds' && g.s.army.hp[j] > 0), r = g.s.army.view;
  if (i < 0) { g.runtime.act({ spawn: { unit: 'cavalry', at: [x + 14, -32, z], group: 'hounds', count: 1, pose: 'join' } } as never); }
  const j = [...g.s.army.group].findIndex((k, q) => g.s.army.groups[k] === 'hounds' && g.s.army.hp[q] > 0), p = g.s.players[1], events: SimEvent[] = [];
  [r.x[j], r.y[j], r.z[j]] = [x + 14, -32, z];
  for (let k = 0; k < 75; k++) {
    v.speed = 0;
    const yaw = Math.atan2(p.position[0] - r.x[j], p.position[2] - r.z[j]);
    g.s.players.forEach((q) => g.input(q.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: q === p ? yaw : q.yaw, pitch: -0.12, buttons: q === p && k < 4 ? Button.throwItem : 0, weaponSlot: 0 }));
    events.push(...g.tick().events);
    if (said(events, 'horse/shies')) break;
  }
  assert.ok(said(events, 'crate/out/1') && said(events, 'horse/shies') && g.s.army.dazed[j] > 0);
  stay(g, 2, [], 0, () => (v.speed = 0));
  assert.equal(p.holding, 'bottle', 'and there is another one');
});
test('ride: somebody who gets out for a moment has not lost the light', () => {
  const g = start();
  g.tick();
  act(g, 'ride');
  stay(g, 0.3);
  const v = car(g), p = g.s.players[0];
  p.position = [...v.position]; p.vehicle = v.id; v.occupants.push(0); p.stance = 'driving';
  stay(g, 1, [], 0, () => (v.speed = 0));
  v.occupants.length = 0; p.vehicle = null; p.stance = 'stand';
  stay(g, 25, [off3(v.position, 4)], 0, () => (p.health = 100));
  assert.equal(ctx(g).id, 'ride');
});
function off3([x, y, z]: Vec3, d: number): Vec3 { return [x + d, y, z]; }
test('home: whoever is beaten down before the net falls, or under it, is caught alive, and it does not begin again', () => {
  for (const [n, when] of [[1, 6.5], [1, 9], [3, 6.5], [3, 9]]) {
    const g = start(n);
    act(g, 'home');
    const e = stay(g, when, [areas.homeward.center], 0, () => g.s.players.forEach((p) => (p.health = 100)));
    if (n === 1) assert.equal(said(e, 'film/caught'), when > 7, 'before and under the net');
    g.s.players.forEach((p) => { p.health = 0; p.stance = 'downed'; g.s.kit[g.s.players.indexOf(p)].bleed = 60; });
    e.push(...stay(g, 40));
    assert.ok(said(e, 'film/caught') && said(e, 'complete') && !said(e, 'restore'), n + ' at ' + when);
  }
});

test('supper keeps asking after a guest leaves mid-question', () => {
  for (const leaving of [0, 1]) {
    const g = start(2), c = ctx(g), n = c.counters;
    act(g, 'supper');
    n['tb/since'] = g.s.time;
    n['tb/q0'] = 1;
    g.s.time += 16 * 30;
    askRound(c, 0);
    assert.equal(n['tb/to'], 1);
    g.leave(leaving);
    g.s.time += 3 * 30;
    askRound(c, 0);
    assert.equal(n['tb/to'], 0);
    g.s.time += 12 * 30;
    askRound(c, 0);
    assert.equal(n['tb/ask'], undefined);
  }
});

test('supper table: the recorded gaps between pedestals support a guest until their own section falls', () => {
  const g = start(), w = g.world;
  // Room coordinates from the supper recording, seconds 36, 42 and 59. The oak is 1.075 m above the
  // building origin, the tiles 0.26 m. A line seat is scripted, but a walker cannot stand here.
  for (const [across, depth] of [[-1.75, -5.11], [-1.9, -3.81], [-1.57, -3.82]]) {
    const [x, floor, z] = room(across, depth);
    assert.ok(w.blocked(x, floor, z, 0.31, 1.74), `open at ${across}, ${depth}`);
    assert.ok(Math.abs(w.groundHeight(x, z, floor + 1) - floor - 0.815) < 0.003);
    assert.ok(!w.blocked(x, floor + 0.815, z, 0.31, 1.74));
  }
  for (let i = 0; i < 4; i++) {
    const [x, floor, z] = room(-1.18, -7.09 + 1.3 * i);
    assert.ok(w.navBlocked(Math.round(2 * x) / 2, floor, Math.round(2 * z) / 2, false));
    assert.ok(Math.abs(w.groundHeight(x, z, floor + 1) - floor - 0.815) < 0.003);
    w.collapse(g, 1965, [8 + i]);
    assert.ok(Math.abs(w.groundHeight(x, z, floor + 1) - floor) < 0.003);
  }
});

test('lane: the riders at the first bend are already there before the delivery car starts', () => {
  for (const players of [1, 4]) {
    const g = start(players), v = g.s.army.view;
    g.tick();
    act(g, 'lane');
    g.tick();
    const riders = () => slots(g, 'hounds').map((i) => v.id[i]);
    const before = riders();
    assert.equal(before.length, players === 1 ? 2 : 3);
    act(g, 'ride');
    g.tick();
    assert.deepEqual(riders(), before);
  }
});
test('house: from the hall one walks to the cooler through the kitchen, and not round the house', () => {
  const g = start();
  g.tick();
  act(g, 'house');
  const land = g.land!, from = land.near(room(1, -5), 6), to = land.near(areas.ice.center, 4, land.part[from]);
  land.spread(from, 4000, to);
  const way = land.route(to)!;
  assert.ok(way.length > 3);
  for (let i = 0; i < way.length; i += 3) assert.ok(indoors([way[i], way[i + 1], way[i + 2]], 0.6), `it leads outside at ${way.slice(i, i + 3)}`);
  assert.ok(way.length / 3 < 18, `${way.length / 3} steps`);
});
