import type { MeshData } from '../../src/client/world/buildings/mesh.ts';
import type { Panel } from '../../src/shared/city.ts';

// Tops in a mesh may share a material, a name, and even a node with the benches,
// place settings and legs. Join triangles by their actual corners instead.
export function slabs(p: Panel, id: number, mesh: MeshData, origin: readonly number[]) {
  const count = mesh.ranges[id * 2 + 1], start = mesh.ranges[id * 2];
  if (!count) return [];
  const pos = mesh.position, parent = new Map<number,number>(), corners = new Map<string,number>();
  function root(i:number):number {
    while (parent.get(i)!==i) {const next=parent.get(i)!; parent.set(i,parent.get(next)!);i=next}
    return i;
  }
  function vertex(i:number){
    const k = mesh.index[i]*3;
    if(!parent.has(k)){
      const label=pos[k]+','+pos[k+1]+','+pos[k+2];
      parent.set(k,corners.get(label)??k);
      corners.set(label,k)
    }
    return root(k)
  }
  const tris=[];
  for(let i=start;i<start+count;i+=3){
    const a=vertex(i),b=vertex(i+1),d=vertex(i+2);
    parent.set(b,a);parent.set(d,a);
    tris.push(i)
  }
  const bounds = new Map<number,number[]>(), c=Math.cos(p.yaw), s=Math.sin(p.yaw);
  for(const k of parent.keys()){
    const r=root(k),f=bounds.get(r)??[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,0];
    const u=pos[k]+origin[0]-p.center[0],v=pos[k+2]+origin[2]-p.center[2],x=u*c-v*s,y=pos[k+1]+origin[1]-p.center[1],z=u*s+v*c;
    f[0]=Math.min(f[0],x);f[1]=Math.min(f[1],y);f[2]=Math.min(f[2],z);
    f[3]=Math.max(f[3],x);f[4]=Math.max(f[4],y);f[5]=Math.max(f[5],z);
    bounds.set(r,f)
  }
 return [...bounds.values()].map(([x,y,z,X,Y,Z])=>{const a=(x+X)/2,b=(z+Z)/2;return [p.center[0]+a*c+b*s,p.center[1]+(y+Y)/2,p.center[2]+b*c-a*s,X-x,Y-y,Z-z]})
}
