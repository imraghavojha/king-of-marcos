import assert from 'node:assert/strict';
import test from 'node:test';

const { hulls } = await import('../../../tools/sets/hulls.mjs' as string);
type Found = { slug: string; places: number; groups: { at: number[] }[] }[];

test('nobody who swims has his head or his chest in a hull that lies at the hotel', async () => {
  const count = (list: Found) => list.reduce((sum, h) => sum + h.places, 0), found: Found = await hulls('05');
  assert.ok(found.some((h) => h.slug === 'lake-hall'), 'the boats are not looked at');
  assert.equal(count(found), 0, JSON.stringify(found.flatMap((h) => h.groups.map((q) => [h.slug, q.at]))));
  // The same water without their bodies: that is what the test has to notice.
  assert.ok(count(await hulls('05', { bare: true })) > 100);
});
export {};
