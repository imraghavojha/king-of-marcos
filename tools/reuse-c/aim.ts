// One process, one standing and one crouched site per level where available.
import { readFileSync } from 'node:fs';
import { places, PLACES, type Place } from '../characters/locomotion/aims.ts';
import { lensExperiment } from '../../src/client/core/camera.ts';
import { alternative } from './lens.ts';
const all = JSON.parse(readFileSync(PLACES,'utf8')) as Place[];
const subset = all.filter((p,i) => i === all.findIndex(q=>q.mission===p.mission && q.low===p.low));
lensExperiment.solve = alternative;
for (const mode of ['ours','controls','hybrid']) {
  lensExperiment.mode = mode;
  const shots = await places(subset);
  console.log(JSON.stringify({mode,places:subset.length,n:shots.length,middle:shots.filter(p=>p.middle).length,
    rim:shots.filter(p=>p.share>0).length, wall:shots.filter(p=>p.wall==='in').length, solid:shots.filter(p=>p.solid<0.95).length}));
}
