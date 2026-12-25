#include <cstdio>
#include <cmath>
#include <algorithm>
#include <cstring>
#include <cstdlib>
using namespace std;
using B=unsigned char;
static const int W=961,H=540, Tile=8, TX=(W+7)/8,TY=(H+7)/8;
static B p[H][W][3], jet[636][1131][3];
int countTile[TY][TX];
float weight[TY+2][TX+2];
void comfort(int n){
 if(n<163 || n>330)return;
 int hist[256]={};
 for(auto& row:p)for(auto& a: row)if(a[0]>=241&&a[0]==a[1]&&a[0]==a[2])hist[a[0]]++;
 int bg=max_element(hist+241,hist+256)-hist;
 if(hist[bg]<2600)return;
 memset(countTile,0,sizeof(countTile));
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  auto a=p[y][x];
  if(abs(bg-a[0])<=2&&abs(bg-a[1])<=2&&abs(bg-a[2])<=2)countTile[y/8][x/8]++;
 }
 // The original backdrop brightens between cards. Identify contiguous matte tiles
 // in each frame instead of applying a global blue cast to both photos.
 for(int y=0;y<TY;y++)for(int x=0;x<TX;x++){
  int strong=0;
  for(int j=max(0,y-1);j<=min(TY-1,y+1);j++)for(int i=max(0,x-1);i<=min(TX-1,x+1);i++)
  strong+=countTile[j][i]>=.65*min(8,H-j*8)*min(8,W-i*8);
  weight[y][x]=min(1.f,strong*.6f);
 }
 int rgb[3]={244,247,250};
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float a=weight[y/8][x/8];if(a<=0)continue;
  auto pix=p[y][x];
  int d=max({abs(bg-pix[0]),abs(bg-pix[1]),abs(bg-pix[2])});
  if(d>=18)continue;
  a*=min(1.f,(18-d)/14.f);
  for(int c=0;c<3;c++)pix[c]=clamp(int(round(pix[c]+a*(rgb[c]-bg))),0,255);
 }
}
int main(){
 FILE *src=fopen("comfort.bin","rb"),*out=fopen("services.rgb","wb");
 for(int i=0;i<360;i++){
  if(fread(p,1,sizeof p,src)!=sizeof p)return 2;
  comfort(i);
  if(fwrite(p,1,sizeof p,out)!=sizeof p)return 3;
 }
 fclose(src);fclose(out);
 src=fopen("hero.bin","rb");out=fopen("plane.rgb","wb");
 const int ctrl[][4]={{0,0,0,0},{32,-5,-3,0},{88,-5,-3,1},{120,-5,-3,3},{148,-5,-2,5},{177,-7,-2,5},{211,-6,-2,4},{235,-6,-2,5},{250,-5,-2,5},{255,-2,0,0}};
 int lut[256][3];
 for(int v=0,k=1;v<=255;v++){
   while(v>ctrl[k][0])k++;
   float u=float(v-ctrl[k-1][0])/(ctrl[k][0]-ctrl[k-1][0]);
   for(int c=0;c<3;c++)lut[v][c]=round((1-u)*ctrl[k-1][c+1]+u*ctrl[k][c+1]);
 }
 for(int i=0;i<390;i++){
  if(fread(jet,1,sizeof jet,src)!=sizeof jet)return 4;
  for(auto& row:jet)for(auto& a: row){
   auto delta=lut[(a[0]+2*a[1]+a[2]+2)/4];
   for(int c=0;c<3;c++)a[c]=clamp(a[c]+delta[c],0,255);
  }
  if(fwrite(jet,1,sizeof jet,out)!=sizeof jet)return 5;
 }
 fclose(src);fclose(out);
}
