#include "grade.h"
#include <vector>
#include <cstdio>
#include <cstdlib>
int main(int argc,char**argv){
 if(argc!=4)return 1;
 int id=atoi(argv[1]),w=atoi(argv[2]),h=atoi(argv[3]);
 std::vector<unsigned char> frame(w*h*3);
 Airon::Profile grade(id);
 auto p=frame.data();
 while(size_t n=fread(p,1,frame.size(),stdin)){
  if(n!=frame.size())return 2;
  if(id==16) {
   for(int i=0;i<h;i++)for(int j=w/2;j<w;j++)grade.pixel(p+3*(w*i+j),w*i+j);
  }else if(id==15){
   // Recover detail and brightness of the painted surface separately from the wall.
   for(int j=0;j<w*h;j++){
    auto q=p+3*j;
    float y=.2126f*q[0]+.7152f*q[1]+.0722f*q[2];
    float gain=12.f*Airon::smooth(160,213,y)*(1-Airon::smooth(220,250,y))*(1-Airon::smooth(5,16,std::abs(q[2]-q[0])));
    for(int k=0;k<3;k++)q[k]=std::min(255,int(q[k]+gain+.5f));
    grade.pixel(q,j);
   }
  }else if(id==41){
   // Only the tilted display resting on the suitcase.
   for(int j=0;j<h;j++)for(int i=0;i<w/2;i++){
    float x=i*.25f,y=j*.25f;
    if(y>206+(x-211)*.275f&&y<409+(x-108)*.27f&&x>101+(401-y)*.52f&&x<327+(247-y)*.535f)
      grade.pixel(p+3*(j*w+i),j*w+i);
   }
  }else grade.frame(p,w,h);
  if(fwrite(p,1,n,stdout)!=n)return 3;
 }
 return 0;
}
