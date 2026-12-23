import {range,turn,sides,red,gold,wood,iron,black,steel,white} from './kit.mjs';

export function tournament(m){
  const wine='canvas#852037',linen='canvas#d7b985';
  for(let i=-10;i<=10;i++){
    if(Math.abs(i)===6)continue;
    const g=m.wall('lists',0,27+i*4,4,.14,1.37,null,turn,{build:'woodDoor',kind:'rail'},.19);
    g.box(wood,0,.53,0,4,.17,.16);g.box(wood,0,-.23,0,4,.11,.12);
    g.box(wood,-1.88,0,0,.21,1.27,.24);
    g.box(i%2?linen:wine,0,.1,0,3.77,.81,.06);
    for(const s of sides){
      g.box(gold,s*1.67,.12,0,.09,.82,.09);
      g.box(iron,-1.88,.42,s*.122,.246,.107,.024);
      g.box(steel,-1.88,.42,s*.142,.058,.058,.024);
      const z=.052*s;
      const sigil=i%2?wine:linen;
      const f=(a,b,c)=>g.face(sigil,...(s===1?[a,b,c]:[c,b,a]));
      for(let j=-1;j<=1;j++){
        const x=j*.96;
        f([x-.21,.16,z],[x,-.179,z],[x+.21,.16,z]);
        f([x-.21,.16,z],[x+.21,.16,z],[x,.37,z]);
        g.box(i%2?linen:wine,x,.139,z,.073,.27,.012);
      }
    }
  }
  for(const s of sides){
    for(const z of [3,27,51]){
      const x=33*s,p=m.post(x,z,5.5,.17,wood,.14,{build:'woodPost'});
      for(let i=0;i<12;i++){
        const foot=j=>[4*Math.sin(j*Math.PI/6),2.9,4*Math.cos(j*Math.PI/6)];
        const a=foot(i),b=foot(i+1);
        const g=m.wall('pavilion',x+(a[0]+b[0])/2,z+(a[2]+b[2])/2,2,.14,3.12,null,(i+.5)*Math.PI/6,{build:'woodDoor'},.11);
        const color=i%2?wine:linen;
        p.face(color,[0,5.46-p.at[1],0],[a[0],3.12-p.at[1],a[2]],[b[0],3.12-p.at[1],b[2]]);
        g.box(wood,1,0,0,.12,3,.12);
        g.box(gold,0,1.38,.091,2.11,.094,.089);
        for(const k of [-.67,0,.67]){
          const pts=[[k-.32,1.18,.1],[k,.84,.1],[k+.32,1.18,.1]];
          g.face(color,...pts);g.face(color,...pts.reverse());
        }
        p.beam(wood,[0,5.41-p.at[1],0],[a[0],3.05-p.at[1],a[2]],.084);
        p.face(color,[0,5.44-p.at[1],0],[b[0],3.09-p.at[1],b[2]],[a[0],3.09-p.at[1],a[2]]);
        if(Math.abs(a[2])>3)g.box(color,0,0,0,2.1,3,.1);
        else {g.box(color,0,1.26,0,2.1,.52,.1);g.props.opening=[-.99,-1.49,.9,1]}
      }
      p.box(wine,1,2.19,0,2,.73,.04);
      const pole=m.post(s*27,z+5,5,.15,wood,.14,{build:'woodPost'});
      pole.box(wine,0,.8,0,.07,2.7,1.32);
      pole.box(gold,0,.9,0,.1,1.77,.18);pole.box(gold,0,1.23,0,.1,.18,1);
      const fire=m.post(s*26,z-5,1.27,.52,iron,.14,{build:'metalSheet'});
      fire.box(black,0,.56,0,.92,.23,.92);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,X=.39*Math.cos(a),Z=.39*Math.sin(a);
        fire.beam(iron,[X*.54,.17,Z*.54],[X,.83,Z],.055);
        for(let k=0;k<4;k++){
          const base=j=>[X*.63+Math.cos(j*Math.PI/2)*.126,.666,Z*.64+Math.sin(j*Math.PI/2)*.137];
          fire.face(i%2?'paint#ffa239!1':'paint#ff4d19!0.9',base(k+1),base(k),[X*.3+.11,1.07+.24*Math.sin(i*7),Z*.4]);
        }
      }
      m.lamp(s*26,1.78,z-5,260,7,0xff8137,'fire');
    }
    const rail=m.wall('tether',s*28,66,11,.14,1.24,null,turn,{kind:'rail',build:'woodDoor'},.17);
    for(let i=-5;i<=5;i+=2)rail.box(wood,i,0,0,.14,1.1,.14);
    rail.box(wood,0,.47,0,11,.15,.15);
    for(const z of [12,43]){
      const rack=m.wall('lances',s*31,z,3,.14,1.46,wood,turn,{build:'woodDoor'},.38);
      for(const i of range(7)){
        rack.box(wood,i*.39-1.17,.91,0,.065,3.12,.065);
        rack.box(steel,i*.39-1.17,2.41,0,.14,.41,.1);
      }
    }
  }
  const posts=sides.flatMap(i=>sides.map(j=>m.post(-45+i*2.6,27+j*5,5,.22,wood,.14,{build:'woodPost'})));
  const deck=m.slab('royal box',-45,5.1,27,6,11,wood,{build:'woodFloor',support:posts});
  for(const i of sides)for(const j of sides)deck.box(gold,i*2.83,2,j*5.3,.15,4,.15);
  deck.box(wine,0,4,0,6.55,.23,11.8);deck.box(wine,2.9,.61,0,.1,1,11);
  for(const side of sides){
    deck.box(gold,0,4.14,side*5.86,6.52,.19,.13);
    deck.box(wine,-2.9,2.07,side*4.36,.097,3.81,2.72);
  }
  for(const k of range(16)){
    const z=k*.7-5.25;
    deck.face(k%2?gold:wine,[3.25,3.88,z-.34],[3.25,3.25,z],[3.25,3.88,z+.34]);
  }
  deck.box(gold,2.9,1.16,0,.16,.1,11);
  deck.box(red,-1,.53,0,1.4,.83,1.66);deck.box(red,-1.68,1.45,0,.22,2.3,1.66);
  for(const i of sides)m.ramp('Royal stair',[-42.1,1.18,27+i*11],[-42.1,5.1,27+i*5.5],2.34,posts);
  m.place('Royal box',-45,5.1,27);
  for(let i=0;i<4;i++)for(let j=0;j<3-(i%2);j++){
    const crate=m.wall('fireworks',26,35+i*1.28,1.15,.14+j*.91,1.05+j*.91,'planks#97663a',0,{build:'woodDoor',health:23,support:j?[m.panels.at(-1)]:[]},1.2);
    for(const s of sides)crate.box(iron,s*.45,0,0,.086,.95,1.22);
    crate.box(red,-.58,0,0,.02,.42,.42,0);
    crate.text('NYE',white,-.61,0,0,.35,.22,-turn);
  }
  m.place('Fireworks',25,.14,37);m.place('Horse line',26,.14,66);
}
