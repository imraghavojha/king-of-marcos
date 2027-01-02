import test from 'node:test';
import assert from 'node:assert/strict';
import { stage } from './bench.mjs';
import { FLAT } from '../../../src/client/audio/mixer.ts';
import { Turns } from '../../../src/client/core/turns.ts';
import { OP } from '../../../src/client/audio/dsp.ts';

const line = id => ({type:'line', speaker:'dhruv', id});

test('an eight-round burst keeps eight close attacks', () => {
  const {scene, heard, spoken} = stage();
  for(let n=0;n<8;n++) {
    scene.mixer.now=n*.12;
    scene.fight.events([{type:'shot', shooter:0,weapon:'carbine',origin:[0,1,0]}]);
  }
  assert.equal(heard.filter(x=>x.id.endsWith('.close')).length,8);
  assert.equal(spoken.filter(c=>c[0]===OP.start && c[18]===4).length,8);
});
test('a horn requested during an order reaches the worklet for bounded deferral', () => {
  const {scene,heard}=stage();
  scene.mixer.play('line.dhruv.run',0,0,0,0,FLAT);
  scene.mixer.play('horn.guild');
  assert.deepEqual(heard.map(x=>x.id),['line.dhruv.run','horn.guild']);
});
test('a camera handover does not stop an order from the game', () => {
  const {scene,cuts}=stage();
  scene.mixer.play('line.dhruv.run',0,0,0,0,FLAT);
  scene.film.hear(null);
  assert.deepEqual(cuts,[]);
});
test('weather is present in an exterior opening', () => {
  const {scene,ctx}=stage();
  scene.mission='02-toll-road';ctx.snapshot.objective={id:'line'};
  ctx.environment.weather='rain';ctx.film={active:true};
  const held=[];scene.mixer.hold=(k,id)=>held.push(id);
  scene.around.update(.2);
  assert.ok(held.some(x=>x.startsWith('rain.')));
});
test('an urgent call interrupts an ordinary voice on the audio clock', () => {
  const {scene,heard,cuts}=stage();
  scene.bank.seconds=()=>4;
  scene.cues.line(line('The room is full of books.'));scene.cues.update();
  scene.mixer.now=1.1;
  scene.cues.line(line('He’s going for the rope!'));scene.cues.update();
  assert.ok(heard.at(-1).at < 1.5);
  assert.equal(cuts.length, 0); // the 0.5 s test sample has already ended
});
test('a late shout is discarded rather than played after the danger', () => {
  const t=new Turns(), acts=new Set();
  t.pass([line('Look out, run!')],0,'yard',acts);
  t.pass([line('Move!')],.1,'yard',acts);
  assert.deepEqual(t.pass([],1.9,'yard',acts),[]);
});
test('a shower of identical brick impacts is bounded', () => {
  const {scene,heard}=stage();
  for(let i=0;i<120;i++){scene.mixer.now=i/60;scene.mixer.play('fall.brick',0,0,0,i*.1);}
  assert.ok(heard.length>0 && heard.length<=18, String(heard.length));
});

test('a caption follows a scheduled recording across the handoff until its actual end', async () => {
  const { speaking } = await import('../../../src/client/core/voices.ts');
  const {scene,clock}=stage();
  scene.bank.manifest.voice['line.mate.go']={text:'Go.'};
  scene.mixer.play('line.mate.go',0,0,0,0,FLAT,1,.3);
  assert.equal(speaking(),'');
  clock.currentTime=.4;
  scene.film.hear({id:'film/end',position:[0,0,0]});
  assert.equal(speaking(),'Go.');
  clock.currentTime=.9;
  assert.equal(speaking(),'');
});

test('an expired warning never flashes its fallback caption, even if the words recur later', async () => {
  const { captionAllowed } = await import('../../../src/client/core/voices.ts');
  const {scene, heard} = stage();
  scene.bank.seconds = () => 4;
  scene.cues.line(line('Keep down!'));
  scene.cues.update();
  scene.mixer.now = 1.2;
  const late = line('Run!');
  scene.cues.line(late);
  scene.cues.update();
  assert.equal(heard.length, 1);
  assert.equal(captionAllowed(late), false);
  assert.equal(captionAllowed(line('Run!')), true);
});
