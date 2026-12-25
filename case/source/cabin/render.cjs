const {fs,sharp,launch,ff}=require('../../../../4K/work/common.cjs')
const {spawn}=require('child_process'),{once}=require('events')
const home='source/cabin/'
const fps=30,frames=228
;(async()=>{
 const b=await launch()
 try {
 const page=await b.newPage()
 const assets=['a11bb5b9a7460aad','2f94a788368b34bc','ee56c708a8c2bbf8','e0931d7a2cd2b717']
 const data=assets.map(n=>'data:image/png;base64,'+fs.readFileSync('source/assets/'+n+'.png').toString('base64'))
 await page.setContent('<style>@font-face{font-family:Manrope;font-weight:200 800;src:url(data:font/ttf;base64,'+fs.readFileSync('source/Manrope.ttf').toString('base64')+')}</style><canvas width="2584" height="1680"></canvas>')
 await page.evaluate(async ({data,frames,fps})=>{
 const photos=await Promise.all(data.map(async src=>{const im=new Image();im.src=src;await im.decode();return im}))
 await Promise.all([document.fonts.load('500 96.667px Manrope'),document.fonts.load('600 12px Manrope')])
 const canvas=document.querySelector('canvas'),c=canvas.getContext('2d',{alpha:false})
 c.scale(2,2);c.imageSmoothingQuality='high'
 const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(10+t*(-15+6*t))}
 const bez=(x,a,b,d,e)=>{let lo=0,hi=1;const evalAt=(t,u,v)=>3*t*(1-t)*((1-t)*u+t*v)+t*t*t
 for(let i=0;i<18;i++){let m=(lo+hi)/2;if(evalAt(m,a,d)<x)lo=m;else hi=m}
 return evalAt((lo+hi)/2,b,e)}
 const rows=[['CABIN LENGTH','7.01 M'],['CABIN WIDTH','1.69 M']]
 function text(j,t){
 const y=j?369:350,h=j?108:19
 const x=654.31
 const u=Math.max(0,t-1.45-j*.12),p=bez(Math.min(1,u/.85),.215,.61,.355,1),alpha=bez(Math.min(1,u/.48),.25,.1,.25,1)
 c.save();c.beginPath();c.rect(400,y,510,h);c.clip()
 c.font=j?'500 96.667px Manrope':'600 12px Manrope';c.textAlign='center';c.fillStyle=j?'#313944':'#94a0b1'
 for(let k=0;k<2;k++){c.globalAlpha=k?alpha:1-alpha;c.fillText(rows[(active+k)%2][j],x,(j?469:363)+(k-p)*h)}
 c.restore()
 }
 let active=0
 window.renderFrame=i=>{
 active=Math.floor(i/(frames/2))%2
 const t=i%(frames/2)/fps
 c.fillStyle='black';c.fillRect(0,0,1326,840);c.save();c.beginPath();c.roundRect(0,0,1326,840,8);c.clip()
 c.fillStyle='#F4F7FA';c.fillRect(0,0,1326,840)
 for(let side=0;side<2;side++){
 const p=smooth((t-.53-.17*side)/(2.59+.1*side))
 for(let k=0;k<2;k++){
 const im=photos[2*((active+k)%2)+side],offset=(p-k)*867
 c.drawImage(im,0,(im.height-im.width*470/360)/2,im.width,im.width*470/360,side?966:0,side?370-offset:offset,360,470)
 }}
 text(0,t);text(1,t);c.restore()
 return canvas.toDataURL('image/png').split(',')[1]
 }
 },{data,frames,fps})
 await sharp('source/edited6.png').extract({left:0,top:2700,width:3840,height:3626}).flatten().composite([{input:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="3840" height="3626"><rect x="1244" y="246" width="2676" height="1704" rx="28" fill="black"/></svg>')}]).png().toFile(home+'base.png')
 const writer=spawn(ff,['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','png','-i','-','-i',home+'base.png','-filter_complex','[1:v]scale=out_color_matrix=bt709,format=yuv420p[bg];[0:v]scale=out_color_matrix=bt709,format=yuv420p[fg];[fg]pad=3840:3626:1256:258[canvas];[bg]format=yuva420p,drawbox=x=1256:y=258:w=2584:h=1680:color=black@0:t=fill:replace=1[mask];[canvas][mask]overlay=0:0:format=yuv420,setsar=1','-c:v','libx264','-crf','13','-preset','veryfast','-threads','6','-pix_fmt','yuv420p','-color_primaries','bt709','-colorspace','bt709','-color_trc','iec61966-2-1','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1','-movflags','+faststart',home+'gallery.mp4'],{stdio:['pipe','ignore','inherit']})
 const done=once(writer,'exit')
 let first
 for(let i=0;i<=frames;i++){
 const buf=Buffer.from(await page.evaluate(i=>renderFrame(i),i),'base64')
 if(!i)first=buf
 if(i===frames){if(!first.equals(buf))throw Error('loop');break}
 if([0,43,55,68,114,170].includes(i))await sharp(buf).resize(490).toFile(home+i+'.jpg')
 if(!writer.stdin.write(buf))await once(writer.stdin,'drain')
 if(i%60===0)console.log(i)
 }
 writer.stdin.end()
 if((await done)[0])throw Error('encoding')
 }finally{await b.close()}
})()
