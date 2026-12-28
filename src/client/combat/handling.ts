import type { PlayerState, WeaponId } from '../../shared/types.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { SOCKETS } from './sockets.ts';

/** How a gun is loaded. Decides what the gun does meanwhile. */
export type Loading='rifle'|'pistol'|'shells'|'break'|'cylinder'|'belt'|'string'|'none';
export const LOADING:Record<WeaponId,Loading>={
  pistol:'pistol',revolver:'cylinder',pumpShotgun:'shells',leverAction:'shells',doubleBarrel:'break',grenadeLauncher:'break',autoShotgun:'rifle',huntingRifle:'rifle',
  carbine:'rifle',battleRifle:'rifle',fiftyCal:'rifle',beltFed:'belt',crossbow:'string',grenade:'none',dynamite:'none',propane:'none',firework:'none',knife:'none',poleaxe:'none',
};
/** Kilograms, near enough. What is heavy starts late, swings on and takes time to stand still. */
const MASS:Partial<Record<WeaponId,number>>={pistol:.9,revolver:1.2,carbine:3,battleRifle:4.4,autoShotgun:3.9,pumpShotgun:3.4,doubleBarrel:3.2,huntingRifle:3.6,leverAction:3,fiftyCal:12,beltFed:9.5,grenadeLauncher:2.9,crossbow:3.3};

/** Muzzle up, muzzle left, rolled to the left in radians. Then right, up and back in metres. */
export type Six=[pitch:number,yaw:number,roll:number,x:number,y:number,z:number];
const REST:Six=[0,0,0,0,0,0];

/** Where the hands want the gun at each point of a reload: opened, being filled, closed. */
const WORK:Record<Loading,{ open:Six; fill:Six; close:Six }>={
  // Rolled so that the well looks at the free hand, stock still under the arm.
  rifle:   {open:[.3,-.16,.6,-.01,-.045,.05],  fill:[.2,-.12,.5,-.01,-.03,.035],  close:[.1,.06,-.26,0,-.03,.03]},
  // Up beside the face and out to the right: one sees the well and the street behind it, and the camera sees both past the shoulder.
  pistol:  {open:[.5,.2,.4,.13,.07,.06],       fill:[.42,.16,.34,.14,.08,.07],    close:[.14,-.04,-.2,.07,.04,.05]},
  // Out past the arm, so that from behind one sees every shell go in.
  shells:  {open:[.04,-.1,-.66,.09,.02,.02],   fill:[.1,-.06,-.6,.1,.03,.03],    close:[.1,.02,-.1,.03,0,.03]},
  // Forward and out, so that the stock swings past the neck and not through it.
  break:   {open:[-.3,-.02,.34,.14,-.03,-.06],   fill:[-.2,0,.3,.14,-.01,-.05], close:[.16,.02,-.06,.02,-.02,0]},
  // Muzzle to the sky and the cases fall out. Then down, to load by feel.
  cylinder:{open:[.9,.2,.3,.13,.09,.06],       fill:[-.3,.24,.46,.13,.06,.06],    close:[.12,-.06,-.3,.06,.04,.04]},
  belt:    {open:[.14,-.12,.26,0,-.09,.05],    fill:[.08,-.1,.2,0,-.08,.05],      close:[.05,.02,-.08,0,-.05,.04]},
  string:  {open:[-.5,-.04,.06,0,-.16,.05],    fill:[-.2,-.04,.1,0,-.08,.04],     close:[.03,0,0,0,-.02,.02]},
  none:    {open:REST,fill:REST,close:REST},
};

const smooth=(x:number)=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};

/** The place a reload wants the gun at. `open`, `insert` and `chamber` each run from 0 to 1. */
export function wanted(kind:Loading,open:number,insert:number,chamber:number,out:Six):Six {
  const w=WORK[kind],a=smooth(open*1.5),b=smooth((open-.55)*2.2),c=smooth(chamber*3),d=smooth((chamber-.55)*2.4),beat=Math.sin(Math.PI*insert)*b*(1-c);
  for(let i=0;i<6;i++) {
    let v=w.open[i]*a;
    v+=(w.fill[i]-v)*b;
    // Each round draws the gun a little towards the hand that brings it.
    if(i===4)v+=(kind==='shells'?.03:.012)*beat;else if(kind==='shells')v+=(i===0?.16:i===2?.2:0)*beat;
    v+=(w.close[i]-v)*c;
    out[i]=v*(1-d);
  }
  return out;
}

/** A gun on two arms: six springs that share its weight. */
export class Heft {
  readonly at:Six=[0,0,0,0,0,0];
  private readonly v:Six=[0,0,0,0,0,0];
  private stiff=17;
  equip(w:WeaponId) { this.stiff=21-Math.min(9,(MASS[w]??1)*.95); }
  reset() { this.at.fill(0);this.v.fill(0); }
  /** A knock, in units per second. It is felt from the next frame on. */
  knock(pitch:number,yaw:number,roll:number,x:number,y:number,z:number) { const v=this.v;v[0]+=pitch;v[1]+=yaw;v[2]+=roll;v[3]+=x;v[4]+=y;v[5]+=z; }
  jump(to:Six) { for(let i=0;i<6;i++)this.at[i]=to[i]; }
  update(dt:number,to:Six) {
    // Fixed small steps: the same swing at 30 and at 144 pictures a second.
    const n=Math.max(1,Math.min(12,Math.ceil(dt*240))),h=Math.min(dt,.05)/n,k=this.stiff*this.stiff,c=2*.62*this.stiff;
    for(let s=0;s<n;s++)for(let i=0;i<6;i++) { this.v[i]+=((to[i]-this.at[i])*k-this.v[i]*c)*h;this.at[i]+=this.v[i]*h; }
  }
}

/** How dark it is for somebody who looks for the well of his gun, 0 to 1, from the exposure the eye has settled on. */
export const darkness=(exposure:number)=>exposure>1e-6?Math.min(1,Math.max(0,(Math.log10(exposure)+2.1)/1.3)):0;

/** Beside the well, against its edge, and in. Metres to the side and back for the magazine, `t` along its way up. */
export function fumble(t:number,dark:number):[x:number,y:number,z:number] {
  if(dark<=0||t<=.35||t>=1)return [0,0,0];
  const u=(t-.35)/.65,left=1-smooth((u-.55)/.4);
  return [Math.sin(u*15)*.017*dark*left,-Math.abs(Math.sin(u*11))*.022*dark*left,Math.cos(u*12)*.014*dark*left];
}

/**
 * One clock for a reload. The hands, the gun and the magazine all read this one, so they cannot drift apart.
 * The host only says "reloading" and how many rounds are in. An interrupted reload goes on at the step it had reached,
 * by the same rule as `weapons` in src/sim/players.ts: magazine out of an empty gun, or in and not yet chambered.
 */
export class Loader {
  /** Each step from 0 to 1. All zero when nobody is loading. */
  open=0; insert=0; chamber=0;
  /** 0 by day, 1 when the hand has to feel for the well. */
  dark=0;
  /** What happened in this picture. */
  began=false; dropped=false; fed=0; closing=false; shut=false;
  /** Somebody has moved it on in this picture already. Whoever comes second leaves it alone. */
  moved=false;
  private at=-1; private rounds=1; private ammo=0; private weapon:WeaponId|null=null;
  private readonly kept:Partial<Record<WeaponId,1|2>>={};

  get busy() { return this.at>=0; }
  /** The empty magazine is on the ground and nobody has put in another. */
  missing(w:WeaponId) { return this.kept[w]===1; }
  reset() { this.at=-1;this.weapon=null;this.open=this.insert=this.chamber=0;this.moved=false;for(const w in this.kept)delete this.kept[w as WeaponId]; }

  step(p:PlayerState,dt:number) {
    if (!this.moved) { this.began=this.dropped=this.closing=this.shut=false;this.fed=0; }
    const same=p.weapon===this.weapon,old=this.at;
    if(old>=0&&(!same||!p.reloading))this.stop();
    if(!same)this.weapon=p.weapon;
    // A shot from a gun that was left half loaded: there is nothing left to finish.
    else if(p.ammo<this.ammo)delete this.kept[p.weapon];
    const spec=WEAPON_STATS[p.weapon];
    if(p.reloading&&spec.reload.length) {
      const [a,b,c]=spec.reload;
      if(this.at<0) {
        this.rounds=spec.perShell?Math.max(1,Math.min(p.reserve,spec.magazine-p.ammo)):1;
        const from=this.kept[p.weapon]??0;delete this.kept[p.weapon];
        this.at=from===2?a.ticks+b.ticks*this.rounds:from===1?a.ticks:0;this.began=true;
      }
      const end=a.ticks+b.ticks*this.rounds,was=this.at;this.at+=dt*30;
      const crossed=(t:number)=>was<t&&this.at>=t;
      this.dropped ||= crossed(a.ticks*OUT);
      for(let i=1;i<=this.rounds;i++)if(crossed(a.ticks+b.ticks*i))this.fed++;
      this.closing ||= crossed(end)||(this.began&&was===end);this.shut ||= crossed(end+c.ticks*.5);
      this.open=Math.min(1,this.at/a.ticks);
      this.insert=this.at>=end?1:this.at<a.ticks?0:((this.at-a.ticks)%b.ticks)/b.ticks;
      this.chamber=Math.min(1,Math.max(0,(this.at-end)/c.ticks));
    } else this.open=this.insert=this.chamber=0;
    this.ammo=p.ammo;
  }
  private stop() {
    const w=this.weapon!,spec=WEAPON_STATS[w],[a,b,c]=spec.reload,end=a.ticks+b.ticks*this.rounds,at=this.at;this.at=-1;
    if(at>=end+c.ticks-2)return;
    if(at>=end&&!spec.perShell)this.kept[w]=2;else if(at>=a.ticks-1&&at<end&&this.ammo===0)this.kept[w]=1;
  }
}
/** The share of the first step at which the catch is pressed and the empty magazine falls. */
const OUT=.42;

type V3=[number,number,number];
/** Where the loose thing (magazine, shell, belt) is, measured from its seat in the gun, in the gun's frame: right, up, back. */
export function brought(kind:Loading,l:Loader,out:V3):V3 {
  const {open,insert,chamber,dark}=l;out[0]=out[1]=out[2]=0;
  if(open<=0||chamber>0||insert>=1)return out;
  if(kind==='rifle'||kind==='pistol'||kind==='belt') {
    // Down to the pouch, up in a curve outside the elbow, a short halt under the well, home with the heel of the hand.
    const short=kind==='pistol'?.8:1,px=-.1*short,py=-.33*short,pz=.1*short,wait=.1*short;
    const rises=smooth((insert-.13)/(.5-.1*dark)),home=smooth((insert-.86)/.13),down=smooth((open-OUT)/(1-OUT));
    const k=insert>0?1-rises:down,arc=insert>0?Math.sin(Math.PI*rises):0;
    out[0]=px*k-.055*short*arc;out[1]=py*k-wait*(1-home)*(insert>0?1-k:0);out[2]=pz*k+.018*(insert>0?(1-k)*(1-home):0);
    const f=fumble(insert,dark);for(let i=0;i<3;i++)out[i]+=f[i];
  } else {
    // One round at a time: to the pouch and back to the port, pushed in with the thumb.
    const first=insert>0?1:down2(open),t=insert>0?insert:0,away=insert>0?Math.sin(Math.PI*Math.min(1,t/.8))**.8:0,push=smooth((t-.8)/.2);
    const f=fumble(Math.max(.36,t),dark*(t>.5?1:0));
    out[0]=-.075*away*first+f[0];out[1]=-.21*away*first+f[1];out[2]=.13*away*first-.03*Math.sin(Math.PI*push)+f[2];
  }
  return out;
}
const down2=(open:number)=>smooth((open-.5)/.5);

/** Where the free hand goes while the gun is loaded: a point in the gun's frame and how much of the hand belongs to it. */
export interface Reach { at:V3; reach:number; }
const D:V3=[0,0,0];
export function offHand(w:WeaponId,l:Loader,out:Reach):Reach {
  const kind=LOADING[w],s=SOCKETS[w],{open,chamber}=l;
  const at=kind==='rifle'||kind==='pistol'||kind==='belt'?s.magazine:s.port;
  brought(kind,l,D);
  out.at[0]=at[0]-.02+D[0];out.at[1]=at[1]-.045+D[1];out.at[2]=at[2]+.01+D[2];
  // There before the catch is pressed. Back on the fore-end as the action shuts.
  out.reach=smooth((open-.04)/.34)*(1-smooth((chamber-.55)/.45));
  if((kind==='rifle'||kind==='belt')&&chamber>0) {
    // Up to the handle, back with it, and let go.
    const up=smooth(chamber/.3),pull=Math.sin(Math.PI*Math.min(1,Math.max(0,(chamber-.22)/.4)));
    out.at[0]+=(s.port[0]-.045-out.at[0])*up;out.at[1]+=(s.port[1]+.022-out.at[1])*up;out.at[2]+=(s.port[2]+.05+.06*pull-out.at[2])*up;
  }
  return out;
}

/** What a gun does to the body that holds it. Zero at rest. Angles in radians, distances in metres, for a gun in the right hand. */
export interface Braced { chest:V3; head:V3; /** Right, up, back. Never more than 6 cm: the legs have to follow. */ hips:V3; /** How far the gun shoulder is driven back. */ shoulder:number }

/** How hard a gun shoves whoever fires it. 1 is a 12 bore. A pistol is caught in the wrists. */
export const SHOVE:Partial<Record<WeaponId,number>>={pistol:.3,revolver:.6,pumpShotgun:1,doubleBarrel:1.35,autoShotgun:.75,huntingRifle:.95,leverAction:.75,carbine:.2,battleRifle:.42,fiftyCal:1.8,beltFed:.27,grenadeLauncher:.85,crossbow:.25};
/** Peak of each part for a shove of 1, how fast it answers, how soon it stands still. Shoulder first, then the chest, the hips last. */
const CHAIN:[peak:number,rate:number,damp:number][]=[
  [.034,30,.62],             // shoulder back
  [.095,15,.55],[-.11,14,.5],[.03,13,.5], // chest: back, gun side back, over
  [-.07,17,.5],              // chin
  [.03,9.5,.55],[-.012,8.5,.6], // hips back and down
];
/** Where head, chest and hips go to while the hands load. Pitch, yaw, roll of the chest, then of the head, then right, up and back of the hips. */
const STOOP:Record<Loading,[...number[]]>={
  rifle:   [-.15,-.32,-.05, -.46,.06,.1,  .012,-.018,.004],
  pistol:  [-.07,-.2,-.02, -.3,.02,.06,  .008,-.008,0],
  shells:  [-.16,-.36,-.08,-.48,.1,.14,   .014,-.02,.006],
  break:   [-.17,-.28,-.03,-.5,.04,.06, .01,-.024,.004],
  cylinder:[-.1,-.22,0,    -.38,.02,.06, .008,-.01,0],
  belt:    [-.2,-.22,-.05,-.48,.08,.1,  .01,-.035,.008],
  string:  [-.26,-.06,0,   -.34,0,0,     0,-.055,.02],
  none:    [0,0,0,0,0,0,0,0,0],
};
/** Chest pitch, yaw, roll and head pitch between pocket and port. */
const DIP=[-.075,.13,.07,-.12];
export class Brace {
  readonly out:Braced={chest:[0,0,0],head:[0,0,0],hips:[0,0,0],shoulder:0};
  private readonly at=new Float64Array(CHAIN.length); private readonly v=new Float64Array(CHAIN.length);
  private readonly pose=new Float64Array(9);
  /** Leaning into a gun that keeps firing. */
  private press=0; private streak=0; private since=9;
  reset() { this.at.fill(0);this.v.fill(0);this.pose.fill(0);this.press=this.streak=0;this.since=9; }
  shot(w:WeaponId,low:boolean,aiming:boolean,moving:number) {
    const j=(SHOVE[w]??0)*(low?.72:1)*(aiming?1:1.15)*(1+Math.min(.35,moving*.08));
    this.streak=this.since<.3?this.streak+1:1;this.since=0;
    CHAIN.forEach(([peak,rate,damp],i)=>{
      // The shoulder is behind the gun only if he aims. From the hip the arms take it.
      const share=i===0&&!aiming?.5:1;this.v[i]+=j*peak*share*rate*KICK(damp);
    });
  }
  update(dt:number,w:WeaponId,l:Loader,still:number) {
    const n=Math.max(1,Math.min(12,Math.ceil(dt*240))),h=Math.min(dt,.05)/n,{at,v,pose,out}=this;this.since+=dt;
    for(let s=0;s<n;s++)CHAIN.forEach(([,rate,damp],i)=>{v[i]-=(at[i]*rate*rate+v[i]*2*damp*rate)*h;at[i]+=v[i]*h;});
    const heavy=SHOVE[w]??0,rapid=this.since<.22&&this.streak>3?1:0;
    this.press+=(rapid-this.press)*(1-Math.exp(-(rapid?5:3.2)*dt));
    // Eyes on the well while the hand looks for it, up again while it is on its way. In the dark they stay down.
    const goal=STOOP[LOADING[w]],busy=l.open>0?smooth(l.open*2.2)*(1-smooth((l.chamber-.35)/.6)):0;
    const seek=l.open<=0?0:Math.max(1-smooth((l.insert-.02)/.2)*(l.insert>0?1:0),smooth((l.insert-.42)/.16)*(1-smooth(l.chamber/.5)),l.dark*.8);
    const dip=LOADING[w]==='shells'&&l.insert>0&&l.insert<1?Math.cos(l.insert*2*Math.PI)*busy:0;
    for(let i=0;i<9;i++) {
      // Shell after shell the whole upper body works along: down to the pocket, up to the port.
      const eyes=i===3||i===4||i===5,to=goal[i]*busy*(eyes?.25+.75*seek+.25*l.dark:1)*(i>5?still:1)+(i<4?DIP[i]*dip:0);
      pose[i]+=(to-pose[i])*(1-Math.exp(-(eyes?11:8)*dt));
    }
    const lean=this.press*Math.min(1,.35+heavy*1.6),c=out.chest,b=out.head,p=out.hips;
    c[0]=at[1]+pose[0]-.085*lean;c[1]=at[2]+pose[1];c[2]=at[3]+pose[2];
    b[0]=at[4]+pose[3]+.05*lean;b[1]=pose[4];b[2]=pose[5];
    p[0]=pose[6];p[1]=at[6]+pose[7]-.02*lean;p[2]=at[5]+pose[8]-.016*lean;
    for(let i=0;i<3;i++)p[i]=Math.max(-.06,Math.min(.06,p[i]));
    out.shoulder=at[0];
  }
}
/** A kick that makes a spring go out just as far as is asked: speed = distance x rate x this. */
function KICK(damp:number) { const r=Math.sqrt(1-damp*damp);return Math.exp(damp/r*Math.atan2(r,damp)); }
