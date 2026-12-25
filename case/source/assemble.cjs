const fs=require('node:fs')
const read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync(f,s)
const list=require('./panels.json')
const dc=read('source/figma-layout.txt')
const block=dc.split('data-node-id="1520:362">')[1].split('</div>')[0]
const lines=[...block.matchAll(/<p [^>]+>([^<]+)<\/p>/g)].map(m=>m[1].replaceAll('\u200b','').trim()).filter(Boolean)
if(lines.length!==4)throw Error('Verify editorial copy')
const web=block.match(/>(aironjets\.com)</)[1]
const by='AIRON AVIATION'
const text={
 '02':[...lines,'Client: '+by+'\nWebsite: '+web].join('\n\n'),
 '19':web
}
for(const [name,title,h,code] of list)if(!code)write('Behance/'+name+'.txt',text[name.slice(0,2)]+'\n')
const link='<span class="url">'+web+'</span>'
const sections={
 '02':'<div class="column"><h2>'+lines[0]+'</h2>'+lines.slice(1).map(s=>'<p>'+s+'</p>').join('')+'<p class="credit">Client: '+by+'<br>Website: '+link+'</p></div>',
 '19':'<p>'+web+'</p>'
}
const encoded=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync(file).toString('base64')
const font='@font-face{font-family:Manrope;font-weight:200 800;font-display:swap;src:url('+encoded('source/Manrope.ttf','font/ttf')+') format("truetype")}'
const style=font+'\n'+read('source/case.css')
function layout(simple,inline){
 const panels=list.map(([name,title,h,code])=>{
  const i=name.slice(0,2),v=code!=='still'
  const labels={'07':[0,1],'08':[2],'12':[3],'13':[4]}
  const desc=(labels[i]||[]).map(k=>require('./copy.json')[k][5]).join(' ')
  const attrs=(desc?'aria-description="'+desc+'" ':'')+'id="s'+i+'" lang="en" aria-label="'+title+'"'
  if(!code)return '<figure '+attrs+' class="words">'+sections[i]+'</figure>'
  const src=(v?'Posters/':'Behance/')+name+'.jpg'
  const jpg=inline?encoded('source/lite/'+name+'.jpg','image/jpeg'):src
  const size='width="1920" height="'+h+'" style="aspect-ratio:1920/'+h+'"'
  if(!v)return '<figure '+attrs+'><img loading="lazy" alt="'+title+'" src="'+jpg+'" '+size+'></figure>'
  const video=inline?encoded('source/lite/'+name+'.mp4','video/mp4'):'Behance/'+name+'.mp4'
  return '<figure '+attrs+' class="motion'+(['01','05','10','17','18'].includes(i)?' dark':'')+'"><button '+(i==='03'?'':'title="'+title+'" ')+'aria-label="'+title+' · Play or pause"><video '+size+' preload="none" '+(i==='04'?'':'loop ')+'muted playsinline disablepictureinpicture poster="'+jpg+'" data-src="'+video+'"></video><span aria-hidden="true"></span></button></figure>'
 }).join('\n')
 let shell=read(simple?'source/reader.html':'source/shell.html')
 shell=shell.replace('AIRON — Private Aviation Website · Behance Preview','AIRON · v5 — Behance Preview')
 .replace('if(panel.id===\'about\')','if(panel.classList.contains("words"))')
 .replace("item.textContent='About the project'","item.textContent=panel.id.slice(1)+' · '+panel.getAttribute('aria-label')")
 .replace('clip.parentNode.title','panel.getAttribute("aria-label")')
 .replace('video{display:block;width:100%;height:auto}','video{display:block;width:100%;height:auto}')
 .replace('.native main button{max-width:1280px}', '.native main .motion button{max-width:1280px}')
 .replace('Встроенное видео','Во всю ширину').replace('Загрузка MP4','Видео до 1280 px')
 .replace('local-preview','v5')
 .replace('<!--playback-->',()=>read('source/player.js'))
 .replace('</style>',()=>style+'\n</style>')
 .replace('<!--case-->',()=>panels)
 return shell
}
write('AIRON-Behance.html',layout(false,false))
write('AIRON.html',layout(true,false))
write('AIRON-Preview.html',layout(false,true))
const helper='<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AIRON · Текст для Behance</title><style>'+font+
'*{box-sizing:border-box}body{background:#edf0f3;color:#313944;font:500 16px/1.5 Manrope,Arial;margin:0 auto;padding:44px 5vw;max-width:1060px}article{background:white;padding:clamp(22px,5vw,70px);margin:24px 0}h1{font-size:24px}h2,.credit{color:#728199;font:inherit}.url{color:#006bff}button{background:#101318;color:white;border:none;padding:12px 20px;cursor:pointer;font:inherit;border-radius:6px;margin-right:14px}output{font-size:14px}section+section{margin-top:52px}#b19{text-align:center;background:#101318;color:#6facff;font:500 20px/19px Manrope,Arial,sans-serif;letter-spacing:-.02em}</style><h1>AIRON / Текст для Behance</h1><p>Добавьте эти два фрагмента через Text. Когда сайт будет опубликован, выделите aironjets.com и укажите адрес через значок ссылки.</p>'+
['02','19'].map(i=>'<section><button data-copy="'+i+'">Скопировать блок '+i+'</button><output aria-live="polite"></output><article lang="en" id="b'+i+'">'+sections[i]+'</article></section>').join('')+
'<script>const content='+JSON.stringify(text)+';for(const b of document.querySelectorAll("button"))b.onclick=()=>{const k=b.dataset.copy, el=document.getElementById("b"+k);const copy=e=>{e.preventDefault();e.clipboardData.setData("text/plain",content[k]);e.clipboardData.setData("text/html",el.innerHTML)};document.addEventListener("copy",copy,{once:true});let ok=document.execCommand("copy");document.removeEventListener("copy",copy);b.nextElementSibling.textContent=ok?"Скопировано":"Выделите текст и скопируйте вручную"}</script></html>'
write('AIRON-Text.html',helper)
write('README.txt',[
 'AIRON   /   Behance   /   v5','',
 'Откройте AIRON-Behance.html для просмотра с интерфейсом Behance или AIRON.html для просмотра без него. Папки Behance и Posters должны находиться рядом с HTML.',
 'Видео запускаются при прокрутке. Нажмите на видео для паузы и ещё раз для продолжения. В блоке 04 меню остаётся открытым. Нажмите на ролик, чтобы повторить открытие. Стрелки влево и вправо переключают блоки. При включённом сокращении движения запускайте ролики нажатием.',
 'AIRON-Preview.html — облегчённое превью одним файлом. Видео в нём шириной 1440 px.','',
 'Подписи к экранам входят в композиции. Их текст также есть в AIRON-Captions.txt. В папке Behance модули пронумерованы в порядке публикации. Загружайте JPG и MP4 по порядку без промежутков. Текстовые блоки 02 и 19 вставьте через Text из AIRON-Text.html или соответствующих TXT. Ссылку aironjets.com можно активировать после публикации сайта. Для светлых текстовых блоков используйте белый фон, основной цвет #313944, вторичный #94A0B1 и синий #006BFF. Вступление по левому краю, финальный адрес aironjets.com по центру на фоне #101318, цвет #6FACFF, Manrope Medium 20 px.',
 'Posters — стоп-кадры для роликов. Cover.jpg — обложка для ленты. Размер кейса 1920 × '+list.reduce((total,row)=>total+row[2],0)+'. Ширина экспортов 3840 px, у первого ролика 4096 px. Элементы внутри композиций сохраняют детализацию исходников.',
 '','Порядок модулей','',...list.map(([name,title,h,id])=>name.slice(0,2)+'    '+(id?(id==='still'?'JPG ':'MP4 '):'TEXT')+'    '+title)
].join('\n')+'\n')
