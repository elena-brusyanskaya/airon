const canvas=document.querySelector("canvas"), ctx=canvas.getContext('2d',{alpha:false})
const w=1920,h=1189,T=10.5, url=new URL(location.href)
const cap=x=>Math.max(0,Math.min(1,x)), ease=x=>{x=cap(x);return x*x*x*(10+x*(6*x-15))}, mix=(a,b,x)=>a+(b-a)*x
const inks=['#101318','#313944','#94A0B1','#E8EDF3','#F4F7FA','#FFFFFF']
const labels=['#101318','#313944','#9599A1','#E8EDF3','#F4F7FA','#FFFFFF']
const pos=[0,85,170,260,373,547], offset=[23,25,16,16,16,16]
const weights=[[500,'Medium'],[300,'Light'],[400,'Regular'],[700,'Bold'],[500,'Medium']]
const changes=[[.72,2.05],[2.33,3.47],[3.63,4.99],[6.10,8.81]]
function lines(t){
 let lines=[]
 for(let i=1;i<=5;i++){
  // The farther bands lead. A shallow, asymmetric crest crosses the page.
  let down=(t-(.68+(5-i)*.427))/2.54, up=(t-(5.91+(i-1)*.405))/2.51
  let edge=new Path2D(), ys=[]
  edge.moveTo(0,-1)
  for(let j=0;j<=120;j++){
   let u=j/120
   let lag=.135*u+.043*Math.sin(Math.PI*u)
   let frac=ease(down-lag)*(1-ease(up-lag))
   let y=mix(pos[i],h+2,frac)
   edge.lineTo(u*w,y)
   ys.push(y)
  }
  edge.lineTo(w,-1);edge.closePath()
  lines.push({edge,y:ys[117]})
 }
 return lines
}
function txt(str,size,wt,spacing,x,y,align,ink,alpha=1){
 ctx.font=wt.toFixed(2)+' '+size+'px Airon'
 ctx.letterSpacing=spacing*size+'px'
 ctx.textAlign=align;ctx.textBaseline='alphabetic'
 ctx.fillStyle=ink
 ctx.globalAlpha=cap(alpha)
 ctx.fillText(str,x,y)
 ctx.globalAlpha=1
}
function draw(t){
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
 ctx.fillStyle=inks[5];ctx.fillRect(0,0,w,h)
 const bands=lines(t)
 for(let i=4;i>=0;i--){ctx.fillStyle=inks[i];ctx.fill(bands[i].edge)}
 for(let i=0;i<6;i++){
  const y=i?bands[i-1].y:0
  let fade=1-ease((y-563)/116)
  if(fade>0)txt(labels[i],24,500,-.02,1895,y+offset[i]+26,'right',i<3?'#FFF':inks[1],fade)
 }
 let idx=0;while(idx<4&&t>=changes[idx][1])idx++
 let f=idx===4?0:ease((t-changes[idx][0])/(changes[idx][1]-changes[idx][0]))
 let wt=mix(weights[idx][0],weights[Math.min(idx+1,4)][0],f)
 function type(ink){
  txt('Aa',438,wt,-.09,1881,1116,'right',ink)
  txt('Manrope',114.989,500,-.04,32,1091,'left',ink)
  const k=ease((f-.15)/.70)
  ctx.save();ctx.beginPath();ctx.rect(320,978,190,36);ctx.clip()
  txt(weights[idx][1],25,500,-.04,480,1008-33*k,'right',ink,1-k)
  if(k>0)txt(weights[idx+1][1],25,500,-.04,480,1041-33*k,'right',ink,k)
  ctx.restore()
 }
 type(inks[1])
 ctx.save();ctx.clip(bands[1].edge);type('#FFFFFF');ctx.restore()
}
let t=0,start=0,playing=false,id=0
function movie(now){
 if(!playing)return
 t=((now-start)/1000+T)%T
 draw(t)
 id=requestAnimationFrame(movie)
}
function toggle(){
 if(playing){playing=false;cancelAnimationFrame(id)}
 else{playing=true;start=performance.now()-1000*t;id=requestAnimationFrame(movie)}
}
function fit(){
 let s=url.searchParams.has('render')?2:Math.min(2,window.devicePixelRatio*Math.min(innerWidth/w,innerHeight/h))
 canvas.width=Math.round(w*s);canvas.height=Math.round(h*s)
 draw(t)
}
document.fonts.load('500 438px Airon','Manrope Aa').then(()=>{
 fit();window.draw=draw;window.ready=true
 if(!url.searchParams.has('render')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle()
})
window.addEventListener('resize',fit)
canvas.addEventListener('click',toggle)
window.onkeydown=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();toggle()}}
