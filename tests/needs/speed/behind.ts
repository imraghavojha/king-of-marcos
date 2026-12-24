// Somebody was saved on ground that is only there because a wall fell. Has he ground under his feet in the very step in which the game goes back?
//   node --experimental-strip-types --no-warnings tests/needs/speed/behind.ts [mission …]
import { Session } from '../../../src/lab/session.ts';
import { levelFor } from '../../../tools/lab/level.ts';

let all = 0, without = 0, undamaged = 0, late = 0;
for (const mission of process.argv.length > 2 ? process.argv.slice(2) : ['01-quiet-hours', '02-toll-road', '09-top-down', '13-bus-loop', '14-office-hours', '16-first-day']) {
  const g = new Session({ mission, seed: 1, players: [0, 1].map((id) => ({ id, character: 'raghav', name: '' })) }, (await levelFor(mission))()).game, { land, world: w } = g;
  g.tick();
  let seed = 5;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), old = land.count, fresh = g.save();
  let tried = 0, bad = 0, never = 0, none = 0, longest = 0;
  for (let round = 0; round < 12; round++) {
    g.restore(structuredClone(fresh));
    land.settle();
    // A stretch of walls goes, floors stay: whatever is within a few metres of some place where men can walk. And something far away as well.
    const at = land.point(Math.floor(random() * old));
    for (let i = 0; i < w.boxes.length; i++) { const { panel: p, owner } = w.boxes[i]; if (owner === i && w.hp[i] > 0 && /wall|door|window/.test(p.kind) && (Math.hypot(p.center[0] - at[0], p.center[2] - at[2]) < 14 || random() < 0.01)) { w.hp[i] = 0; w.revision++; w.markStale(i); } }
    land.refresh(w.stale); w.stale.length = 0; land.settle();
    const added = Array.from({ length: land.count - old }, (_, k) => old + k).filter((j) => land.y[j] < 1e5);
    for (let k = 0; k < 8 && added.length; k++) {
      const p = land.point(added[Math.floor(random() * added.length)]);
      g.s.players[0].position = [...p]; g.s.players[0].vehicle = null; g.s.players[0].health = 100;
      const saved = g.save(), from = performance.now();
      g.restore(saved);
      longest = Math.max(longest, performance.now() - from);
      tried++;
      if (land.near(p, 1) < 0) { bad++; land.settle(); if (land.near(p, 1) < 0) never++; }
      land.reset();
      if (land.near(p, 1) < 0) none++;
      g.restore(saved);
      land.settle();
    }
  }
  console.log(`${mission.padEnd(24)} ${String(tried).padStart(3)} times saved on new ground, ${none} of them where the undamaged town has none within a metre, ${bad} without ground after the restart, ${never} of them with the finished map either  longest ${longest.toFixed(0)} ms`);
  all += tried; without += bad; late += bad - never; undamaged += none;
}
console.log(`${all} tried, ${undamaged} that matter, ${without} without ground, ${late} of them get it only later`);
