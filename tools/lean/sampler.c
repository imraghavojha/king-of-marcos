// Who has a core, who waits for one, who sleeps: reads /proc/PID/task/TID/schedstat every few ms, plus the whole machine, clock and heat.
// sampler SECONDS OUT pid:tid:name ...   One line per sample: ms(monotonic) then run,wait (ms) per thread | M all cores run, wait, mhz(max of cores), gpu mhz, temp, throttle count
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <fcntl.h>
#include <unistd.h>
#include <time.h>
static double now(){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1e3+t.tv_nsec/1e6;}
static long num(int fd){char b[64];if(fd<0)return 0;int n=pread(fd,b,63,0);if(n<=0)return 0;b[n]=0;return atol(b);}
int main(int c,char**v){
  double end=now()+atof(v[1])*1e3;int n=0,fd[64],np=0,pd[24];FILE*o=fopen(v[2],"w");static char big[1<<22];setvbuf(o,big,_IOFBF,sizeof big);
  fprintf(o,"#");for(int i=3;i<c;i++){int p,t;char nm[99]="";if(v[i][0]=='P'){char f[99];sprintf(f,"/proc/%d/stat",atoi(v[i]+2));pd[np++]=open(f,O_RDONLY);continue;}sscanf(v[i],"%d:%d:%98s",&p,&t,nm);char f[99];sprintf(f,"/proc/%d/task/%d/schedstat",p,t);fd[n++]=open(f,O_RDONLY);fprintf(o," %s",nm);}fprintf(o,"\n");
  int cpu=open("/proc/schedstat",O_RDONLY),mhz[4],thr[2];char f[128];for(int i=0;i<4;i++){sprintf(f,"/sys/devices/system/cpu/cpu%d/cpufreq/scaling_cur_freq",i);mhz[i]=open(f,O_RDONLY);}
  for(int i=0;i<2;i++){sprintf(f,"/sys/devices/system/cpu/cpu%d/thermal_throttle/package_throttle_count",i);thr[i]=open(f,O_RDONLY);}
  int gpu=-1;for(int i=0;i<3&&gpu<0;i++){sprintf(f,"/sys/class/drm/card%d/gt_act_freq_mhz",i);gpu=open(f,O_RDONLY);}
  int heat=-1;for(int i=0;i<20;i++){char t[40]="";sprintf(f,"/sys/class/thermal/thermal_zone%d/type",i);int q=open(f,O_RDONLY);if(q<0)continue;int k=read(q,t,39);close(q);if(k>0&&!strncmp(t,"x86_pkg",7)){sprintf(f,"/sys/class/thermal/thermal_zone%d/temp",i);heat=open(f,O_RDONLY);}}
  for(int k=0;;k++){double t=now();if(t>end)break;fprintf(o,"%.2f",t);
    for(int i=0;i<n;i++){char b[96];int m=fd[i]<0?0:pread(fd[i],b,95,0);unsigned long long r=0,w=0;if(m>0){b[m]=0;sscanf(b,"%llu %llu",&r,&w);}fprintf(o," %.2f,%.2f",r/1e6,w/1e6);}
    if(k%6==0){static char b[65536];int m=0,g;while((g=pread(cpu,b+m,65535-m,m))>0)m+=g;b[m]=0;double R=0,W=0;for(char*p=b;(p=strstr(p,"cpu"));p+=3)if(p==b||p[-1]=='\n'){unsigned long long r,w;if(sscanf(p,"cpu%*d %*d %*d %*d %*d %*d %*d %llu %llu",&r,&w)==2){R+=r/1e6;W+=w/1e6;}}
      long h=0;for(int i=0;i<4;i++){long q=num(mhz[i]);if(q>h)h=q;}fprintf(o," M %.1f,%.1f,%ld,%ld,%ld,%ld",R,W,h/1000,num(gpu),num(heat)/1000,num(thr[0]));for(int i=0;i<np;i++){char q[600];int m=pread(pd[i],q,599,0);long u=0,y=0;if(m>0){q[m]=0;char*e=strrchr(q,')');if(e)sscanf(e+2,"%*c %*d %*d %*d %*d %*d %*u %*u %*u %*u %*u %ld %ld",&u,&y);}fprintf(o,",%ld",(u+y)*10);}}
    fputc('\n',o);double left=4-(now()-t);if(left>0)usleep(left*1000);}
  fclose(o);return 0;}
