import type { WeaponId } from '../../shared/types.ts';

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
  // Up in front of the face, where one can see the well and the street behind it.
  pistol:  {open:[.46,.1,.34,-.02,.035,.075],  fill:[.38,.06,.28,-.02,.045,.085], close:[.12,-.04,-.16,-.01,.02,.05]},
  shells:  {open:[-.1,-.2,-.62,0,-.04,.04],    fill:[-.04,-.16,-.56,0,-.03,.05],  close:[.08,.02,-.1,0,-.02,.03]},
  break:   {open:[-.36,-.1,.2,0,-.07,.02],     fill:[-.28,-.08,.16,0,-.055,.03],  close:[.16,.02,-.06,0,-.02,.04]},
  // Muzzle to the sky and the cases fall out. Then down, to load by feel.
  cylinder:{open:[.85,.16,.3,-.02,.04,.07],    fill:[-.34,.12,.42,-.02,.02,.07],  close:[.1,-.06,-.24,0,.02,.04]},
  belt:    {open:[.14,-.12,.26,0,-.09,.05],    fill:[.08,-.1,.2,0,-.08,.05],      close:[.05,.02,-.08,0,-.05,.04]},
  string:  {open:[-.5,-.04,.06,0,-.16,.05],    fill:[-.2,-.04,.1,0,-.08,.04],     close:[.03,0,0,0,-.02,.02]},
  none:    {open:REST,fill:REST,close:REST},
};

const smooth=(x:number)=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};

/** The place a reload wants the gun at. `open`, `insert` and `chamber` each run from 0 to 1. */
export function wanted(kind:Loading,open:number,insert:number,chamber:number,out:Six):Six {
  const w=WORK[kind],a=smooth(open*1.5),b=smooth((open-.55)*2.2),c=smooth(chamber*3),d=smooth((chamber-.55)*2.4);
  for(let i=0;i<6;i++) {
    let v=w.open[i]*a;
    v+=(w.fill[i]-v)*b;
    // Each round draws the gun a little towards the hand that brings it.
    if(i===4)v+=.012*Math.sin(Math.PI*insert)*b*(1-c);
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
export const darkness=(exposure:number)=>Math.min(1,Math.max(0,(Math.log10(Math.max(1e-6,exposure))+2.1)/1.3));

/** Beside the well, against its edge, and in. Metres to the side and back for the magazine, `t` along its way up. */
export function fumble(t:number,dark:number):[x:number,y:number,z:number] {
  if(dark<=0||t<=.35||t>=1)return [0,0,0];
  const u=(t-.35)/.65,left=1-smooth((u-.55)/.4);
  return [Math.sin(u*15)*.017*dark*left,-Math.abs(Math.sin(u*11))*.022*dark*left,Math.cos(u*12)*.014*dark*left];
}
