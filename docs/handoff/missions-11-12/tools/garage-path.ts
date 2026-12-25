// Read only: the way of the truck up through the garage, a metre and a half clear of everything, storey by storey.
const R=process.cwd()+'/';
const { levelFor } = await import(R+'tools/lab/level.ts');const { Game } = await import(R+'src/sim/index.ts');
const g:any=new Game({mission:'11-last-mile',seed:1,players:[{id:0,name:'',character:'raghav'}]} as any,(await levelFor('11-last-mile'))() as any);const w=g.world;
const S=0.5,X0=-670,Z0=-95,NX=180,NZ=220,Y=[14.05,17.67,21.29,24.91];
const A=[-614.23,-25.24],B=[-640.97,-52.24],L=Math.hypot(B[0]-A[0],B[1]-A[1]),d=[(B[0]-A[0])/L,(B[1]-A[1])/L];
// The ramp itself: how wide, how high.
for(const k of [0,1,2]){let r='';for(let s=-6;s<=L+6;s+=3){const x=A[0]+d[0]*s,z=A[1]+d[1]*s,h=w.groundHeight(x,z,Y[k]+Math.max(0,Math.min(1,s/L))*3.62+1.2);let up=0.5;while(up<5&&!w.blocked(x,h+up,z,0.3,0.1))up+=0.1;let wide=0.5;while(wide<5&&!w.blocked(x,h+0.45,z,wide+0.2,1.5))wide+=0.2;r+=` ${s.toFixed(0)}:${h.toFixed(1)}/${up.toFixed(1)}/${wide.toFixed(1)}`;}console.log('ramp',k,'along:height/clear above/clear around',r);}
for(const k of [0,1,2,3]){
 const y=Y[k],ok=new Uint8Array(NX*NZ),cost=new Float32Array(NX*NZ).fill(9);
 for(let i=0;i<NX;i++)for(let j=0;j<NZ;j++){const x=X0+i*S,z=Z0+j*S,h=w.groundHeight(x,z,y+1.4);if(Math.abs(h-y)>0.45)continue;let c=0;for(const [q,cst] of [[1.3,4],[1.8,1.5],[2.4,0.4]] as any)if(w.blocked(x,h+0.5,z,q,1.4)){c=cst===4?99:Math.max(c,cst);if(c===99)break;}
  // On the edge there is nothing: the wheels need floor on both sides.
  for(const [a,b] of [[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]])if(Math.abs(w.groundHeight(x+a,z+b,y+1.4)-y)>0.6)c=99;if(c<99){ok[i+NX*j]=1;cost[i+NX*j]=1+c;}}
 // From the crest of the ramp below round to the foot of the next one.
 const from=[B[0]+d[0]*4,B[1]+d[1]*4],to=[A[0]-d[0]*4,A[1]-d[1]*4],id=(p:number[])=>Math.round((p[0]-X0)/S)+NX*Math.round((p[1]-Z0)/S);
 const near=(p:number[])=>{let best=-1,m=1e9;for(let i=0;i<NX*NZ;i++)if(ok[i]){const e=Math.hypot(X0+(i%NX)*S-p[0],Z0+Math.floor(i/NX)*S-p[1]);if(e<m)[m,best]=[e,i];}return [best,m];};
 const [s,ds]=near(from),[t,dt]=near(to);const D=new Float32Array(NX*NZ).fill(1e9),P=new Int32Array(NX*NZ).fill(-1),Q:[number,number][]=[[0,s]];D[s]=0;
 while(Q.length){let m=0;for(let q=1;q<Q.length;q++)if(Q[q][0]<Q[m][0])m=q;const [c,u]=Q[m];Q[m]=Q[Q.length-1];Q.pop();if(c>D[u]+0.01)continue;if(u===t)break;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const n=u+a+NX*b;if(n<0||n>=NX*NZ||!ok[n])continue;const e=c+Math.hypot(a,b)*cost[n];if(e<D[n]-0.02){D[n]=e;P[n]=u;Q.push([e,n]);}}}
 const way:number[][]=[];for(let u=t;u>=0;u=P[u])way.push([X0+(u%NX)*S,Z0+Math.floor(u/NX)*S]);way.reverse();
 console.log('storey',k,'start off',(ds as number).toFixed(1),'end off',(dt as number).toFixed(1),'length',way.reduce((n,p,i)=>i?n+Math.hypot(p[0]-way[i-1][0],p[1]-way[i-1][1]):0,0).toFixed(0),'points',way.filter((_,i)=>i%8===0||i===way.length-1).map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' '));
}
