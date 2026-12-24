import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

// The antialiasing only believes a vertex shader that says where a point was last frame if its node is marked. Without the mark that answer is worked
// out and thrown away: every leaf in the wind was dragged into brush strokes for as long as nobody noticed.
test('whoever says where a point was last frame is also believed', () => {
  const files = readdirSync('src/client', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => join('src/client', f)), deaf: string[] = []; let found = 0;
  for (const f of files) {
    const text = readFileSync(f, 'utf8').replace(/^export const sways.*$/m, ''), says = text.split('positionPrevious.assign(').length - 1; if (!says) continue; found += says;
    // sways() and moving() set it, and some set it themselves. Its own definition does not count.
    const marks = (text.match(/isMoving = true|= sways\(/g) ?? []).length; if (marks < says) deaf.push(`${f}: ${says} times said, ${marks} times marked`);
  }
  assert.ok(found >= 5, `only ${found} found, so this looks in the wrong place`); assert.deepEqual(deaf, []);
});
