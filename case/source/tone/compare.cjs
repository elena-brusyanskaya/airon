const fs=require('fs')
const data=file=>'data:image/png;base64,'+fs.readFileSync('/private/tmp/'+file+'.png').toString('base64')
const frames=[
 ['03-11.5','Hero · Общий план'],['03-3','Hero · Крыло'],['03-0.5','Загрузка'],
 ['04-0','Мобильная версия'],['04-2.5','Меню'],['05-7.6','PC-24 · Ноутбук'],
 ['06-3','PC-24 · Поворот'],['06-6','PC-24 · Крупный план'],
 ['15-0','Хвост самолёта'],['16-2','Визитки'],['01-1','Обложка'],['18-0','Финальная лента']
]
const html=`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>AIRON · Сравнение оттенков</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#fafafa;color:#15191f;font:15px -apple-system,BlinkMacSystemFont,Arial,sans-serif}header,main{max-width:1992px;margin:auto;padding:0 3vw;display:flex;justify-content:space-between;align-items:center}header{position:sticky;top:0;z-index:3;height:76px;background:#fafafa;border-bottom:1px solid #ddd}strong{letter-spacing:.16em;font-size:18px}nav{display:flex;gap:4px}button{font:inherit;font-weight:500;cursor:pointer;padding:10px 22px;border:none;border-radius:30px;color:inherit;background:#e9e9e9}button[aria-pressed=true]{background:#171c23;color:white}main{align-items:flex-start;gap:1.5vw;padding-bottom:8vh}aside,section{width:49.25%}aside{position:sticky;top:76px}figure{margin:0 0 18px}figcaption{padding:22px 0 12px;display:flex;justify-content:space-between;gap:10px}small{font:inherit;font-variant-numeric:tabular-nums;color:#555}img{display:block;width:100%}div{position:relative}div img+img{position:absolute;top:0}body.old div img+img{visibility:hidden}a{color:inherit;text-underline-offset:3px}
@media(max-width:720px){header{height:60px}main{display:block}aside,section{width:100%}aside{position:static}button{padding:9px 16px}figure{margin-bottom:4px}}
</style>
<header><strong>AIRON</strong><nav aria-label="Версия"><button aria-pressed="false">До</button><button aria-pressed="true">После</button></nav></header>
<main><aside><figure><figcaption>Ориентир <a href="https://www.figma.com/design/KvFi6Q7qnfCiBgWkhFNgPp/?node-id=1638-3297">Figma ↗</a></figcaption><img alt="Ориентир из Figma" src="${data('airon-ref1638')}"></figure></aside>
<section>${frames.map(([id,label])=>`<figure><figcaption>${label}<small>${id.split('-')[0]} · ${id.split('-')[1].replace('.',',')} с</small></figcaption><div><img src="${data('tone-before-'+id)}" alt="До"><img src="${data('tone-after-'+id)}" alt="После"></div></figure>`).join('')}</section></main>
<script>
const buttons=document.querySelectorAll('button')
buttons.forEach((b,i)=>b.onclick=()=>{document.body.classList.toggle('old',i===0);buttons.forEach((v,j)=>v.setAttribute('aria-pressed',i===j))})
</script></html>`
fs.writeFileSync('AIRON-Tone.html',html)
