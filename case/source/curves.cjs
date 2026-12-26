const fs=require('fs'),{createCanvas,Path2D}=require('@napi-rs/canvas')
const svg=fs.readFileSync('source/AIRON-Curves.svg','utf8')
const study=process.argv.includes('study'), W=study?378:1920, FPS=60, dur=9.05, r=W/1000
const canvas=createCanvas(W,2160), g=canvas.getContext('2d')
const pi=Math.PI,cl=x=>Math.min(1,Math.max(0,x)),mix=(x,y,t)=>x+(y-x)*t
function ease(a,b,t){let u=cl((t-a)/(b-a));return u*u*u*(10+u*(-15+6*u))}
const smooth=u=>cl(u)**2*(3-2*cl(u))
const x=a=>(a-460)/110,y=a=>(a-1200)/110
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
function split(p,t){
 let left=[],right=[]
 while(p.length){left.push(p[0]);right.unshift(p.at(-1));p=p.slice(1).map((v,i)=>lerp(p[i],v,t))}
 return [left,right]
}
function segment(p){
 let len=0,prev=p[0]
 for(let k=1;k<=32;k++){let v=split(p,k/32)[0].at(-1);len+=dist(prev,v);prev=v}
 return {p,len}
}
function curve(path,p){
 const vals=p.slice(1).flat()
 if(p.length===2)path.lineTo(...vals)
 if(p.length===3)path.quadraticCurveTo(...vals)
 if(p.length===4)path.bezierCurveTo(...vals)
}
const parts=[]
for(const [,id,d] of svg.matchAll(/<path id="(Wings|A|I|R|O|N)" d="([^"]+)"/g)){
 let shape=new Path2D(),sub=[]
 for(const s of d.trim().split(/(?=M)/)){
   let edges=[],first,last
   for(const [,cmd,str] of s.matchAll(/([MLQCZ])([\d. -]*)/g)){
     let points=[...str.matchAll(/([\d.]+) ([\d.]+)/g)].map(([,u,v])=>[x(u),y(v)])
     if(cmd==='M'){first=last=points[0];continue}
     if(cmd==='Z')points=[first]
     if(dist(last,points.at(-1))>1e-6)edges.push(segment([last,...points]))
     last=points.at(-1)
   }
   if(id==='Wings')edges.push(...edges.splice(0,4))
   shape.moveTo(...edges[0].p[0]);for(let e of edges)curve(shape,e.p);shape.closePath()
   sub.push({edges,len:edges.reduce((s,e)=>s+e.len,0)})
 }
 parts.push({id,shape,sub})
}
const wings=parts[0].sub, mid=4.4476, end=x(3508.318), start=x(1651.7287)
const labels={}
for(const [,key,b] of svg.matchAll(/<g aria-label="([^"]+)">([\s\S]*?)<\/g>/g)){
 let letters=[...b.matchAll(/<path transform="translate\(([^ ]+) ([^)]+)\)" d="([^"]+)"/g)].map(([,a,c,d])=>({a:+a,c:+c,path:new Path2D(d)}))
 labels[key]=letters
}
let fg,u,px
function cam(dark,span,cx,cy=0){
 fg=dark?'#E8EDF3':'#101318'
 g.resetTransform();g.globalAlpha=1;g.fillStyle=dark?'#101318':'#F4F7FA';g.fillRect(0,0,W,2160)
 u=W/span;px=r/u
 g.translate(W/2,H2);g.scale(u,u);g.translate(-cx,-cy)
 g.fillStyle=g.strokeStyle=fg;g.lineJoin='round';g.lineCap='round'
}
const H2=1080
function line(a,b,op=1,w=1.2,dash=0,offset=0){
 if(op<=0||dist(a,b)<.0001)return
 g.globalAlpha=cl(op);g.lineWidth=w*px
 if(dash){g.setLineDash([dash*px,.71*dash*px]);g.lineDashOffset=offset*px}
 g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()
 if(dash){g.setLineDash([]);g.lineDashOffset=0}
}
function dot(a,rad=4,op=1){
 if(rad<.02||op<=0)return
 g.globalAlpha=cl(op);g.beginPath();g.arc(...a,rad*px,0,2*pi);g.fill()
}
function caption(key,a,size,alpha,align=false){
 if(alpha<=0)return
 const chars=labels[key]
 const s=size*px/22
 g.save();g.globalAlpha=cl(alpha)
 g.translate(a[0]-(align?0:key.length*size*px*.301),a[1]+size*px*.36);g.scale(s,s)
 g.lineWidth=.44
 for(let {path,a,c} of chars){g.save();g.translate(a-chars[0].a,c-chars[0].c);g.fill(path);g.stroke(path);g.restore()}
 g.restore()
}
function trace(sub,prog,weight,rad,opacity=1,nodes=1){
 if(prog<=0||opacity<=0)return
 const {edges,len}=sub;let left=len*prog,head=edges[0].p[0],points=[]
 g.beginPath();g.moveTo(...head)
 for(let e of edges){
   if(left<=0)break
   points.push([head,cl(left/Math.min(e.len,.042*len))])
   let p=left>=e.len?e.p:split(e.p,left/e.len)[0]
   curve(g,p);head=p.at(-1);left-=e.len
 }
 if(prog>=1)g.closePath()
 if(sub===wings[0]||sub===wings[1])points[0][0]=lerp(points[0][0],[4.44754,y(1185.9035)],1-ease(125,220,u/r))
 if(sub===wings[2]||sub===wings[3])points[0][0]=lerp(points[0][0],[4.45458,y(1213.5278)],1-ease(125,220,u/r))
 g.lineWidth=weight*px;g.globalAlpha=cl(opacity);g.stroke()
 for(const [q,t] of points)dot(q,rad*smooth(t)*nodes,opacity)
 if(prog<1)dot(head,rad*1.09*nodes*ease(0,.035,prog),opacity)
}
function opening(t){
 const k=ease(-.22,1.65,t)
 cam(false,mix(4.08,2.96,k),mix(2.32,2.03,k))
 for(let i of [0,2]){
   const sign=i===0?1:-1, e=wings[i].edges[1].p
   const [a,h,j,b]=e, c=[a[0],a[1]-sign*1.018]
   const f=ease(-.58+i*.055,1.19+i*.055,t)
   line([c[0],-4],[c[0],4],.48,1.05)
   line([-4,c[1]],[8,c[1]],.38,1)
   line([-4,a[1]],[8,a[1]],.53,1.1)
   const tangent=wings[i].edges[2].p[1]
   line(tangent,lerp(tangent,b,4),.51,1.1)
   const angle=sign*(pi/2+2*pi*f)
   g.beginPath();g.arc(...c,1.018,sign*pi/2,angle,sign<0);g.globalAlpha=.8;g.lineWidth=1.53*px;g.stroke()
   const q=[c[0]+1.018*Math.cos(angle),c[1]+1.018*Math.sin(angle)]
   line(c,q,.52,1.1,8,t*34);dot(q,3.4*(1-ease(.85,1.26,t)));dot(c,3.5)
   g.beginPath();g.arc(...c,.078,0,2*pi*ease(-.14,.62,t));g.globalAlpha=.9;g.lineWidth=1.15*px;g.stroke()
   let phase=ease(-.23,.81,t)
   for(const [v,z] of [[a,h],[b,j]]){
     const handle=lerp(v,z,phase)
     line(v,handle,.8,1.35);dot(handle,3*phase)
   }
   trace(wings[i],1,2.06,5.8)
 }
}
function detail(t){
 const k=ease(-.25,1.79,t)
 cam(true,mix(2.71,1.69,k),mix(6.49,6.98,k),mix(.06,-.01,k))
 for(const i of [1,3]){
   const [a,b,c,d]=wings[i].edges[1].p
   const center=[a[0],a[1]+(i===1?-1:1)*1.018]
   let f=1-ease(.65,1.54,t)
   line([a[0],-3],[a[0],3],.46*f,1.1,10,t*49)
   line([4,a[1]],[9,a[1]],.67*f,1.23,11,-t*49)
   line(lerp(center,d,-1),lerp(center,d,2.5),.58*f,1.24,10,t*49)
   line(lerp(d,c,-8),lerp(d,c,8),.48*f,1.1)
   let p=ease(-.24,1.47,t-.055*(i-1))
   let [[v,h,j,q],[,l,m,n]]=split([a,b,c,d],p)
   for(let [aa,bb] of [[v,h],[h,j],[j,q],[q,l],[l,m],[m,n]]){
      line(aa,bb,.8*f,1.38);dot(bb,3.55*f)
   }
   trace(wings[i],1,2.2,6)
   dot(q,6.3*f)
 }
}
function measure(a,b,key,pos,p,sz,alpha){
 if(p<=0||alpha<=0)return
 const tip=lerp(a,b,p)
 line(a,tip,alpha,1.22);dot(a,3.25*smooth(p*9),alpha);dot(tip,3.25*smooth(p*9),alpha)
 caption(key,pos,sz,alpha*ease(.45,.97,p))
}
function plan(t){
 const wide=ease(4.58,6.36,t),pull=ease(2.89,4.39,t), settle=ease(7.88,9.03,t)
 let size=mix(2.55,13.35,pull)+23.1*wide+4.6*settle
 let center=mix(4.46,14.25,wide)-.16*settle
 cam(false,size,center)
 const fade=1-ease(7.84,8.69,t),hh=2.5+2*wide
 const wt=mix(1.63,1.12,wide),rad=mix(4.35,2.7,wide)
 if(fade>0){
   let reach=10+19*ease(4.79,6.33,t)
   for(let i=-1;i<=29;i++){
     let f=ease(2.94+.044*Math.abs(i-4.5),3.89+.044*Math.abs(i-4.5),t)
     if(i>10)f=ease(4.84+(i-10)*.059,5.52+(i-10)*.059,t)
     line([i,-hh*f],[i,hh*f],.245*fade,.96)
   }
   for(let j=0;j<=4;j++)for(let dir of [-1,1]){
     let h=dir*(.5+j),f=ease(2.95+.10*j,3.96+.1*j,t)
     let a=j<=2?1:ease(j+.15,j+.5,hh)
     line([mix(mid,-1,f),h],[mix(mid,reach,f),h],.215*fade*a,.87)
   }
   // The outer rules keep the dimension lines on the moving grid.
   if(hh>2.5&&hh<4.5)for(let dir of [-1,1])line([-1,hh*dir],[reach,hh*dir],.18*fade*Math.abs(Math.cos(pi*hh)),.9)
   const rays=1-ease(3.24,4.06,t)
   for(let wing of wings){
     const a=wing.edges[0].p[0],b=wing.edges.at(-1).p[0]
     line(lerp(a,b,-1.4),lerp(a,b,2.1),.65*rays,1.23,12,t*55)
   }
   line([mid,-4],[mid,4],.48*rays,1.04)
   const sz=mix(11.2,8.9,wide)
   measure([-1,-1.5],[-1,1.5],'3X',[-.5,0],ease(3.74,4.31,t),sz,fade)
   measure([3,-hh],[4,-hh],'1X',[3.5,.5-hh],ease(3.51,4.08,t),sz,fade)
   measure([0,hh],[8.8952,hh],'8.90X',[mid,hh-.5],ease(3.73,4.61,t),sz,fade)
   measure([start,hh],[end,hh],'16.88X',[(start+end)/2,hh-.5],ease(5.21,6.78,t),sz,fade)
 }
 for(let i=0;i<6;i++){
   let part=parts[i],fill=ease(7.78+i*.086,8.61+i*.086,t)
   if(fill>0){
     g.globalAlpha=fill
     g.fill(part.shape,'evenodd')
   }
   for(let [j,sub] of part.sub.entries()){
     let p=i?ease(5.02+(i-1)*.232+j*.19,6.05+(i-1)*.232+j*.09,t):ease(2.78+j*.042,4.03+j*.042,t)
     let nodes=1-ease(7.69+.084*i,8.39+.084*i,t)
     trace(sub,p,wt,rad,1-fill,nodes)
   }
 }
}
function frame(k){
 let t=k/60
 if(t<1.3)opening(t)
 else if(t<3)detail(t-1.3)
 else plan(t)
}
if(study){
 let times=[0,.65,1.27,1.34,1.87,2.85,3.01,3.32,3.68,4.12,4.6,5.18,5.5,5.77,6,6.28,6.58,7.4,7.92,8.22,8.32,8.39,8.47,8.54,8.67,8.81,8.95,9.033]
 const c=createCanvas(4*(W+2),7*(W+2)),ctx=c.getContext('2d')
 for(const [idx,t] of times.entries()){frame(t*60);ctx.drawImage(canvas,idx%4*(W+2),Math.floor(idx/4)*(W+2))}
 fs.writeFileSync('study.png',c.toBuffer('image/png'))
}else{
 process.stdout._handle?.setBlocking(true)
 for(let k=0;k<dur*FPS;k++){
  frame(k)
  const buf=canvas.data()
  for(let i=0;i<buf.length;)i+=fs.writeSync(1,buf,i,buf.length-i)
 }
}
