import { Part, brass,red,steel,tar,wood,oak,paper,blue,yellow } from './kit.ts';
const sides=[-1,1];
export const supplies={
  case(p:Part){
    p.box(0x505546,[0,.08,0],[1.34,.16,.49],undefined,.04);
    p.box(tar,[0,.158,0],[1.27,.038,.418],undefined,.016);
    for(const x of [-.49,-.3,.3,.49])p.box(steel,[x,.12,.247],[.056,.081,.018]);
    p.line(tar,[[-.12,.079,.24],[-.1,.079,.313],[.1,.079,.313],[.12,.079,.24]],.028);
  },
  lid(p:Part){
    p.box(0x586052,[0,0,.234],[1.34,.092,.479],undefined,.025);
    for(let i=-5;i<=5;i++)p.box(tar,[i*.108,-.05,.23],[.087,.021,.364],undefined,.01);
  },
  rifle(p:Part){
    p.box(wood,[-.39,0,.017],[.315,.062,.132],[0,-.13,0],.016);
    p.box(tar,[-.135,0,0],[.23,.071,.11],undefined,.013);
    p.rod(steel,[-.05,0,-.03],[.58,0,-.03],.035);
    p.rod(tar,[.12,0,.01],[.45,0,.01],.027);
    p.box(oak,[.136,0,.017],[.31,.075,.055],undefined,.019);
    p.ring(brass,[-.16,0,.078],.138,.081,[Math.PI/2,0,0]);
    p.box(tar,[.51,0,-.06],[.021,.015,.05]);
  },
  bow(p:Part){
    p.box(wood,[0,0,0],[.77,.088,.081],undefined,.022);
    p.line(tar,[[.15,0,-.51],[.27,0,-.34],[.31,0,0],[.27,0,.34],[.15,0,.51]],.036);
    for(const s of sides)p.rod(paper,[-.19,.05,0],[.15,.05,.51*s],.007);
    p.rod(steel,[-.17,.059,0],[.436,.059,0],.014);
  },
  aid(p:Part){
    p.box(0xa63932,[0,.115,0],[.442,.226,.287],undefined,.048);
    for(const x of [-.15,.15])p.box(0x6d3933,[x,.115,0],[.033,.236,.296],undefined,.011);
    for(const s of sides){
      p.box(paper,[0,.115,s*.146],[.146,.042,.006]);p.box(paper,[0,.115,s*.146],[.042,.146,.006]);
    }
    p.box(paper,[0,.232,0],[.17,.007,.056]);p.box(paper,[0,.233,0],[.056,.007,.17]);
    p.line(tar,[[-.079,.186,-.136],[-.054,.297,-.136],[.054,.297,-.136],[.079,.186,-.136]],.021);
    for(let i=0;i<2;i++)p.rod(paper,[.27,.05,-.1+i*.104],[.27,.05,-.011+i*.104],.097);
  },
  ammo(p:Part){
    p.box(0x596046,[0,.13,0],[.411,.26,.222],undefined,.017);
    p.box(0x474e39,[0,.268,0],[.424,.044,.235],undefined,.009);
    p.box(steel,[0,.301,0],[.18,.015,.054]);
    for(let i=-4;i<=4;i++)p.rod(brass,[i*.026,.028,.13],[i*.026,.028,.218],.022);
  },
  tools(p:Part){
    p.box(red,[0,.145,0],[.55,.29,.29],undefined,.02);
    p.line(tar,[[-.1,.27,0],[-.085,.36,0],[.085,.36,0],[.1,.27,0]],.032);
    for(const s of sides)p.box(steel,[s*.18,.21,.151],[.042,.091,.021]);
    p.rod(steel,[-.209,.309,.09],[.097,.309,.09],.029);p.ring(steel,[.127,.309,.09],.07,.07,[1.57,0,0]);
  },
  litter(p:Part){
    p.box(0x77765b,[0,0,0],[.657,.065,1.99],undefined,.023);
    for(const s of sides) {
      p.rod(steel,[s*.311,0,-1.19],[s*.311,0,1.19],.044);
      p.box(wood,[0,.045,s*.54],[.711,.021,.079]);
    }
    p.box(paper,[0,.071,.75],[.53,.1,.337],undefined,.041);
  },
  flag(p:Part){
    p.rod(oak,[0,0,0],[0,3.03,0],.06);
    p.egg(brass,[0,3.07,0],[.123,.21,.123]);
    for(let i=0;i<14;i++){
      const y=1.52+i*.098, x=.51+.047*Math.sin(i*.53);
      p.box(i===1||i===12?yellow:red,[x,y,.074*Math.sin(i*.57)],[x*2,.113,.018],[.36*Math.cos(i*.57),0,0]);
    }
  },
  siren(p:Part){
    p.box(paper,[0,.93,0],[2.18,1.27,5.53],undefined,.108);
    p.box(paper,[0,1.96,.635],[2.29,1.64,4.29],undefined,.097);
    p.box(blue,[0,1.71,-1.61],[2,.88,1.53],undefined,.16);
    p.box(paper,[0,2.18,-1.67],[2.076,.121,1.54],undefined,.064);
    p.box(tar,[0,.839,-2.771],[1.3,.38,.042]);
    for(const s of sides){
      p.box(red,[s*1.15,1.22,.635],[.018,.32,4.29]);
      p.box(red,[s*1.15,2,.6],[.021,.17,.735]);p.box(red,[s*1.15,2,.6],[.021,.735,.17]);
      p.box(red,[s*.58,2.79,-1.367],[.94,.135,.29],undefined,.042,450);
      for(const z of [-1.86,1.81]){
        p.rod(tar,[s*.796,.441,z],[s*1.16,.441,z],.88);
        p.rod(steel,[s*1.16,.441,z],[s*1.18,.441,z],.473);
      }
    }
  },
  crack(p:Part){
    for(let i=-13;i<13;i++){
      const a=i*.18,b=a+.18;
      const drift=(n:number)=>Math.sin(n*.8)*.105+.091*Math.cos(n*2);
      p.rod(0x81bfe0,[drift(i),0,a],[drift(i+1),0,b],.096,3100);
      if(i%3===0)p.line(0xa5cceb,[[drift(i),0,a],[.26,.01,b],[.35,.01,b+.39]],.02,1370);
    }
  },
  bubbles(p:Part){
    for(let i=0;i<23;i++)p.ring(0xb6dbdf,[.15*Math.sin(i*2.1),.008,i*.096],.025+(i%6)*.026,.056+i%5*.019,[1.57,0,0]);
  },
};
