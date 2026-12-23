// Pack hook. Supply a decoded HeightField and the same relative-path writer
// used for other city assets. Publish its modified height bytes to both hosts.
import {readFile} from 'node:fs/promises';
import {excavate} from './grade.mjs';
export async function packCampus(ground,write){
  for(const slug of ['alkek','lbj-center','lbj-garage']){
    for(const name of ['hero.json','fixtures.json','indirect.bin']){
      const relative=slug+'/'+name;
      const bytes=await readFile(new URL('../'+relative,import.meta.url));
      if(name==='hero.json')excavate(ground,JSON.parse(bytes.toString()));
      await write('city/buildings/heroes/'+relative,bytes);
    }
  }
}
