const sharp=require('sharp'),fs=require('fs')
const file='../assets/53db7c9bb3b59bb6.png'
;(async()=>{
 const width=3840,height=2160
 const scene=await sharp(file).removeAlpha().raw().toBuffer()
 if(scene.length!==width*height*3)throw Error('Unexpected texture')
 // Eliminate the vertical joint from the wall lighting pass in source space,
 // before creating mipmaps. Keep the wall corner, floor break and nose intact.
 for(let y=295;y<2070;y++){
   const r=y*width*3, mix=Math.min(1,(y-295)/52,(2070-y)/120)
   const radius=y<1170?9:19
   for(let x=570-radius+1;x<570+radius;x++){
     const f=(x-570+radius)/(2*radius)
     for(let c=0;c<3;c++){
       const a=scene[r+(570-radius)*3+c],b=scene[r+(570+radius)*3+c]
       const j=r+x*3+c
       scene[j]=Math.round(scene[j]*(1-mix)+mix*(a+(b-a)*f))
     }
   }
 }
 fs.writeFileSync('/private/tmp/airon-light.rgb',scene)
 await sharp(scene,{raw:{width,height,channels:3}}).png().toFile("AIRON-PC24-Light-4K.png")
 await sharp(scene,{raw:{width,height,channels:3}}).extract({left:490,top:0,width:210,height:1770}).resize({height:850}).png().toFile('/private/tmp/airon-clean.png')
})()
;(async()=>{
 for(const [name,file] of [['mobile','mobile-ui.png'],['wide','../../../../../AIRON Hero Neutral/work/ui.png']]){
   const img=sharp(file)
   let raw
   if(name==='wide'){
     // One landscape header shared by both states (20 px inset at 1920).
     const logo=await img.clone().extract({left:48,top:48,width:288,height:98}).resize(178,60,{fit:'fill'}).png().toBuffer()
     const menu=await img.clone().extract({left:3465,top:48,width:327,height:106}).resize(272,88,{fit:'fill'}).png().toBuffer()
     raw=await sharp({create:{width:3840,height:192,channels:4,background:'#0000'}})
       .composite([{input:logo,left:40,top:54},{input:menu,left:3528,top:40}]).raw().toBuffer()
   }else raw=await img.ensureAlpha().raw().toBuffer()
   const p=Buffer.alloc(raw.length*3/4),a=Buffer.alloc(p.length)
   for(let i=0,j=0;i<raw.length;i+=4,j+=3)for(let c=0;c<3;c++){a[j+c]=raw[i+3];p[j+c]=Math.round(raw[i+c]*a[j+c]/255)}
   for(const [kind,buf] of [['ui',p],['alpha',a]])fs.writeFileSync('/private/tmp/airon-'+name+'-'+kind+'.rgb',buf)
 }
})()
