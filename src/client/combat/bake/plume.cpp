// Offline semi-Lagrangian 3D smoke solver. +Y is up. 48 frames, two substeps/frame.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <random>
using namespace std;
constexpr int N=96, S=N*N, V=N*S;
struct Cell {
  float x,y,z,d,h;
  Cell operator*(float w) const {return {x*w,y*w,z*w,d*w,h*w};}
  Cell operator+(Cell b) const {return {x+b.x,y+b.y,z+b.z,d+b.d,h+b.h};}
};
Cell space[2][V], *gas=space[0],*nextGas=space[1];
float divg[V],pressure[2][V],leftSun[V],rightSun[V];
float sat(float x){return clamp(x,0.f,1.f);}
Cell sample(float x,float y,float z){
  x=clamp(x,0.f,N-1.01f);y=clamp(y,0.f,N-1.01f);z=clamp(z,0.f,N-1.01f);
  int i=int(x)+int(y)*N+int(z)*S;
  x-=int(x);y-=int(y);z-=int(z);
  auto row=[&](int k){return gas[k]*(1-x)+gas[k+1]*x;};
  return (row(i)*(1-y)+row(i+N)*y)*(1-z)+(row(i+S)*(1-y)+row(i+N+S)*y)*z;
}
void source(){
  mt19937 rng(5073);
  uniform_real_distribution<float> rand(-1,1);
  for(int n=0;n<32;n++){
    float a=rand(rng)*3.14159f, b=abs(rand(rng)), r=4+abs(rand(rng))*4;
    float vx=cos(a)*(1-.74*b), vz=sin(a)*(1-.74*b);
    float ox=N*.5+vx*10, oy=7+b*7, oz=N*.5+vz*10;
    for(int z=oz-r;z<oz+r;z++)for(int y=max(1,int(oy-r));y<oy+r;y++)for(int x=ox-r;x<ox+r;x++){
      float dx=x-ox,dy=y-oy,dz=z-oz;
      float f=sat(1-(dx*dx+dy*dy+dz*dz)/(r*r));
      if(f<=0)continue;
      auto &v=gas[x+y*N+z*S];
      if(v.d>f)continue;
      v={vx*2.05f+.39f*dx+rand(rng)*.63f,.38f*dy+2.8f*b+rand(rng)*.72f,
         vz*2.05f+.39f*dz+rand(rng)*.63f,f,f*(.75f+rand(rng)*.3f)};
    }
  }
}
void step(int frame){
  for(int z=1;z<N-1;z++)for(int y=1;y<N-1;y++)for(int x=1;x<N-1;x++){
    int i=x+y*N+z*S;
    const auto &u=gas[i];
    auto v=sample(x-u.x,y-u.y,z-u.z);
    float drift=.010f+.05f*v.d;
    v.x=v.x*.988f+drift*(sin(.32f*y+.08f*frame)*cos(.24f*z)+.26f*sin(.69f*z));
    v.y=v.y*.987f+.034f*v.d+.048f*v.h+drift*sin(.36f*z)*cos(.27f*x);
    v.z=v.z*.988f+drift*cos(.34f*x)*sin(.32f*y);
    if(y<3)v.y=max(0.f,v.y);
    v.d=min(1.f,v.d*1.004f);
    v.h*=.911f;
    nextGas[i]=v;
  }
  swap(gas,nextGas);
  float *p=pressure[0],*q=pressure[1];
  for(int i=S;i<V-S;i++){
    divg[i]=-.5f*(gas[i+1].x-gas[i-1].x+gas[i+N].y-gas[i-N].y+gas[i+S].z-gas[i-S].z);
    p[i]=0;
  }
  for(int k=0;k<8;k++){
    for(int i=S;i<V-S;i++)q[i]=(p[i-1]+p[i+1]+p[i-N]+p[i+N]+p[i-S]+p[i+S]+divg[i])/6;
    swap(p,q);
  }
  for(int i=S;i<V-S;i++){
    gas[i].x-=(p[i+1]-p[i-1])*.5f;
    gas[i].y-=(p[i+N]-p[i-N])*.5f;
    gas[i].z-=(p[i+S]-p[i-S])*.5f;
  }
}
unsigned char pixels[N*N*6];
// Tileable, independent vector noise octaves disturb the sampling coordinates.
// Moving this field up with the flow avoids a stationary texture on the smoke.
struct Curl {float u,v,w;};
Curl warp[V];
void turbulence(){
  mt19937 gen(7159);
  uniform_real_distribution<float> dist(-1,1);
  static Curl random[V];
  for(auto &r:random) r={dist(gen),dist(gen),dist(gen)};
  for (int scale:{16,8,4,2}){
    int count=N/scale;
    auto smooth=[](float v){return v*v*(3-2*v);};
    for(int z=0;z<N;z++)for(int y=0;y<N;y++)for(int x=0;x<N;x++){
      auto &f=warp[x+y*N+z*S];
      float tx=smooth(float(x%scale)/scale),ty=smooth(float(y%scale)/scale),tz=smooth(float(z%scale)/scale);
      for(int j=0;j<8;j++){
        int a=(x/scale+(j&1))%count,b=(y/scale+((j>>1)&1))%count,c=(z/scale+(j>>2))%count;
        auto q=random[a+b*N+c*S+scale*11];
        float w=(j&1?tx:1-tx)*(j&2?ty:1-ty)*(j&4?tz:1-tz)*scale*.39f;
        f.u+=q.u*w;f.v+=q.v*w;f.w+=q.w*w;
      }
    }
  }
}
void bake(float time){
  for(int z=0;z<N;z++)for(int y=N-2;y>=0;y--)for(int x=1;x<N-1;x++){
    const int i=x+y*N+z*S;
    leftSun[i]=gas[i].d+.48f*leftSun[i+N-1]+.52f*leftSun[i+N];
    rightSun[i]=gas[i].d+.48f*rightSun[i+N+1]+.52f*rightSun[i+N];
  }
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){
    float opacity=0,left=0,right=0,fire=0,dx=0,dy=0;
    float edge=sat(min({x,N-1-x,y,N-1-y})*.115f);
    for(int z=1;z<N-1;z++){
      // Domain warp the volume before ray integration to recover subgrid eddies.
      float yy=y+N-time*14;
      int j=x+int(yy)%N*N+z*S,k=x+(int(yy)+1)%N*N+z*S;
      float f=yy-int(yy);
      float u=x+warp[j].u*(1-f)+warp[k].u*f;
      float b=y+warp[j].v*(1-f)+warp[k].v*f;
      float c=z+warp[j].w*(1-f)+warp[k].w*f;
      int i=int(clamp(u,0.f,N-1.f))+int(clamp(b,0.f,N-1.f))*N+int(clamp(c,0.f,N-1.f))*S;
      auto v=sample(u,b,c);
      float w=(1-opacity)*sat(v.d*.32f);
      left+=w*exp(-.38f*leftSun[i]);
      right+=w*exp(-.38f*rightSun[i]);
      fire+=w*v.h*5;
      dx+=w*v.x;dy+=w*v.y;
      opacity+=w;
    }
    float inv=1/max(opacity,.0001f);
    auto byte=[](float v){return (unsigned char)(255*sat(v)+.5f);};
    int o=((N-1-y)*N+x)*6;
    pixels[o]=byte(left*inv);pixels[o+1]=byte(right*inv);pixels[o+2]=byte(fire*inv);
    pixels[o+3]=byte(opacity*edge);pixels[o+4]=byte(.5f+dx*inv/8);pixels[o+5]=byte(.5f+dy*inv/8);
  }
  fwrite(pixels,1,sizeof(pixels),stdout);
}
int main(){source();turbulence();for(int i=0;i<96;i++){step(i);if(i%2==0)bake(i*.032f);}}
