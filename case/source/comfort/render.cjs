const {launch,fs,ff,tween,sharp}=require('../../../../4K/work/common.cjs')
const setup=require('../../../../4K/work/site.cjs')
const {spawn}=require('node:child_process'),{once}=require('node:events'),path=require('node:path')
const work=path.resolve(__dirname,'../../../../4K')
const seq=JSON.parse(fs.readFileSync(path.join(work,'work/site.cjs'),'utf8').match(/^comfort:(\[\[.*\]\]),$/m)[1].replaceAll(',.',',0.'))
const tail=process.argv.includes('--tail')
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
 '-an','-c:v','libx264','-threads','6','-crf','13','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','-color_primaries','bt709','-color_trc','iec61966-2-1','-colorspace','bt709','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1',local('pending.mp4')],{stdio:['pipe','ignore','inherit']})
 const done=once(writer,'exit')
 const emit=async buf=>{if(!writer.stdin.write(buf))await once(writer.stdin,'drain')}
 let first,last
 const wipe=[]
 for(let i=0;i<360;i++){
  const t=i/30
  await page.evaluate(args=>step(args),[t,top+tween(t,seq),null])
  if(i<102)continue
  // Sample the live Transfer -> Dining reveal in the same capture pass.
  if(i===102)await page.evaluate(()=>{
    window.returnCard=q('.transfer').cloneNode(true)
    returnCard.classList.remove('passed')
    returnCard.querySelector('.caption').classList.add('shown')
    // Transfer is two screens tall. Preserve its resolved caption inset in the one-screen clone.
    returnCard.querySelector('.caption').style.bottom=getComputedStyle(q('.transfer .caption')).bottom
  })
  if(i<=175 && wipe.length<31){
   const pose=await page.evaluate(()=>{
    if(!q('.services').classList.contains('entered'))return null
    return {
     mask:getComputedStyle(q('.service-stage')).clipPath,
     out:getComputedStyle(q('.transfer img')).transform,
     incoming:getComputedStyle(q('.dining img')).transform
    }
   })
   if(pose)wipe.push(pose)
  }
  if(tail && i!==102 && i<352)continue
  const buf=await page.screenshot({type:'png',scale:'device',timeout:20000})
  if(i===102){const m=await sharp(buf).metadata();if(m.width!==3840)throw Error('width '+m.width);first=buf}
  last=buf
  if([102,207,237,295,359].includes(i)){
   console.log(i,await page.evaluate(()=>getComputedStyle(q('.service-stage')).backgroundColor))
   await sharp(buf).resize(520).png().toFile(local('final-'+i+'.png'))
  }
  if(!tail || i>=352)await emit(buf)
 }
 console.log('Reference motion',wipe.length, wipe[0],wipe[8],wipe[30])
 if(wipe.length!==31 || !wipe[8].mask.startsWith('inset(') || wipe[8].incoming==='none')throw Error('Missing Dining motion')
 // Keep the navigation stationary. Only move the two photographs inside
 // their masks. The Transfer caption has its own entrance below the header.
 await page.addStyleTag({content:
  '.motion #comfort .return-card{position:fixed;inset:0;margin:0;height:100%;z-index:3;--wipe:1;overflow:hidden}'+
  '.motion .return-card .transfer-scene{height:100%}'+
  '.motion .return-card .photo{position:absolute;inset:0;height:100%;clip-path:none}'+
  '.motion .return-card *{transition:none!important}'
 })
 await page.evaluate(async poses=>{
   const card=window.returnCard
   card.classList.add('return-card')
   q('#comfort').append(card)
   const img=card.querySelector('img')
   img.loading='eager'
   await img.decode()
   const ease=getComputedStyle(card).getPropertyValue('--ease').trim()
   const titles=[]
   function reveal(el,from,to,delay,duration,easing=ease){
    const a=el.animate([from,to],{delay,duration,easing,fill:'both'})
    a.pause()
    titles.push(a)
   }
   card.querySelectorAll('.line b').forEach((el,k)=>reveal(el,{transform:'translateY(120%)'},{transform:'none'},230+18*k,1100))
   reveal(card.querySelector('p'),{opacity:0},{opacity:1},510,850,'ease')
   reveal(card.querySelector('p'),{transform:'translateY(25px)'},{transform:'none'},510,1000)
   window.poseReturn=frame=>{
    const pose=poses[Math.min(frame,poses.length-1)]
    card.style.clipPath=pose.mask
    img.style.transform=pose.incoming
    q('.pets img').style.transform=pose.out
    for(const a of titles)a.currentTime=frame*1000/30
   }
 },wipe)
 for(let i=0;i<55;i++){
  if(i<5 || i>=52){await emit(i<5?last:first);continue}
  await page.evaluate(f=>poseReturn(f),i-5)
  const frame=await page.screenshot({type:'png',scale:'device',timeout:20000})
  if(i===51){
   const rgb=async b=>sharp(b).removeAlpha().raw().toBuffer()
   const a=await rgb(frame),b=await rgb(first)
   let sum=0
   for(let j=0;j<a.length;j++)sum+=Math.abs(a[j]-b[j])
   console.log('Loop MAE',sum/a.length)
   if(sum/a.length>0.8)throw Error('Loop mismatch')
  }
  await emit(frame)
 }
 writer.stdin.end()
 if((await done)[0])throw Error('encode')
 fs.renameSync(local('pending.mp4'),local(tail?'return.mp4':'final.mp4'))
 }finally{if(writer&&!writer.stdin.writableEnded)writer.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
