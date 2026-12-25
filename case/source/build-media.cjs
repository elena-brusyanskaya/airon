const {fs,sharp,ff}=require('../../4K/work/common.cjs'),{execFileSync}=require('child_process')
const clips='../Mockups/', prev='../v4/Behance/'
const lines=[
 ['01-cover','AIRON · Private aviation',1440,clips+'Cover-Penumbra/AIRON-Penumbra-4K.mp4',1.1],
 ['02-introduction','About the company and concept',570],
 ['03-home','Your jet awaits',1080,'source/hero/home.mp4',8.75],
 ['04-navigation','Mobile navigation',1080,prev+'04-navigation.mp4',3.7],
 ['05-orbit','Pilatus PC-24 · 3D',1080,prev+'05-orbit.mp4',.7],
 ['06-jets','PC-24 · From mobile to desktop',1080,'source/turn/screen-turn.mp4',5.35],
 ['07-passengers','Passenger capacity',1350,'still',6,0],
 ['08-cabin','Cabin length and width',1813,'source/cabin/gallery.mp4',.22],
 ['09-cabin-mobile','Mobile · Cabin dimensions',1080,'still',7,0],
 ['10-chiaroscuro','Chiaroscuro',1080,prev+'10-chiaroscuro.mp4',5.5],
 ['11-comfort','Comfort & amenities',606,'still',9,0],
 ['12-services','Transfer · Dining · Pets',863,'source/comfort/final.mp4',.17],
 ['13-comfort-mobile','Mobile · On board',2429,'still',9,1469],
 ['14-palette','Manrope · Colour',1189,'source/AIRON-Palette-4K.mp4',.15],
 ['15-tail','AIRON · Aircraft detail',1080,'still',11,0],
 ['16-booking','Book the flight',1080,'../4K/AIRON-v4-MP4/13c Contact · Mobile.mp4',.4],
 ['17-geography','Geography · Terminal',1080,clips+'Geography-Terminal/AIRON-Geography-Settle-4K.mp4',3.5],
 ['18-ribbon','Thanks for watching',650,'source/ribbon/square-strip.mp4',0],
 ['19-airon','AIRON Aviation',158]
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
 const src=[6,9].includes(pos)?'source/edited'+pos+'.png':'source/fig/'+pos+'.png'
 await sharp(src).flatten({background:'#fff'}).extract({left:0,top:sy*2,width:3840,height:h*2}).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile(out+'.jpg');return
 }
 const dest=out+'.mp4'
 if(i==='01' && fs.statSync(file).size>100_000_000){
  const tmp=dest+'.pending.mp4'
  exec(['-i',file,'-map','0:v:0','-an','-c:v','libx264','-threads','7','-preset','medium','-crf','14.5','-maxrate','66M','-bufsize','64M','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-g','300','-sc_threshold','0','-x264-params','aq-mode=3:aq-strength=0.84:deblock=-1,-1','-movflags','+faststart',tmp])
  if(fs.statSync(tmp).size>100_000_000)throw Error('Cover exceeds 100 MB')
  fs.renameSync(tmp,dest)
 }else if(['16','18'].includes(i)){
 const [bg,y,x,dy,w,dh]=i==='16'?['fig/12',0,285,118,390,844]:['fig/14',0,0,0,1920,366]
 const base='source/base'+i+'.png'
 await sharp('source/'+bg+'.png').flatten({background:'#fff'}).extract({left:0,top:y*2,width:3840,height:h*2}).png().toFile(base)
 const fps=i==='18'?60:30
 exec(['-i',file,'-framerate',String(fps),'-i',base,'-filter_complex',
 '[1:v]scale=out_color_matrix=bt709,format=yuv420p,tpad=stop_mode=clone:stop=-1[bg];[0:v]scale='+w*2+':'+dh*2+':flags=lanczos:out_color_matrix=bt709,setsar=1,format=yuv420p[fg];[bg][fg]overlay='+2*x+':'+2*dy+':shortest=1:format=yuv420',...enc,dest])
 }else fs.copyFileSync(file,dest)
 exec(['-ss',String(pos),'-i',i==='01'?file:dest,'-frames:v','1','-q:v','2','Posters/'+name+'.jpg'])
}
;(async()=>{for(const row of lines)await build(row)})()
