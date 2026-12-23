import { clamp,face, mix,type Frame, type Model } from './score.ts';
import type {Snapshot} from '../../shared/types.ts';
import type {Pose} from './people.ts';
export function common(f:Frame, previous:Snapshot|null,alpha:number){
  f.m.ladders?.forEach(({foot,height},i)=>{
    const age=f.age('ladder/fall');
    const fallen=f.s.ladders?.[i]===2||(age>=0&&i===0);
    const v=fallen?(age>=0?clamp(age/.92):1):0;
    f.put('ladder'+i,'ladder',foot,{height,pitch:.13-1.69*v*v,yaw:(f.m.yaw??0)+Math.PI});
    if(!fallen)f.light('ladderLight'+i,f.at(foot,0,height-.21,.55),82,4);
  });
  for(const p of f.s.people??[]){
    const before=previous?.people?.find(q=>q.id===p.id)?.position??p.position;
    const walk=Math.hypot(p.position[0]-before[0],p.position[2]-before[2])>.002;
    const carried=p.mode==='carry', hidden=p.mode==='hide';
    const pose:Pose=carried?'sit':walk?'run':hidden||p.kind==='wounded'?'hide':'wait';
    const pos=mix(before,p.position,alpha);
    if(p.id==='resident'&&f.is('Help next door'))continue;
    if(p.id==='resident')pos[1]-=.8;
    f.actor('person:'+p.id,p.id==='cook'?'cook':p.kind==='wounded'?'prisoner':p.kind,pos,pose,
      walk?face(before,p.position):face(pos,f.s.players[0]?.position??f.m.start),{roll:carried?1.37:0});
  }
  const used=new Map<string,number>();
  for(const {position,reward} of f.s.pickups??[]){
    const key=position.join(','), n=used.get(key)??0;used.set(key,n+1);
    const id='pickup'+key+':'+n;
    const at=f.at(position,n*.75,.028);
    const simple:Model|null=reward==='heal'?'aid':reward==='ammo'?'ammo':reward==='repair'?'tools':reward==='firework'?'rockets':null;
    if(simple)f.put(id,simple,at);
    else{
      const distance=Math.min(...f.s.players.map(p=>Math.hypot(p.position[0]-at[0],p.position[1]-at[1],p.position[2]-at[2])));
      f.put(id,'case',at);
      f.put(id+'lid','lid',f.at(at,0,.217,-.221),{pitch:-clamp((7-distance)/3)*1.93});
      f.put(id+'gun',reward==='crossbow'?'bow':'rifle',f.at(at,0,.208),{size:reward==='crossbow'?.69:1});
    }
    f.light(id+'work',f.at(at,0,.64),12,1.55,0xffe2a6);
  }
  const d=f.s.duel;
  if(d){
    if(!d.accepted)f.put('challenge','latch',f.at(d.center,0,.041),{pitch:-1.57});
    f.light('ring',f.at(d.center,0,2.42),d.accepted?230:130,d.radius+1);
  }
}
