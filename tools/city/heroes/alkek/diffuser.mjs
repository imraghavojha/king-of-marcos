import * as T from 'three/webgpu';

// Student centre, emergency power. Four unlit tubes behind a ribbed
// diffuser, a folded metal frame and two quarter-turn latches.
// Share one mipmapped lens across all 3,490 existing boxes.
export function diffuser(geometry) {
  const w=256,h=128,pixels=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=Math.min(x,w-1-x),v=Math.min(y,h-1-y),edge=Math.min(u,v);
    const latch=(u-4)**2+(y-64)**2;
    let c;
    if(edge<1)c=128;
    else if(edge<5)c=192;
    else if(edge<7)c=83;
    else if(edge<9)c=119;
    else {
      const t=(v-9)%27.5, rib=Math.min(t,27.5-t);
      const channel=Math.min(1,rib/9,(u-9)/12);
      c=129+91*channel+5*((x%3)-1);
      if(rib<1.4)c=92;
      if((x===85||x===170)&&rib>1.4)c-=29;
    }
    if(latch<6)c=x===4?38:92;
    pixels.set([c,c+1,c+3,255],4*(y*w+x));
  }
  const map=new T.DataTexture(pixels,w,h);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const {uv,normal}=geometry.attributes;
  for(let i=0;i<uv.count;i++)if(normal.getY(i)>-0.9)uv.setXY(i,0.5,0.02);
  return map;
}
