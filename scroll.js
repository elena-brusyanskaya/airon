import {createAircraftOrbit} from './aircraft-orbit.js?v=03f21357';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const clamp = n => Math.min(1, Math.max(0, n));
const range = (p, start, end) => clamp((p-start)/(end-start));
const smooth = t => t*t*(3-2*t);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width:600px)');
const stacked = matchMedia('(max-width:1023px),(max-aspect-ratio:1/1)');
const body = document.body;
const header = $('header');
const menu = $('#menu');
const menuPicture = menu.querySelector('.menu-picture');
const contact = $('#contact');
const hero = $('.hero');
const video = $('video');
const world = $('.manifesto');
const worldRule = $('.world-rule');
const [worldFirst, ...worldFaders] = world.querySelectorAll('.line, p span, .world-rule');
let worldExit, worldOffset;
const aircraft = $('.orbit');
const jetStage = aircraft.querySelector('.stage');
const studio = $('.studio');
const fallback = aircraft.querySelector('.fallback');
const factPanel = $('.facts');
const facts = all('.facts>div');
const night = $('.night');
const specs = $('.specs');
const specHeading = $('.spec-heading');
const specModel = $('.spec-model');
const dockWords = [specModel.firstElementChild,specModel.lastElementChild];
const specStage = specs.querySelector('.stage');
const cockpit = specs.querySelector('.profile .window');
const profileTitle = specs.querySelector('.profile h2');
const profileWords = [profileTitle.firstElementChild,profileTitle.lastElementChild];
const profileParts = [...profileTitle.querySelectorAll('b, small, span:last-child')];
const cabin = $('.cabin');
const slides = all('.specs article');
const passengerTitle = slides[1].querySelector('h3');
const baggage = $('.baggage');
const loads = all('.cargo-loads img');
let cargoSpan, cargoPin, cargoHeight, cargoIndex;
const dimensions = all('.cabin article');
const comfort = $('#comfort');
const transfer = $('.transfer');
const transferScene = $('.transfer-scene');
const services = $('.services');
const serviceStage = $('.service-stage');
const dining = $('.dining');
const pets = $('.pets');
const diningCopy = dining.querySelector('.caption');
const petsCopy = pets.querySelector('.caption');
const geo = $('#geography');
const labels = $('.labels');
const countries = [...labels.children];
const whale = $('.whale');
const rice = $('.rice');
const worldwide = $('.worldwide');
const destinationLines = all('.worldwide h2 span');
const cityNames = all('.cities span');
const placeField = $('.place-field');
// Reveal hubs first, then fill in the rest in their geographic order.
const placeSequence = all('.place-labels li').sort((a,b) => b.classList.contains('hub') - a.classList.contains('hub'));
const final = $('.final');
const finalStage = final.querySelector('.stage');
const wipeAt = .38;
// Separate the forward and reverse triggers to avoid flicker on trackpads.
const wipeReady = (top,active) => top < -height*(active ? .28 : wipeAt);
const intros = all('.intro').map(node => ({
  node, mask:node.querySelector('.mask'), caption:node.querySelector('.caption')
}));
const rect = el => el.getBoundingClientRect();
let orbit, height, raf, jetFrame, introHold;
body.classList.toggle('motion', !reduced.matches);

for (const heading of all('h1,h2,h3')) {
  if (heading.querySelector('.line')) heading.setAttribute('aria-label',heading.textContent.trim());
}
for (const line of all('.line')) {
  const text = line.textContent;
  if (line.closest('h1,h2,h3')) line.setAttribute('aria-hidden','true');
  line.replaceChildren(...[...text].map((letter,i) => {
    const char = document.createElement('b');
    char.textContent = letter;
    char.style.setProperty('--i', i);
    return char;
  }));
}

// Keep the opening independent of the other sections and of the 3D download.
async function start() {
  if (reduced.matches || scrollY > 0 || location.hash && location.hash !== '#home') {
    hero.classList.add('shown');
    return;
  }
  body.classList.add('loading');
  const loader = $('.loader');
  const book = hero.querySelector('.book');
  const startTime = performance.now();
  let ready = false;
  const loaded = video.readyState >= 2 ? Promise.resolve() :
    new Promise(resolve => {
      video.addEventListener('loadeddata',resolve,{once:true});
      video.addEventListener('error',resolve,{once:true});
    });
  Promise.all([loaded,document.fonts.ready]).then(() => ready=true);
  await new Promise(resolve => {
    function tick(time) {
      const elapsed = time-startTime;
      const p = Math.min(ready || elapsed > 3200 ? 1 : .94, clamp(elapsed/1350));
      book.style.setProperty('--load',p);
      loader.textContent = Math.floor(p*100)+'%';
      if (p>.48) body.classList.add('half');
      if (scrollY>5 || reduced.matches) resolve();
      // Paint the full rule before it starts contracting into the button.
      else if (p===1) requestAnimationFrame(resolve);
      else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  body.classList.remove('loading','half');
  if (!reduced.matches && !video.error) {
    video.play().then(()=>hero.classList.add('playing')).catch(()=>hero.classList.remove('playing'));
  }
  hero.classList.add('shown');
}
video.addEventListener('error',()=>hero.classList.remove('playing'));
start();

function queue() {
  if (!raf) raf=requestAnimationFrame(render);
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('shown');
    observer.unobserve(entry.target);
  }
},{threshold:.03});
[$('.transfer .caption'),
  ...all('.specs .window,.specs article:last-child h3')].forEach(el=>observer.observe(el));

// The two lines can be almost a screen apart. Reveal each in its own mask
// and re-arm only after it has gone completely below the viewport.
const worldObserver = new IntersectionObserver(entries => {
  for (const {target,intersectionRatio,boundingClientRect,rootBounds} of entries) {
    if (intersectionRatio >= .65) target.classList.add('shown');
    else if (boundingClientRect.top >= (rootBounds?.bottom ?? innerHeight)) target.classList.remove('shown');
  }
},{threshold:[0,.65]});
world.querySelectorAll('.line, p').forEach(el=>worldObserver.observe(el));

function measureWorldExit() {
  // Use untransformed positions, including when resizing halfway through the exit.
  const top = worldFirst.offsetTop + (worldFirst.offsetParent === world ? 0 : worldFirst.offsetParent.offsetTop);
  const room = Math.max(1, top - header.offsetTop - header.offsetHeight);
  const gap = world.querySelector('p').offsetTop - top - worldFirst.offsetHeight;
  // Let the first line rise more slowly where there is space below it.
  // On phones the two lines must stay together.
  worldOffset = phone.matches ? 0 : Math.min(room * .6, Math.max(0, gap) * .65);
  worldExit = room + worldOffset;
}

function renderWorld() {
  worldRule.classList.toggle('shown',rect(worldRule).top < innerHeight);
  if (reduced.matches) return;
  const box = rect(world);
  if (box.bottom <= 0 || box.top >= innerHeight) return;
  const travel = Math.max(0, -box.top);
  const exit = clamp(travel / worldExit);
  const edge = header.offsetTop + header.offsetHeight;
  const distances = worldFaders.map(el=>{
    // Use layout positions so the paragraph's entrance cannot shift its fade.
    const top = el.matches('p span') ? box.top + el.parentElement.offsetTop : rect(el).top;
    return top - edge;
  });
  worldFirst.style.translate = worldOffset ? '0 '+worldOffset*exit+'px' : '';
  worldFirst.style.opacity = 1 - smooth(exit ** (phone.matches ? 1.5 : 1.2));
  worldFaders.forEach((el,i)=>{
    const remaining = distances[i];
    const span = Math.min(height / 3, Math.max(1, remaining + travel));
    el.style.opacity = travel === 0 ? 1 : smooth(clamp(remaining / span));
  });
}

const preload = new IntersectionObserver(entries => {
  if (!entries[0].isIntersecting) return;
  preload.disconnect();
  createAircraftOrbit($('canvas')).then(draw=>{orbit=draw;queue()}).catch(()=>{ /* Keep the studio still. */ });
},{rootMargin:'100% 0px'});
preload.observe(aircraft);

// A fully clipped photo can stay lazy until the first frame of its reveal.
const preloadServices = new IntersectionObserver(entries => {
  if (!entries.some(entry=>entry.isIntersecting)) return;
  preloadServices.disconnect();
  for (const img of services.querySelectorAll('img')) img.loading = 'eager';
},{rootMargin:'100% 0px'});
preloadServices.observe(services);

const preloadCargo = new IntersectionObserver(entries => {
  if (!entries.some(entry=>entry.isIntersecting)) return;
  preloadCargo.disconnect();
  for (const img of baggage.querySelectorAll('img')) img.loading = 'eager';
},{rootMargin:'100% 0px'});
preloadCargo.observe(specs);

function activate(items,index) {
  items.forEach((el,i) => {
    el.classList.toggle('active',i===index);
    el.classList.toggle('passed',i<index);
  });
}

// The same 16:9 photograph is visible through the split and in the profile.
// In the 1920 layout its final crop spans 48.46% of the original height.
function measureJetFrame() {
  const width = jetStage.clientWidth;
  const {left,width:w,height:h} = rect(cockpit);
  const start = Math.max(height,width*9/16);
  const portrait = stacked.matches && width<=height;
  const mobile = phone.matches && portrait;
  const detail = mobile ? 1.44 : portrait ? 1.84 : 1/.48462;
  // The AIRON lettering ends 0.35 image heights to the right of the nose.
  const end = Math.max(start*1.08, Math.min(h*detail,w*.89/.35));
  const inset = w*(mobile ? .14 : portrait ? .073 : .123);
  const noseX = left+Math.max(w*.07,Math.min(inset,w*.96-end*.35));
  const noseY = h*(mobile ? .5 : portrait ? .662 : .616);
  const [, , description, number] = profileParts;
  const gap = number.offsetLeft-description.offsetLeft-description.offsetWidth;
  const shift = Math.max(0, gap-width*.012);
  const line = factPanel.offsetTop + parseFloat(getComputedStyle(factPanel,'::before').top);
  return {width,start,end,left,shift,bottom:Math.max(0,height-h),
    x:Math.min(left,noseX-end*16/9*.1592), y:Math.min(0,noseY-end*.5564),
    line,gutter:factPanel.offsetLeft};
}

// Fill the rule from its first visible pixel until the studio handoff.
const factsEnd = .71;
function renderFacts(top, travel, visible) {
  const entry = reduced.matches ? innerHeight-jetFrame.line : 0;
  const progress = range(-top, -entry, travel*factsEnd);
  factPanel.classList.toggle('shown',visible);
  factPanel.style.setProperty('--progress',progress);
  activate(facts,Math.min(facts.length-1,Math.floor(progress*facts.length)));
}

// Open the studio through the statistics rule. The second opening starts
// at the top and meets the rising edge above the centre of the aircraft.
function revealStudio(p) {
  const {line,gutter} = jetFrame;
  const t = range(p,.77,1);
  factPanel.style.setProperty('--bleed',gutter*smooth(range(p,.735,.77))+'px');
  factPanel.style.setProperty('--label-opacity',1-smooth(range(p,factsEnd,.77)));
  factPanel.style.opacity = 1-smooth(range(t,.17,.48));
  if (t===0 || t===1) {
    night.style.clipPath = t===0 ? '' : 'inset(100% 0 0)';
    return;
  }
  const meet = Math.min(height*.345,line*.6);
  const top = meet*smooth(range(t,.21,1));
  const spread = (line-meet)*smooth(t);
  const upper = line-spread;
  const lower = line+spread+(height-line)*smooth(range(t,.21,.62));
  // Both remaining dark bands share one canvas and camera.
  const right = jetFrame.width+2;
  night.style.clipPath = lower>=height
    ? `inset(${top}px 0 ${height-upper}px)`
    : `polygon(-2px ${top||-2}px,${right}px ${top||-2}px,${right}px ${upper}px,-2px ${upper}px,
               -2px ${lower}px,${right}px ${lower}px,${right}px ${height+2}px,-2px ${height+2}px)`;
}

function renderJet(box) {
  const top = box.top;
  const travel = box.height-height-(reduced.matches ? 0 : height);
  const p = clamp(-top/travel);
  const remaining = reduced.matches ? 2 : (box.bottom-height)/height;
  const zoom = reduced.matches ? 1 : smooth(range(remaining,1.88,.22));
  const dock = reduced.matches ? 1 : smooth(range(remaining,1,.22));
  const f = jetFrame;
  // The rising white panel uncovers the bottom of the figures first.
  renderFacts(top,travel,reduced.matches ? top+f.line < innerHeight : top < f.line);
  const h = f.start+(f.end-f.start)*zoom;
  const x = (f.width-h*16/9)*.1592*(1-dock) + f.x*dock;
  const y = Math.max(height-f.bottom*dock-h,(height-h)*.5*(1-dock) + f.y*dock);
  studio.style.translate = (x-f.left)+'px '+y+'px';
  studio.style.scale = h/height;
  cockpit.classList.toggle('framing',dock<1);
  cockpit.style.setProperty('--left',-f.left*(1-dock)+'px');
  cockpit.style.setProperty('--bottom',-f.bottom*(1-dock)+'px');
  cockpit.style.setProperty('--dock',dock);
  jetStage.style.visibility = !reduced.matches && p>=1 ? 'hidden' : '';
  if (top>=height*1.3 || box.bottom<=0) {
    orbit?.(0,false,0);
    return;
  }
  // Start the camera as the manifesto lifts. A single curve keeps the turn
  // continuous through top=0 without advancing the facts or studio reveal.
  const phase = smooth(range(-top,-height,travel*.79));
  const lock = reduced.matches ? 0 : smooth(range(p,.62,.78));
  const angle = innerWidth < height ? .265 + phase*.30 + lock*.435 : phase;
  orbit?.(reduced.matches ? .5 : angle,p<1,reduced.matches ? 0 : 1-lock,
    {x,y,width:h*16/9,height:h,mix:lock,line:f.line});
  revealStudio(reduced.matches ? 0 : p);
  const dx = (x+h*8/9-f.width/2)*lock;
  const dy = (y+h/2-height/2)*lock;
  const scale = 1+lock*(h/Math.min(height,f.width*9/16)-1);
  fallback.style.transform = lock ? `translate(${dx}px,${dy}px) scale(${scale})` : '';
}

// Swap both masked labels together once the baggage photo clears the centre.
const cabinTitleAt = .38;
let cabinProgress, lastCabinFrame;
function renderCabin(box) {
  const visible = box.top < height && box.bottom > 0;
  const overlap = !phone.matches && !reduced.matches;
  cabin.classList.toggle('in-view',visible);
  cabin.classList.toggle('filled',Math.round(box.top)<=0);
  if (!visible) {
    if (overlap && box.top>=height) activate(dimensions,-1);
    cabinProgress = undefined;
    return;
  }
  const lead = height*.22;
  const travel = box.height-height+lead;
  const entry = overlap ? (lead-height)/travel : 0;
  const target = Math.min(1,Math.max(entry,(lead-box.top)/travel));
  const now = performance.now();
  let p = target;
  // Soften mouse-wheel steps without delaying jumps from the menu.
  if (!reduced.matches && cabinProgress!==undefined && Math.abs(target-cabinProgress)<.35) {
    const dt = Math.min(36,now-lastCabinFrame);
    const lag = (cabinProgress-target)*Math.exp(-dt/75);
    if (Math.abs(lag)>.0001) {
      p += lag;
      queue();
    }
  }
  cabinProgress = p;
  lastCabinFrame = now;
  const waiting = !reduced.matches && box.top>height*(overlap ? cabinTitleAt : .6);
  activate(dimensions,waiting ? -1 : p<.46 ? 0 : 1);
  if (reduced.matches) return;

  // The second pair follows the first without resetting either column.
  dimensions.forEach((slide,i)=>{
    const left = i*.355;
    const right = .05+i*.37;
    let down = range(p,left,left+.5);
    let up = range(p,right,right+.58);
    if (i===0 && overlap && p<lead/travel) {
      // Meet the existing column positions exactly when Cabin reaches the top.
      const enter = range(p,entry,lead/travel);
      down = enter*range(lead/travel,left,left+.5);
      up = enter*range(lead/travel,right,right+.58);
    } else if (i===0 && phone.matches) {
      down = Math.max(.18,down);
    }
    slide.style.setProperty('--down',down);
    slide.style.setProperty('--up',up);
  });
}

function renderProfileTitle(p) {
  // Reveal P, C, the description and 24 in sequence as the photo settles.
  const t = reduced.matches ? 1 : range(p,-.44,0);
  profileParts.forEach((part,i)=>{
    const reveal = smooth(range(t,i*.13,i*.13+.51));
    part.style.opacity = reveal===1 ? '' : reveal;
    part.style.translate = reveal===1 ? '' : '0 '+(1-reveal)*22+'px';
  });
  profileTitle.style.setProperty('--offset',-jetFrame.shift*(1-smooth(range(t,.46,1)))+'px');
}

function dockProfileTitle(progress,cabinTop) {
  // Finish the move, dash and caption before the passenger rows start rolling in.
  const dock = reduced.matches ? Number(progress===1) : smooth(range(progress,.14,.78));
  slides[0].classList.toggle('docking',dock>0);
  specHeading.hidden = dock===0 || cabinTop<=40;
  if (specHeading.hidden) return;

  specHeading.style.setProperty('--dash',reduced.matches ? 1 : smooth(range(progress,.78,.96)));
  specHeading.style.setProperty('--caption',reduced.matches ? 1 : smooth(range(progress,.72,.96)));
  specHeading.style.setProperty('--shade',.65*dock);
  const tagline = profileParts[2];
  tagline.style.opacity = reduced.matches ? 0 : 1-smooth(range(progress,.14,.4));
  if (dock===1) {
    dockWords.forEach(word=>word.style.transform='');
    return;
  }

  // Start the fixed header words at the profile's actual size and position.
  // Measure their parent so the previous frame's transforms never feed back.
  const target = rect(specModel);
  const scale = parseFloat(getComputedStyle(profileWords[0]).fontSize) / parseFloat(getComputedStyle(specModel).fontSize);
  const origins = profileWords.map(rect);
  const rise = target.top + target.height/2 - (origins[0].top + origins[0].height/2);
  // In stacked layouts PC starts below the logo. Clear it before moving into its row.
  const lead = Math.max(0,target.left-origins[0].left)*smooth(range(dock,.25,.7));
  dockWords.forEach((word,i)=>{
    const dx = origins[i].left + lead - target.left - word.offsetLeft;
    word.style.transform = `translate(${dx*(1-dock)}px,${-rise*(1-dock)}px) scale(${1+(scale-1)*(1-dock)})`;
  });
  tagline.style.translate = '0 '+rise*dock+'px';
}

function renderCargo(cabinTop) {
  // Count back from the cabin handoff, leaving the empty hold and final exit intact.
  const remaining = cabinTop - cargoPin;
  const progress = reduced.matches
    ? clamp(1 - cabinTop / (phone.matches ? height + cargoHeight : height*.54))
    : clamp(1 - remaining / cargoSpan);
  // Zero is the empty bay. Each stop is solid, even if scrolling stops mid-switch.
  const index = Math.min(loads.length, Math.floor(progress * (loads.length + 1)));
  if (index === cargoIndex) return;
  cargoIndex = index;
  loads.forEach((image,i)=>image.classList.toggle('current',i+1===index));
}

function renderSpecs(cabinTop) {
  const box = rect(specs);
  const p = -box.top/height;
  renderProfileTitle(p);
  // Start docking and both slide changes only after the cover has held.
  const travel = Math.max(0,-box.top-introHold*height);
  // The stacked phone layout brings the first measurement into view sooner.
  const passengerAt = phone.matches ? Math.min(slides[0].offsetHeight*.51,height*.24) : height*.51;
  const progress = clamp(travel/passengerAt);
  const ready = progress===1;
  renderCargo(cabinTop);
  if (!phone.matches) {
    const step = !ready?0:travel<1.46*height?1:2;
    const lift = reduced.matches ? 0 : clamp(1-cabinTop/height);
    specStage.style.setProperty('--lift',lift);
    activate(slides,!reduced.matches && cabinTop<=height*cabinTitleAt ? slides.length : step);
  } else {
    slides.forEach(el=>el.classList.remove('passed','active'));
    const passengerTop = rect(passengerTitle).top;
    passengerTitle.classList.toggle('shown',ready && passengerTop<height);
    // Clear the fixed brand row before the baggage panel stops beneath it.
    passengerTitle.style.opacity = smooth(range(passengerTop,18,78));
  }
  dockProfileTitle(progress,cabinTop);
}

// Figma 317:10208: the sides stay at the viewport edges. The 731px tall
// bow tie has a 20px join and reaches 2533px on a 1080px stage.
function introClip(progress) {
  if (progress === 1) return 'none';
  const span = 50 * (2533/1080) * smooth(range(progress,0,.76));
  const edge = 50-span;
  const neck = (50-span*20/731) * (1-smooth(range(progress,.7,1)));
  return `polygon(0 ${edge}%, 50% ${neck}%, 100% ${edge}%, 100% ${100-edge}%, 50% ${100-neck}%, 0 ${100-edge}%)`;
}

function reveal(intro, isGeo) {
  const {node,mask,caption} = intro;
  const box = rect(node);
  const p = -box.top/height;
  if (box.bottom<0) return 1;
  if (!isGeo) {
    // The last cabin photo clears the viewport at p = 0. Crossfade in place.
    const fade = reduced.matches ? 1 : smooth(range(p,0,.16));
    cabin.style.setProperty('--width-offset',Math.max(0,-box.top)+'px');
    cabin.style.setProperty('--width-opacity',1-fade);
    mask.style.opacity = fade;
  }
  if (box.top>height) return 0;
  const open = reduced.matches ? 1 : range(p,isGeo ? 0 : .03,.48);
  // Keep the original entrance and use the extra pinned distance for reading.
  const exit = p - introHold;
  const shrink = reduced.matches || !isGeo ? 0 : smooth(range(exit,.78,1.46));
  mask.style.clipPath = introClip(open);
  node.classList.toggle('opening',open<1);
  const opacity = reduced.matches ? 1 : 1-range(exit,.68,isGeo ? .79 : .74);
  if (phone.matches && !isGeo) node.style.setProperty('--panel-opacity',smooth(range(open,.7,1))*opacity);
  mask.classList.toggle('zoom',open>0 && !reduced.matches);
  const targetWidth = phone.matches?.646:.49;
  mask.style.left = mask.style.right = (50*(1-targetWidth)*shrink)+'%';
  if (isGeo) {
    mask.style.setProperty('--shrink',shrink);
    mask.firstElementChild.style.transform = 'scale('+(1-shrink*.08/1.3)+')';
  }
  caption.classList.toggle('shown',open>.96);
  caption.style.opacity = opacity;
  return shrink;
}

let wipe, lastWipeFrame;
function renderTransfer() {
  if (reduced.matches) {
    wipe = undefined;
    return rect(transferScene).top < 36;
  }
  const scene = rect(transferScene);
  const travel = scene.height/2;
  const target = clamp(1+(height-scene.bottom)/travel);
  const now = performance.now();
  // Dampen wheel steps, but follow jumps to another section immediately.
  let next = target;
  if (wipe!==undefined && Math.abs(wipe-target)<.55) {
    const dt = Math.min(50,now-lastWipeFrame);
    const lag = (wipe-target)*Math.exp(-dt/90);
    if (Math.abs(lag)*travel>.25) {
      next += lag;
      queue();
    }
  }
  lastWipeFrame = now;
  if (wipe!==next) comfort.style.setProperty('--wipe',next);
  wipe = next;
  return Math.min(height,scene.bottom)-wipe*travel < 36;
}

function gallery(shrink) {
  if (phone.matches) {
    labels.style.opacity=reduced.matches ? 1 : range(shrink,.8,1);
    if (reduced.matches) return;
    // On phones each name moves with its photo and enters independently.
    for (const country of countries) {
      const box = rect(country);
      country.classList.toggle('active',shrink>=.94 && box.bottom>0 && box.top<innerHeight-box.height*.65);
    }
    return;
  }
  const box = rect(geo);
  const first = rect(intros[1].mask);
  const second = rect(whale);
  const third = rect(rice);
  const mid = height*.5;
  const show = (shrink>.7 || reduced.matches && first.bottom<height) && box.bottom>mid && box.top<0;
  labels.style.opacity = show ? (reduced.matches?1:range(shrink,.7,1))*range(box.bottom,mid,mid+60) : 0;
  if (!show || (!reduced.matches && shrink<.94)) {
    activate(countries,-1);
    return;
  }
  const [iceland,australia,china] = countries;
  const icelandTop = reduced.matches ? mid : rect(iceland).top;
  const current = third.top <= rect(australia).top ? (second.bottom<rect(china).top ? 2 : -1) :
    second.top <= icelandTop ? 1 : 0;
  activate(countries,current);
}
// Only the entry wipe is timed. Dining's size follows scroll position directly.
let enteredAt = -Infinity, lastServiceFrame = 0, serviceScroll = 0;
function renderServices() {
  if (reduced.matches) return;
  const box = rect(services);
  const p = -box.top/height;
  const now = performance.now();
  const active = services.classList.contains('entered');
  const entered = p > (active ? .18 : .33);
  const target = Math.max(0,Math.min(p-1.55,2.6));
  if (entered!==active) {
    // Restoring a position inside Pets should not replay the entry wipe.
    const skip = p>=.65;
    services.classList.toggle('skip-entry',skip);
    services.classList.toggle('entered',entered);
    transfer.classList.toggle('passed',entered);
    enteredAt = skip ? -Infinity : now;
    serviceScroll = target;
    if (!entered) {
      services.style.setProperty('--dining-shrink',0);
      diningCopy.classList.remove('shown');
      petsCopy.classList.remove('shown');
    }
  }
  if (!entered) {
    if (p > -1 && now-enteredAt < 1050) queue();
    return;
  }
  if (box.bottom<=0) return;
  // Hold full frame after Transfer, then leave room to read before Pets enters.
  const shrink = smooth(range(p,.65,1.25));
  services.style.setProperty('--dining-shrink',shrink);
  const dt = Math.min(60,now-lastServiceFrame);
  lastServiceFrame = now;
  if (shrink<1 || p>=4.3 || Math.abs(target-serviceScroll)<.001) {
    serviceScroll = target;
  } else {
    serviceScroll += (target-serviceScroll)*(1-Math.exp(-dt/110));
  }
  if (now-enteredAt<1050 || serviceScroll!==target) queue();

  const handoff = smooth(range(serviceScroll,0,1));
  const expand = smooth(range(serviceScroll,1.7,2.6));
  services.style.setProperty('--handoff',handoff);
  // Offset the two photos most at mid-scroll, returning to the original margins at both ends.
  services.style.setProperty('--cross',4*handoff*(1-handoff));
  services.style.setProperty('--expand',expand);
  diningCopy.classList.toggle('shown',shrink>.88 && handoff<.12);
  petsCopy.classList.toggle('shown',handoff>.84 && expand<.08);
}
function headerColor(title) {
  const mark = rect(header.firstElementChild);
  const layers = document.elementsFromPoint(mark.left+mark.width/2,mark.top+mark.height/2);
  // Ignore earlier pinned photos behind opaque sections.
  const opaque = layers.findIndex(el=>el===world || el===serviceStage || el===cabin);
  if (opaque!==-1) layers.length = opaque+1;
  const image = layers.some(el=>el.matches('.window,.photo,.cabin .window img') || el===jetStage);
  const ink = !image && layers.some(el=>el===specStage || el.matches('.light,.intro.opening') || phone.matches && el.matches('.transfer'));
  header.classList.toggle('large',scrollY<=0 || final.classList.contains('shown'));
  header.classList.toggle('ink',!!ink);
  header.classList.toggle('light-menu',!layers.includes(jetStage) && layers.some(el=>el.matches('.manifesto,.cabin') || !image && el.matches('.service-stage,#geography .intro.opening')));
  const label = $('.section-title');
  if (label.textContent!==title) label.textContent=title;
}
// Let the browser follow the initial fragment or restore scroll before
// replacing the URL. Only deliberate menu jumps add a history entry.
let sectionSyncReady = document.readyState === 'complete';
function syncSection(aircraftBox, geoBox) {
  if (!sectionSyncReady || menu.open || contact.open) return;
  const middle = height / 2;
  // The two masked covers still show the previous section at top = 0.
  const cover = reduced.matches ? middle : -.2 * height;
  // The light studio becomes visible before the specs section reaches the top.
  const jetsVisible = reduced.matches
    ? rect(specs).top <= middle
    : -aircraftBox.top >= .89 * (aircraftBox.height - 2 * height);
  // Keep the current menu anchor through all intermediate scenes.
  let section = hero;
  if (geoBox.top <= cover) section = geo;
  else if (rect(comfort).top <= cover) section = comfort;
  else if (jetsVisible) section = specs;
  const hash = '#' + section.id;
  if (location.hash !== hash) history.replaceState(history.state, '', hash);
}

function render() {
  raf=0;
  // The page is moving as a single frame. Its transformed bounds aren't
  // scroll positions for the individual section animations.
  if (menu.open && !menu.classList.contains('positioning')) return;
  if (!reduced.matches && scrollY<=height*1.2) {
    hero.firstElementChild.style.transform='translateY('+(scrollY*.28)+'px)';
  }
  const aircraftBox = rect(aircraft);
  renderJet(aircraftBox);
  renderWorld();
  const cabinBox = rect(cabin);
  renderSpecs(cabinBox.top);
  let title = '';
  renderCabin(cabinBox);
  reveal(intros[0],false);
  const transferAtTop = renderTransfer();
  renderServices();
  gallery(reveal(intros[1],true));
  const geoBox = rect(geo);
  // Fade the pinned photo as the two triangles open in the same viewport.
  const petOpacity = reduced.matches ? 1 : 1-smooth(range(-geoBox.top/height,0,.36));
  pets.style.setProperty('--pet-opacity',petOpacity);
  if (transferAtTop && rect(pets).bottom>36 && !phone.matches && petOpacity>.65) {
    if (!stacked.matches || rect(dining).top>36 || rect(pets).top<36) title='Comfort & Amenities';
  }
  if (geoBox.top < -height*(.86+introHold) && geoBox.bottom>36) title='Geography';
  headerColor(title);
  const end = rect(final);
  renderDestinations(end);
  renderFinal(end);
  syncSection(aircraftBox, geoBox);
}

function renderFinal(end) {
  const active = final.classList.contains('active');
  const enter = end.bottom<=innerHeight+1 || (reduced.matches ? end.top < 2 : wipeReady(end.top,active));
  if (enter===active) return;
  worldwide.classList.toggle('passed',enter);
  final.classList.toggle('active',enter);
  if (!enter) {
    final.classList.remove('shown');
    return;
  }
  // Let the image finish covering the map even if scrolling has stopped.
  const show = () => {
    final.classList.add('shown');
    queue();
  };
  const wipe = finalStage.getAnimations().find(a=>a.transitionProperty==='clip-path');
  if (wipe) wipe.finished.then(show,()=>{});
  else show();
}

function renderDestinations(end) {
  if (reduced.matches) return;
  const box = rect(worldwide);
  if (box.top >= innerHeight || box.bottom <= 0) return;

  let reveal;
  if (phone.matches) {
    const field = rect(placeField);
    const title = rect(worldwide.querySelector('h2'));
    const titleVisible = smooth(range(title.bottom,36,36+title.height));
    destinationLines.forEach((line,i) => {
      const alpha = smooth(range((innerHeight-title.top)/title.height, i*.27, i*.27+.65));
      line.style.setProperty('--alpha',alpha*titleVisible);
    });
    reveal = range(field.top/innerHeight,.94,.24);
    // Continue highlighting the remaining cities while the map is pinned.
    const centre = innerHeight*.48;
    const remaining = Math.max(0,rect(cityNames.at(-1)).top-centre);
    const focusY = centre + remaining*range(-end.top/height,0,wipeAt);
    for (const city of cityNames) {
      const distance = Math.abs(rect(city).top-focusY)/innerHeight;
      city.style.setProperty('--focus',Math.max(.12,1-distance*3.9));
    }
  } else {
    // Stagger the starts but keep the whole phrase in frame around y = .55.
    const y = -box.top/height;
    destinationLines.forEach((line,i) => {
      const travel = range(y,-.34+i*.22,i===2 ? 1.36 : 1.23);
      line.style.setProperty('--travel',travel);
      line.style.setProperty('--alpha',1-.9*range(travel,.32,.92));
    });
    reveal = range(y,1.26,3.16);
  }
  placeSequence.forEach((place,i) => {
    const start = .9*i/(placeSequence.length-1);
    const opacity = smooth(range(reveal,start,start+.1));
    if (opacity !== place.lastReveal) {
      place.style.setProperty('--reveal',opacity);
      place.lastReveal = opacity;
    }
  });
}

function layoutPlaces() {
  const width = placeField.clientWidth;
  const fieldHeight = placeField.clientHeight;
  const occupied = [];
  // Keep the larger city names closest to their coordinates. Place neighbours
  // in the nearest free row, moving sideways only where space is tight.
  placeSequence.forEach(place => {
    const w = place.offsetWidth;
    const h = place.offsetHeight;
    const longitude = (+place.dataset.lon + 160) / 345;
    const latitude = (72 - +place.dataset.lat) / 121;
    const wantedX = longitude * (width - w);
    const wantedY = latitude * (fieldHeight - h);
    let best;
    for (let y = 0; y <= fieldHeight - h; y += h + 4) {
      const row = occupied.filter(box => box.bottom + 3 > y && box.y - 3 < y + h);
      for (const x of [wantedX, 0, width - w, ...row.flatMap(box => [box.right + 10, box.x - w - 10])]) {
        if (x < 0 || x + w > width || row.some(box => x < box.right + 9 && x + w > box.x - 9)) continue;
        const cost = 1.6 * (x - wantedX) ** 2 + (y - wantedY) ** 2;
        if (!best || cost < best.cost) best = { x, y, cost };
      }
    }
    // On exceptionally small windows leave out a label that cannot fit.
    place.style.visibility = best ? '' : 'hidden';
    if (!best) return;
    occupied.push({ x: best.x, y: best.y, right: best.x + w, bottom: best.y + h });
    place.style.setProperty('--place-x', best.x + 'px');
    place.style.setProperty('--place-y', best.y + 'px');
  });
}


function resize() {
  height=night.offsetHeight || innerHeight;
  measureWorldExit();
  worldwide.style.setProperty('--map-stop',height-worldwide.offsetHeight+'px');
  for (const copy of [diningCopy,petsCopy]) {
    copy.parentElement.style.setProperty('--copy-height',copy.offsetHeight+'px');
  }
  introHold=parseFloat(getComputedStyle(body).getPropertyValue('--intro-hold')) || 0;
  cargoSpan = parseFloat(getComputedStyle(specs).getPropertyValue('--cargo-span')) * height;
  cargoHeight = baggage.offsetHeight;
  cargoPin = phone.matches ? cargoHeight + (parseFloat(getComputedStyle(baggage).top)||0) : height*1.48;
  if (!phone.matches) passengerTitle.style.opacity = '';
  jetFrame=measureJetFrame();
  if (menu.open) layoutMenu();
  if (contact.open && contact.classList.contains('from-hero')) positionHeroForm();
  layoutPlaces();
  queue();
}
reduced.addEventListener('change',()=>{
  body.classList.toggle('motion',!reduced.matches);
  if (reduced.matches) {
    worldFirst.style.translate = '';
    [worldFirst,...worldFaders].forEach(el=>el.style.removeProperty('opacity'));
  }
  if (reduced.matches) video.pause();
  resize();
});
window.addEventListener('scroll',queue,{passive:true});
document.addEventListener('transitionend', event=>{
  if (event.target.matches('.window')) queue();
});
window.addEventListener('resize',resize);
window.addEventListener('pageshow',()=>{
  sectionSyncReady = true;
  resize();
});
document.fonts.ready.then(resize);
resize();


// Native dialogs provide a focus trap and restore focus to the opener.
const trigger = $('header .switch');
const form = $('form');
const confirmation = $('.confirmation');
const preview = $('.preview');
const bookingLine = $('.booking-line');
const searchEase = 'cubic-bezier(.14, 1, .34, 1)';

function layoutMenu() {
  const inset = menuPicture.offsetLeft;
  body.style.setProperty('--page-y',scrollY+'px');
  body.style.setProperty('--menu-y',menuPicture.offsetTop+'px');
  body.style.setProperty('--menu-scale',1-2*inset/menu.clientWidth);
  body.style.setProperty('--menu-scroll',-menu.scrollTop+'px');
}
menu.addEventListener('scroll',()=>{
  body.style.setProperty('--menu-scroll',-menu.scrollTop+'px');
},{passive:true});

function openMenu() {
  if (menu.open) return;
  menu.showModal();
  menu.scrollTop=0;
  layoutMenu();
  trigger.setAttribute('aria-expanded','true');
  // Commit both starting positions before triggering the shared transition.
  rect($('main'));
  menu.classList.add('open');
}

function positionHeroForm() {
  // The white panel begins 2px below the CTA's top in the desktop layout.
  contact.style.setProperty('--book-top',rect(hero.querySelector('.book')).top+2+'px');
}

async function openBooking(button) {
  if (contact.open) return;
  bookingStep(form);
  contact.classList.toggle('from-hero',hero.contains(button));
  if (hero.contains(button)) positionHeroForm();
  const bottom = rect(button).bottom - parseFloat(getComputedStyle(button,'::after').bottom);
  contact.showModal();
  contact.scrollTop=0;
  const start = rect(button);
  const panel = rect(form);
  contact.classList.add('opening');

  if (!reduced.matches) {
    // Keep the original edge fixed, including the left-aligned mobile menu CTA.
    bookingLine.hidden=false;
    const thickness = bookingLine.offsetHeight;
    const top = bottom - thickness;
    bookingLine.style.top=top+'px';
    bookingLine.style.left=panel.left+'px';
    bookingLine.style.width=panel.width+'px';
    const expand = bookingLine.animate([
      {transform:'translateX('+(start.left-panel.left)+'px) scaleX('+start.width/panel.width+')'},
      {transform:'translateX(0px) scaleX(1)'}
    ],{duration:460,easing:'cubic-bezier(.7,0,.3,1)'});
    try { await expand.finished; } catch { return; }
    bookingLine.hidden=true;
    if (!contact.classList.contains('opening')) return;

    // Reveal from the underline even when the sheet must fit a short screen.
    const box = rect(form);
    const inset = Math.max(0,Math.min(top-box.top,box.height-thickness));
    const shift = top-box.top-inset;
    const duration = phone.matches ? 1250 : 750;
    form.animate([
      {clipPath:'inset('+inset+'px 0 '+(box.height-thickness-inset)+'px 0)',transform:'translateY('+shift+'px)'},
      {clipPath:'inset(0px 0 0px 0)',transform:'translateY(0px)'}
    ],{duration,easing:searchEase});
    contact.querySelector('.close').animate([{opacity:0},{opacity:1}],{
      duration:300,delay:duration*.25,fill:'backwards'
    });
  }
  contact.classList.replace('opening','open');
  contact.querySelector('.close').focus({preventScroll:true});
}

async function dismiss(dialog) {
  if (!dialog.open || dialog.classList.contains('switching')) return;
  dialog.classList.remove('open','opening');
  if (dialog===contact) {
    if (!confirmation.hidden) form.reset();
    bookingLine.getAnimations().forEach(animation=>animation.cancel());
    bookingLine.hidden=true;
  }
  if (dialog===menu) trigger.setAttribute('aria-expanded','false');
  const transitions = dialog.firstElementChild.getAnimations();
  await Promise.allSettled(transitions.map(a=>a.finished));
  if (!dialog.classList.contains('open')) {
    dialog.close();
    if (dialog===contact) dialog.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
    else queue();
  }
}
trigger.addEventListener('click',openMenu);
for (const dialog of [menu,contact]) {
  dialog.querySelector('.close').addEventListener('click',()=>dismiss(dialog));
  dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss(dialog)});
  dialog.addEventListener('click',event=>{if(event.target===dialog)dismiss(dialog)});
}
function positionSection(target) {
  // Measure and render in page coordinates, then restore the scaled preview before paint.
  menu.classList.add('positioning');
  const top = scrollY + rect(target).top - parseFloat(getComputedStyle(target).scrollMarginTop);
  if (location.hash !== '#'+target.id) history.pushState(null,'','#'+target.id);
  window.scrollTo({top,behavior:'instant'});
  layoutMenu();
  cancelAnimationFrame(raf);
  render();
  // The modal makes the page inert during hit testing.
  header.classList.toggle('ink',target===specs && !stacked.matches);
  menu.classList.remove('positioning');
  rect(target);
}

async function selectSection(target) {
  if (!menu.classList.contains('open') || menu.classList.contains('switching')) return;
  menu.classList.add('switching');
  preview.classList.remove('visible');
  try {
    if (reduced.matches) {
      positionSection(target);
    } else if (document.startViewTransition) {
      await document.startViewTransition(()=>positionSection(target)).finished;
    } else {
      // Older browsers can fade the preview in place before lifting it.
      const fade = $('main').animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});
      await fade.finished;
      positionSection(target);
      fade.reverse();
      await fade.finished;
      fade.cancel();
    }
  } finally {
    menu.classList.remove('switching','positioning');
    dismiss(menu);
  }
}

for (const link of all('#menu a[href^="#"]')) {
  link.addEventListener('click',event=>{
    event.preventDefault();
    selectSection($(link.hash));
  });
  if (link.dataset.image) {
    link.addEventListener('pointerenter',()=>{
      if (!menu.classList.contains('open') || menu.classList.contains('switching')) return;
      preview.src='assets/media/'+link.dataset.image+'-sm.webp';
      preview.classList.add('visible');
    });
    link.addEventListener('pointerleave',()=>preview.classList.remove('visible'));
  }
}
for (const button of all('.book')) button.addEventListener('click',()=>openBooking(button));
$('.privacy').addEventListener('click',event=>{
  const policy=$('#policy');
  policy.hidden=!policy.hidden;
  event.currentTarget.setAttribute('aria-expanded',String(!policy.hidden));
});
function validate(input) {
  const value=input.value.trim();
  let message='';
  if (input.type==='checkbox') {
    if (!input.checked) message='Please accept the privacy policy';
  } else if (!value) message='Please, fill the field';
  else if (input.type==='email' && !input.validity.valid) message='Enter a valid email address';
  else if (input.type==='tel' && (!/^[+\d() .-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g,'')))) {
    message='Enter a valid phone number';
  }
  input.setAttribute('aria-invalid',String(!!message));
  document.getElementById(input.getAttribute('aria-describedby')).textContent=message;
  return !message;
}
form.addEventListener('input',event=>{
  if (event.target.getAttribute('aria-invalid')==='true') validate(event.target);
});

function bookingStep(step) {
  form.inert = step!==form;
  confirmation.hidden = step!==confirmation;
  const title = step.querySelector('h2');
  contact.setAttribute('aria-labelledby',title.id);
  if (contact.open) {
    contact.scrollTop=0;
    (step===form ? form.querySelector('input') : title).focus({preventScroll:true});
  }
}

$('.edit-request').addEventListener('click',()=>bookingStep(form));

form.addEventListener('submit',event=>{
  event.preventDefault();
  const invalid = all('form input').filter(input=>!validate(input));
  if (invalid.length) {
    invalid[0].focus();
    return;
  }
  const data = new FormData(form);
  const message = ['Name: '+data.get('name'),'Email: '+data.get('email'),'Phone: '+data.get('phone')].join('\r\n');
  $('#policy').hidden=true;
  $('.privacy').setAttribute('aria-expanded','false');
  bookingStep(confirmation);
  // mailto hands off a draft to the mail app and provides no delivery status.
  location.href='mailto:hello@aironjets.com?subject=Flight%20request&body='+encodeURIComponent(message);
});
