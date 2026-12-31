import type { Action, Big, MissionContext } from '../../../src/sim/mission.ts';
import { Button, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { gestures } from '../03-dine-in/table.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas } from './places.ts';
import { pause, quiet, spoken } from './voice.ts';
import { FUSE, scatter } from './works.ts';

// The workshop rule. There is powder on the shelf, so nobody draws in here, not they and not we. The master asks, and the answer is
// what somebody does with their head. The prisoner is not sure about leaving: thirty people write down every word. What changes that
// is not a word either. It lies on the table by the players' right hand. After supper in mission 3, whose nod and shake it uses.
// All memory is in the saved counters, so a restart in the middle goes on where it was.
type C = MissionContext;
const say = (speaker: string, line: string) => ({ speaker, line });
const cue = (signal: string): Action => ({ signal });

const FLOOR = -5.07;
export const MASTER: Vec3 = [-651.6, FLOOR, 222.4];
/** What he wears: hood, apron, full beard, a hammer. Left to chance he had a ladder on his back and a road sign for a shield. */
const SMITH = 58620;
const FACE: Vec3 = [MASTER[0], FLOOR + 1.6, MASTER[2]];
/** The green tank, on the players' left. The prisoner has told everybody that it heats water. */
export const TANK: Vec3 = [-654.3, -3.9, 225.1];
/** The table he talks across: two of them end to end, his side to the north. Whoever stands at it has their hands on it. */
export const TABLE: Vec3[] = [[-652.05, FLOOR, 223.75], [-650.75, FLOOR, 223.75]];
/** One of the finished guns, on their right, and the place on his table where it is laid down in front of everybody. */
export const PROOF: Vec3 = [-648.3, -4.05, 223.9], LAY: Vec3 = [-650.75, -4.05, 223.7];
// Leave the aisle along the bench open to the finished gun. Shoulder to shoulder, the two on the right blocked the one answering.
export const stands: Vec3[] = [[-651.85, FLOOR, 224.32], [-651.2, FLOOR, 225.12], [-652.5, FLOOR, 224.32], [-650.55, FLOOR, 225.12]];

/** Somebody has to answer it or do it: it waits for its turn on the screen instead of being dropped (client/core/turns.ts). */
const must = <T extends object>(line: T) => ({ ...line, must: true as const });
export const words = {
  rule: must(say('master', 'Down! Put it down, all of you! That shelf is powder.')),
  door: say('master', 'That was my door.'),
  here: must(say('master', 'Come here. Slowly. Hands on my table.')),
  table: must(say('master', 'Hands. On the table.')),
  smiths: must(say('master', 'You come through my door on a beam. Are you smiths?')),
  sent: must(say('master', 'Has somebody sent you for my scholar?')),
  missed: must(say('student', 'Did anybody notice I was gone? At school, I mean.')),
  come: must(say('student', 'I could break all of it. Then I’m nobody again. You’re sure?')),
  left: say('student', 'He’s not looking. Listen. Whatever you do, don’t look left.'),
  thirty: say('student', 'Here I say something and thirty people write it down.'),
  wolves: say('student', 'And it’s for wolves. They told me it’s for wolves.'),
  look: say('raghav', 'Gun on the right. Put it on the table.'),
  show: say('student', 'If there’s something I should see, bring it here.'),
  takes: say('master', 'Careful. That one has been out.'),
  notches: say('student', 'How many of these did I make?'),
  out: say('student', 'Everybody out! Break! Ten minutes, leave it, go!'),
  over: say('master', 'What is there to see?'),
  heater: say('master', 'Who has shut this valve? Scholar. Who has shut it?'),
  hand: say('master', 'Not the chain.'),
  drawn: say('master', 'In here? In HERE?'),
  enough: say('master', 'Enough. The scholar goes on the wagon. And ring the bell.'),
  stay: say('student', 'Then I’d rather stay where I’m useful. Sorry.'),
  // What the last scene of the mission counts. Nobody had said the word before.
  pins: say('mohit', 'Those are firing pins. They’re printing firing pins.'),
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

/** Everything that is said here goes through this, and nobody begins before the last one could be read. */
function speak(c: C, a: { speaker: string; line: string }) { c.act(a); hold(c, a); }
function hold(c: C, a: { line: string }) { c.counters['bn/quiet'] = c.tick + Math.round(pause(a) * 30); spoken(c, a); }
const free = (c: C) => (c.counters['bn/quiet'] ?? 0) <= c.tick;
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Is this what somebody looks at? Not "roughly in front": the middle of the picture, up and down as well. */
export const eyesOn = (p: PlayerState, at: Vec3, wide = 0.2) => gaze(p, at) > Math.cos(wide);
/** 1 when it is exactly in the middle of the picture. */
function gaze(p: PlayerState, at: Vec3) {
  const dx = at[0] - p.position[0], dy = at[1] - p.position[1] - 1.6, dz = at[2] - p.position[2], d = Math.hypot(dx, dy, dz) || 1, k = Math.cos(p.pitch);
  return (dx * -Math.sin(p.yaw) * k + dy * Math.sin(p.pitch) + dz * -Math.cos(p.yaw) * k) / d;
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

/** Somebody's hand goes to the chain, and their eyes with it. */
function reaches(c: C) {
  const at = c.prop('chain')!.position, { kit } = host(c).s;
  return c.players.some((p, i) => p.health > 0 && flat(p.position, at) < 2.4 && !!(kit[i].frame.buttons & Button.use) && eyesOn(p, at, 0.35));
}

/** Whoever walks out has answered as well, in whatever part of it. Their weapons are their own again a few seconds later. */
function leaves(c: C) {
  const n = c.counters;
  n['bn/gone'] = c.near(MASTER, 11) ? 0 : (n['bn/gone'] ?? 0) + 1;
  if (n['bn/gone'] > 100 && free(c)) { speak(c, words.enough); finish(c, 'silent'); }
}
/** What eyes and hands do while he watches. */
function watched(c: C) {
  const { counters: n } = c;
  if (away(c)) return;
  // Hands stay on the table, until somebody is asked to fetch something. He says so once. After that it costs patience.
  const off = n['bn/said/look'] === undefined && !c.near(MASTER, NEAR + 0.5);
  n['bn/off'] = off ? (n['bn/off'] ?? 0) + 1 : 0;
  if (n['bn/off'] > 40 && free(c)) {
    const first = mark(c, 'bn/table');
    // The screen does not show the same sentence twice within twenty seconds, and nobody pays for one they have not been told.
    if (first || since(c, 'bn/table') > 21) {
      n['bn/off'] = 0; n['bn/table'] = c.tick;
      if (!first) n['bn/none'] = (n['bn/none'] ?? 0) + 1;
      if ((n['bn/none'] ?? 0) >= 3) { speak(c, words.enough); return finish(c, 'silent'); }
      speak(c, words.table);
    }
  }
  // Only a look that somebody makes: standing, not in the first two seconds, because one way in leads past the tank, and nearer to the tank
  // than to him. From the far side of the shop it stands right beside him, and whoever looks at him looks at him.
  const eyes = since(c, 'bn/near') > 2 && c.players.some((p) => p.health > 0 && Math.hypot(p.velocity[0], p.velocity[2]) < 0.8 && flat(p.position, MASTER) < 12 && eyesOn(p, TANK) && gaze(p, TANK) > gaze(p, FACE));
  n['bn/eyes'] = Math.max(0, (n['bn/eyes'] ?? 0) + (eyes ? 1 : -0.25));
  // The first time he only asks. That is the warning, and there is no second one.
  if (n['bn/eyes'] > 34 && free(c) && mark(c, 'bn/over')) { n['bn/eyes'] = 0; speak(c, words.over); c.act(cue('bench/look')); }
  else if (n['bn/over'] !== undefined && since(c, 'bn/over') > 1.2 && n['bn/eyes'] > 26 && free(c)) { speak(c, words.heater); return finish(c, 'caught'); }
  // The chain is out of reach as long as he looks: it was the old order on the screen, and it ended the scene before it had begun. Whoever
  // tries it all the same is told so once, and nothing is lost by it.
  if (free(c) && !c.prop('lay')?.active && reaches(c) && mark(c, 'bn/hand')) speak(c, words.hand);
}

/** One question after the other. A question that gets no answer costs patience, and he has three of it. */
function asks(c: C) {
  const { counters: n } = c, k = n['bn/ask'] ?? 0;
  if (n['bn/open']) {
    const ask = ASKS[k], t = since(c, 'bn/asked') - pause(words[ask]) * 0.55;
    let says = 0;
    for (let i = 0; i < c.players.length && !says; i++) if (c.players[i].health > 0 && (n[`head/${i}/at`] ?? -1) >= n['bn/asked'] + pause(words[ask]) * 0.55 * 30) says = n[`head/${i}`];
    if (!says && t < 6.5) return;
    // Whoever is quick with an answer still gets to hear the question.
    if (!free(c)) return;
    n['bn/open'] = 0;
    n['bn/ask'] = k + 1;
    c.act(cue('bench/' + (says === 1 ? 'yes' : says === 2 ? 'no' : 'none')));
    if (!says) n['bn/none'] = (n['bn/none'] ?? 0) + 1;
    // One sentence for one answer. If it is the last one, that is the one.
    const reply = answers[ask][says === 1 ? 'yes' : says === 2 ? 'no' : 'none'];
    // "Somebody has noticed" is kind, and the prisoner knows it.
    if (ask === 'missed' && says === 1) n['bn/kind'] = 1;
    if (ask === 'sent') back(c, 9.5);
    if (ask === 'come') {
      if (says === 1 || (says === 2 && !n['bn/kind'])) finish(c, 'won');
      else if (n['bn/kind'] || (n['bn/again'] = (n['bn/again'] ?? 0) + 1) > 1) finish(c, 'stays');
      else n['bn/ask'] = k;
    }
    if ((n['bn/none'] ?? 0) >= 3 && !ended(c)) finish(c, 'silent');
    speak(c, ended(c) === 'stays' ? words.stay : ended(c) === 'silent' ? words.enough : reply);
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

/** The prisoner does it. Nobody else has to, so it may have been out of reach until then. */
const press = (c: C, id: string) => { const g = host(c); if (!c.used(id)) c.act({ setProp: id, active: true }); g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id)); };
/** What follows, whichever way it went. Each of them leads to the boiler, which is what the act waits for. */
function after(c: C) {
  const way = ended(c), t = since(c, 'bn/ended');
  if (way === 'won') {
    // First they run, then one sees what the machines have made, and only then it is the tank's turn.
    // If somebody has opened the valve behind his back they are running already, and nobody has to send them.
    if (t > 1.6 && free(c) && mark(c, 'bn/out')) { if (c.counters['boiler/opened'] === undefined) speak(c, words.out); scatter(c, areas.forge.center, 30, 20);
      const g = host(c), v = g.s.army.view; for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && poses[v.pose[i]] === 'flee') mark(c, 'bn/sent/' + v.id[i]); }
    if (since(c, 'bn/out') > 1 && free(c) && quiet(c) && mark(c, 'bn/pins')) {
      if (!c.used('printers')) press(c, 'printers');
      // Somebody has to say what they have been printing, whoever has broken the machine: the last sentence of the mission counts them.
      if (mark(c, 'said/printers') && mark(c, 'voice/printers')) speak(c, words.pins);
    }
    if (since(c, 'bn/pins') > 0.5 && free(c) && mark(c, 'bn/valve')) press(c, 'chain');
  } else if (way === 'caught') {
    // Whoever opens it to look inside has opened it. Half the time to get out.
    if (t > 1.4 && free(c) && mark(c, 'bn/valve')) press(c, 'chain');
    if (c.counters['boiler/opened'] !== undefined && mark(c, 'bn/short')) c.counters['boiler/opened'] -= Math.round((FUSE - 3) * 30);
  } else if (way && mark(c, 'bn/loud')) {
    if (way === 'drawn') speak(c, words.drawn);
    // He is at the bell himself, so nobody has to run for it.
    mark(c, 'bell/rung');
    c.act({ setProp: 'bell', active: false });
    for (const a of [cue('bell/runs'), cue('bell/rung'), { group: 'master', pose: 'join' }, { director: true }, { send: ['levy', 'spearman', 'manAtArms', 'engineer'], from: 'carts' }] satisfies Action[]) c.act(a);
  }
}
/** The master is always the same man, after a restart as well. */
function dressed(c: C) {
  if (c.tick % 15) return;
  const a = host(c).s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.groups[a.group[i]] === 'master') v.look[i] = SMITH;
}
/** Ten minutes are ten minutes. Who has been sent out by the prisoner stays out, or the best end of the talk fills the yard with everybody nobody has shot. Called in every act. */
export function rest(c: C) {
  dressed(c);
  const t = since(c, 'bn/out'), g = host(c), v = g.s.army.view;
  if (t < 0 || t > 90 || c.tick % 15) return;
  c.counters.regroup = Math.max(c.counters.regroup ?? 0, c.counters['bn/out'] + 90 * 30);
  for (let i = v.count - 1; i >= 0; i--) {
    if (!(g.s.army.hp[i] > 0)) continue;
    const id = 'bn/sent/' + v.id[i], runs = poses[v.pose[i]] === 'flee';
    if (c.counters[id] === undefined) continue;
    // One of them sees somebody, and the whole group turns round (src/sim/population.ts). Not today.
    if (!runs) pose(g, i, 'flee');
    if (t > 3 && c.players.every((p) => flat(p.position, [v.x[i], 0, v.z[i]]) > 16) && hidden(g, v.x[i], v.y[i], v.z[i])) g.runtime.retire(v.id[i]);
  }
}
/**
 * What the screen asks for, and where the marker is. The old order is gone as soon as he opens his mouth, or it wins against the scene:
 * "Break the chain", as it was then, had it over after one second. Then it says whom to answer, with what, and what to bring.
 */
function order(c: C) {
  const { s, mission } = host(c), o = s.objective;
  if (!o) return;
  if (!talking(c)) {
    const hers = ended(c) === 'won' || ended(c) === 'caught';
    if (ended(c) && !hers && mark(c, 'bn/chain/back') && !c.used('chain')) c.act({ setProp: 'chain', active: true });
    // It is open, and it is going to burst. Or the prisoner is just doing it, and then nobody else has to.
    o.goal = c.counters['boiler/opened'] !== undefined || ended(c) === 'caught' ? 'Get out' : hers ? 'Stand back' : mission.acts![s.step].goal;
    if (hers) o.target = null;
    else if (!c.big && !ended(c) && !c.used('chain') && c.counters['crane/in'] !== undefined) {
      o.goal = 'Go to the bench';
      o.target = [...stands[0]];
    }
    return;
  }
  // Out of reach, but only while he looks. Who sees that his back is turned and thinks of it has earned it.
  if (!c.used('chain') && c.prop('chain')!.active !== away(c)) c.act({ setProp: 'chain', active: away(c) });
  const { counters: n } = c, shows = n['bn/said/look'] !== undefined && n['bn/said/notches'] === undefined;
  if (shows) { o.goal = 'Show them the gun'; o.target = [...(c.prop('lay')?.active ? LAY : PROOF)]; return; }
  // Somebody who has not found out after three seconds how one answers without a word is told.
  if (n['bn/open'] && since(c, 'bn/asked') - pause(words[ASKS[n['bn/ask'] ?? 0]]) > 1) mark(c, 'bn/how');
  o.goal = n['bn/how'] === undefined ? 'Answer him' : 'Nod, or shake';
  o.target = [...((n['bn/ask'] ?? 0) > 1 ? LAY : MASTER)];
}
// The student is a person outside the army's separation pass. During
// the truce the smith is also fixed at his mark. A guard coming to a
// stop beside either must take the last step around them.
function clearBench(c: C) {
  const student = c.person('classmate');
  if (!student || student.mode !== 'wait' || !c.near(MASTER, 30)) return;
  const { s, world } = host(c), a = s.army, v = a.view;
  const fixed = [student.position], master = a.groups.indexOf('master');
  for (let i = 0; i < v.count; i++) {
    if (a.group[i] === master && a.hp[i] > 0 && v.pose[i] === poses.indexOf('talk')) fixed.push([v.x[i], v.y[i], v.z[i]]);
  }
  for (let i = 0; i < v.count; i++) {
    if (a.group[i] === master || !(a.hp[i] > 0) || a.climb[i] || v.engine[i] || a.rail[i]) continue;
    for (const [x, y, z] of fixed) {
      const dx = v.x[i] - x, dz = v.z[i] - z;
      if (Math.abs(y - v.y[i]) > 0.65 || dx * dx + dz * dz >= 0.55 ** 2) continue;
      const d = Math.hypot(dx, dz), step = Math.min(0.08, 0.55 - d), angle = d > 0.01 ? Math.atan2(dz, dx) : i;
      for (const turn of [0, 0.75, -0.75, 1.3, -1.3]) {
        const X = v.x[i] + step * Math.cos(angle + turn), Z = v.z[i] + step * Math.sin(angle + turn);
        const Y = world.groundHeight(X, Z, v.y[i] + 0.25);
        if (Math.abs(Y - v.y[i]) > 0.22 || world.blocked(X, Y, Z, 0.28, 1.66)) continue;
        if (s.players.some(p => Math.abs(p.position[1] - Y) < 0.7 && Math.hypot(p.position[0] - X, p.position[2] - Z) < 0.46)) continue;
        // placed: an 8 cm separation step after checking height, wall clearance and all players above.
        v.x[i] = X; v.y[i] = Y; v.z[i] = Z;
        break;
      }
    }
  }
}

/** Lives in the act for as long as it runs. */
export function bench(c: C) {
  if (c.id !== 'forge') return;
  clearBench(c);
  // The order is the player's: a moment holds its act, but only once it has begun.
  if (c.big === '' && !ended(c)) {
    if (since(c, 'boiler/burst') > 3) return c.act({ goto: 'store' });
    // Whom the crane has set down in the middle of it, he gets to know. Whoever came on foot may walk past.
    if (c.counters['crane/in'] === undefined && !['ingram', 'court', 'street', 'road'].some((a) => c.inside(a))) for (const [area, act] of [['lawn', 'gun'], ['hill', 'store']]) if (c.inside(area)) return c.act({ goto: act });
  }
  // The gate opens onto the porch. The player walks through the door
  // and round the machine before the conversation can start.
  const waits = host(c).s.acts.big;
  // Somebody stands in his shop, and he is about to look up. Until then the chain is out of reach as well, and out of the shop again it is not.
  if (!c.used('chain') && !ended(c) && (c.big === '' || c.big === 'over')) { const free = !(waits && waits.step < 0 && waits.since); if (c.prop('chain')!.active !== free) c.act({ setProp: 'chain', active: free }); }
  if (waits && waits.step < 0 && waits.since && !c.used('chain')) {
    // Whoever is speaking finishes. The view is led to him for a second and a half, on foot for two, and then he shouts, whoever is still
    // missing and wherever they look. Coming near is enough to be told what the rule is.
    if (!quiet(c)) waits.faced = 0; else if (c.tick - waits.since > (c.counters['crane/in'] !== undefined ? 45 : 66)) waits.since = Math.min(waits.since, c.tick - 400);
  }
  if (c.big === 'loud') finish(c, 'drawn');
  if (c.big && c.big !== 'over' && mark(c, 'bn/begins')) for (const id of ['proof']) c.act({ setProp: id, active: true });
  if (c.used('proof') && mark(c, 'bn/taken')) {
    c.act({ setProp: 'lay', active: true });
    // Whose hands it is in, for the picture.
    const near = c.players.reduce((a, p, i) => (flat(p.position, PROOF) < flat(c.players[a].position, PROOF) ? i : a), 0);
    c.act(cue('bench/by/' + near));
  }
  // The sentences of the first two steps come from the moment itself. Here they get their time as well.
  for (const [step, a] of [['rule', words.rule], ['come', words.here]] as const) if (c.big === step && mark(c, 'bn/said/' + step)) hold(c, a);
  // A load of steel has just come through it. He says so when they are on their way to him: his first sentence is not to be cut off.
  // Then he looks at them for a second before he asks anything.
  if ((c.big === 'come' || c.big === 'talk') && c.counters['crane/in'] !== undefined && c.counters['bn/ask'] === undefined && c.counters['bn/open'] === undefined && free(c) && mark(c, 'bn/said/door')) { speak(c, words.door); c.counters['bn/quiet'] += 30; }
  order(c);
  if (talking(c)) {
    if (since(c, 'bn/taken') < 2.5 && c.used('proof') && free(c) && mark(c, 'bn/said/takes')) speak(c, words.takes);
    gestures(c); turns(c); if (c.used('chain')) finish(c, 'won'); else leaves(c);
    if (!ended(c) && c.big === 'talk') {
      // The smith can call across the room. Players decide whether to approach.
      mark(c, 'bn/near');
      watched(c); if (!ended(c)) asks(c);
    }
  }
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
  { id: 'proof', at: PROOF, via: 'use' as const, radius: 2, says: 'Take the gun', work: 0.3, actions: [cue('bench/taken')] },
  { id: 'lay', at: LAY, via: 'use' as const, radius: 2.4, says: 'Lay it down', work: 0.3, actions: [cue('bench/laid')] },
];
export const off: Action[] = things.map((p) => ({ setProp: p.id, active: false }));
