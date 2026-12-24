import type { Action, Big, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { poses } from '../../../src/sim/roles.ts';
import { bring, gestures } from '../03-dine-in/table.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas } from './places.ts';
import { scatter } from './works.ts';

// The workshop rule. There is powder on the shelf, so nobody draws in here, not they and not we. The master asks, and the answer is
// what somebody does with their head. The prisoner is not sure about leaving: thirty people write down every word. What changes that
// is not a word either. It lies on the table by the players' right hand. After supper in mission 3, whose nod and shake it uses.
// All memory is in the saved counters, so a restart in the middle goes on where it was.
type C = MissionContext;
const say = (speaker: string, line: string) => ({ speaker, line });
const cue = (signal: string): Action => ({ signal });

const FLOOR = -5.07;
export const MASTER: Vec3 = [-651.6, FLOOR, 222.4];
/** The green tank, on the players' left. The prisoner has told everybody that it heats water. */
export const TANK: Vec3 = [-654.3, -3.9, 225.1];
/** The table he talks across: two of them end to end, his side to the north. Whoever stands at it has their hands on it. */
export const TABLE: Vec3[] = [[-652.05, FLOOR, 223.75], [-650.75, FLOOR, 223.75]];
/** One of the finished guns, on their right, and the place on his table where it is laid down in front of everybody. */
export const PROOF: Vec3 = [-648.3, -4.05, 223.9], LAY: Vec3 = [-650.75, -4.05, 223.7];
export const stands: Vec3[] = [[-651.85, FLOOR, 224.42], [-651.2, FLOOR, 224.42], [-652.5, FLOOR, 224.42], [-650.55, FLOOR, 224.42]];

export const words = {
  rule: say('master', 'Down! Put it down, all of you! That shelf is powder.'),
  door: say('master', 'That was my door.'),
  here: say('master', 'Come here. Slowly. Hands on my table.'),
  table: say('master', 'Hands. On the table.'),
  smiths: say('master', 'You come through my door on a beam. Are you smiths?'),
  sent: say('master', 'Has somebody sent you for my scholar?'),
  missed: say('student', 'Did anybody notice I was gone? At school, I mean.'),
  come: say('student', 'I could break all of it. Then I’m nobody again. You’re sure?'),
  left: say('student', 'He’s not looking. Listen. Whatever you do, don’t look left.'),
  thirty: say('student', 'Here I say something and thirty people write it down.'),
  wolves: say('student', 'And it’s for wolves. They told me it’s for wolves.'),
  look: say('raghav', 'On the right. Look at the handle on that thing. Show them that.'),
  show: say('student', 'If there’s something I should see, bring it here.'),
  takes: say('master', 'Careful. That one has been out.'),
  notches: say('student', 'Those are notches. Somebody’s been counting.'),
  out: say('student', 'Everybody out! Break! Ten minutes, leave it, go!'),
  over: say('master', 'What is there to see?'),
  heater: say('master', 'Who has shut this valve? Scholar. Who has shut it?'),
  hand: say('master', 'Not the chain.'),
  drawn: say('master', 'In here? In HERE?'),
  enough: say('master', 'Enough. The scholar goes on the wagon. And ring the bell.'),
  stay: say('student', 'Then I’d rather stay where I’m useful. Sorry.'),
} as const;
type Ask = 'smiths' | 'sent' | 'missed' | 'come';
const ASKS: Ask[] = ['smiths', 'sent', 'missed', 'come'];
export const answers: Record<Ask, { yes: ReturnType<typeof say>; no: ReturnType<typeof say>; none: ReturnType<typeof say> }> = {
  smiths: { yes: say('master', 'Then I have seen better landings.'), no: say('master', 'No. A smith knocks.'), none: say('master', 'You have a head. Use it.') },
  sent: { yes: say('master', 'Good. One who doesn’t lie to me.'), no: say('master', 'Nobody. You hear that, scholar?'), none: say('master', 'So I must guess.') },
  missed: { yes: say('student', 'Who? No. You can’t nod a name.'), no: say('student', 'Okay. Thanks for not lying.'), none: say('student', 'Right.') },
  come: { yes: say('student', 'Okay. Okay. Stand back from it.'), no: say('student', 'Me neither. I’m doing it anyway.'), none: say('student', 'Say something!') },
};

/** won: the prisoner breaks it. caught: he has found out what the tank is. drawn, silent, stays: it goes loud. */
export const ENDS = ['won', 'caught', 'drawn', 'silent', 'stays'] as const;
export type End = (typeof ENDS)[number];
export const ended = (c: C): End | '' => ENDS[(c.counters['bn/end'] ?? 0) - 1] ?? '';
const finish = (c: C, way: End) => { if (!ended(c)) { c.counters['bn/end'] = ENDS.indexOf(way) + 1; mark(c, 'bn/ended'); c.act(cue('bench/' + way)); } };
/** The scene is on, and nobody has spoiled it yet. */
export const talking = (c: C) => ['rule', 'come', 'talk'].includes(c.big) && !ended(c);
/** He has turned to his fire. The one moment in which nobody watches their hands and eyes. */
export const away = (c: C) => (c.counters['bn/back'] ?? 0) > c.tick;

const pause = (a: { line: string }) => 0.9 + a.line.length * 0.05;
function speak(c: C, a: { speaker: string; line: string }) { c.act(a); c.counters['bn/quiet'] = Math.max(c.counters['bn/quiet'] ?? 0, c.tick) + Math.round(pause(a) * 30); }
const free = (c: C) => (c.counters['bn/quiet'] ?? 0) <= c.tick;
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Is this what somebody looks at? Not "roughly in front": the middle of the picture, up and down as well. */
export function eyesOn(p: PlayerState, at: Vec3, wide = 0.2) {
  const dx = at[0] - p.position[0], dy = at[1] - p.position[1] - 1.6, dz = at[2] - p.position[2], d = Math.hypot(dx, dy, dz) || 1, k = Math.cos(p.pitch);
  return (dx * -Math.sin(p.yaw) * k + dy * Math.sin(p.pitch) + dz * -Math.cos(p.yaw) * k) / d > Math.cos(wide);
}
/** The master looks at whoever he talks to, and at his fire when he has turned away. */
function turns(c: C) {
  const g = host(c), a = g.s.army, v = a.view, to = away(c) ? areas.forge.center : (c.near(MASTER, 9)?.position ?? stands[0]);
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || a.groups[a.group[i]] !== 'master' || v.pose[i] !== poses.indexOf('talk')) continue;
    const want = Math.atan2(v.x[i] - to[0], v.z[i] - to[2]), left = Math.atan2(Math.sin(want - v.yaw[i]), Math.cos(want - v.yaw[i]));
    v.yaw[i] += Math.max(-0.14, Math.min(0.14, left));
  }
}
function back(c: C, seconds: number) { c.counters['bn/back'] = c.tick + Math.round(seconds * 30); c.act(cue('bench/back')); }

/** Whoever walks out has answered as well, in whatever part of it. Their weapons are their own again a few seconds later. */
function leaves(c: C) {
  const n = c.counters;
  n['bn/gone'] = c.near(MASTER, 11) ? 0 : (n['bn/gone'] ?? 0) + 1;
  if (n['bn/gone'] > 100) { speak(c, words.enough); finish(c, 'silent'); }
}
/** What eyes and hands do while he watches. */
function watched(c: C) {
  const { counters: n } = c;
  if (away(c)) return;
  // Hands stay on the table, until somebody is asked to fetch something. He says so once. After that it costs patience.
  const off = n['bn/said/look'] === undefined && !c.near(MASTER, NEAR + 0.5);
  n['bn/off'] = off ? (n['bn/off'] ?? 0) + 1 : 0;
  if (n['bn/off'] > 40 && free(c)) {
    n['bn/off'] = 0;
    if (!mark(c, 'bn/table') && since(c, 'bn/table') > 4) { delete n['bn/table']; mark(c, 'bn/table'); n['bn/none'] = (n['bn/none'] ?? 0) + 1; }
    if ((n['bn/none'] ?? 0) >= 3) { speak(c, words.enough); return finish(c, 'silent'); }
    speak(c, words.table);
  }
  // Only a look that somebody makes: standing, and not in the first two seconds, because one way in leads past the tank. The pull of
  // the view goes to the master, so it never does this for them.
  const eyes = since(c, 'bn/near') > 2 && c.players.some((p) => p.health > 0 && Math.hypot(p.velocity[0], p.velocity[2]) < 0.8 && flat(p.position, MASTER) < 12 && eyesOn(p, TANK));
  n['bn/eyes'] = Math.max(0, (n['bn/eyes'] ?? 0) + (eyes ? 1 : -0.25));
  // The first time he only asks. That is the warning, and there is no second one.
  if (n['bn/eyes'] > 34 && mark(c, 'bn/over')) { n['bn/eyes'] = 0; speak(c, words.over); c.act(cue('bench/look')); }
  else if (n['bn/over'] !== undefined && since(c, 'bn/over') > 1.2 && n['bn/eyes'] > 26) { speak(c, words.heater); return finish(c, 'caught'); }
  // The chain takes two seconds. He says it once, and then he is there.
  if (c.work('chain') > 0.3) { if (mark(c, 'bn/hand')) speak(c, words.hand); else if (since(c, 'bn/hand') > 0.8) { speak(c, words.enough); finish(c, 'silent'); } }
}

/** One question after the other. A question that gets no answer costs patience, and he has three of it. */
function asks(c: C) {
  const { counters: n } = c, k = n['bn/ask'] ?? 0;
  if (n['bn/open']) {
    const ask = ASKS[k], t = since(c, 'bn/asked') - pause(words[ask]) * 0.55;
    let says = 0;
    for (let i = 0; i < c.players.length && !says; i++) if (c.players[i].health > 0 && (n[`head/${i}/at`] ?? -1) >= n['bn/asked'] + pause(words[ask]) * 0.55 * 30) says = n[`head/${i}`];
    if (!says && t < 6.5) return;
    n['bn/open'] = 0;
    n['bn/ask'] = k + 1;
    speak(c, answers[ask][says === 1 ? 'yes' : says === 2 ? 'no' : 'none']);
    c.act(cue('bench/' + (says === 1 ? 'yes' : says === 2 ? 'no' : 'none')));
    if (!says) n['bn/none'] = (n['bn/none'] ?? 0) + 1;
    // "Somebody has noticed" is kind, and the prisoner knows it.
    if (ask === 'missed' && says === 1) n['bn/kind'] = 1;
    if (ask === 'sent') back(c, 9.5);
    if (ask === 'come') {
      if (says === 1 || (says === 2 && !n['bn/kind'])) finish(c, 'won');
      else if (n['bn/kind']) { speak(c, words.stay); finish(c, 'stays'); }
      else { n['bn/ask'] = k; if ((n['bn/again'] = (n['bn/again'] ?? 0) + 1) > 1) { speak(c, words.stay); finish(c, 'stays'); } }
    }
    if ((n['bn/none'] ?? 0) >= 3 && !ended(c)) { speak(c, words.enough); finish(c, 'silent'); }
    return;
  }
  // He looks at them first, and says nothing.
  if (!free(c) || k >= ASKS.length || since(c, 'bn/near') < 2.4) return;
  const ask = ASKS[k];
  if (ask === 'missed' && mark(c, 'bn/said/left')) return speak(c, words.left);
  if (ask === 'come') {
    // Nobody is asked to break what they have made before they have seen what it does.
    if (c.used('lay')) { if (mark(c, 'bn/said/notches')) return speak(c, words.notches); }
    else {
      if (mark(c, 'bn/said/thirty')) return speak(c, words.thirty);
      if (mark(c, 'bn/said/wolves')) return speak(c, words.wolves);
      if (mark(c, 'bn/said/look')) return c.used('proof') ? undefined : speak(c, words.look);
      const t = since(c, 'bn/said/look');
      if (t > 11 && mark(c, 'bn/said/show')) { speak(c, words.show); return back(c, 5); }
      if (t > 26) { speak(c, words.enough); finish(c, 'silent'); }
      return;
    }
  }
  n['bn/open'] = 1;
  n['bn/asked'] = c.tick;
  speak(c, words[ask]);
  c.act(cue('bench/ask'));
}

const press = (c: C, id: string) => { const g = host(c); g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id)); };
/** What follows, whichever way it went. Each of them leads to the boiler, which is what the act waits for. */
function after(c: C) {
  const way = ended(c), t = since(c, 'bn/ended');
  if (way === 'won') {
    if (t > 1.6 && mark(c, 'bn/out')) { c.act(words.out); press(c, 'printers'); scatter(c, areas.forge.center, 30, 16); }
    if (t > 4 && mark(c, 'bn/valve')) press(c, 'chain');
  } else if (way === 'caught') {
    // Whoever opens it to look inside has opened it. Half the time to get out.
    if (t > 1.4 && mark(c, 'bn/valve')) press(c, 'chain');
    if (t > 1.4 && c.counters['boiler/opened'] !== undefined && mark(c, 'bn/short')) c.counters['boiler/opened'] -= 100;
  } else if (way && mark(c, 'bn/loud')) {
    if (way === 'drawn') c.act(words.drawn);
    // He is at the bell himself, so nobody has to run for it.
    mark(c, 'bell/rung');
    c.act({ setProp: 'bell', active: false });
    for (const a of [cue('bell/runs'), cue('bell/rung'), { group: 'master', pose: 'join' }, { director: true }, { send: ['levy', 'spearman', 'manAtArms', 'engineer'], from: 'carts' }] satisfies Action[]) c.act(a);
  }
}
/** Lives in the act for as long as it runs. */
export function bench(c: C) {
  if (c.id !== 'forge') return;
  // The order is the player's: a moment holds its act, but only once it has begun.
  if (c.big === '' && !ended(c)) {
    if (since(c, 'boiler/burst') > 3) return c.act({ goto: 'store' });
    // Whom the crane has set down in the middle of it, he gets to know. Whoever came on foot may walk past.
    if (c.counters['crane/in'] === undefined && !['ingram', 'court', 'street', 'road'].some((a) => c.inside(a))) for (const [area, act] of [['lawn', 'gun'], ['hill', 'store']]) if (c.inside(area)) return c.act({ goto: act });
  }
  // Set down in the middle of his shop by the crane, nobody has to look round first: he shouts as soon as the dust has settled.
  const waits = host(c).s.acts.big;
  if (waits && waits.step < 0 && c.counters['crane/in'] !== undefined && !c.used('chain')) waits.faced = 99;
  // On foot he shouts after two seconds at the latest, whoever is still missing. Coming near is enough to be told what the rule is.
  else if (waits && waits.step < 0 && waits.since && c.tick - waits.since > 66 && !c.used('chain')) waits.since = c.tick - 400;
  if (c.big === 'loud') finish(c, 'drawn');
  if (c.big && c.big !== 'over' && mark(c, 'bn/begins')) for (const id of ['proof']) c.act({ setProp: id, active: true });
  if (c.used('proof') && mark(c, 'bn/taken')) {
    c.act({ setProp: 'lay', active: true });
    // Whose hands it is in, for the picture.
    const near = c.players.reduce((a, p, i) => (flat(p.position, PROOF) < flat(c.players[a].position, PROOF) ? i : a), 0);
    c.act(cue('bench/by/' + near));
    if (talking(c)) speak(c, words.takes); }
  // First things first. A load of steel has just come through it.
  if (c.big === 'rule' && c.counters['crane/in'] !== undefined && since(c, 'bn/begins') > 2.6 && mark(c, 'bn/said/door')) c.act(words.door);
  if (talking(c)) { gestures(c); turns(c); if (c.used('chain')) finish(c, 'won'); else leaves(c); if (ended(c)) { /* The steps that are left only end it. */ } else if (c.big === 'talk') {
    // Whoever hesitates is led there, because a talk across a hall is none. Whoever has turned round and gone is not: that is an answer.
    if (mark(c, 'bn/near')) c.players.forEach((p, i) => { const far = flat(p.position, MASTER); if (p.health > 0 && far > NEAR + 0.4 && far < 11) bring(c, i, stands[i % 4], MASTER); });
    watched(c); if (!ended(c)) asks(c);
  } }
  if (ended(c)) { for (const id of ['proof', 'lay']) if (c.prop(id)?.active) c.act({ setProp: id, active: false }); after(c); }
}

/** As near as he wants them, metres. */
const NEAR = 3;
/** Between his face and the prisoner's, so that both are in the picture beside a shoulder. */
const FACES: Vec3 = [-651.75, -3.7, 222];
const ALL = { at: [MASTER[0], -3.6, MASTER[2]] as Vec3, half: [2.2, 1.6, 2.2] as Vec3, wider: -6, back: -0.25 };
/** Add to the act `forge`. It begins when somebody comes near the bench, on the crane's heels or on foot. */
export const rule: Big = {
  // One may refuse, walk out or shoot it apart. The big moment of the mission is the crane.
  pass: true,
  place: 'shop',
  late: stands,
  steps: [
    { id: 'rule', matters: { ...ALL, pull: 1 }, truce: true, drawn: 'loud', stand: stands, men: 'look', actions: [cue('bench/rule'), words.rule] },
    // Round the machine, six seconds at a walk, and he does not take his eyes off them.
    { id: 'come', after: 3.4, when: (c) => !!ended(c) || c.players.some((p) => p.health > 0 && eyesOn(p, FACES, 0.75)), atMost: 8, matters: { ...ALL, pull: 0.5 }, truce: true, drawn: 'loud', men: 'busy', actions: [cue('bench/come'), words.here] },
    { id: 'talk', after: 1.2, when: (c) => !!ended(c) || !!c.near(MASTER, NEAR), atMost: 12, matters: { ...ALL, at: FACES, pull: 0.35 }, truce: true, drawn: 'loud', men: 'busy', actions: [cue('bench/talk')] },
    // Long enough for the last word, and then it belongs to the boiler or to the bell.
    { id: 'end', after: 0.1, when: (c) => !!ended(c), atMost: 110, matters: { ...ALL, pull: 0.6 }, truce: true, drawn: 'loud', men: 'busy', lasts: 3 },
    { id: 'loud', onlyDrawn: true, matters: { ...ALL, pull: 0.2 }, men: 'fight', lasts: 1 },
  ],
};
/** Add to the mission's props. Both are off until the scene needs them. */
export const things = [
  { id: 'proof', at: PROOF, via: 'use' as const, radius: 2, work: 0.4, actions: [cue('bench/taken')] },
  { id: 'lay', at: LAY, via: 'use' as const, radius: 2.4, work: 0.4, actions: [cue('bench/laid')] },
];
export const off: Action[] = things.map((p) => ({ setProp: p.id, active: false }));
