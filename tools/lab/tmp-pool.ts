import { watchAll } from './moments.ts';
import { simBuild } from './level.ts';
process.on('exit', (c) => console.log('exit', c));
await watchAll([{ mission: 'yard-tower', habit: 'looks away', seed: 1 }], simBuild(), (_t, w) => console.log('told', w.best.slice(0, 40)));
console.log('pool done');
