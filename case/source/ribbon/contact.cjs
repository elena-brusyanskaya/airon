const sharp=require('sharp'), fs=require('fs')
const ease=t=>(t=Math.max(0,Math.min(1,t)),t*t*t*(10+t*(-15+t*6)))
const out=t=>1-Math.pow(1-Math.max(0,Math.min(1,t)),3)
;(async()=>{
 const w=500,h=1080
 const raw={width:w,height:h,channels:3}
 const bg=await sharp('row.png').extract({left:2084,top:0,width:250,height:540}).resize(w,h).removeAlpha().raw().toBuffer()
 const fg=await sharp('form.png').removeAlpha().raw().toBuffer()
 const fd=fs.openSync('contact-temp.bin','w')
 for(let k=0;k<=112;k++){
  const buf=Buffer.alloc(w*h*3)
  const dim=1-.405*ease(k/45), stretch=ease(k/33), rise=ease((k-17)/55)
  const l=332+(15.2-332)*stretch, r=480+4.8*stretch
  const top=1025.5-24*stretch-522.5*rise, bottom=1029+35.7*stretch
  const rad=4*stretch, close=out((k-60)/23)
  for(let y=0;y<h;y++){
   const dy=Math.max(0,top+rad-y-.5,y+.5-bottom+rad)
   for(let x=0;x<w;x++){
    let i=3*(y*w+x)
    const dx=Math.max(0,l+rad-x-.5,x+.5-r+rad)
    const alpha=Math.max(0,Math.min(1,rad+.5-Math.sqrt(dx*dx+dy*dy)))
    const cross=x>=382&&x<489&&y>=438&&y<465 ? Math.max(0,Math.min(1,(fg[i+1]-120)/135))*close : 0
    for(let c=0;c<3;c++){
     let v=bg[i+c]*dim
     v+=(255-v)*cross
     buf[i+c]=Math.round(v+(255-v)*alpha)
    }
   }
  }
  // Reveal the original contact artwork by row, with an independent baseline mask.
  for(let [a,b,start,dist] of [[496,565,54,18],[582,668,61,23],[680,770,66,23],[779,872,71,23],[899,953,75,18],[980,1065,78,0]]){
   const t=out((k-start)/32),d=(1-t)*dist+(a===496?top-479:0), m=Math.floor(d), u=d-m
   if(!t)continue
   for(let y=a+m;y<(a===496?b+m:b)&&y>=top;y++)for(let x=15;x<485;x++){
    const i=3*(y*w+x), j=i-m*w*3
    for(let c=0;c<3;c++){
     let val=fg[j+c]*(1-u)+fg[j-w*3+c]*u
     if(a===980&&(x<21||x>478||y>1058))val=fg[3*(1000*w+45)+c]
     buf[i+c]=Math.round(buf[i+c]*(1-t)+Math.min(buf[i+c],val)*t)
    }
   }
  }
  const frame=await sharp(buf,{raw}).resize(250,540).raw().toBuffer()
  fs.writeSync(fd,frame)
 }
 fs.closeSync(fd); fs.renameSync("contact-temp.bin","contacts.bin")
})()
