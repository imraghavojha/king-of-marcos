// What a mission draws and what is solid of it, see tools/sets/README.md. One file for each mission, so that they run side by side.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { differs, gather, join } from '../../../tools/sets/build.mjs';
import { loadCars } from '../../../tools/sets/scene.mjs';
import { missionId } from '../../../tools/sets/survey.mjs';

export const kept = (id) => JSON.parse(readFileSync(new URL(`../../../content/missions/${id}/set.json`, import.meta.url)));
export const whole = (number, part = 0, of = 1) =>
  test(`${number}: everything solid that is drawn has a body, and every body is drawn`, async () => {
    const id = missionId(number);
    await loadCars();
    const mine = (act) => act % of === part;
    // Only the acts of this part, on both sides.
    const cut = (set) => ({
      things: set.things
        .map((t) => ({ ...t, when: t.when.map((w) => ({ ...w, acts: w.acts.filter(mine) })).filter((w) => w.acts.length) }))
        .filter((t) => t.when.length),
    });
    const wrong = differs(cut(join(await gather(id, mine))), cut(kept(id)));
    assert.deepEqual(
      wrong,
      [],
      `${wrong.length} things. If they are meant: tools/heavy.sh node --experimental-strip-types --no-warnings tools/sets/build.mjs ${number}, and look at them in play.`,
    );
  });
