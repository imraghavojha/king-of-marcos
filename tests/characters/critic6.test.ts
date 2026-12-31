// What critic six saw on 25 December, each point as a number, so that it does not come back (reports/critique/physical-6.md).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { clear } from '../../tools/characters/physical/clear.ts';
import { helps } from '../../tools/characters/physical/helps.ts';
import { legs } from '../../tools/characters/physical/legs.ts';
import { nudge } from '../../tools/characters/physical/nudges.ts';
import { shoulders } from '../../tools/characters/physical/shoulder.ts';
import { POSES, starts, type Push } from '../../tools/characters/physical/starts.ts';

const skip = existsSync('assets/built/characters/players/motion.json') ? false : 'the players are not built here';
const each = [['60', [1000 / 60]], ['30', [1000 / 30]], ['20', [50]], ['15', [1000 / 15]], ['uneven', [16, 16, 50, 16, 34]]] as const;
/** All that is wrong is told at once, not only the first of it. */
const list = () => { const bad: string[] = []; return { must: (ok: boolean, what: string) => { if (!ok) bad.push(what); }, end: () => assert.equal(bad.length, 0, `\n${bad.join('\n')}`) }; };

// Split by pose, so that the runner can do them side by side.
for (const pose of Object.keys(POSES)) test(`thrown while he ${pose}: he goes over from the pose he is in`, { skip }, async () => { const { must, end } = list();
  for (const push of ['blast', 'car', 'horse', 'shove'] as Push[]) for (const from of [0, 90, 180, 270]) { const r = await starts(pose, push, from); if (POSES[pose].stair && !r.fell) continue; /* the steps are between him and the grenade: a push */ const what = `${push} from ${from}: ${r.joint} leaps ${(r.leap * 100).toFixed(0)} cm, hips ${(r.hips * 100).toFixed(0)}, head ${(r.head * 100).toFixed(0)}`; if (process.env.SAY) console.log(pose, what); must(r.hips <= 0.065, what); must(r.head <= 0.07, what); must(r.leap <= 0.22, what); }
  end();
});
test('and at every rhythm', { skip }, async () => { const { must, end } = list();
  // Between two pictures that are further apart he gets faster by more, that is the push and no leap.
  for (const [name, rhythm] of each.slice(1)) for (const pose of ['stands', 'kneels', 'sprints', 'slides', 'dives', 'divesBack']) for (const push of ['blast', 'car'] as Push[]) { const slow = Math.max(...rhythm) / (1000 / 60), r = await starts(pose, push, 90, { rhythm }), what = `${name}, ${pose}, ${push}: ${r.joint} leaps ${(r.leap * 100).toFixed(0)} cm, hips ${(r.hips * 100).toFixed(0)}, head ${(r.head * 100).toFixed(0)}`; if (process.env.SAY) console.log(what); must(r.hips <= 0.06 * slow ** 1.6, what); must(r.head <= 0.07 * slow ** 1.6, what); }
  end();
});
test('he helps himself up slowly, on one knee, a hand at his side', { skip }, async () => { const { must, end } = list();
  // Seen in the game on 31 December: with the key pressed in the moment he was hit he stood there frozen, without health, until it had done its work.
  { let last = 9; await helps('shot', { after: 0, each: (_since, an, _at, p) => { if (p.stance === 'downed' && p.use === 'help') last = an.pose.p[1]; } }); must(last > 0.4 && last < 0.7, `the key at once: his hips are ${last.toFixed(2)} m up when he has helped himself, and he was never on a knee`); }
  for (const [name, rhythm] of each) for (const how of ['shot', 'car'] as const) for (const crawls of [0, 1.5]) { const r = await helps(how, { rhythm, crawls }), what = `${how}, crawls ${crawls} s, ${name}: up in ${r.takes} s, on a knee ${r.kneels} s, hand at his side ${r.side} s, hips leap ${r.hips}`; if (process.env.SAY) console.log(what); must(r.takes >= 2 && r.takes <= 4.2, what); must(r.kneels >= 0.5, what); must(r.side >= 0.7, what); must(r.hips <= 0.04 * Math.max(...rhythm) * 60 / 1000 + 0.01, what); }
  end();
});
test('in the air his two legs never do the same, and he does not run', { skip }, async () => { const { must, end } = list();
  for (const what of ['horse', 'car25', 'car40', 'car55', 'edge40'] as const) for (const from of [0, 90, 180, 270]) { const r = await legs(what, from), say = `${what} from ${from}: thighs ${r.thighs} degrees apart, knees ${r.knees}, alike ${r.same * 100} % of ${r.air} s, strides ${r.strides}`; if (process.env.SAY) console.log(say); must(r.same <= 0.3, say); must(r.strides <= 1, say); }
  end();
});
test('a car at 13 km/h: his head goes on for a moment, and his neck holds it', { skip }, async () => { const { must, end } = list();
  for (const [name, rhythm] of each.slice(0, 3)) for (const from of [90, 180]) { const r = await nudge(13, from, { rhythm }), what = `13 km/h from ${from}, ${name}: nod ${r.nod} degrees`; if (process.env.SAY) console.log(what); must(!r.fell && r.nod >= 16 && r.nod <= 48, what); }
  end();
});
test('nobody gets up inside the car that has hit him', { skip }, async () => { const { must, end } = list();
  for (const off of [0, 0.7, -0.7]) for (const from of [0, 90, 180, 270]) { const r = await clear(25, from, off), what = `25 km/h from ${from}, ${off} m off the middle: he rises ${r.rises} m inside it (${r.what}), ${r.long} s, and stands ${r.stands} m beside it`; if (process.env.SAY) console.log(what); must(r.rises <= 0.05 && r.long <= 0.05 && r.stands >= 0.3, what); }
  for (const [name, rhythm] of each.slice(1)) { const r = await clear(25, 270, 0, rhythm), what = `25 km/h from 270, ${name}: he rises ${r.rises} m inside it (${r.what}), ${r.long} s`; if (process.env.SAY) console.log(what); must(r.rises <= 0.08 && r.long <= 0.1, what); }
  end();
});
test('whoever is run past turns with the shoulder that is met, and keeps his feet', { skip }, async () => { const { must, end } = list();
  for (const from of [0, 40]) for (const right of [1, -1] as const) for (const r of await shoulders(from, right)) { const what = `${r.who} from ${from}, his ${right > 0 ? 'one' : 'other'} shoulder: turns ${r.turn} degrees, leans ${r.lean}${r.fell ? ', falls' : ''}`; if (process.env.SAY) console.log(what); must(r.turn >= 5 && !r.fell, what); }
  end();
});
