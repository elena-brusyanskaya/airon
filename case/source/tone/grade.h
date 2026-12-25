#pragma once
#include <cmath>
#include <algorithm>
namespace Airon {
// G-R and B-G measured at constant Rec.709 luma across Figma 1638:3297.
// The last two stops roll the blue channel off before the white point.
struct Stop {float y,gr,bg;};
constexpr Stop ramp[]={{0,0,0},{30,2,4},{65,6,9},{105,9,13},{135,10.5,15.2},{160,9.4,14},{180,8.3,11.8},{200,6.9,10.4},{215,5.8,8.9},{230,4.7,7.2},{240,4.1,7.2},{248,3.2,4.7},{255,0,0}};
inline float smooth(float a,float b,float v){float t=std::clamp((v-a)/(b-a),0.f,1.f);return t*t*(3-2*t);}
struct Entry{float y,c[3],alpha;};
class Profile{
 Entry table[1024];
public:
 explicit Profile(int scene){
 for(int i=0;i<1024;i++){
   float l=std::min(i*.25f,255.f),y=l;
   if(scene==15)y+=40*smooth(28,90,l)*(1-smooth(90,222,l))*.89f;
   if(scene==16)y+=5*smooth(85,137,l)*(1-smooth(180,230,l));
   if(scene==4)y-=7*smooth(110,205,l)*(1-smooth(212,244,l));
   if(scene==3)y+=2*smooth(135,200,l)*(1-smooth(215,248,l));
   int k=1;while(y>ramp[k].y)k++;
   auto a=ramp[k-1],b=ramp[k];float t=(y-a.y)/(b.y-a.y);
   float gr=a.gr+(b.gr-a.gr)*t,bg=a.bg+(b.bg-a.bg)*t;
   float g=y+.2126f*gr-.0722f*bg;
   float alpha=(scene==6?.76f:.94f)*smooth(23,103,l)*(1-smooth(246,254,l));
   if(scene==16)alpha*=1-smooth(213,233,l);
   if(scene==4)alpha*=smooth(47,102,l);
   table[i]={l,{g-gr,g,g+bg},alpha};
 }
 }
 inline void pixel(unsigned char*p,unsigned pos,float opacity=1)const{
   float y=.2126f*p[0]+.7152f*p[1]+.0722f*p[2];
   const auto &v=table[int(y*4+.5f)];
   float alpha=opacity*v.alpha;
   if(alpha<=0)return;
   // Spatially stable stochastic rounding, common noise for all channels.
   unsigned u=pos*2654435761u;u=(u^(u>>15))*2246822519u;
   float bias=(u>>16)*(1.f/65536);
   for(int c=0;c<3;c++)p[c]=std::clamp(int(p[c]+alpha*(v.c[c]+(y-v.y)-p[c])+bias),0,255);
 }
 void frame(unsigned char*p,int w,int h)const{for(int j=0;j<w*h;j++)pixel(p+3*j,j);}
};
}
