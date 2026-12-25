const {launch,fs,sharp}=require('../../../../4K/work/common.cjs')
const dir='/private/tmp/airon-open/'
fs.mkdirSync(dir,{recursive:true})
const data=(path,type)=>'data:'+type+';base64,'+fs.readFileSync(path).toString('base64')
;(async()=>{
 const b=await launch()
 try{
 const p=await b.newPage()
 await p.setContent('<style>@font-face{font-family:Manrope;font-weight:200 800;src:url('+data('source/Manrope.ttf','font/ttf')+')}</style><canvas width="3840" height="2160"></canvas>')
 await p.evaluate(async ([ui,logo])=>{
 const a=document.querySelector('canvas'),c=a.getContext('2d')
 const img=new Image(),mark=new Image();img.src=ui;mark.src=logo
 await Promise.all([img.decode(),mark.decode(),document.fonts.load('500 68px Manrope'),document.fonts.load('600 13px Manrope')])
 const pct=(t,d,l)=>Math.max(0,Math.min(1,(t-d)/l))
 const smooth=(t,d,l)=>{const x=pct(t,d,l);return x*x*x*(10+x*(-15+6*x))}
 const reveal=(t,d,l)=>1-Math.pow(1-pct(t,d,l),4)
 const crop=(x,y,w,h,offset=0,alpha=1)=>{
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.globalAlpha=alpha
 c.drawImage(img,x,y,w,h,x,y+offset,w,h);c.restore()}
 // Figma 1053:6352. Keep the counter and the rule above the background fade.
 const loading=c.createLinearGradient(0,0,0,a.height)
 loading.addColorStop(0,'#ADB6C2')
 loading.addColorStop(1,'#8D97A6')
 window.frame=k=>{
 const t=k/30,s=t-1.4
 c.clearRect(0,0,3840,2160)
 if(k<60){
   c.save()
   c.fillStyle=loading
   c.globalAlpha=1-pct(k,42,18)
   c.fillRect(0,0,a.width,a.height)
   c.restore()
 }
 const header=reveal(t,.64,.78)
 crop(0,0,3840,180,-44*(1-header),smooth(t,.64,.55))
 c.fillStyle='white'
 if(s<.18){c.globalAlpha=1-smooth(s,0,.18);c.font='500 68px Manrope'
 c.fillText(Math.floor(100*Math.min(1,t/1.35))+'%',48,1494);c.globalAlpha=1}
 const q=smooth(s,0,.85)
 if(q<1){
   c.fillStyle='#ffffff54';c.fillRect(48,1539,3744,2)
   c.fillStyle='white';c.fillRect(48+3452*q,1537-2*q,3744*Math.min(1,t/1.35)-3452*q,4+2*q)
 }else crop(0,1530,3840,15)
 crop(0,1420,800,90,52*(1-reveal(s,.17,.64)),smooth(s,.15,.43))
 crop(3200,1430,640,80,-62*(1-reveal(s,.42,.8)),smooth(s,.42,.4))
 for(let j=0;j<2;j++){
  const d=.29+.11*j
  crop(j?2700:1100,1570,j?1140:1600,170,175*(1-reveal(s,d,.92)),smooth(s,d,.42))
 }
 return a.toDataURL().split(',')[1]
 }
 window.phone=()=>{
 a.width=1560;a.height=3360;c.scale(4,4)
 c.drawImage(mark,16,22.7,55,18.55)
 c.fillStyle='white';c.beginPath();c.roundRect(284,16,90,32,5);c.fill()
 c.fillStyle='#313944';c.font='600 12px Manrope';c.fillText('MENU',296,36.5)
 c.fillRect(351,31,10,2);c.fillRect(355,27,2,10)
 c.fillStyle='white';c.font='500 76px Manrope';c.letterSpacing='-3.04px'
 c.fillText('PC',16,818);c.textAlign='right';c.fillText('24',373,818)
 c.font='600 13px Manrope';c.letterSpacing='0px';c.textAlign='left'
 ;['THE SUPER','VERSATILE','JET'].forEach((s,j)=>c.fillText(s,133,778+j*15.6))
 return a.toDataURL().split(',')[1]
 }
 },[data('../../../AIRON Hero Neutral/work/ui.png','image/png'),data('source/assets/0b121aedf420504b.svg','image/svg+xml')])
 for(let k=0;k<=85;k++)fs.writeFileSync(dir+k+'.png',Buffer.from(await p.evaluate(k=>frame(k),k),'base64'))
 const phone=Buffer.from(await p.evaluate(()=>phone()),'base64')
 fs.writeFileSync('source/turn/mobile-ui.png',phone)
 }finally{await b.close()}
})()
