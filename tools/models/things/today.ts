// Writes the game's own drawn version of things to a file, so that view.py can put them beside the new ones and check.mjs can compare sizes.
// node --experimental-strip-types tools/models/things/today.ts out.json rockets crate ...
import { writeFileSync } from 'node:fs';
import { Part } from '../../../src/client/stage/kit.ts';
import { models } from '../../../src/client/stage/props.ts';
import { supplies } from '../../../src/client/stage/supplies.ts';
import { street } from '../../../src/client/stage/street.ts';
import { business } from '../../../src/client/stage/business.ts';
import { effects } from '../../../src/client/stage/effects.ts';
import { arena } from '../../../src/client/stage/arena.ts';
import { river } from '../../../src/client/stage/river.ts';

const all = { ...models, ...supplies, ...street, ...business, ...arena, ...river, ...effects } as Record<string, (p: Part) => void>, out: Record<string, unknown> = {};
for (const name of process.argv.slice(3)) {
  const p = new Part(); all[name](p); const g = p.bake(); g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  out[name] = { min: min.toArray(), max: max.toArray(), position: [...g.attributes.position.array], normal: [...g.attributes.normal.array], color: [...g.attributes.color.array], finish: [...g.attributes.finish.array], index: [...g.index!.array] };
  console.log(name.padEnd(8), 'from', min.toArray().map((v) => v.toFixed(3)).join(' '), 'to', max.toArray().map((v) => v.toFixed(3)).join(' '), g.index!.count / 3);
}
writeFileSync(process.argv[2], JSON.stringify(out));
