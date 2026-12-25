const media=matchMedia('(prefers-reduced-motion: reduce)')
const panels=[...document.querySelectorAll('main figure')]
const players=new Map()
function update(v){
 const s=players.get(v),b=v.parentNode,auto=s.manual??!media.matches
 b.classList.toggle('manual',!auto)
 b.setAttribute('aria-pressed',String(auto && !v.ended))
 if(!v.loop && v.ended)return
 if(s.visible && auto && !document.hidden && !document.querySelector('dialog[open]')){
  if(!v.getAttribute('src'))v.src=v.dataset.src
  v.muted=true
  v.play().catch(e=>{if(e.name==='AbortError')return;s.manual=false;b.classList.add('manual');b.setAttribute('aria-pressed','false')})
 }else v.pause()
}
const observe=new IntersectionObserver(entries=>{
 for(const {target:v,intersectionRatio:r,isIntersecting} of entries){
  const s=players.get(v)
  s.visible=isIntersecting&&(v.loop?r>.075:r>=.30)
  update(v)
  if(!isIntersecting&&s.manual!==false&&!v.loop)s.manual=null
  if(!isIntersecting&&s.manual===null&&v.readyState>=1)v.currentTime=0
 }
},{threshold:[0,.075,.16,.30,.5]})
const unload=new IntersectionObserver(entries=>{
 for(const {target:v,isIntersecting} of entries){
  if(!isIntersecting&&players.get(v).manual===null&&v.hasAttribute('src')){
    v.removeAttribute('src');v.load()
  }
 }
},{rootMargin:'130% 0px'})
for(const v of document.querySelectorAll('main video')){
 const b=v.parentNode,s={visible:false,manual:null}
 players.set(v,s)
 observe.observe(v);unload.observe(v)
 if(!v.loop)v.onended=()=>b.setAttribute('aria-pressed','false')
 b.onclick=()=>{s.manual=v.paused;if(v.ended){v.currentTime=0;s.manual=true} s.visible=true;update(v)}
 b.ondblclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(b.requestFullscreen)b.requestFullscreen().catch(()=>{})}
}
function syncPlayers(){for(const v of players.keys())update(v)}
media.addEventListener('change',()=>{for(const s of players.values())s.manual=null;syncPlayers()})
document.addEventListener('visibilitychange',syncPlayers)
for(const d of document.querySelectorAll('dialog'))new MutationObserver(syncPlayers).observe(d,{attributes:true,attributeFilter:['open']})
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.target.matches('select,input,textarea')||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
 const active=panels.findLastIndex(el=>el.getBoundingClientRect().top<=innerHeight*.35)
 const next=Math.max(0,Math.min(panels.length-1,active+(e.key==='ArrowRight'?1:-1)))
 e.preventDefault();panels[next].scrollIntoView({behavior:media.matches?'instant':'smooth'})
})
