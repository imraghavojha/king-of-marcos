// Indoors nothing leaps. Four ways through real rooms, walked as people walk them: the storeys and stairs of Arba as in the film the critics saw, and rooms of
// missions 2, 9 and 12. How large he is in the picture changes by at most five per cent from one picture to the next. A wall that comes
// between them goes thin (camera.near) until the lens is past it, so he is hidden for a few pictures at most.
import assert from 'node:assert/strict';
import test from 'node:test';
import { calm, LEAP, told } from '../../../tools/characters/locomotion/inside.ts';

const MAY: Record<string, [leaps: number, hidden: number, mean: [number, number]]> = { arba: [0, 0.2, [1.9, 2.3]], '2': [0, 0.15, [2.1, 2.5]], '9': [0, 0.15, [1.4, 1.9]], '12': [0, 0.1, [2, 2.5]] };
for (const [name, [leaps, hidden, mean]] of Object.entries(MAY)) test(`indoors, ${name}: the lens is calm`, async () => {
  const c = await calm(name), text = told(name, c) + '\n' + c.list.join('\n'); assert.ok(c.leaps <= leaps, text); assert.ok(leaps > 0 || c.worst <= LEAP, text); assert.ok(c.hidden <= hidden && c.lost < 0.05, text); assert.ok(c.longest < 0.1, text); assert.ok(c.mean > mean[0] && c.mean < mean[1], text);
});
