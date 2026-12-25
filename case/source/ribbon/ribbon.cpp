#include <cmath>
#include <algorithm>
#include <cstdio>
#include <cstring>
#include <cstdlib>
#include <dispatch/dispatch.h>
#include <sys/mman.h>
#include <fcntl.h>
#include <unistd.h>
using namespace std;
using B=unsigned char;
constexpr int W=3840,H=1300,L=5875,h=637,frames=960;
B base[H][W*3], track[h][(L+12)*3];
B* load(const char* path,size_t n){
 int f=open(path,O_RDONLY);
 if(f<0||lseek(f,0,SEEK_END)!=n){fprintf(stderr,"Invalid asset %s\n",path);exit(2);}
 auto p=(B*)mmap(nullptr,n,PROT_READ,MAP_PRIVATE,f,0); close(f);
 if(p==MAP_FAILED)exit(3);return p;
}
struct Clip{
 int x,w,h,n; B*data;
 Clip(const char*file,int x,int w,int h,int n):x(x),w(w),h(h),n(n),data(load(file,size_t(w)*h*3*n)){}
 void paint(double index,double scroll)const{
  index-=n*floor(index/n);
  int a=int(index),b=(a+1)%n,m=round((index-a)*256);
  if(m==256){a=b;m=0;}
  const B* src=data+size_t(a)*w*h*3,*second=data+size_t(b)*w*h*3;
  for(int y=0;y<h;y++){
    B* dest=track[y]+(x+4)*3;
    if(!m||a==b)memcpy(dest,src,3*w);
    else for(int j=0;j<3*w;j++)dest[j]=((256-m)*src[j]+m*second[j]+128)>>8;
    second+=w*3;src+=w*3;
  }
 }
};
double cubic(double x){
 x=abs(x);if(x<1)return (1.5*x-2.5)*x*x+1;
 return x<2?((-.5*x+2.5)*x-4)*x+2:0;
}
#include "projection.inc"
int main(int argc,char**argv){
 memcpy(base,load("base.rgb",sizeof(base)),sizeof(base));
 setup();
 auto row=load("static.rgb",3*L*h);
 for(int y=0;y<h;y++)memcpy(track[y]+12,row+3*y*L,L*3);
 Clip contacts("contacts.bin",2084,250,540,113),menu("menu.bin",608,250,540,120),hero("plane.rgb",906,1131,636,390),orbit("orbit.bin",2382,818,460,288),comfort("services.rgb",3705,961,540,360),light("light.bin",5009,818,460,660);
 const int count=night?1200:frames;
 for(int frame=0;frame<(argc>1?argc-1:count);frame++){
  double k=(argc>1?atoi(argv[frame+1])%count:frame)*double(frames)/count;
  double x=k*(night?L:period())/frames;
  // Reset an insert only as it passes behind the outside of the viewport.
  double a=k<410?k:k-frames,b=k<606?k:k-frames,c=k<829?k:k-frames;
  double mobile=k<245?k+frames:k;
  menu.paint(clamp((mobile-628)*.37,0.,86.),x);
  contacts.paint(clamp(double(k<530?k-21:0),0.,112.),x);
  double jet=a<0?329+.70*a:329+60*(1-exp(-a/86.));
  // Preserve the original hard cuts in the six camera shots.
  for(int cut:{48,106,165,230,315})if(jet>cut-1&&jet<cut)jet=round(jet);
  hero.paint(max(0.,jet),x);
  orbit.paint(224+.373*b,x);
  double service=c<100?79+.245*c:103.5+.397*(c-100);
  comfort.paint(min(359.,service),x);
  light.paint(114+.545*((k<100?k+960:k)-190),x);
  scrollstrip(x);
  if(argc>1){
   char file[64];snprintf(file,64,"sample-%s.rgb",argv[frame+1]);FILE*out=fopen(file,"wb");fwrite(base,1,sizeof(base),out);fclose(out);
  }else{if(fwrite(base,1,W*732*3,stdout)!=(W*732*3))return 1;}
 }
}
