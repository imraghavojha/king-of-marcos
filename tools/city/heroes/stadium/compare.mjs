// Private review sheets only. The reference images never enter an asset build.
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';

const sources={
  stadium:[
    ['wf-2.webp','overview'],['ufcu-4.webp','visitors'],
    ['tour-pano-y120.jpg','west'],['tour-pano-y300.jpg','east'],
    ['tour-pano-y000.jpg','south'],['sez-patio-deck-2-july-2025.jpg','terrace'],
    ['wf-11.webp','suite'],['sez-entry-july-2025.jpg','entry'],
    ['sez-weight-room-july-2025.jpg','weights']
  ],
  strahan:[
    ['ref-1.webp','front'],['sv-west.jpg','west'],['sv-south.jpg','south'],['sv-front.jpg','north'],
    ['ref-2.webp','lobby'],['ref-10.webp','locker'],['ref-0.webp','bowl'],
    ['tour-pano-y180.jpg','court'],['ref-6.webp','folded']
  ]
};
const run=process.argv[2]??'round5';
for(const [slug,pairs] of Object.entries(sources)){
  const root='refs/shots/'+slug+'/';
  const paths=pairs.flatMap(([reference,view])=>{
    const revised=run==='compare-v2';
    const version=revised?slug==='stadium'&&['weights','west','entry','suite'].includes(view)?'finish':'round5':run;
    const picture=root+version+'-'+view+'.png';
    if(!existsSync(picture))return [];
    return ['refs/places/'+slug+'/photos/'+reference,picture];
  });
  if(!paths.length)throw Error('No shots for '+slug+' '+run);
  const result=spawnSync('montage',[...paths,'-background','#e9e6e2','-tile','2x','-geometry','560x310+3+3','-quality','94',root+(run==='compare-v2'?'compare-v2':run+'-compare')+'.jpg'],{stdio:'inherit'});
  if(result.status!==0)throw Error(result.error?.message??'Montage failed');
}
