// A second, inverted horizon. The same notch in the battlements occurs in the
// clouds and under the hull, where the rising sand starts to fall upwards.
import * as T from 'three/webgpu';
import { environment, render, markStatic, moving, nits } from '../../../../src/client/render/api.ts';
import { attribute, vec3, float, mix, positionLocal, uv } from 'three/tsl';
export function spring(ctx, vents) {
  const root=new T.Group();
  let seed=1191;
  const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const profile=[[-1,0,0],[-.78,.09,.15],[-.53,.04,.31],[-.47,.21,.25],[-.23,.15,.49],[-.12,.03,.85],[.05,0,1],[.22,-.14,.59],[.27,-.08,.4],[.52,-.13,.54],[.71,-.05,.21],[1,-.25,0]];
  const material=new T.MeshStandardNodeMaterial({side:T.DoubleSide,color:0x161d21,roughness:1});
  const u=uv().x, v=uv().y;
  const merlon=u.mul(97).fract().step(.53).mul(.08);
  const skyline=merlon.add(u.mul(13).fract().step(.22).mul(.23)).add(.32);
  const edge=v.sub(skyline).smoothstep(-.008,.008);
  // A daylit strip of horizon is seen edge-on through the fog.
  material.emissiveNode=nits(mix(vec3(.008,.014,.016),vec3(.43,.51,.5).mul(v.mul(.65).add(.29)),edge),1800);
  function slit(above) {
    const positions=[], coords=[], index=[];
    for(const [t,d,w] of profile) {
      const i=positions.length/3;
      for(const q of [-1,1]){
        if(above)positions.push(636+31*t,-10+12*d+q*w*1.25,-367+19*t);
        else positions.push(636+8.4*t+1.4*d+q*w*.18,-40.27+.23*d,-367+6*t-2*d-q*w*.25);
        coords.push((t+1)*.5,(q+1)*.5);
      }
      if(i)index.push(i-2,i-1,i,i-1,i+1,i);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));geo.setIndex(index);
    const cut=new T.Mesh(geo,material);markStatic(cut);root.add(cut);
  }
  slit(true);slit(false);
  const light=render.lights.add({position:[636,-39.62,-367],color:0xadc7bc,candela:16,radius:4});
  const points=[],phase=[],indices=[];
  for(const [j,[x,y,z]] of vents.entries()){
    for(let k=0;k<90;k++){
      const offset=roll(),a=roll()*Math.PI*2,r=.24*roll(),s=.014+roll()*.021;
      const X=x+r*Math.cos(a)+k%3*.82-.82,Z=z+r*Math.sin(a)+Math.cos(k%3*4)*.41;
      const i=points.length/3;
      points.push(X-s,y,Z,X+s,y,Z,X,y+.027,Z+s,X,y+.026,Z-s);
      for(let h=0;h<4;h++)phase.push(offset,j===3?-1:1);
      indices.push(i,i+1,i+2,i,i+1,i+3,i+1,i+2,i+3);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('phase',new T.Float32BufferAttribute(phase,2));geo.setIndex(indices);
  const sand=new T.MeshStandardNodeMaterial({color:0xd8dbbf,side:T.DoubleSide,roughness:.87});
  geo.computeVertexNormals();
  const rate=attribute('phase','vec2');
  const rise=(time)=>{
    const t=rate.x.add(time.mul(.53).mul(rate.y)).fract();
    return positionLocal.add(vec3(t.mul(7).sin().mul(.11),t.mul(float(1).sub(t)).mul(2.51),t.mul(.73)));
  };
  sand.positionNode=moving(rise(environment.time),rise(environment.timePrevious));
  const grains=new T.Mesh(geo,sand);root.add(grains);ctx.scene.add(root);
  return ()=>{light.remove();root.traverse(o=>o.geometry?.dispose());material.dispose();sand.dispose();ctx.scene.remove(root)};
}
