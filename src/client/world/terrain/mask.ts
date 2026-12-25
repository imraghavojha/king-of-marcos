import * as T from 'three/webgpu';
import type { HeightField } from '../../../shared/height.ts';
import { lots } from './lots.ts';
import { soils } from './soil.ts';


const key=(x:number,z:number)=>x+z*65536;
// Hard pixels use G for paving class. Soft pixels use R for non-turf
// coverage and G for rye coverage. B is wear or paint.
// Canvas data is linear. Do not convert these bytes to sRGB.
const near=[0,0,0,0];
const tint:Record<number,string>={
  2:'#400000',8:'#ff0000',9:'#ff2a00',10:'#ff5400',11:'#ff7e00',14:'#ffd200',15:'#ffa800'
};
interface Shape {path:Path2D;style:string}

export class Mask {
  private shapes=new Map<number,Shape[]>();
  private strokes=new Map<number,number[]>();
  /** Kerbs of the car parks by tile: four numbers per piece, moved in from the edge by half their width. */
  private kerbs=new Map<number,number[]>();
  private ink:Float32Array;
  private h:HeightField;
  private tile:number;
  constructor(h:HeightField,edges:Float32Array,paint:Float32Array,polish:Float32Array,tile:number){
    this.tile=tile;
    this.h=h;
    for(let p=0;p<edges.length;){
      const id=edges[p++],x0=edges[p++],z0=edges[p++],x1=edges[p++],z1=edges[p++],rings=edges[p++];
      const path=new Path2D();
      const near=id>=8&&lots.some(({box:[a,b,c,d],walk})=>!walk&&x0<c&&x1>a&&z0<d&&z1>b);
      for(let j=0;j<rings;j++){
        const n=edges[p++];
        if(near)this.kerb(edges.subarray(p,p+n*2));
        for(let i=0;i<n;i++){
          const x=edges[p++],z=edges[p++];
          if(i)path.lineTo(x,z);else path.moveTo(x,z);
        }
        path.closePath();
      }
      const record={path,style:tint[id]};
      for(let j=Math.floor((z0-1)/tile);j<=Math.floor((z1+1)/tile);j++)
        for(let i=Math.floor((x0-1)/tile);i<=Math.floor((x1+1)/tile);i++){
          const k=key(i,j);
          let list=this.shapes.get(k);
          if(!list)this.shapes.set(k,list=[]);
          list.push(record);
        }
    }
    const a=this.ink=new Float32Array(polish.length+paint.length);
    a.set(polish);a.set(paint,polish.length);
    for(let p=0;p<a.length;p+=6){
      const x0=Math.min(a[p],a[p+2]),z0=Math.min(a[p+1],a[p+3]);
      const x1=Math.max(a[p],a[p+2]),z1=Math.max(a[p+1],a[p+3]);
      const pad=1+.5*a[p+4];
      for(let j=Math.floor((z0-pad)/tile);j<=Math.floor((z1+pad)/tile);j++)
        for(let i=Math.floor((x0-pad)/tile);i<=Math.floor((x1+pad)/tile);i++){
          const k=key(i,j);
          let list=this.strokes.get(k);
          if(!list)this.strokes.set(k,list=[]);
          list.push(p);
        }
    }
  }
  /** Where the paving of a car park ends at open ground there is a kerb. Between two slabs there is none. */
  private kerb(ring:Float32Array){
    const n=ring.length/2;
    for(let i=0;i<n;i++){
      const x=ring[2*i],z=ring[2*i+1],k=(i+1)%n,dx=ring[2*k]-x,dz=ring[2*k+1]-z,length=Math.hypot(dx,dz),parts=Math.ceil(length/.8);
      for(let q=0;q<parts;q++){
        const u=x+dx*(q+.5)/parts,v=z+dz*(q+.5)/parts;
        if(!lots.some(({box:[a,b,c,d],walk})=>!walk&&u>a&&u<c&&v>b&&v<d))continue;
        const nx=-dz/length,nz=dx/length,left=this.h.materialAt(u+nx*.6,v+nz*.6)>=8,right=this.h.materialAt(u-nx*.6,v-nz*.6)>=8;
        if(left===right)continue;
        const s=left?.08:-.08,at=key(Math.floor(u/this.tile),Math.floor(v/this.tile)),piece=[x+dx*q/parts+nx*s,z+dz*q/parts+nz*s,x+dx*(q+1)/parts+nx*s,z+dz*(q+1)/parts+nz*s];
        // The pictures of the tiles overlap by a metre.
        for(const other of new Set([-1.1,0,1.1].flatMap(a=>[-1.1,0,1.1].map(b=>key(Math.floor((u+a)/this.tile),Math.floor((v+b)/this.tile))))).add(at)){
          const list=this.kerbs.get(other);
          if(list)list.push(...piece);else this.kerbs.set(other,piece.slice());
        }
      }
    }
  }
  private damage(c:CanvasRenderingContext2D,p:number){
    const a=this.ink;
    let seed=Math.imul(p+11213,1140671485);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    if(rand()>.25)return;
    const t=rand(),x=a[p]+(a[p+2]-a[p])*t,z=a[p+1]+(a[p+3]-a[p+1])*t;
    if(this.h.materialAt(x,z)!==8)return;
    c.save();c.translate(x,z);
    c.rotate(Math.atan2(a[p+3]-a[p+1],a[p+2]-a[p]));
    if(rand()<.18){
      const len=.43+rand()*1.4,w=.36+rand()*.86;
      c.fillStyle='#e0001f';c.lineWidth=.05;c.strokeStyle='#bb0046';
      c.beginPath();c.roundRect(-len*.5,-w*.5,len,w,.08);c.fill();c.stroke();
    }else{
      c.lineCap='round';
      const sealed=rand()<.42;
      c.lineWidth=sealed?.064:.031;c.strokeStyle=sealed?'#ae0044':'#9c0024';
      c.beginPath();c.moveTo(0,0);
      let x=0,z=0,theta=rand()*6.28;
      for(let i=0;i<19;i++){
        theta+=(rand()-.48)*1.21;
        x+=.146*Math.cos(theta);z+=.146*Math.sin(theta);
        c.lineTo(x,z);
        if(i%6===3){c.lineTo(x+.12,z+.19);c.lineTo(x+.29,z+.27);c.moveTo(x,z);}
      }
      c.stroke();
    }
    c.restore();
  }
  page(x:number,z:number,scale:number){
    const tile=this.tile,k=key(x/tile,z/tile),width=tile+2,n=width/2+2;
    const base=document.createElement('canvas');
    base.width=base.height=n;
    const pen=base.getContext('2d')!;
    const im=pen.createImageData(n,n),px=new Uint32Array(im.data.buffer);
    // Interpolate a premultiplied soft-cover weight from the survey
    // grid. The vector pavement layer below remains centimetre-accurate.
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const u=x-2+2*i,v=z-2+2*j;
      const f=this.h.fine,[a,b,c,d]=soils(this.h,Math.round((u-f.x)*.5),Math.round((v-f.z)*.5),near);
      px[j*n+i]=0xff000000|(this.h.materialAt(u,v)===1?0xff00:0)|Math.round((a+b+c+d)*64);
    }
    pen.putImageData(im,0,0);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=width*scale;
    const c=canvas.getContext('2d',{alpha:false})!;
    c.drawImage(base,-2*scale,-2*scale,n*2*scale,n*2*scale);
    c.setTransform(scale,0,0,scale,(1-x)*scale,(1-z)*scale);
    // The outer half of this feathered path follows mapped walking routes.
    // Paving is drawn last, preserving the hard edge and the road paint.
    for(const shape of this.shapes.get(k)??[]){
      if(shape.style!==tint[9]&&shape.style!==tint[10])continue;
      c.strokeStyle='#000011';c.lineWidth=1.38;c.stroke(shape.path);
      c.strokeStyle='#000026';c.lineWidth=.72;c.stroke(shape.path);
    }
    for(const shape of this.shapes.get(k)??[]){
      c.fillStyle=shape.style;c.fill(shape.path,'evenodd');
    }
    // First the gutter, in which water and dirt run, then the kerb on top of it. The blue of both lies below every paint.
    const kerbs=this.kerbs.get(k);
    if(kerbs)for(const [style,line] of [['#ff2a18',.74],['#ff2a30',.16]] as const){
      c.strokeStyle=style;c.lineWidth=line;c.lineCap='butt';c.save();
      if(line>.5){const all=new Path2D();for(const shape of this.shapes.get(k)??[])all.addPath(shape.path);c.clip(all,'evenodd');}
      c.beginPath();for(let i=0;i<kerbs.length;i+=4){c.moveTo(kerbs[i],kerbs[i+1]);c.lineTo(kerbs[i+2],kerbs[i+3]);}c.stroke();c.restore();
    }
    // Small dark gum spots gather along pedestrian routes. Stay clear of
    // the edge to avoid painting a concrete halo on the turf.
    let seed=Math.imul(k,19717)+131;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    for(let i=0;i<tile*tile*.34;i++){
      const u=x+rand()*tile,v=z+rand()*tile;
      const m=this.h.materialAt(u,v);
      if(m!==9&&m!==10)continue;
      const r=.013+rand()*.036;
      c.fillStyle=m===9?'#a82a00':'#ad5400';
      c.beginPath();c.ellipse(u,v,r,.64*r,rand()*6.28,0,6.29);c.fill();
    }
    const a=this.ink;
    const inks=['#ff00ff','#ff0dff','#ff2a00','#ff2a00','#000000','#ff0031'];
    for(const p of this.strokes.get(k)??[]){
      const type=a[p+5];
      if(type===4)continue;
      // Clear the tyre channel at patch repairs. Paint is the last layer.
      if(type!==5)continue;
      c.strokeStyle='#ff001e';c.lineCap='round';c.lineWidth=.39;
      c.beginPath();c.moveTo(a[p],a[p+1]);c.lineTo(a[p+2],a[p+3]);c.stroke();
    }
    for(const p of this.strokes.get(k)??[]){
      const type=a[p+5];
      if(type===4)continue;
      if(type===5){this.damage(c,p);continue;}
      if(type===0 && a[p+4]>.4){
        // The queue leaves drips of oil behind the stop bar.
        const u=(a[p]+a[p+2])*.5,v=(a[p+1]+a[p+3])*.5;
        const dx=a[p+2]-a[p],dz=a[p+3]-a[p+1],length=Math.max(1,Math.hypot(dx,dz));
        for(let i=0;i<8;i++){
          const offset=.72+i*.21;
          c.beginPath();c.fillStyle='rgba(170,0,78,.43)';
          c.ellipse(u+dz/length*offset+.12*Math.sin(i*42),v-dx/length*offset,.075+i*.021,.06+i*.011,i,0,6.29);
          c.fill();
        }
      }
      c.lineWidth=a[p+4];c.strokeStyle=inks[type];
      c.lineCap=type===5?'round':'butt';
      c.beginPath();c.moveTo(a[p],a[p+1]);c.lineTo(a[p+2],a[p+3]);c.stroke();

    }
    const tex=new T.CanvasTexture(canvas);
    tex.flipY=false;tex.anisotropy=4;tex.needsUpdate=true;
    return tex;
  }
}
