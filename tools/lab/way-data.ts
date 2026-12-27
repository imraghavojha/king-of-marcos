import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { CITY_ROOT } from '../../src/shared/city.ts';
import { INDEX_PATH,tilePath } from '../../src/shared/city-load.ts';
import { PARKED_PATH } from '../../src/shared/parked.ts';
import { GROUND_PATH } from '../../src/shared/height.ts';
const files=[INDEX_PATH, GROUND_PATH, PARKED_PATH, ...readdirSync('assets/built/'+CITY_ROOT+'/tiles').filter(s=>s.endsWith('.bin')).map(s=>CITY_ROOT+'/tiles/'+s)];
const hash=Object.fromEntries(files.map(f=>[f, createHash('sha1').update(readFileSync('assets/built/'+f)).digest('hex')]));
writeFileSync(process.env.OUT_DIR+'/way-data.json',JSON.stringify(hash));
