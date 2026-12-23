import {ShapeUtils,Vector2} from 'three';
import {red,gold,white,turn,offset,sides} from './kit.mjs';

function paint(g,material,outline,map){
  const pts=outline.map(p=>new Vector2(...p));
  for(const tri of ShapeUtils.triangulateShape(pts,[])){
    const v=tri.map(i=>map(...outline[i]));
    const [p,q,r]=v;
    if((q[0]-p[0])*(r[2]-p[2])>(q[2]-p[2])*(r[0]-p[0]))v.reverse();
    g.face(material,...v);
  }
}

// Original, front-facing lynx with paired tufts, a split ruff and a gold nose.
export function wildcat(g){
  const ink='paint#3a2530',wine='paint#8c3043',buff='paint#e7c47b',bone='paint#fff2ce';
  const both=(m,y,P,scale=1)=>{
    for(const s of sides)paint(g,m,P,(x,z)=>[x*s*scale,y,z*scale-2.286]);
  };
  const border=[[0,-4.33],[1.75,-4],[3.38,-5.01],[5.16,-6.69],[4.94,-5.05],[5.64,-5.63],[5.34,-3.28],[4.85,-1.83],[6.17,-1.07],[5.18,-.75],[6.7,1.12],[4.75,.82],[5.64,2.42],[4.08,2.2],[4.42,3.5],[2.68,3.15],[1.99,5.04],[0,6.06]];
  both(buff,.151,border,1.07);both(ink,.154,border,1.038);both(red,.157,border);
  both(buff,.159,[[1.92,-3.54],[4.71,-5.38],[4.13,-2.11],[3.65,-1.82],[3.08,-2.97]]);
  both(ink,.16,[[2.76,-3.64],[4.27,-4.56],[3.91,-2.58],[3.66,-3.39],[3.23,-3.09]]);
  both(wine,.16,[[0,-3.95],[1.91,-3.46],[3.38,-1.97],[1.1,-1.02],[0,.8]]);
  both(ink,.162,[[0,-3.97],[.88,-3.85],[0,-2.28]]);
  both(ink,.163,[[1.33,-3.47],[2.31,-3.08],[1.01,-2.31],[.49,-1.18]]);
  both(gold,.164,[[.38,-.97],[2.04,-1.92],[3.7,-1.84],[1.65,-1.3],[.54,-.48]]);
  both(ink,.166,[[.33,-.49],[1.66,-1.21],[3.33,-1.39],[4.25,-1.85],[3.1,-.38],[1.72,.22],[1.1,1.31],[.9,.18]]);
  both(bone,.168,[[.74,-.54],[2.61,-1.05],[2.04,-.42],[1.43,-.21]]);
  both(ink,.17,[[1.46,-.81],[1.87,-.91],[1.67,-.32]]);
  both(buff,.165,[[3.81,-.36],[4.86,-.73],[4.35,-.17],[5.65,.54],[3.57,.36],[4.57,1.74],[3.23,1.36],[2.36,3.12],[2.22,1.2]]);
  both(ink,.168,[[0,2],[2.77,1.65],[2.06,3.43],[1.62,4.79],[0,5.63]]);
  both(bone,.17,[[0,1.78],[1.52,.6],[2.93,.67],[2.43,1.21],[3.31,1.18],[2.36,2.44],[1.15,2.7],[0,2.17]]);
  both(ink,.171,[[0,1.11],[1.14,1.02],[1.24,1.63],[0,2.39]]);
  both(gold,.172,[[0,1.29],[.96,1.22],[.72,1.56],[0,1.94]]);
  both(bone,.173,[[1.19,2.57],[1.95,2.47],[1.3,3.9]]);
  both(wine,.173,[[0,3.74],[.76,3.56],[1.01,4.04],[0,4.83]]);
  both(buff,.174,[[0,5.15],[1.59,4.77],[0,5.61]]);
  for(const i of [0,1,2])both(ink,.175,[[1.11+i*.24,1.79],[1.27+i*.24,1.61],[1.38+i*.24,1.86]]);
}

// Bevelled athletic stencil, 6 ft high and 4 ft wide per digit.
const segments=['abcdef','bc','abged','abgcd','fgbc','afgcd'];
export function number(g,value,s,side){
  const at=(x,z)=>offset([s*17.069,.149,-2.286],s*turn,x,0,z);
  const glyph=(v,o)=>{
    for(const letter of segments[v]){
      const j='abcdefg'.indexOf(letter),hor=[0,3,6].includes(j);
      const x=o+[0,.48,.48,0,-.48,-.48,0][j],z=[-.792,-.396,.396,.792,.396,-.396,0][j];
      const L=hor?.594:.505,D=.121;
      const path=[[-L+D,-D],[L-D,-D],[L,0],[L-D,D],[-L+D,D],[-L,0]];
      paint(g,white,path,(a,b)=>at(x+(hor?a:b),z+(hor?b:a)));
    }
  };
  glyph(value/10,-.818);glyph(0,.818);
  if(side)paint(g,white,[[2.09,-.32],[2.52,0],[2.09,.32]],(x,z)=>at(-side*s*x,z));
}
