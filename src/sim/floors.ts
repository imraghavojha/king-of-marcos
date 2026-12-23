import type {World} from './world.ts';
import {panelCovers} from '../shared/city-load.ts';
import {isFlat} from '../shared/city.ts';

// Heights of walkable surfaces in a column. Half-metre edge samples stop
// opposite neighbours from connecting across a thin wall. All players share
// these samples, but each floods the reachable surfaces from its own feet.
const levels=16, N=64, cells=N*N;
const delta=[1,-1,N,-N];
export class Columns {
  private tags=new Float64Array(65536);
  private count=new Uint8Array(65536);
  private heights=new Float32Array(65536*levels);
  private low=new Float32Array(256);
  private high=new Float32Array(256);
  private candidates=new Float32Array(256);
  private rev=-1;
  invalidate(w:World,i:number){
    if(this.rev!==w.revision-1&&this.rev!==w.revision)return;
    this.rev=w.revision;
    const {panel:p,c,s,cp,sp}=w.boxes[i];
    const depth=Math.abs(cp)*p.half[2]+Math.abs(sp)*p.half[1];
    const rx=Math.abs(c)*p.half[0]+Math.abs(s)*depth+.6;
    const rz=Math.abs(s)*p.half[0]+Math.abs(c)*depth+.6;
    for(let x=Math.floor(2*(p.center[0]-rx));x<=2*(p.center[0]+rx);x++)
      for(let z=Math.floor(2*(p.center[2]-rz));z<=2*(p.center[2]+rz);z++)
        this.tags[(x&255)|((z&255)<<8)]=0;
  }
  get(w:World,x:number,z:number){
    if(this.rev!==w.revision){this.rev=w.revision;this.tags.fill(0)}
    const u=x*2,v=z*2,k=(u&255)|((v&255)<<8),tag=u+v*65536+4294967296;
    if(this.tags[k]===tag)return k;
    this.tags[k]=tag;
    const near=w.nearby(x,z);
    let nb=0,nf=0,base=Infinity;
    for(let j=0;j<near.length;j++){
      const i=near[j];if(!w.hp[i])continue;
      const {panel:p,c,s,cp,sp}=w.boxes[i],h=p.half;
      const dx=x-p.center[0],dz=z-p.center[2],side=dx*c-dz*s;
      if(Math.abs(side)>h[0]+.285)continue;
      const depth=dx*s+dz*c;
      if(Math.abs(depth)>Math.abs(cp)*h[2]+Math.abs(sp)*h[1]+.285)continue;
      const flat=isFlat(p.kind);
      const t=cp>.1?(h[1]-depth*sp)/cp:h[1];
      const top=p.center[1]+t;
      if(flat&&cp>.1){
        if(!panelCovers(p,side,depth*cp-t*sp))continue;
        if(nf<255)this.candidates[nf++]=top;
        base=Math.min(base,top);
      }
      if(nb>252)continue;
      const bottom=flat?top-h[1]*2/Math.max(.1,cp):p.center[1]-h[1];
      if(p.opening&&side>=p.opening[0]+.28&&side<=p.opening[2]-.28){
        this.low[nb]=bottom;this.high[nb++]=p.center[1]+p.opening[1];
        this.low[nb]=p.center[1]+p.opening[3];this.high[nb++]=top;
      }else{
        this.low[nb]=bottom;this.high[nb++]=top;
      }
    }
    const terrain=w.ground?.heightAt(x,z)??0;
    if(terrain<=base+.2)this.candidates[nf++]=terrain;
    let n=0;
    next:for(let j=0;j<nf&&n<levels;j++){
      const y=this.candidates[j];
      for(let l=0;l<nb;l++)if(this.low[l]<y+1.62&&this.high[l]>y+.39)continue next;
      for(let l=0;l<n;l++)if(Math.abs(y-this.heights[k*levels+l])<.4){
        this.heights[k*levels+l]=Math.max(y,this.heights[k*levels+l]);continue next;
      }
      this.heights[k*levels+n++]=y;
    }
    this.count[k]=n;
    return k;
  }
  match(k:number,y:number,limit:number){
    let match=-1;
    for(let i=0;i<this.count[k];i++){
      const d=Math.abs(this.heights[k*levels+i]-y);
      if(d<limit){match=i;limit=d}
    }
    return match;
  }
  height(k:number,i:number){return this.heights[k*levels+i]}
}

export class Storeys {
  cost=new Int16Array(cells*levels);
  parent=new Uint16Array(cells*levels);
  private height=new Float32Array(cells*levels);
  private queue=new Uint16Array(cells*levels);
  private masks=new Uint16Array(cells);
  update(w:World,ox:number,y:number,oz:number){
    const cols=w.columns!,q=this.queue,goal=N*32+32;
    this.masks.fill(0);this.cost.fill(-1);
    const col=cols.get(w,ox+32.5,oz+32.5),layer=cols.match(col,y,1.1);
    const start=goal+cells*Math.max(0,layer);
    this.height[start]=layer<0?y:cols.height(col,layer);
    this.masks[goal]=1<<Math.max(0,layer);this.cost[start]=0;this.parent[start]=start;
    q[0]=start;
    let size=1;
    for(let h=0;h<size;h++){
      const j=q[h],flat=j%cells,r=flat>>6,c=flat&63;
      const x=ox+c+.5,z=oz+r+.5,foot=this.height[j];
      for(let dir=0;dir<4;dir++){
        if((!c&&dir===1)||(c===63&&dir===0)||(!r&&dir===3)||(r===63&&dir===2))continue;
        const m=flat+delta[dir],X=ox+(m&63)+.5,Z=oz+(m>>6)+.5;
        const key=cols.get(w,X,Z),l=cols.match(key,foot,.86);
        if(l<0||this.masks[m]&(1<<l))continue;
        const top=cols.height(key,l),edge=cols.get(w,(x+X)*.5,(z+Z)*.5);
        const mid=cols.match(edge,(foot+top)*.5,.44);
        if(mid<0||Math.max(Math.abs(cols.height(edge,mid)-foot),Math.abs(cols.height(edge,mid)-top))>.47)continue;
        const next=m+l*cells;
        this.masks[m]|=1<<l;
        this.height[next]=top;this.cost[next]=this.cost[j]+1;
        this.parent[next]=j;q[size++]=next;
      }
    }
  }
  node(cell:number,y:number){
    let mask=this.masks[cell],nearest=-1,d=.91;
    while(mask){
      const bit=mask&-mask,index=cell+(31-Math.clz32(bit))*cells;
      const diff=Math.abs(this.height[index]-y);if(diff<d){nearest=index;d=diff}
      mask-=bit;
    }
    return nearest;
  }
}
