import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { discardUploaded } from '../immutable.ts';
import { releasePixels } from '../texture-array.ts';
import { fixed } from './finish.ts';

export interface Junction {prop:number; roads:[string,number,number][]}
const abbreviations:Record<string,string>={
  North:'N',South:'S',East:'E',West:'W',Drive:'Dr',Road:'Rd',Street:'St',Lane:'Ln',
  Parkway:'Pkwy',Boulevard:'Blvd',Avenue:'Ave',Interstate:'IH',Highway:'Hwy'
};

/** One sRGB atlas and one draw for all junctions. Separate outward-wound
 * faces keep the lettering legible from either direction. */
export function streetBlades(masts:Junction[],props:Float32Array) {
  const atlas=document.createElement('canvas');
  const slots=new Map<string,number>();
  for(const {roads} of masts)for(const [name] of roads)
    if(!slots.has(name))slots.set(name,slots.size);
  atlas.width=1024;atlas.height=Math.max(1,Math.ceil(slots.size/3))*48;
  const pen=atlas.getContext('2d')!;
  const pos:number[]=[],uvs:number[]=[],idx:number[]=[];
  pen.fillStyle='#07553d';pen.fillRect(0,0,atlas.width,atlas.height);
  pen.strokeStyle='#e9eee5';pen.lineWidth=2.6;
  pen.font='bold 34px Arial, sans-serif';pen.textAlign='center';pen.textBaseline='middle';
  const labels=new Map<string,{left:number;top:number;length:number}>();
  const width=332,height=42;
  pen.fillStyle='#f3f5ea';
  for(const [raw,id] of slots){
    const label=raw.split(' ').map(s=>abbreviations[s]??s).join(' ');
    const left=(id%3)*340+4,top=Math.floor(id/3)*48+3;
    const length=T.MathUtils.clamp(pen.measureText(label).width*.014+.35,2.08,4.6);
    pen.strokeRect(left+2,top+2,width-4,height-4);
    pen.fillText(label,left+width*.5,top+height*.54,width-21);
    labels.set(raw,{left,top,length});
  }
  for(const mast of masts){
    const p=mast.prop*8;
    if(props[p+5]!==0)continue;
    const x=props[p],y=props[p+1],z=props[p+2];
    for(let j=0;j<mast.roads.length;j++){
      const [raw,u,v]=mast.roads[j];
      const {left,top,length}=labels.get(raw)!;
      const point=(a:number,h:number,s:number):Vec3=>[x+a*u-v*s,y+5.61-j*.69+h,z+a*v+u*s];
      for(const side of [-1,1]){
        const k=pos.length/3,c=length*.5*side;
        const a=point(-c,-.298,side*.139),b=point(c,-.298,side*.139);
        const d=point(-c,.298,side*.139),e=point(c,.298,side*.139);
        pos.push(...a,...b,...e,...d);
        idx.push(k,k+1,k+2,k,k+2,k+3);
        for(const [du,dv] of [[0,1],[1,1],[1,0],[0,0]])
          uvs.push((left+width*du)/atlas.width,1-(top+height*dv)/atlas.height);
      }
    }
  }
  const map=new T.CanvasTexture(atlas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;releasePixels(map);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(idx);
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  const mat=new T.MeshStandardNodeMaterial({map,roughness:.66});
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.name='Street names';
  fixed(mesh);discardUploaded(mesh);
  return mesh;
}
