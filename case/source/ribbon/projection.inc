// Intersect orthographic screen rays with the front of a cylindrical track.
// Barrel falloff measured separately at 1/2, 3/4 and full half-width.
// Atlas pixels stay fixed. Layout dimensions are those of Figma 1621:387 at 1x.
struct Panel{int x,w,height; double widthPx,heightPx;};
constexpr Panel cards[]={
 {0,560,637,243.47826,276.67987},
 {608,250,540,163.47826,276.52173},
 {906,1131,636,491.59430,276.52173},
 {2084,250,540,127.77662,276.52173},
 {2382,818,460,491.72778,276.52173},
 {3247,410,460,245.79709,276.52173},
 {3705,961,540,491.97824,276.52173},
 {4713,249,540,128.51903,279.77603},
 {5009,818,460,497.77780,280}
};
constexpr double gap=24, stripHeight=280;
constexpr double period(){
 double n=0;
 for(auto p:cards)n+=2*(p.widthPx+gap);
 return n;
}
struct Column{
 int ix,weights[6],height;
 float inv,coverage,center,matte,matteHeight,matteCenter;
};
Column col[W];
double arc[W],scaleY[W];int filt[4][1024][6];
bool night;
constexpr double heightUnit=534.483729388026, magnify=684./heightUnit;
void setup(){
 night=getenv("DARK")!=nullptr;
 for(int x=0;x<W;x++){
   const double R=2560, px=x+.5-W*.5, t=px/(W*.5);
   arc[x]=R*asin(px/R);
   scaleY[x]=1-t*t*(.186+.051*t*t);
 }
 // Integrate the aperture along the tangent; sample a wider footprint on the sides.
 for(int tier=0;tier<4;tier++)for(int i=0;i<1024;i++){
   int sum=0;
   for(int n=0;n<6;n++){
     double v=0;
     for(int j=0;j<32;j++)v+=cubic(n-2-i/1024.-((j+.5)/32-.5)*(1.48+.15*tier))/32;
     sum+=(filt[tier][i][n]=round(1024*v));
   }
   filt[tier][i][2]+=1024-sum;
 }
}
inline float sat(float v){return min(1.f,max(0.f,v));}
void scrollstrip(double dx){
 for(int x=0;x<W;x++){
  Column& c=col[x];c={};
  const double v=(x+.5-W*.5)/2560, cs=sqrt(1-v*v),half=.5/cs;
  const double cycle=night?L:period();
  double u=(night?arc[x]/magnify+1620:arc[x]+W*.5-48)+dx+cycle;
  u-=floor(u/cycle)*cycle;
  double slot=0;
  for(auto p:cards){
    double local=u-slot;
    double pw=2*p.widthPx,ph=2*p.heightPx,offset=0;
    slot+=night?heightUnit*(double(p.w)/p.height+.08):pw+2*gap;
    if(night){
      local*=magnify;
      pw=684.*p.w/p.height;
      ph=684;
    }else if(p.x==608){
      // Recess the moving phone into its own #C1CCD7 panel.
      c.matte=sat(.5+min(local,pw-local)*cs);
      c.matteHeight=ph*.5*scaleY[x];
      c.matteCenter=(ph*.5-stripHeight)*scaleY[x];
      local-=2*27.82382;
      offset=2*20.86957;
      pw=2*108.48960;
      ph=2*234.78261;
    }
    double edge=min(local,pw-local);
    if(edge<=-half)continue;
    c.height=p.height;
    c.coverage=sat(.5+edge*cs);
    c.inv=p.height/(scaleY[x]*ph);
    c.center=night?0:(offset+ph*.5-stripHeight)*scaleY[x];
    local*=p.w/pw;
    const double s=clamp(local-.5,0.,double(p.w-1));
    int q=floor(s);
    c.ix=(p.x+4+q-2)*3;
    const int* f=filt[min(3,int((1/cs-1)*7))][int((s-q)*1024)];
    for(int j=0;j<6;j++)c.weights[j]=f[j];
    if(q<2||q+3>=p.w)for(int j=0;j<6;j++){
      const int a=clamp(q-2+j,0,p.w-1)-q+2;
      if(a!=j){c.weights[a]+=c.weights[j];c.weights[j]=0;}
    }
    break;
  }
 }
 dispatch_apply(night?732:564,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t y){
  const float py=float(y)+.5f-(night?366:282);
  B* line=base[(night?0:46)+y];
  for(int x=0;x<W;x++){
    B* dest=line+3*x;
    const Column& c=col[x];
    int background[3]={16,19,24};
    if(c.matte>0){
      float a=min(c.matte,sat(.5f+c.matteHeight-abs(py-c.matteCenter)));
      constexpr int panel[]={193,204,215};
      for(int j=0;j<3;j++)background[j]+=roundf(a*(panel[j]-background[j]));
    }
    float row=(py-c.center)*c.inv,dy=.5f*c.height-abs(row);
    int A=0;
    if(c.height&&dy>-.7f){
      float a=min(c.coverage,sat(.5f+dy/c.inv));

      A=int(a*256+.5f);
    }
    if(!A){for(int j=0;j<3;j++)dest[j]=background[j];continue;}
    float ry=clamp(row+.5f*(c.height-1),0.f,float(c.height-1));
    int top=int(ry),m=int((ry-top)*256+.5f);
    const B *hi=track[top]+c.ix,*lo=track[min(top+1,c.height-1)]+c.ix;
    for(int j=0;j<3;j++){
      int val=0;
      for(int n=0;n<6;n++)val+=(hi[3*n+j]*(256-m)+lo[3*n+j]*m)*c.weights[n];
      val=clamp((val+131072)>>18,0,255);
      int bg=background[j];
      dest[j]=(val*A+(256-A)*bg+128)>>8;
    }
  }
 });
}
