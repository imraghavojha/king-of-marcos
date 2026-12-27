import {readFileSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {levelFor} from './level.ts';
import {missionTiles} from '../../src/shared/mission-tiles.ts';
import {INDEX_PATH,tilePath,cutGround} from '../../src/shared/city-load.ts';
import {loadHeight,GROUND_PATH} from '../../src/shared/height.ts';
const path='tools/lab/way-input/';
const inputs=JSON.parse(gunzipSync(Buffer.from(readdirSync(path).sort().map(f=>JSON.parse(readFileSync(path+f,'utf8'))).join(''),'base64')).toString());
const bytes=(p:string)=>Uint8Array.from(Buffer.from(inputs[p],'base64')).buffer;
export async function release(id:string){
 const {mission,parked}=(await levelFor(id))();
 const cityIndex=JSON.parse(Buffer.from(inputs[INDEX_PATH],'base64').toString());
 const tiles=missionTiles(cityIndex,mission).map(n=>bytes(tilePath(n)));
 return ()=>{const ground=loadHeight(Uint8Array.from(readFileSync('assets/built/'+GROUND_PATH)).buffer);cutGround(ground,cityIndex.cuts??[]);return {mission,parked,cityIndex,tiles,ground}};
}
