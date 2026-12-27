const {sharp,fs,ff}=require('../../../4K/work/common.cjs'),{execFileSync}=require('child_process')
const convert=args=>execFileSync(ff,['-loglevel','error','-y',...args],{stdio:'inherit'})
;(async()=>{for(let [name,title,h,id,t] of require('./panels.json')){
 if(!id || !process.argv.slice(2).some(p=>name.startsWith(p)))continue
 console.log(name)
 const v=id!=='still',jpg=name+'.jpg',mp4=name+'.mp4'
 if(v)convert(['-ss',String(t),'-i','Behance/'+mp4,'-frames:v','1','-vf','scale=iw:ih:in_color_matrix=bt709:out_color_matrix=bt601:out_range=full,format=yuvj444p','-q:v','2','Posters/'+jpg])
 await sharp((v?'Posters/':'Behance/')+jpg).resize(1440).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toFile('source/lite/'+jpg)
 // Resize the moving viewport separately so that the white margins stay pixel-aligned.
 const filter=name==='11b-services'
   ? 'split[page][stage];[page]drawbox=x=1276:y=0:w=iw-1276:h=ih:color=white:t=fill,scale=1440:648:flags=lanczos[base];[stage]crop=2562:1440:1278:144,scale=960:540:flags=lanczos[motion];[base][motion]overlay=480:54:shortest=1,setsar=1'
   : 'scale=1440:-2:flags=lanczos,setsar=1'
 if(v)convert(['-i','Behance/'+mp4,'-vf',filter,'-c:v','libx264','-crf',name==='11b-services'?'13':name==='05-orbit'?'15':'17','-preset','veryfast','-color_primaries','bt709','-color_trc','13','-colorspace','bt709','-threads','6','-pix_fmt','yuv420p','-movflags','+faststart','source/lite/'+mp4])
}})()