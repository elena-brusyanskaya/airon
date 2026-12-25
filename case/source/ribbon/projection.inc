// Intersect orthographic screen rays with the front of a cylindrical track.
// Barrel falloff measured separately at 1/2, 3/4 and full half-width.
struct Panel{ int x,w,height; };
constexpr Panel cards[]={{0,560,637},{608,250,540},{906,1131,636},{2084,250,540},{2382,818,460},{3247,410,460},{3705,961,540},{4713,249,540},{5009,818,460}};
struct Column{int ix,weights[6],height;float inv,coverage;};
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
  Column& c=col[x];c.height=0;
  const double v=(x+.5-W*.5)/2560, cs=sqrt(1-v*v),half=.5/cs;
  double u=(night?arc[x]/magnify+1620:arc[x]+W*.5-48)+dx+L;
  u-=floor(u/L)*L;
  double slot=0;
  for(auto p:cards){
    const double local=night?(u-slot)*p.height/heightUnit:u-p.x;
    slot+=heightUnit*(double(p.w)/p.height+.08);
    double factor=night?684./p.height:1;
    double edge=min(local,p.w-local);
    if(edge<=-half/factor)continue;
    c.height=p.height;
    c.coverage=sat(.5+edge*cs*factor);
    c.inv=1/(scaleY[x]*factor);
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
 dispatch_apply(night?732:640,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t y){
  const float py=float(y)+.5f-(night?366:320);
  B* line=base[(night?0:46)+y];
  for(int x=0;x<W;x++){
    B* dest=line+3*x;
    const Column& c=col[x];
    float row=py*c.inv,dy=.5f*c.height-abs(row);
    int A=0;
    if(c.height&&dy>-.7f){
      float a=min(c.coverage,sat(.5f+dy/c.inv));

      A=int(a*256+.5f);
    }
    if(!A){dest[0]=dest[1]=night?15:255;dest[2]=night?17:255;continue;}
    float ry=clamp(row+.5f*(c.height-1),0.f,float(c.height-1));
    int top=int(ry),m=int((ry-top)*256+.5f);
    const B *hi=track[top]+c.ix,*lo=track[min(top+1,c.height-1)]+c.ix;
    for(int j=0;j<3;j++){
      int val=0;
      for(int n=0;n<6;n++)val+=(hi[3*n+j]*(256-m)+lo[3*n+j]*m)*c.weights[n];
      val=clamp((val+131072)>>18,0,255);
      int bg=night?(j==2?17:15):255;
      dest[j]=(val*A+(256-A)*bg+128)>>8;
    }
  }
 });
}
