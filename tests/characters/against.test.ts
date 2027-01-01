import test from 'node:test';
import assert from 'node:assert/strict';
import { against, type How, type Who } from '../../tools/characters/against.ts';
// The body one sees stays with the body that collides, struck, falling and lying. Until 1 January 2027 whoever was shot down with his back to a wall lay with his head 0.44 m inside of it
// for 2.8 s, a blow before a wall took his drawn head 0.75 m off his feet, and a soldier shot with his fists in a partition went through it, all of him.
const cm = (m: number) => `${Math.round(m * 100)} cm`, CASES: [string, How, Who, number][] = [
  ['lockers', 'down', 'player', 0], ['lockers', 'down', 'player', 180], ['wall', 'down', 'player', 90], ['wall', 'down', 'friend', 180], ['house', 'down', 'player', 90],
  ['lockers', 'struck', 'player', 180], ['weights', 'struck', 'player', 0], ['wall', 'struck', 'friend', 270], ['wall', 'down', 'soldier', 180], ['lockers', 'down', 'soldier', 0], ['lockers', 'down', 'far', 180],
];
for (const [place, how, who, face] of CASES) test(`${who} ${how} before the ${place}, turned by ${face} degrees: no head, chest or hips in it`, async () => {
  const r = await against(place, how, who, face), said = r.rows.join('\n'); assert.ok(r.wall < 2.5 && r.rows.length > (who === 'far' ? 45 : 60) /* at rest the picture of a soldier without a body is not worked out again */, `a wall ${cm(r.wall)} away, ${r.rows.length} pictures`);
  assert.ok(r.head <= 0.06 && r.seconds <= 0.15, `head ${cm(r.head)} inside, ${r.seconds.toFixed(2)} s\n${said}`); assert.ok(r.chest <= 0.02 && r.hips <= 0.02, `chest ${cm(r.chest)}, hips ${cm(r.hips)} inside\n${said}`);
  // Struck he bends, and his head with him, but his feet are where the game has him.
  if (how === 'struck') assert.ok(r.off <= 0.35, `head ${cm(r.off)} off his feet\n${said}`);
});
