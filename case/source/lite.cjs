const {sharp,fs,ff}=require('../../../4K/work/common.cjs'),{execFileSync}=require('child_process')
;(async()=>{for(let [name,title,h,id] of require('./panels.json')){
 if(!id || (process.argv.length>2 && !process.argv.slice(2).some(p=>name.startsWith(p))))continue
 console.log(name)
 const v=id!=='still',jpg=name+'.jpg'
 await sharp((v?'Posters/':'Behance/')+jpg).resize(1440).jpeg({quality:89,chromaSubsampling:'4:4:4'}).toFile('source/lite/'+jpg)
 const scale=name==='03-home'
  ? 'crop=3000:1688:420:236,scale=1126:634:flags=lanczos+accurate_rnd,format=yuv444p,pad=1440:810:157:88:color=0xE8EDF3,setsar=1'
  : 'scale=1440:-2:flags=lanczos,setsar=1'
 if(v)execFileSync(ff,['-loglevel','error','-y','-i','Behance/'+name+'.mp4','-vf',(name==='06-jets'?'fps=60,':'fps=30,')+scale,'-c:v','libx264',...(name==='05-orbit'?['-crf','11','-preset','fast','-g','480','-sc_threshold','0','-force_key_frames','expr:eq(n,455)','-x264-params','aq-mode=3:aq-strength=0.8:no-dct-decimate=1:mbtree=0:zones=0,0,q=11/455,455,q=11']:['-crf','19','-preset','veryfast']),...(['01-cover','03-home','04-navigation','05-orbit','06-jets','08-cabin','12-services','16-booking','18-ribbon'].includes(name)?['-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1','-color_primaries','bt709','-color_trc','13','-colorspace','bt709']:[]),'-threads','6','-pix_fmt','yuv420p','-movflags','+faststart','source/lite/'+name+'.mp4'],{stdio:'inherit'})
}})()
