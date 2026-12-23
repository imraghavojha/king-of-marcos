import {white,C,tan,brick,red,steel,iron,trim,range,sides,turn,gold} from './kit.mjs';

// Retaining walls at the concourse back, leaving the cross passages and gates open.
export function returns(m){
  const old=m.panels.slice();
  for(const g of old){
    if(g.name.startsWith('arcade')){
      const [w,h]=g.props.size;
      g.box('concreteWorn#928672',0,h/2-1.68,.4,w,.16,.18);
      for(const s of sides){
        g.box(trim,s*(w/2-.38),h/2-2.41,0,1.07,.42,1.04);
        g.box('concreteWorn#b3a98e',s*(w/2-.35),-h/2+1.6,0,.88,3.11,.87);
      }
      if(!g.props.opening)for(let i=-3;i<=3;i++)g.box(iron,i*.54,-1.39,.22,.035,1.57,.04);
    }
    if(g.name.startsWith('vomitory')){
      g.box(trim,0,4.2,-8.31,3.43,.31,1.64);
      g.box(red,0,4.06,-8.97,3.31,.37,.42);
      g.text('EXIT',white,0,4.08,-9.2,1.06,.25,Math.PI);
      for(const s of sides)for(const j of range(5)){
        g.box('block#cabfa4',1.438*s,2.18,-7.1+j*3.53,.08,3.91,.16);
        g.box(steel,1.333*s,1.17,-7.12+j*3.5,.077,.075,3.48);
      }
    }
    if(!g.name.startsWith('concourse'))continue;
    const s=Math.sign(g.at[0]),edge=s>0?3.24:-6.63;
    g.box(iron,edge,-.61,0,.63,.31,.48);
    g.box('concreteWorn#877969',edge,-1.36,0,.18,1.36,.32);
    for(let i=0;i<3;i++)g.box(steel,edge,-3.1-i*3.13,0,.18,3.16,.17);
    g.box(white,edge,-1.1,0,.38,.13,.28);
  }
  for(const s of sides)for(let j=0;j<13;j++){
    const z=-15+7*j,X=s>0?72:-79.6;
    if([1,3,6,8,10,12].includes(j))continue;
    const wall=m.wall('retaining wall',X,z,6.98,-1.4,8.35,'brickTan#b09277',s*turn,{build:'brick'},.43);
    wall.box('concreteWorn#988d7d',0,-3.31,0,6.99,3.12,.55);
    wall.box(trim,0,4.49,0,7.02,.49,.63);
    wall.box(iron,0,2.68,.223,4.83,1.34,.04);
    for(const k of range(9))wall.box(steel,0,2.07+.151*k,.28,4.68,.037,.063);
    for(const t of sides)wall.box(C,t*3.19,2.34,0,.55,14.4,.69);
    wall.arc(C,0,4.43,.38,2.84,.48,0,Math.PI,18,true);
    wall.box(iron,0,6.52,0,6.38,.38,.51);
  }
}
