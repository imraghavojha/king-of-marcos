// Indoors nothing leaps. Four ways through real rooms, walked as people walk them: the storeys and stairs of Arba as in the film the critics saw, and rooms of
// missions 2, 9 and 12. The lens stands 1.7 m behind him there, nearer than before, so that it needs to come in less often. Where a wall would push it into him it
// goes round him instead: in that quarter of a second his size may change by a little more than five per cent from one picture to the next, and in the tightest flat,
// mission 9, twice in 53 seconds by more, where it goes over to his other side at once and hangs a third further off there than where it was pressed to. through.test.ts asks for the rest: never too near, never hidden.
import assert from 'node:assert/strict';
import test from 'node:test';
import { calm, told } from '../../../tools/characters/locomotion/inside.ts';

const MAY: Record<string, [leaps: number, worst: number, hidden: number, mean: [number, number]]> = { arba: [6, 0.1, 0.05, [1.9, 2.1]], '2': [1, 0.09, 0.05, [1.75, 1.95]], '9': [21, 0.3, 0.15, [1.5, 1.75]], '12': [6, 0.1, 0.05, [1.7, 1.95]] };
for (const [name, [leaps, worst, hidden, mean]] of Object.entries(MAY)) test(`indoors, ${name}: the lens is calm`, async () => {
  const c = await calm(name), text = told(name, c) + '\n' + c.list.join('\n'); assert.ok(c.leaps <= leaps, text); assert.ok(c.worst <= worst, text); assert.ok(c.hidden <= hidden && c.lost < 0.05, text); assert.ok(c.longest < 0.1, text); assert.ok(c.mean > mean[0] && c.mean < mean[1], text);
});
