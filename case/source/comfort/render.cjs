const {launch,fs,ff,tween,sharp}=require('../../../4K/work/common.cjs')
const setup=require('../../../4K/work/site.cjs')
const {spawn}=require('node:child_process'),{once}=require('node:events'),path=require('node:path')
const work=path.resolve(__dirname,'../../../4K')
const seq=JSON.parse(fs.readFileSync(path.join(work,'work/site.cjs'),'utf8').match(/^comfort:(\[\[.*\]\]),$/m)[1].replaceAll(',.',',0.'))
const local=n=>path.join(__dirname,n)
;(async()=>{
 const browser=await launch()
 let writer
 try{
 process.chdir(work)
 const page=await setup(browser,'comfort')
 await page.addStyleTag({content:'.motion .service-stage{background:#F4F7FA!important}'})
 const top=await page.evaluate(()=>B.comfort)
 await sharp(local('../edited9.png')).extract({left:0,top:1212,width:3840,height:1726}).flatten({background:'#fff'}).png().toFile(local('../base12.png'))
 writer=spawn(ff,['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','png','-i','-','-framerate','30','-i',local('../base12.png'),'-filter_complex',
 '[1:v]scale=out_color_matrix=bt709,format=yuv420p,tpad=stop_mode=clone:stop=-1[bg];[0:v]scale=2562:1440:flags=lanczos+accurate_rnd:out_color_matrix=bt709,format=yuv420p,setsar=1[fg];[bg][fg]overlay=1278:144:shortest=1:format=yuv420,setsar=1',
 '-an','-c:v','libx264','-threads','6','-crf','13','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','-color_primaries','bt709','-color_trc','iec61966-2-1','-colorspace','bt709','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1',local('final.mp4')],{stdio:['pipe','ignore','inherit']})
 const done=once(writer,'exit')
 const emit=async buf=>{if(!writer.stdin.write(buf))await once(writer.stdin,'drain')}
 let first,last
 for(let i=0;i<360;i++){
  const t=i/30
  await page.evaluate(args=>step(args),[t,top+tween(t,seq),null])
  if(i<102)continue
  const buf=await page.screenshot({type:'png',scale:'device',timeout:20000})
  if(i===102){const m=await sharp(buf).metadata();if(m.width!==3840)throw Error('width '+m.width);first=buf}
  last=buf
  if([102,207,237,295,359].includes(i)){
   console.log(i,await page.evaluate(()=>getComputedStyle(q('.service-stage')).backgroundColor))
   await sharp(buf).resize(520).png().toFile(local('final-'+i+'.png'))
  }
  await emit(buf)
 }
 const loop=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:2})
 await loop.setContent('<style>body{margin:0;overflow:hidden} img{position:fixed;inset:0;width:100%;height:100%}</style><img id="prev"><img id="next">')
 await loop.evaluate(async pics=>Promise.all([...document.images].map((el,i)=>{el.src='data:image/png;base64,'+pics[i];return el.decode()})),[last,first].map(b=>b.toString('base64')))
 for(let i=0;i<55;i++){
  if(i<5||i>=43){await emit(i<5?last:first);continue}
  await loop.evaluate(t=>{
    let x=(t-.16)/1.27
    x=x*x*x*(10+x*(-15+6*x))
    next.style.clipPath='inset('+100*(1-x)+'% 0 0)'
    prev.style.translate='0 '+(-x*12)+'%'
  },i/30)
  await emit(await loop.screenshot({type:'png',scale:'device'}))
 }
 writer.stdin.end()
 if((await done)[0])throw Error('encode')
 }finally{if(writer&&!writer.stdin.writableEnded)writer.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
