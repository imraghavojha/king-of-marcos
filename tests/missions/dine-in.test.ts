import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { enterAct } from '../../src/sim/acts.ts';
import { problems } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { cloudy } from '../../content/missions/03-dine-in/boss.ts';
import { free } from '../../content/missions/03-dine-in/hall.ts';
import { lines, questions } from '../../content/missions/03-dine-in/lines.ts';
import { areas, depthOf, eaters, HEAD, indoors, room } from '../../content/missions/03-dine-in/places.ts';
import { how, over, plan, spoons } from '../../content/missions/03-dine-in/table.ts';

// Mission 3 in the real taco place. One test for every way supper can go, the wrong ones included.
const level = await levelFor('03-dine-in');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const start = (players = 1, seed = 3) => new Game({ seed, mission: '03-dine-in', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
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
function inside(players = 1, seed = 3) {
  const g = start(players, seed);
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

test('nobody says a word: the spoons go down one after the other, and the last one ends it', () => {
  const g = inside(), seen = new Set<number>(), events = dine(g, 75, [{}], (e) => (seen.add(spoons(ctx(g))), ended(e)));
  assert.equal(how(ctx(g)), 'spoons');
  assert.deepEqual([...seen].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(line(events, lines.silence) && said(events, 'truce/over'));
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
  assert.ok(said(dine(g, 8, [{}]), 'sign/through'), 'it comes all the same');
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
test('out of the front door in the middle of it: two men bring him back to the table', () => {
  const g = inside(), porch = areas.porch.center;
  dine(g, 6, [{}]);
  const events = dine(g, 4, [{ stays: porch }], (e) => line(e, lines.outside));
  assert.ok(line(events, lines.stay) && events.some((e) => e.type === 'brought') && indoors(g.s.players[0].position));
  assert.equal(ctx(g).id, 'supper');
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
test('one of you says no, he is not washing hands: back to the bench', () => {
  const g = inside(2), pin = areas.ice.center;
  dine(g, 5, [{}, {}]);
  const events = dine(g, 25, [{ say: (a) => (a === 'absent' ? 'shake' : 'still') }, { stays: [pin[0], pin[1] - 0.8, pin[2]] }], (e) => e.some((x) => x.type === 'brought' && x.player === 1));
  assert.ok(events.some((e) => e.type === 'brought' && e.player === 1) && !free(ctx(g)));
});
test('three and four people are each asked something of their own', () => {
  for (const n of [2, 3, 4]) {
    const asked = plan(n).flat(), whom = new Set(asked.map(([, i]) => i));
    for (let i = 0; i < n; i++) assert.ok(whom.has(i), `${i} of ${n} is never asked`);
    assert.equal(new Set(asked.map(([q]) => q)).size, asked.length);
  }
  const g = inside(4), events = dine(g, 100, Array.from({ length: 4 }, () => ({ say: honest, eats: true })), ended);
  assert.ok(g.s.players.every((_, i) => said(events, 'ask/' + i)));
  assert.ok(g.s.players.every((_, i) => g.s.counters['sat/' + i] !== undefined), 'not everybody found a seat');
  assert.equal(how(ctx(g)), 'refused');
});

test('the sign: it leans, lies down on the roof, comes through and tears loose, and nobody has to die under it', () => {
  const g = inside(), clear = room(3, -1.4);
  dine(g, 20, [{ buttons: (t) => (t > 200 ? Button.aim : 0) }], ended);
  const at: Record<string, number> = {}, from = g.s.time, hurt: SimEvent[] = [];
  const events = dine(g, 22, [{ stays: clear }], (e) => { for (const x of e) if (x.type === 'mission' && at[x.phase] === undefined) at[x.phase] = (g.s.time - from) / 30; return said(e, 'big/over'); });
  for (const e of events) if (e.type === 'playerHurt') hurt.push(e);
  assert.ok(at['sign/lean'] < at['sign/roof'] && at['sign/roof'] < at['sign/through'] && at['sign/through'] < at['sign/down'], JSON.stringify(at));
  assert.ok(at['sign/roof'] > 3, 'there is a warning of three seconds');
  assert.ok(said(events, 'big/over') && ctx(g).id !== 'among');
  assert.equal(hurt.length, 0);
  // It lies where the table was, and the sky is over it.
  const c = g.world.course!, pose = c.pose(c.piece('sign'));
  assert.ok(Math.abs(depthOf(pose.p) + 6.5) < 2, String(depthOf(pose.p)));
  assert.equal(g.world.covered(...room(-1, -5, 3), ...room(-1, -5, 9)), false, 'the roof is still there');
});
test('somebody who stays under it is hurt, and plays on from beside it', () => {
  const g = inside(), under = room(-1.4, -4.6);
  dine(g, 20, [{ buttons: (t) => (t > 200 ? Button.aim : 0) }], ended);
  const events = dine(g, 16, [{ stays: under }]);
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
  assert.ok(said(events, 'supper') && g.s.weaponsLowered);
});
test('whoever stops in the doorway or in the kitchen is called, and then shown to the bench', () => {
  for (const [where, buttons] of [[room(0, -9), 0], [room(0.4, 5), 0], [room(0, -9), Button.aim]] as const) {
    const g = inside(), events = dine(g, 18, [{ stays: where, buttons: () => buttons }], (e) => said(e, 'big/seat') || e.some((x) => x.type === 'brought'));
    assert.ok(events.some((e) => e.type === 'brought'), 'he stands there for ever');
    dine(g, 3, [{}]);
    assert.notEqual(ctx(g).big, '', 'supper has not begun');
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
test('his book in your hands: he gives up without a shot', () => {
  const g = fight(), book = areas.book.center;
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
  g.s.counters['host/at'] = g.s.time;
  a.hp[i] = a.max[i] * 0.5;
  const events = dine(g, 14, [at], (e) => said(e, 'dust/up'));
  assert.ok(said(events, 'dust/up') && line(events, lines.dust) && cloudy(ctx(g)));
  dine(g, 1.5, [at]);
  g.s.players[0].ammo = 7;
  const lit = dine(g, 4, [{ stays: room(2.4, 5.3), look: [g.s.counters['dust/x'], 0, g.s.counters['dust/z']], buttons: (t) => (t % 12 ? 0 : Button.fire) }], (e) => said(e, 'host/beaten'));
  assert.ok(said(lit, 'dust/lit') && beaten(g, lit) && line(lit, lines.beaten));
});

test('somebody who joins in the middle of any act sees the same place, and it goes on with him', () => {
  for (const act of ['among', 'supper', 'house', 'lane', 'home']) {
    const g = act === 'supper' ? inside() : start();
    if (act !== 'supper' && act !== 'among') enterAct(g, g.mission.acts!.findIndex((a) => a.id === act));
    dine(g, 9, [act === 'supper' ? {} : { stays: act === 'house' ? room(3, -4) : areas.homeward.center }]);
    g.join({ id: 1, name: '', character: 'aadin' });
    const events = dine(g, act === 'supper' ? 90 : 4, [{}, {}], act === 'supper' ? ended : undefined);
    assert.equal(g.s.players.length, 2, act);
    if (act === 'supper') assert.ok(ended(events) && said(events, 'ask/1'), 'he is never asked anything');
  }
});
test('save and restore in the middle of every act: the same game goes on', () => {
  for (const act of ['among', 'supper', 'house', 'lane', 'home']) {
    const g = act === 'supper' ? inside() : start();
    if (act !== 'supper' && act !== 'among') enterAct(g, g.mission.acts!.findIndex((a) => a.id === act));
    const guest = act === 'supper' ? { say: honest } : { stays: act === 'house' ? room(3, -4) : areas.homeward.center };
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
