// Survey raster interpolates the hill through rooms. Apply once to the decoded
// HeightField before building terrain chunks or transferring it to the sim.
export function excavate(field, info) {
  const {fine:g}=field, [X,,Z]=info.origin, c=Math.cos(info.yaw),s=Math.sin(info.yaw);
  for (let j=Math.floor((Z-100-g.z)/g.step);j<(Z+100-g.z)/g.step;j++)
    for (let i=Math.floor((X-100-g.x)/g.step);i<(X+100-g.x)/g.step;i++){
      const dx=g.x+g.step*i-X, dz=g.z+g.step*j-Z;
      const x=dx*c-dz*s,y=-dx*s-dz*c;
      let cap=Infinity;
      if (info.slug==='alkek') {
        if (x>=-24 && x<=22 && y>-55 && y<51) cap=-3.48;
        if (x>=19 && x<34 && y>=9 && y<=54) cap=-3.48;
        if (x>19 && x<46 && y>-15 && y<12) cap=-3.68;
        if (x>=-43 && x<=-21 && y>-15 && y<=12) cap=Math.min(cap,2.89);
      } else if (info.slug==='lbj-center') {
        if (x>=-22 && x<=52 && y>=-23 && y<45) cap=4.83;
        if (x>=-24 && x<=30 && y>=-32 && y<=-14) cap=4.83;
        if (x>=-26 && x<12+.75*(y+80) && y>=-80 && y<-30) cap=Math.min(cap,9.27);
        if (x>=27 && x<44 && y>=-31 && y<=-21) cap=Math.min(cap,8.12);
      } else if (info.slug==='lbj-garage' && x>=-22 && x<=19 && y>=-46 && y<=48) cap=13.78;
      const k=i+j*g.width;
      g.values[k]=Math.min(g.values[k],Math.round(100*cap));
    }
}
