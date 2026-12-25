#include <cmath>
#include <cstdio>
#include <cstring>
#include <cstdlib>
#include <algorithm>
#include <vector>
#include <array>
#include <dispatch/dispatch.h>
#include "../tone/grade.h"
using namespace std;
using U=unsigned char;
constexpr int W=3840,N=660;
constexpr int H=2160;
constexpr double duration=N/60.;
double lerp(double a,double b,double f){return a+(b-a)*f;}
double sat(double v){return clamp(v,0.,1.);}
double smooth(double v){v=sat(v);return v*v*v*(10+v*(-15+6*v));}
double ease(double a,double b,double t){return smooth((t-a)/(b-a));}
struct Texture {
 int w,h;
 vector<U> data;
 void read(int id,int width,int height){
   char path[128];if(id<0){const char* names[]={"light","mobile-ui","wide-ui","mobile-alpha","wide-alpha"};snprintf(path,sizeof(path),"/private/tmp/airon-%s.rgb",names[-id-1]);}else snprintf(path,sizeof(path),"../../../../Mockups/Screen-Turn/source-light/%d.rgb",id);w=width;h=height;data.resize(w*h*3);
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
}tex[14][2];
struct Layer{
 int id;float cx,cy,co,si,hw,hh;
 // Map coordinates in the clipping rectangle into original image space
 float uu,uv,vu,vv,u0,v0,opacity,mip;
 float whiteEdge=-1;
 int l,r,top,bot;
 Layer(int idx,double x,double y,double w,double h,double angle,double alpha=1):id(idx),cx(x+W*.5),cy(y+H*.5),co(cos(angle)),si(sin(angle)),hw(w*.5),hh(h*.5),opacity(alpha){
  float ex=abs(co)*hw+abs(si)*hh+1,ey=abs(si)*hw+abs(co)*hh+1;
  l=max(0,int(cx-ex));r=min(W,int(cx+ex+1));top=max(0,int(cy-ey));bot=min(H,int(cy+ey+1));
  map(1/w,0,0,1/h,.5,.5);
 }
 void map(double a,double b,double c,double d,double e,double f){
  uu=a;uv=b;vu=c;vv=d;u0=e;v0=f;
  mip=id<0?0:ease(1.14,2.10,tex[id][0].w*hypot(a,b));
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
   // The two far corners briefly need overscan during autorotation.
   // Extend just the blank wall and floor, well outside the aircraft.
   if(id==10){
     if(u<.052f)u=.052f+(.052f-u)*.42f;
     if(v>1.f)v=1.f-(v-1.f)*.28f;
   }
   U p[3],q[3];
   if(id==10 && i+hw<=whiteEdge-.5f)memset(p,255,3);
   else if(mix==256)tex[id][1].sample(u,v,p);
   else{
    tex[id][0].sample(u,v,p);
    if(mix){tex[id][1].sample(u,v,q);for(int c=0;c<3;c++)p[c]=(p[c]*(256-mix)+q[c]*mix+128)>>8;}
   }
   // The photo and white panel share one rotating aperture, including its seam.
   if(id==10 && abs(i+hw-whiteEdge)<.5f){
     float white=whiteEdge-(i+hw)+.5f;
     for(int c=0;c<3;c++)p[c]=roundf(lerp(p[c],255,white));
   }
   auto dst=line+3*x;
   if(id==4||id==11){
     U alpha[3],alpha2[3]; const int mask=id==4?12:13;
     tex[mask][0].sample(u,v,alpha);
     if(mix){tex[mask][1].sample(u,v,alpha2);alpha[0]=(alpha[0]*(256-mix)+alpha2[0]*mix+128)>>8;}
     // The mark is fixed. Only the part over white changes to ink.
     if(id==11&&u<.5f&&whiteEdge>=0){
       float ink=sat(whiteEdge-(i+hw)+.5f);
       for(int c=0;c<3;c++)p[c]=roundf(lerp(p[c],alpha[0]*(c==0?49:c==1?57:68)/255.f,ink));
     }
     float f=opacity*min(1.f,edge+.5f);
     for(int c=0;c<3;c++)dst[c]=min(255.f,.5f+dst[c]*(1-f*alpha[0]/255.f)+f*p[c]);
   }else if(edge>=.5f&&opacity==1)memcpy(dst,p,3);
   else {int a=roundf(256*opacity*min(1.f,edge+.5f));for(int c=0;c<3;c++)dst[c]=(dst[c]*(256-a)+p[c]*a+128)>>8;}
  }
 }
};
using Scene=vector<Layer>;
constexpr double mobileRatio=390./840;
// On return, fill the aperture before rolling the photograph back.
double phase(double sec){return min(sec,duration-sec);}
// 54 frames at 60 fps, centred at the phone's 48-degree tilt.
constexpr double rollCenter=1.80, rollDuration=.90;
double rollProgress(double sec){
 const double x=sat(.5+(sec-rollCenter)/rollDuration);
 // Integrate a smooth velocity ramp on either side of a steady middle.
 constexpr double ramp=.30;
 const double d=min(x,1.-x), u=d/ramp;
 const double distance=d<ramp ? ramp*u*u*u*(1.-.5*u) : d-.5*ramp;
 const double p=distance/(1.-ramp);
 return x<.5 ? p : 1.-p;
}
Scene build(double clock){
 const double sec=phase(clock);
 Scene s;
 const double full=W*1500./1920, start=full*9./16, phoneW=start*mobileRatio;
 const double t=max(0.,sec-.32);
 // The outer screen turns continuously, including through the orientation change.
 constexpr double landscape=2.85;
 const double turn=ease(0,landscape,t),ang=M_PI_2*turn;
 const double show=ease(2.14,landscape,t);
 const double sideOut=ease(1.08,2.72,t);
 const double hs=lerp(start,H*.594,ease(.05,1.08,t))+.41*H*sideOut;
 const double xs=lerp((full-phoneW)*.5,H*.571,ease(.1,.96,t))+H*.77*sideOut;
 // Only the two neighbours from the opening row rotate with the central jet.
 for(int i : {-1,1}){
    const int id=4+i;
    const auto& a=tex[id][0];
    const double x=i*xs;
    s.emplace_back(id,x*cos(ang),x*sin(ang),hs*a.w/a.h,hs,ang);
 }
 // Use elapsed time so the screen's own acceleration does not compound the roll.
 const double open=rollProgress(sec);
 const double size=lerp(lerp(start,.583*H,ease(0,1.08,t)),full,ease(1.26,landscape,t));
 const double w=size;
 const double h=size*lerp(mobileRatio,9./16,open);
 const double angle=M_PI_2-ang;
 const double roll=(open-1)*M_PI_2;
 const double co=cos(roll),si=sin(roll);
 // Start both camera moves as the photo settles, while the device finishes turning.
 const double travel=sec-(rollCenter+rollDuration*.5);
 const double push=sat(travel/1.43);
 const double zoom=push*push*(3-2*push);
 const double move=sat(travel/1.48);
 const double dock=move*move*(3-2*move);
 // The cockpit tracks the expanding white panel using the landing page's
 // .1592 horizontal anchor. One continuous camera, including on the return.
 const double phoneScale=4.5235*phoneW;
 const double iw=lerp(phoneScale*(size/start),1.1203*w,pow(open,1.75)) + 1.143*w*zoom;
 const double ih=iw*9./16;

 const double nose=.119 + (.566-.119)*dock;
 // Pan slightly behind the roll so the nose and wheel clear the short edge.
 const double span=1./(1.1203+1.143*zoom);
 const double u=.1592+(.5-nose)*span;
 const double limit=.0505+(.5-.5052*dock)*span;
 const double soft=max(0.,.011-abs(u-limit));
 const double wideX=min(1.-.5*span,max(u,limit)+soft*soft/.044);
 const double cameraX=lerp((.6578+.5)/4.5235,wideX,pow(open,2.26));
 const double v=lerp(.5762,.5236,open)+.019*pow(sin(M_PI*open),2);
 const double cameraY=lerp(v,.514,zoom);
 const double split=w*.5052*dock;
 // Keep UV coordinates relative to the whole shot as its left edge moves.
 Layer studio(10,0,0,w,h,angle);
 studio.map(co/iw,si/iw,-si/ih,co/ih,cameraX,cameraY);
 if(split>0)studio.whiteEdge=split;
 s.push_back(studio);
 double phone=1-ease(.70,1.26,t);
 if(phone>0){
    Layer ui(4,0,0,w,h,angle,phone);
    ui.map(0,-1/h,1/w,0,.5,.5);
    s.push_back(ui);
 }
 if(split>0){
    // Wait until the white panel can hold the first digit alongside P.
    const double p=sat((travel-.85)/1.05);
    auto smoothstep=[](double v){v=sat(v);return v*v*(3-2*v);};
    // P and 2 rise together, followed by C and 4. Both digits slide as a pair.
    const double slide=-296*(1-smoothstep(p/.64));
    constexpr int bounds[][2]={{348,516},{517,735},{740,966},{1296,1457},{1457,1625}};
    for(int k=0;k<5;k++){
      const int order=k>=3?k-3:k;
      const double opacity=smoothstep((p-.13*order)/.51);
      if(opacity<=0)continue;
      const double dy=44*(1-opacity);
      const double dx=k>=3?slide:0;
      const double mid=(bounds[k][0]+bounds[k][1])*.5;
      const double x=(mid+dx-1920)*w/3840,y=(1130+dy-1080)*h/2160;
      Layer part(9,x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),
                 (bounds[k][1]-bounds[k][0])*w/3840,260*h/2160,angle,opacity);
      part.map(1/w,0,0,1/h,mid/3840,1130./2160);
      s.push_back(part);
    }
 }
 // The header is always above both the studio and the white panel.
 if(show>0){
    const double yy=-h*.5+h*96./2160;
    Layer header(11,-yy*sin(angle),yy*cos(angle),w,h*192./2160,angle,show);
    if(split>0)header.whiteEdge=split;
    s.push_back(header);
 }
 return s;
}
alignas(64) U matte[W*3];
U buf[H][W*3];
void render(double sec,int n){
 Scene states[9];
 for(int i=0;i<n;i++)states[i]=build(fmod(sec+duration+.40*((i+.5)/n-.5)/60.,duration));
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
 tex[3][0].read(1288,1170,2520);
 tex[4][0].read(-2,1560,3360);
 tex[5][0].read(1305,1170,2520);
 tex[9][0].read(11292,3840,2160);
 for(int i : {3,4,5,9})tex[i][1].half(tex[i][0]);
 for(int i=10;i<14;i++){
   int ids2[]={-1,-3,-4,-5};
   tex[i][0].read(ids2[i-10],i==12?1560:3840,i==10?2160:i==12?3360:192);
   if(i==10)Airon::Profile(6).frame(tex[i][0].data.data(),3840,2160);
   tex[i][1].half(tex[i][0]);
 }
 for(int k=0;k<(argc>1?argc-1:N);k++){
  int idx=argc>1?atoi(argv[k+1]):k;
  double sec=idx/60.;
  const double t=phase(sec);
  const bool rolling=abs(t-rollCenter)<=rollDuration*.5;
  int n=argc>1||t<.32||t>4.75?1:rolling?9:t<1.52?4:t<3.08?3:2;
  render(sec,n);
  FILE *out=stdout;
  if(argc>1){char path[64];snprintf(path,sizeof(path),"shot-%d.rgb",idx);out=fopen(path,"wb");}
  size_t len=H*W*3;
  if(fwrite(buf,1,len,out)!=len)return 4;
  if(argc>1)fclose(out);
 }
}
