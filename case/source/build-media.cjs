const {fs,sharp,ff}=require('../../../4K/work/common.cjs'),{execFileSync}=require('child_process')
const clips='../../Mockups/', prev='../../v4/Behance/'
const lines=[
 ['01-cover','AIRON · Private aviation',1440,'source/tone/01.mp4',1.1],
 ['02-introduction','About the company and concept',570],
 ['03-home','Your jet awaits',1080,'source/tone/03.mp4',11.55],
 ['04-navigation','Mobile navigation',1080,'source/tone/04.mp4',3.7],
 ['05-orbit','Pilatus PC-24 · 3D',1080,'source/tone/05.mp4',.7],
 ['06-jets','PC-24 · From mobile to desktop',1080,'source/tone/06.mp4',5.3],
 ['07-passengers','Passenger capacity',1350,'still',6,0],
 ['08-cabin','Cabin length and width',1813,'source/cabin/gallery.mp4',.22],
 ['09-cabin-mobile','Mobile · Cabin dimensions',1080,'still',7,0],
 ['10-chiaroscuro','Chiaroscuro',1080,prev+'10-chiaroscuro.mp4',5.5],
 ['11-comfort','Comfort & amenities',606,'still',9,0],
 ['12-services','Transfer · Dining · Pets',863,'source/comfort/final.mp4',.17],
 ['13-comfort-mobile','Mobile · On board',2429,'still',9,1469],
 ['14-palette','Manrope · Colour',1189,'source/AIRON-Palette-4K.mp4',.15],
 ['15-tail','AIRON · Aircraft detail',1080,'still',11,0],
 ['16-booking','Book the flight',1080,'../../4K/AIRON-v4-MP4/13c Contact · Mobile.mp4',.4],
 ['17-geography','Geography · Terminal',1080,clips+'Geography-Terminal/AIRON-Geography-China-Scroll-4K.mp4',3.5],
 ['18-ribbon','Thanks for watching',650,'source/tone/18.mp4',0],
 ['19-airon','aironjets.com',139]
]
console.log('Length',lines.reduce((s,r)=>s+r[2],0))
fs.writeFileSync('source/panels.json',JSON.stringify(lines,null,2))
const exec=args=>execFileSync(ff,['-loglevel','error','-y',...args],{stdio:'inherit'})
const enc=['-c:v','libx264','-threads','6','-preset','veryfast','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','13']
async function build([name,title,h,file,pos,sy]){
 const i=name.slice(0,2)
 if(!file || (process.argv.length>2&&!process.argv.slice(2).includes(i)))return
 console.log(name)
 const out='Behance/'+name
 if(file==='still'){
 const src=i==='15'?'source/tone/15.png':[6,9].includes(pos)?'source/edited'+pos+'.png':'source/fig/'+pos+'.png'
 await sharp(src).flatten({background:'#fff'}).extract({left:0,top:sy*2,width:3840,height:h*2}).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile(out+'.jpg');return
 }
 const dest=out+'.mp4'
 if(i==='01' && fs.statSync(file).size>100_000_000){
  const tmp=dest+'.pending.mp4'
  exec(['-i',file,'-map','0:v:0','-an','-c:v','libx264','-threads','7','-preset','medium','-crf','14.5','-maxrate','66M','-bufsize','64M','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-g','300','-sc_threshold','0','-x264-params','aq-mode=3:aq-strength=0.84:deblock=-1,-1','-movflags','+faststart',tmp])
  if(fs.statSync(tmp).size>100_000_000)throw Error('Cover exceeds 100 MB')
  fs.renameSync(tmp,dest)
 }else if(['16','18'].includes(i)){
 const [bg,y,x,dy,w,dh]=i==='16'?['tone/16',0,285,118,390,844]:['closing',0,0,0,1920,366]
 const base='source/base'+i+'.png'
 await sharp('source/'+bg+'.png').flatten({background:'#fff'}).extract({left:0,top:y*2,width:3840,height:h*2}).png().toFile(base)
 const fps=i==='18'?60:30
 // Original panel opens at frame 48. Reveal consent as one masked row after Phone.
 const consent=i==='16'?`[0:v]scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,split=2[body][row];
 [row]crop=1040:100:64:2104,format=yuva420p,fade=in:start_frame=62:nb_frames=12:alpha=1[agree];
 [body]drawbox=x=64:y=2150:w=1040:h=68:c=white:t=fill:enable='eq(n,48)',drawbox=x=64:y=2104:w=1040:h=112:c=white:t=fill:enable='between(n,49,80)'[clean];
 [clean][agree]overlay=x=64:y='2104+48*pow(1-clip((t*30-62)/17,0,1),3)':enable='between(t,2.06,2.67)'[panel];`:''
 const panel=i==='16'?'[panel]':'[0:v]'
 exec(['-i',file,'-framerate',String(fps),'-i',base,'-filter_complex',
 consent+'[1:v]scale=out_color_matrix=bt709,format=yuv420p,tpad=stop_mode=clone:stop=-1[bg];'+panel+'scale='+w*2+':'+dh*2+':flags=lanczos:out_color_matrix=bt709,setsar=1,format=yuv420p[fg];[bg][fg]overlay='+2*x+':'+2*dy+':shortest=1:format=yuv420',...enc,'-frames:v',i==='16'?'420':'960','-color_range','tv',dest])
  }else fs.copyFileSync(file,dest)
 // Same matrix and transfer function for the web, preview and thumbnails.
 if(['01','03','04','05','06','16','18'].includes(i)){
   const tagged=dest+'.tagged.mp4'
   exec(['-i',dest,'-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1','-color_primaries','bt709','-color_trc','13','-colorspace','bt709','-movflags','+faststart',tagged])
   if(fs.statSync(tagged).size>100_000_000)throw Error(name+' exceeds 100MB')
   fs.renameSync(tagged,dest)
 }
 exec(['-ss',String(pos),'-i',dest,'-frames:v','1','-vf','scale=iw:ih:in_color_matrix=bt709:out_color_matrix=bt601:out_range=full,format=yuvj444p','-q:v','2','Posters/'+name+'.jpg'])
}
;(async()=>{for(const row of lines)await build(row)})()
