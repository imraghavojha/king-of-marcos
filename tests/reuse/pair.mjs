// After tools/play ... --film, pass two session directories and an output stem.
// Compare the capture order only, keep each source frame and add a keys track.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
const [a,b,out] = process.argv.slice(2);
function read(dir) {
  const log = readFileSync(join(dir,'log.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line));
  const last = log.at(-1), movie = join(dir,String(last.order).padStart(4,'0')+'.mp4');
  const frames = Number(JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','json',movie])).streams[0].nb_frames);
  return { movie, frames, say:last.say, start:log.find(row=>row.order===last.order),last };
}
const left=read(a), right=read(b);
assert.equal(left.say,right.say);
assert.equal(left.frames,right.frames);
const time = f => new Date(Math.round(f*1000/30)).toISOString().slice(11,23).replace('.',',');
let frame=0;
const srt = left.say.split(';').map((s,i)=>{
  const [keys,seconds,turn,degrees] = s.trim().split(/\s+/), start = frame;
  frame += Math.max(1,Math.round(Number(seconds)*30));
  return [i+1,time(start)+' --> '+time(frame),'A     '+keys.toUpperCase()+(turn?'    turn '+degrees+'°':'')+'     B',''].join('\n');
}).join('\n');
assert.equal(frame,left.frames);
writeFileSync(out+'.srt',srt);
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',left.movie,'-i',right.movie,'-i',out+'.srt',
  '-filter_complex','[0:v][1:v]hstack=inputs=2[v]','-map','[v]','-map','2:s','-c:v','libx264','-threads','2','-crf','19',
  '-c:s','mov_text','-metadata:s:s:0','title=Keys','-disposition:s:0','default','-movflags','+faststart',out+'.mp4']);
console.log(out,frame,'frames',left.say);
for(const { start,last } of [left,right]) console.log(start.tick,start.at,'to',last.tick,last.at,last.vehicle);
