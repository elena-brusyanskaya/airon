const {fs,sharp,launch,ff}=require('../../../../4K/work/common.cjs')
const {spawn}=require('child_process'),{once}=require('events')
const home='source/cabin/'
const fps=60,frames=456
;(async()=>{
 const b=await launch()
 try {
 const page=await b.newPage()
 const assets=['a11bb5b9a7460aad','2f94a788368b34bc','ee56c708a8c2bbf8','e0931d7a2cd2b717']
 const data=assets.map(n=>'data:image/png;base64,'+fs.readFileSync('source/assets/'+n+'.png').toString('base64'))
 await page.setContent('<style>@font-face{font-family:Manrope;font-weight:200 800;src:url(data:font/ttf;base64,'+fs.readFileSync('source/Manrope.ttf').toString('base64')+')}</style><canvas width="2652" height="1680"></canvas>')
 await page.evaluate(async ({data,frames,fps})=>{
 const photos=await Promise.all(data.map(async src=>{const im=new Image();im.src=src;await im.decode();return im}))
 await Promise.all([document.fonts.load('500 96.667px Manrope'),document.fonts.load('600 12px Manrope')])
 const canvas=document.querySelector('canvas'),c=canvas.getContext('2d',{alpha:false})
 c.scale(2,2);c.imageSmoothingQuality='high'
 const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(10+t*(-15+6*t))}
 const bez=(x,a,b,d,e)=>{if(x<=0||x>=1)return Math.min(1,Math.max(0,x));let lo=0,hi=1;const evalAt=(t,u,v)=>3*t*(1-t)*((1-t)*u+t*v)+t*t*t
 for(let i=0;i<20;i++){let m=(lo+hi)/2;if(evalAt(m,a,d)<x)lo=m;else hi=m}
 return evalAt((lo+hi)/2,b,e)}
 const rows=[['CABIN LENGTH','7.01 M'],['CABIN WIDTH','1.69 M']]
 // Same timing and cubic curves as Specifications/Stagger/sequence.cjs.
 const x=654.31,base=470,size=96.667,unit=size/100
 const captionAt=1.45,arrive=captionAt+.08,depart=arrive-.407
 const metricFont='500 '+size+'px Manrope'
 c.font=metricFont
 // Preserve Manrope's pair kerning and center each complete measurement.
 const glyphs=rows.map(([,value])=>{
   const end=x+c.measureText(value).width/2
   return [...value].map((glyph,i)=>[glyph,end-c.measureText(value.slice(i)).width]).filter(([glyph])=>glyph!==' ')
 })
 function caption(t){
   const dt=t-captionAt
   const p=bez(dt/.85,.215,.61,.355,1),alpha=bez(dt/.48,.25,.1,.25,1)
   c.save();c.beginPath();c.rect(400,365,510,18);c.clip()
   c.font='600 12px Manrope';c.textAlign='center';c.fillStyle='#94a0b1'
   for(let k=0;k<2;k++){c.globalAlpha=k?alpha:1-alpha;c.fillText(rows[(active+k)%2][0],x,379+(k-p)*18)}
   c.restore()
 }
 function metric(t){
   c.save();c.beginPath();c.rect(400,base-76*unit,510,80*unit);c.clip()
   c.font=metricFont;c.textAlign='left';c.fillStyle='#313944'
   for(let k=0;k<2;k++)glyphs[(active+k)%2].forEach(([glyph,left],index)=>{
     const dt=t-index*.057
     const shift=k?1-bez((dt-arrive)/.55,.114,.707,.235,1):-bez((dt-depart)/.393,.746,0,.888,.32)
     if(Math.abs(shift)<1)c.fillText(glyph,left,base+81*unit*shift)
   })
   c.restore()
 }
 let active=0
 window.renderFrame=i=>{
 active=Math.floor(i/(frames/2))%2
 const t=i%(frames/2)/fps
 c.save();c.fillStyle='#fff';c.fillRect(0,0,1326,840)
 for(let side=0;side<2;side++){
 const p=smooth((t-.53-.17*side)/(2.59+.1*side))
 for(let k=0;k<2;k++){
 const im=photos[2*((active+k)%2)+side],offset=(p-k)*867
 c.drawImage(im,0,(im.height-im.width*509/390)/2,im.width,im.width*509/390,side?936:0,side?331-offset:offset,390,509)
 }}
 caption(t);metric(t);c.restore()
 return canvas.toDataURL('image/png').split(',')[1]
 }
 },{data,frames,fps})
 await sharp('source/fig/8.png').resize(3840).flatten({background:'#E8EDF3'}).png().toFile(home+'base.png')
 const writer=spawn(ff,['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','png','-i','-','-framerate',String(fps),'-i',home+'base.png','-filter_complex','[0:v]split[scene][solo];[solo]scale=out_color_matrix=bt709,format=yuv420p[standalone];[1:v]scale=out_color_matrix=bt709,format=yuv420p,tpad=stop_mode=clone:stop=-1[bg];[scene]scale=out_color_matrix=bt709,format=yuv420p[fg];[bg][fg]overlay=x=1190:y=356:shortest=1:format=yuv420,setsar=1[case]','-map','[case]','-frames:v',String(frames),'-c:v','libx264','-crf','13','-preset','veryfast','-threads','6','-pix_fmt','yuv420p','-color_primaries','bt709','-colorspace','bt709','-color_trc','iec61966-2-1','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1','-movflags','+faststart',home+'08-cabin.mp4','-map','[standalone]','-c:v','libx264','-crf','13','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','iec61966-2-1','-movflags','+faststart',home+'AIRON-Cabin.mp4'],{stdio:['pipe','ignore','inherit']})
 const done=once(writer,'exit')
 let first
 for(let i=0;i<=frames;i++){
 const buf=Buffer.from(await page.evaluate(i=>renderFrame(i),i),'base64')
 if(!i)first=buf
 if(i===frames){if(!first.equals(buf))throw Error('loop');break}
 if([0,83,89,94,99,104,109,120,228,322,333].includes(i))await sharp(buf).resize(490).toFile(home+i+'.jpg')
 if(!writer.stdin.write(buf))await once(writer.stdin,'drain')
 if(i%60===0)console.log(i)
 }
 writer.stdin.end()
 if((await done)[0])throw Error('encoding')
 }finally{await b.close()}
})()
