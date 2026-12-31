// Exercise four active controllers side by side. Process CPU excludes time
// queued or descheduled, includes GC and JIT. Keep wall measurements separate.
import { driveBatch } from './driving.ts';
import { walkBatch } from './walking.ts';
import assert from 'node:assert/strict';
const round = x => +x.toFixed(3);
for (const scenario of ['wall', 'crowd', 'drive']) for (const mode of ['game','rapier']) {
  const b = scenario === 'drive' ? driveBatch(mode) : walkBatch(mode,scenario==='crowd');
  const times = [], cpu = [];
  try {
    for (let i = 0; i <= 7; i++) {
      const first = process.cpuUsage(), start = performance.now();
      for (let t=0;t<120;t++) b.step(t);
      const elapsed = performance.now()-start, cost = process.cpuUsage(first);
      assert.ok(b.states.every(v=>v.position.every(Number.isFinite)));
      if (!i) continue;
      cpu.push((cost.user+cost.system)/120000);
      times.push(elapsed/120);
    }
    const median = a => round(a.sort((x,y)=>x-y)[3]);
    console.log(scenario, mode, 'median ms/4 CPU',median(cpu),'wall',median(times),'range',times.map(round));
  } finally { b.free(); }
}
