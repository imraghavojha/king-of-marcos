import { Part,steel,brass,tar,red,wood,oak,paper,yellow,blue } from './kit.ts';

const sides=[-1,1], flat:[number,number,number]=[Math.PI/2,0,0];
function chest(p:Part,w:number,h:number,d:number,y=0){
  p.box(wood,[0,y+h/2,0],[w,h,d],undefined,.012);
  for(const s of sides) {
    p.box(oak,[0,y+h/2,s*d/2],[w*.94,h*.72,.014]);
    for(const x of sides) p.box(tar,[x*w*.36,y+h/2,s*(d/2+.012)],[.04,h,.018]);
    p.box(tar,[s*w*.36,y+h,0],[.04,.012,d]);
  }
}
function book(p:Part){
  p.box(0x623a30,[.167,0,0],[.34,.022,.438],undefined,.009);
  p.box(paper,[.167,.029,0],[.313,.049,.41],undefined,.009);
  for(let i=0;i<12;i++) p.box(0x9c805d,[.154,.054,i*.027-.16],[.21-(i%4)*.017,.002,.003]);
  p.box(0xaa5139,[.29,.054,0],[.004,.002,.37]);
}
function breaker(p:Part){
  p.box(blue,[0,0,0],[.56,.76,.24],undefined,.028);
  p.box(tar,[0,.025,.124],[.49,.62,.022]);
  for(const s of sides){
    p.box(yellow,[s*.18,.02,.154],[.067,.32,.06],undefined,.008);
    for(let i=0;i<4;i++)p.box(tar,[s*.18,i*.07-.09,.19],[.073,.019,.006],[0,0,.37]);
    p.rod(steel,[s*.16,-.37,0],[s*.16,-1,0],.049);
    for(const y of sides)p.rod(steel,[s*.235,y*.33,.1],[s*.235,y*.33,.14],.023);
  }
  p.box(0xdac99c,[0,-.23,.145],[.24,.067,.01]);
  p.rod(brass,[-.145,0,.163],[.145,0,.163],.062);
}
export const models = {
  door(p:Part){
    p.box(0x896548,[.48,1.035,0],[.96,2.07,.058],undefined,.012);
    for(const s of sides){
      for(const h of [.55,1.51]) p.box(0x967557,[.48,h,s*.032],[.74,.79,.012],undefined,.006);
      p.box(tar,[.86,1,s*.051],[.083,.235,.03],undefined,.012);
      p.rod(brass,[.86,1,s*.065],[.86,1,s*.123],.037);
      p.rod(brass,[.86,1,s*.123],[.714,1,s*.123],.028);
    }
    for(const h of [.2,1,1.84])p.rod(steel,[0,h,0],[0,h+.13,0],.035);
  },
  latch(p:Part){
    p.box(tar,[0,0,0],[.39,.155,.038],undefined,.009);
    for(const s of sides) p.box(steel,[s*.12,0,.045],[.062,.123,.074]);
    p.rod(brass,[-.182,0,.067],[.214,0,.067],.048);
    p.ring(red,[0,-.11,.092],.125,.185);
  },
  breaker,
  lever(p:Part){
    for(const s of sides)p.rod(steel,[s*.098,0,0],[s*.098,0,.19],.022);
    p.rod(red,[-.14,0,.2],[.14,0,.2],.068);
    for(const s of sides)p.rod(brass,[s*.139,0,.2],[s*.153,0,.2],.05);
  },
  control(p:Part){
    chest(p,.55,.47,.43);p.box(tar,[0,.493,0],[.59,.055,.45],undefined,.01);
    p.rod(brass,[0,.49,0],[0,.56,0],.109);
    for(const s of sides)p.rod(red,[s*.21,.495,.1],[s*.21,.55,.1],.04);
  },
  plunger(p:Part){
    p.rod(steel,[0,-.29,0],[0,0,0],.049);p.rod(red,[-.21,0,0],[.21,0,0],.074);
    for(const s of sides)p.rod(tar,[s*.18,0,0],[s*.198,0,0],.079);
  },
  lamp(p:Part){
    p.turn(tar,[0,0,0],[[0,.002],[.108,.002],[.113,.044],[.089,.075],[.063,.092],[.073,.1]]);
    p.turn(blue,[0,0,0],[[.072,.267],[.113,.274],[.115,.292],[.061,.34],[.046,.387],[0,.393]]);
    for(const s of sides)p.rod(brass,[s*.084,.04,0],[s*.084,.282,0],.013);
    p.ring(tar,[0,.351,0],.218,.233);
  },
  flame(p:Part){p.egg(0xffb455,[0,0,0],[.117,.19,.117],undefined,930);},
  led(p:Part){p.rod(0xffad3b,[0,0,0],[0,0,.013],.04,650);},
  post(p:Part){p.box(wood,[0,.67,0],[.105,1.34,.105]);p.box(tar,[0,1.33,0],[.27,.044,.27]);},
  bell(p:Part){
    p.turn(brass,[0,0,0],[[.27,-.098],[.28,-.06],[.21,.009],[.176,.15],[.166,.251],[.126,.287],[.03,.319],[0,.319],[0,.282],[.127,.245],[.16,.07],[.225,-.09],[.27,-.098]]);
    p.ring(tar,[0,.355,0],.125,.14);p.rod(tar,[0,.29,0],[0,-.11,0],.026);
    p.egg(steel,[0,-.125,0],[.08,.112,.08]);
    p.box(wood,[0,.426,0],[.8,.09,.113]);
  },
  rope(p:Part){
    p.line(oak,[[0,1.96,0],[.022,1.1,0],[0,.12,0],[.013,0,.01]],.042);
    for(let i=0;i<6;i++)p.ring(oak,[0,.038*i,0],.097,.097,flat);
    p.ring(wood,[0,-.16,0],.178,.31);
  },
  chain(p:Part){
    for(let i=0;i<25;i++)p.ring(i%3?steel:brass,[0,-i*.076,0],.066,.114,[0,.24+i%2*1.55,0]);
    p.ring(red,[0,-1.97,0],.235,.258);
    p.rod(red,[-.155,-2.068,0],[.155,-2.068,0],.049);
  },
  rail(p:Part){
    for(const s of sides)p.rod(tar,[s,0,0],[s,.95,0],.045);
    p.rod(steel,[-1.05,.95,0],[1.05,.95,0],.064);
    p.rod(tar,[-1,.28,0],[1,.28,0],.042);
  },
  cart(p:Part){
    chest(p,1.65,.63,1.07,.54);
    for(const s of sides) {
      p.box(oak,[s*.73,.71,-1.02],[.092,.095,2.62],[.09,0,0]);
      p.rod(tar,[0,.478,0],[s*1.11,.478,0],.115);
      p.ring(tar,[s*.96,.478,0],.91,.91,[0,Math.PI/2,0]);
      for(let i=0;i<12;i++)p.rod(oak,[s*.96,.478,0],[s*.96,.478+.45*Math.sin(i*.524),.45*Math.cos(i*.524)],.042);
    }
    for(let i=0;i<5;i++)p.egg(i%2?paper:0x9d7651,[(i%3-1)*.51,1.28,.24-Math.floor(i/3)*.47],[.56,.352,.51],[0,i,.1]);
  },
  pin(p:Part){
    p.rod(steel,[0,-.32,0],[0,.1,0],.105);
    p.ring(brass,[0,.187,0],.23);
    p.box(red,[.176,.11,0],[.37,.131,.025],[0,0,-.24]);
  },
  band(p:Part){
    p.box(red,[0,0,0],[.15,1.28,.035]);p.box(tar,[0,0,.023],[.115,.25,.052]);
    p.ring(brass,[0,.033,.074],.133,.206);p.rod(brass,[-.07,-.044,.092],[.07,-.044,.092],.026);
  },
  crate(p:Part){chest(p,.86,.48,.59);},
  rockets(p:Part){
    chest(p,.87,.59,.63);
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
      const x=i*.149,z=j*.167,y=.82+.038*((i+j+4)%3);
      p.rod(i%2?red:blue,[x,.58,z],[x,y,z],.111);
      p.rod(paper,[x,.66,z],[x,.701,z],.115);
      p.turn(yellow,[x,y,z],[[0,0],[.069,0],[0,.117]]);
    }
  },
  fuse(p:Part){
    p.line(red,[[-.57,-1,0],[-.24,-.8,.12],[-.143,-.21,0],[0,0,0],[.175,.03,-.08]],.056);
    p.rod(brass,[-.12,-.164,0],[0,0,0],.08);
    for(let i=0;i<6;i++)p.rod(yellow,[.117,0,-.06],[.24,.09-.035*i,-.074],.012);
  },
  bucket(p:Part){
    p.turn(blue,[0,0,0],[[0,0],[.115,0],[.155,.327],[.16,.34],[.143,.34],[.104,.019],[0,.019]]);
    p.ring(steel,[0,.29,0],.319,.411);p.rod(wood,[-.057,.5,0],[.057,.5,0],.029);
  },
  ledger:book,
  cover(p:Part){book(p);p.box(0x754332,[.17,-.014,0],[.344,.014,.438]);},
  quill(p:Part){p.rod(wood,[0,0,0],[.17,.29,0],.01);p.egg(paper,[.122,.217,0],[.041,.197,.009],[0,0,-.53]);},
  meal(p:Part){
    p.box(0xdfcea1,[0,.005,0],[.45,.009,.36]);
    for(let i=-1;i<=1;i++){
      p.egg(0xc37736,[i*.125,.074,0],[.144,.144,.268],[0,i*.12,0]);
      for(const z of [-.06,0,.06])p.egg(0xf0bf78,[i*.125,.139,z],[.102,.015,.023],[0,.26,0]);
    }
  },
  parcel(p:Part){
    p.box(paper,[0,.087,0],[.413,.168,.319],undefined,.039);
    p.box(0xcaba94,[0,.172,0],[.35,.009,.139],[0,.05,0]);
    p.box(wood,[0,.093,0],[.014,.182,.33]);p.box(wood,[0,.094,0],[.424,.18,.013]);
    for(const s of sides)p.ring(wood,[s*.041,.194,0],.084,.035,[1.26,s*.25,0]);
  },
  paper(p:Part){
    p.box(paper,[0,0,0],[.51,.35,.008]);
    for(const s of sides)p.rod(oak,[s*.251,-.203,0],[s*.251,.203,0],.034);
    p.egg(red,[.174,-.144,.013],[.061,.066,.02]);
  },
  wheel(p:Part){
    p.box(blue,[0,-.43,-.186],[.49,.92,.33],undefined,.048);
    p.ring(tar,[0,0,.06],.407);
    for(let i=0;i<3;i++)p.rod(steel,[0,0,0],[.2*Math.sin(i*2.094),.2*Math.cos(i*2.094),.06],.022);
    p.rod(red,[.31,-.11,0],[.31,.17,-.028],.035);p.egg(tar,[.31,.17,-.028],[.078,.093,.078]);
  },
};
export function ladder(p:Part,h:number){
  for(const s of sides){
    const x=.34*s;
    p.box(oak,[x,h/2,0],[.084,h,.118]);
    p.line(steel,[[x,h-.25,0],[x,h+.17,0],[x,h+.25,-.165],[x,h+.19,-.31],[x,h-.11,-.32]],.07);
    for(let i=0;i<5;i++)p.ring(wood,[x,h-.268+i*.042,0],.129,.129,flat);
  }
  for(let y=.28;y<h;y+=.303)p.rod(wood,[-.39,y,0],[.39,y,0],.053);
}
