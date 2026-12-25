#include <cmath>
#include <cstdio>
#include <cstring>
#include <cstdlib>
#include <algorithm>
#include <vector>
#include <array>
#include <dispatch/dispatch.h>
using namespace std;
using U=unsigned char;
constexpr int W=3840,N=480;
constexpr int H=2160;
constexpr double wide=1;
double lerp(double a,double b,double f){return a+(b-a)*f;}
double sat(double v){return clamp(v,0.,1.);}
double smooth(double v){v=sat(v);return v*v*v*(10+v*(-15+6*v));}
double ease(double a,double b,double t){return smooth((t-a)/(b-a));}
double ramp(double t,double duration,double k){double x=sat(t/duration);return 1-pow(1-x,k)*(1+k*x);}
struct Texture {
 int w,h;
 vector<U> data;
 void read(int id,int width,int height){
   char path[128];snprintf(path,sizeof(path),"../../../Mockups/Screen-Turn/source-light/%d.rgb",id);w=width;h=height;data.resize(w*h*3);
   FILE*f=fopen(path,"rb");if(!f||fread(data.data(),1,data.size(),f)!=data.size()){fprintf(stderr,"missing %d\n",id);exit(2);} fclose(f);
 }
 void half(const Texture &a){
   w=a.w/2;h=a.h/2;data.resize(w*h*3);
   for(int y=0;y<h;y++)for(int x=0;x<w;x++)for(int c=0;c<3;c++){
      auto s=&a.data[(y*2*a.w+2*x)*3+c];data[(y*w+x)*3+c]=(s[0]+s[3]+s[a.w*3]+s[a.w*3+3]+2)>>2;
   }
 }
 inline void sample(float u,float v,U *p)const{
   float fx=clamp(u*w-.5f,0.f,w-1.001f),fy=clamp(v*h-.5f,0.f,h-1.001f);
   int x=fx,y=fy;int a=(fx-x)*256,b=(fy-y)*256;
   auto s=data.data()+(y*w+x)*3;
   for(int c=0;c<3;c++){
    int j=c+3*w;
    p[c]=(((256-a)*s[c]+a*s[c+3])*(256-b)+((256-a)*s[j]+a*s[j+3])*b+32768)>>16;
   }
 }
}tex[10][2];
struct Layer{
 int id;float cx,cy,co,si,hw,hh;
 // Map coordinates in the clipping rectangle into original image space
 float uu,uv,vu,vv,u0,v0,opacity,mip;
 int l,r,top,bot;
 Layer(int idx,double x,double y,double w,double h,double angle,double alpha=1):id(idx),cx(x+W*.5),cy(y+H*.5),co(cos(angle)),si(sin(angle)),hw(w*.5),hh(h*.5),opacity(alpha){
  float ex=abs(co)*hw+abs(si)*hh+1,ey=abs(si)*hw+abs(co)*hh+1;
  l=max(0,int(cx-ex));r=min(W,int(cx+ex+1));top=max(0,int(cy-ey));bot=min(H,int(cy+ey+1));
  map(1/w,0,0,1/h,.5,.5);
 }
 void map(double a,double b,double c,double d,double e,double f){
  uu=a;uv=b;vu=c;vv=d;u0=e;v0=f;
  mip=ease(1.14,2.10,tex[id][0].w*hypot(a,b));
 }
 inline void row(int y,U *line)const{
  float py=y+.5f-cy;
  int mix=int(mip*256+.5f);
  for(int x=l;x<r;x++){
   float px=x+.5f-cx;
   float i=px*co+py*si,j=py*co-px*si;
   float edge=min(hw-abs(i),hh-abs(j));
   if(edge<=-.5f)continue;
   float u=i*uu+j*uv+u0,v=i*vu+j*vv+v0;
   U p[3],q[3];
   if(mix==256)tex[id][1].sample(u,v,p);
   else{
    tex[id][0].sample(u,v,p);
    if(mix){tex[id][1].sample(u,v,q);for(int c=0;c<3;c++)p[c]=(p[c]*(256-mix)+q[c]*mix+128)>>8;}
   }
   auto dst=line+3*x;
   if(edge>=.5f&&opacity==1)memcpy(dst,p,3);
   else {int a=roundf(256*opacity*min(1.f,edge+.5f));for(int c=0;c<3;c++)dst[c]=(dst[c]*(256-a)+p[c]*a+128)>>8;}
  }
 }
};
using Scene=vector<Layer>;
constexpr double mobileRatio=390./840;
Scene build(double sec){
 Scene s;
 const double full=W*.925;
 const double start=full*9./16, low=.612*H;
 const double spacing0=(full-start*mobileRatio)*.5;
 const double t=sec/1.25;
 const bool back=sec>5.82;
 double ang=M_PI_2*ramp(t,2.30,5.05);
 double out=ramp(t,1.35,3.6),in=ease(.97,4.43,t);
 double size=lerp(lerp(start,low,out),full,in);
 // Keep a generous clear channel around the counter-rotating centre.
 double hs=lerp(start,.664*H+wide*.065*H,out)+.46*H*ease(1.25,3.9,t);
 double xs=lerp(spacing0,.503*H+.047*H*wide,out)+H*.815*ease(1.36,3.85,t);
 xs+=H*.082*ease(0,.46,t)*(1-ease(.49,.94,t));
 double ys=hs+.178*H+.11*H*wide+.85*H*ease(1.5,3.5,t);
 double ret=sat((sec-5.82)/(8-5.82));
 if(back){
    ang=0;
    hs=start;
    xs=lerp(W*.57+start*.25,spacing0,ease(.33,1.,ret));
    ys=hs+.23*H;
 }
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    if(!i&&!j)continue;
    int id=(j+1)*3+i+1;
    const auto& a=tex[id][0];
    double x=i*xs,y=j*ys;
    s.emplace_back(id,x*cos(ang)-y*sin(ang),x*sin(ang)+y*cos(ang),hs*a.w/a.h,hs,ang);
 }
 if(!back){
   // Opposite local rotations bring both views into the same landscape mask.
   const double alpha=M_PI_2-ang;
   const double p=ease(1.46,2.42,t);
   const double w=size,h=size*lerp(mobileRatio,9./16,ease(2.00,3.45,t));
   const double shift=-.5*h*(1-p);
   if(p<1){
     double cy=h*p*.5;
     Layer m(4,-cy*sin(alpha),cy*cos(alpha),w,h*(1-p),alpha,1-.29*ease(1.43,2.18,t));
     m.map(0,-1/h,1/w,0,.5+p*.29,.5);
     s.push_back(m);
   }
   if(p>0){
     const double v=h/(w*9./16);
     Layer desk(9,-shift*sin(alpha),shift*cos(alpha),w,h*p,alpha);
     desk.map(1/w,0,0,1/(w*9./16),.5,.5+v*(1-p)*.5);
     s.push_back(desk);
   }
 }else{
   // Register cockpit and wheel in the two Figma exports before cropping the white panel away.
   const double a=ease(0,.65,ret), b=ease(.255,1,ret),f=ease(.50,.645,ret);
   const double m=lerp(full/3840/.2168,start/840,b);
   double u0=lerp(-1940*.2168-4.2,0,a),u1=lerp(1900*.2168-4.2,390,a);
   double mid=(u0+u1)*.5;
   double h0=2160*.2168;
   double v0=lerp(122.5,0,ease(.639,1.,ret)),v1=lerp(122.5+h0,840,ease(.639,1.,ret));
   double v=(v0+v1)*.5;
   double w=(u1-u0)*m,h=(v1-v0)*m;
   if(f<1){
     Layer d(9,0,0,w,h,0);
     d.map(1/(m*.2168*3840),0,0,1/(m*.2168*2160),((mid+4.2)/.2168+1940)/3840,(v-122.5)/(.2168*2160));s.push_back(d);
   }
   if(f>0){
     Layer mob(4,0,0,w,h,0,f);
     mob.map(1/(m*390),0,0,1/(m*840),mid/390,v/840);s.push_back(mob);
   }
 }
 return s;
}
alignas(64) U matte[W*3];
U buf[H][W*3];
void render(double sec,int n){
 Scene states[5];
 for(int i=0;i<n;i++)states[i]=build(fmod(sec+8+.40*((i+.5)/n-.5)/60.,8.));
 const Scene *parts=states;
 dispatch_apply(H,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t y){
   U tmp[W*3]; unsigned short sum[W*3]={};
   for(int i=0;i<n;i++){
    memcpy(tmp,matte,sizeof tmp);
    for(const auto& a:parts[i])if(int(y)>=a.top&&int(y)<a.bot)a.row(int(y),tmp);
    for(int j=0;j<W*3;j++)sum[j]+=tmp[j];
   }
   for(int j=0;j<W*3;j++)buf[y][j]=(sum[j]+n/2)/n;
 });
}
int main(int argc,char**argv){

 for(int x=0;x<W;x++){matte[x*3]=232;matte[x*3+1]=237;matte[x*3+2]=243;}
 int ids[]={2012,2032,1802,1288,1929,1305,1772,1750,1826,11292};
 for(int i=0;i<10;i++){
   tex[i][0].read(ids[i],i==9?3840:i==4?1560:1170,i==9?2160:i==4?3360:i==1||i==2||i==8?2532:2520);
   tex[i][1].half(tex[i][0]);
 }
 for(int k=0;k<(argc>1?argc-1:N);k++){
  int idx=argc>1?atoi(argv[k+1]):k;
  double sec=idx/60.;
  int n=argc>1?1:sec<1.52?4:sec<3.08?3:sec<4.7?2:sec<5.86?1:3;
  render(sec,n);
  FILE *out=stdout;
  if(argc>1){char path[64];snprintf(path,sizeof(path),"shot-%d.rgb",idx);out=fopen(path,"wb");}
  size_t len=H*W*3;
  if(fwrite(buf,1,len,out)!=len)return 4;
  if(argc>1)fclose(out);
 }
}
