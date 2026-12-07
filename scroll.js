const root = document.documentElement;
const hero = document.querySelector('.hero');
const heroFilm = hero.querySelector('.hero-film');
const story = document.querySelector('.story');
const header = document.querySelector('header');
const brand = document.querySelector('.brand');
const jet = document.querySelector('.your-jet');
const awaits = document.querySelector('.awaits');
const menu = document.querySelector('.menu');
const aircraft = document.querySelector('.aircraft');
const film = document.querySelector('.aircraft-film');
const model = document.querySelector('.model-scene');
const comfort = document.querySelector('.comfort');
const services = document.querySelector('.services');
const geography = document.querySelector('.geography');
const irelandCaption = geography.querySelector('.ireland');
const worldwide = document.querySelector('.worldwide');
const jetChoice = document.querySelector('.jet-choice');
const choicePhoto = jetChoice.querySelector('.jet-choice-photo');
const placeField = worldwide.querySelector('.place-labels');
const places = [...placeField.children];
const transferWindow = services.querySelector('.transfer-window');
const transfer = services.querySelector('.transfer');
const diningPhoto = services.querySelector('.dining .service-photo');
const petsPhoto = services.querySelector('.pets .service-photo');
const photoHeader = document.createElement('div');
photoHeader.className = 'photo-header';
photoHeader.setAttribute('aria-hidden', 'true');
photoHeader.hidden = true;
const whiteBrand = document.createElement('span');
whiteBrand.className = 'brand';
whiteBrand.append(brand.querySelector('.light').cloneNode(true));
photoHeader.append(whiteBrand, header.querySelector('.service-header-label').cloneNode(true));
header.insertBefore(photoHeader, menu);
const specPanel = document.querySelector('.spec-panel');
const modelWords = [...model.querySelectorAll('.model-title h2 span')];
const dockWords = [...specPanel.querySelectorAll('.spec-model > span:not(.model-dash)')];
const metrics = [...document.querySelectorAll('.metric')];
const specReadings = [...specPanel.querySelectorAll('.capacity, .cabin-dimension')];
const stills = metrics.map(metric => getComputedStyle(metric).getPropertyValue('--view'));
const headings = [...document.querySelectorAll('#world-title > span')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const letters = [];
for (const line of document.querySelectorAll('#world-title > span')) {
  const fragment = document.createDocumentFragment();
  for (const character of line.textContent) {
    if (character === ' ') {
      fragment.append(' ');
    } else {
      const span = document.createElement('span');
      span.textContent = character;
      fragment.append(span);
      letters.push(span);
    }
  }
  line.replaceChildren(fragment);
}

function progress(value, start, end) {
  return Math.max(0, Math.min(1, (value - start) / (end - start)));
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

// The covered photo travels 8px up for every 100px of the incoming wipe.
const coveredPhotoRatio = .08;

function renderReadings(readings, position) {
  readings.forEach((reading, index) => {
    const offset = index - position;
    // Leave a short gap around the midpoint before showing the next pair.
    const fade = smooth(progress(Math.abs(offset), 0, .48));
    reading.style.setProperty('--reading-opacity', 1 - fade);
    reading.style.setProperty('--reading-y', Math.sign(offset) * fade * 10 + 'px');
  });
}

let height, storyTop, aircraftTop, travel, fullWidth, startInset, endInset;
let paths = [];
let modelStops, stageWidth, ruleLevel, railInset, modelTop, comfortTop;
let servicesTop, geographyTop, transferWindowHeight, diningPhotoHeight, diningPhotoWidth;
let irelandCaptionTop;
let dockingPath, numberEntryX, titleClearance;
let jetChoiceTop;
let heroPlaying = false;
let frame = 0;
function measure() {
  root.classList.toggle('motion', !reducedMotion.matches);
  height = hero.offsetHeight;
  storyTop = story.offsetTop;
  aircraftTop = aircraft.offsetTop;
  stageWidth = aircraft.clientWidth;
  if (!reducedMotion.matches) layoutPlaces();
  ruleLevel = parseFloat(getComputedStyle(aircraft).getPropertyValue('--rule-level'));
  railInset = metrics[0].querySelector('dt').offsetLeft / stageWidth * 100;
  modelTop = aircraftTop + model.offsetTop;
  comfortTop = aircraftTop + comfort.offsetTop;
  servicesTop = aircraftTop + services.offsetTop;
  geographyTop = aircraftTop + geography.offsetTop;
  irelandCaptionTop = irelandCaption.getBoundingClientRect().top - geography.getBoundingClientRect().top;
  jetChoiceTop = jetChoice.offsetTop;
  transferWindowHeight = transferWindow.offsetHeight;
  diningPhotoHeight = height * parseFloat(getComputedStyle(services).getPropertyValue('--photo-height')) / 100;
  diningPhotoWidth = stageWidth * parseFloat(getComputedStyle(services.querySelector('.dining')).getPropertyValue('--dining-width')) / 100;
  modelStops = measureModelCamera(stageWidth, height);
  model.style.removeProperty('--number-entry-x');
  dockingPath = modelWords.map((word, i) => {
    word.style.transform = '';
    const from = word.getBoundingClientRect();
    const to = dockWords[i].getBoundingClientRect();
    return {
      dx: to.left - from.left,
      dy: to.top - from.top,
      scale: parseFloat(getComputedStyle(dockWords[i]).fontSize) / parseFloat(getComputedStyle(word).fontSize)
    };
  });
  const number = modelWords[1].getBoundingClientRect();
  const tagline = model.querySelector('.model-title p').getBoundingClientRect();
  const gap = Math.max(6, stageWidth * .006);
  const stacked = getComputedStyle(modelWords[1].parentElement).flexDirection === 'column';
  const startX = stacked ? tagline.left : tagline.right + gap;
  numberEntryX = Math.min(0, startX - number.left);
  titleClearance = Math.max(modelWords[0].getBoundingClientRect().right, tagline.right,
    number.right + numberEntryX) + gap - model.getBoundingClientRect().left;
  const width = story.clientWidth;
  const titleSize = headings[0].offsetHeight;
  const compact = matchMedia('(max-width: 760px)').matches;
  const meetingX = compact ? (width - headings[0].offsetWidth) / 2 : width * 693 / 1924;
  const meetingY = height / 2 - titleSize * 1.05;
  paths = headings.map((line, i) => ({
    dx: meetingX - line.offsetLeft,
    dy: meetingY + i * titleSize * 1.10 - line.offsetTop
  }));

  const type = getComputedStyle(jet);
  const context = document.createElement('canvas').getContext('2d');
  context.font = [type.fontWeight, type.fontSize, type.fontFamily].join(' ');
  const space = context.measureText(' ').width;
  travel = Math.max(0, awaits.offsetLeft - jet.offsetLeft - jet.getBoundingClientRect().width - space);

  const style = getComputedStyle(root);
  fullWidth = parseFloat(style.getPropertyValue('--logo-full'));
  startInset = parseFloat(style.getPropertyValue('--logo-edge'));
  endInset = parseFloat(style.getPropertyValue('--header-edge'));
  render();
}

// The nose faces the camera at frame 50 of the supplied 24 fps film.
const noseFrame = 50;
const lastFrame = 120;
let desiredFrame = 0;
let filmRequested = false;
async function loadFilm() {
  filmRequested = true;
  // A local blob supports frame seeking even on hosts without byte-range requests.
  if (location.protocol !== 'file:') {
    try {
      const response = await fetch(film.src);
      if (!response.ok) throw new Error('Video unavailable');
      film.src = URL.createObjectURL(await response.blob());
    } catch {
      // The media element can still try its original URL directly.
    }
  }
  film.preload = 'auto';
  film.load();
}
function seekFilm() {
  if (reducedMotion.matches || film.readyState < 1 || film.seeking) return;
  const time = desiredFrame / 24;
  if (Math.abs(film.currentTime - time) > 1 / 48) film.currentTime = time;
}
film.addEventListener('loadeddata', () => {
  film.classList.add('ready');
  seekFilm();
});
film.addEventListener('seeked', seekFilm);
film.addEventListener('error', () => film.classList.remove('ready'));

function mix(from, to, fraction) {
  return from + (to - from) * fraction;
}

// Track the nose and the visible span of the jet across the two photographic crops.
function measureModelCamera(w, h) {
  const portrait = w <= h;
  const videoScale = (portrait ? Math.min : Math.max)(w / 864, h / 496);
  const videoWidth = 864 * videoScale;
  const videoHeight = 496 * videoScale;
  const filmTop = (h - videoHeight) * (portrait ? .5 : 1);
  const finalImageWidth = Math.max(w * 3806 / 1924, h * 2.16);
  return [
    { x: (w - videoWidth) / 2 + videoWidth * .16, y: filmTop + videoHeight * .558, span: videoWidth * .775 },
    { x: w * .084, y: h * .588, span: w * .953 },
    { x: w * .326, y: h * .620, span: Math.max(w * 1.25, h * 1.15) },
    { x: w * (portrait ? .53 : .574), y: h * .620, span: finalImageWidth * .8 }
  ];
}

function renderModel(position, reduced) {
  const band = reduced ? 1 : smooth(progress(position, 2.65, 3.23));
  const enlarge = reduced ? 1 : smooth(progress(position, 3.23, 3.99));
  const slide = reduced ? 1 : smooth(progress(position, 3.99, 4.81));
  const name = reduced ? 1 : smooth(progress(position, 4.35, 4.96));
  const fractions = [band, enlarge, slide];
  const camera = { ...modelStops[0] };
  fractions.forEach((fraction, i) => {
    for (const key of ['x', 'y', 'span']) camera[key] += (modelStops[i + 1][key] - modelStops[i][key]) * fraction;
  });

  const dark = modelStops[0];
  const scale = camera.span / dark.span;
  film.style.setProperty('--dark-camera', 'translate(' + (camera.x - dark.x * scale) + 'px,' +
    (camera.y - dark.y * scale) + 'px) scale(' + scale + ')');
  function photoTransform(noseX, noseY, span) {
    const width = camera.span / span;
    return 'translate(' + (camera.x - noseX * width) + 'px,' + (camera.y - noseY * width) +
      'px) scale(' + width / stageWidth + ')';
  }
  model.style.setProperty('--wide-camera', photoTransform(.1867, .355, .716));
  model.style.setProperty('--detail-camera', photoTransform(.15, .318, .8));
  model.style.setProperty('--detail-alpha', enlarge);
  const finalSplit = stageWidth * .5052;
  const split = finalSplit * slide;
  const room = reduced ? 1 : progress(split, titleClearance, finalSplit);
  model.style.setProperty('--model-name', Math.min(name, smooth(room)));
  model.style.setProperty('--number-entry-x', numberEntryX * (1 - room) + 'px');
  model.style.setProperty('--split', split + 'px');
  const top = mix(ruleLevel, 40.83, band) - 28.52 * enlarge - 12.31 * slide;
  const bottom = mix(100 - ruleLevel, 13.15, band) * (1 - enlarge);
  model.style.setProperty('--wipe-top', Math.max(0, top) + '%');
  model.style.setProperty('--wipe-bottom', bottom + '%');
  model.style.setProperty('--wipe-edge', railInset * (1 - band) + '%');
  model.style.setProperty('--strip-white', 1 - smooth(progress(band, 0, .19)));
  return top * height / 100;
}

function renderAircraft(position, reduced) {
  const firstTurn = smooth(progress(position, .32, 1.14));
  const secondTurn = smooth(progress(position, 1.49, 2.38));
  const turns = firstTurn + secondTurn;
  const active = Math.round(turns);
  const intro = smooth(progress(position, -.12, .20));
  aircraft.style.setProperty('--rule-clip', (1 - smooth(progress(position, -.25, .10))) * 100 + '%');
  aircraft.style.setProperty('--filled', intro * (1 + turns) / 3);
  aircraft.style.setProperty('--still', stills[active]);
  renderReadings(metrics, turns - .48 * (1 - intro));
  if (reduced || position < -1.5) return;
  desiredFrame = Math.round(noseFrame * firstTurn + (lastFrame - noseFrame) * secondTurn);
  if (!filmRequested) loadFilm();
  seekFilm();
}

function renderSpecifications(position, reduced) {
  const dockEnd = 6.17;
  const dock = reduced ? 0 : smooth(progress(position, 5.12, dockEnd));
  const photo = smooth(progress(position, 5.32, 6.39));
  const baggage = smooth(progress(position, 6.78, 7.83));
  const handoff = smooth(progress(dock, .997, 1));
  modelWords.forEach((word, i) => {
    const {dx, dy, scale} = dockingPath[i];
    word.style.transform = 'translate(' + dx * dock + 'px,' + dy * dock + 'px) scale(' + mix(1, scale, dock) + ')';
    word.style.opacity = 1 - handoff;
  });
  model.style.setProperty('--tagline-y', dockingPath[0].dy * dock + 'px');
  model.style.setProperty('--tagline', 1 - smooth(progress(position, 5.08, 5.47)) * Number(!reduced));
  model.style.setProperty('--spec-paper', (reduced ? 0 : photo * 100) + '%');
  model.style.setProperty('--model-photo-drift', -height * photo * coveredPhotoRatio + 'px');
  specPanel.style.setProperty('--docked', handoff);
  specPanel.style.setProperty('--dash-scale', smooth(progress(position, dockEnd, 6.48)));
  specPanel.style.setProperty('--spec-alpha', smooth(progress(position, 6.04, 6.48)));
  specPanel.style.setProperty('--passenger-photo-y', (1 - photo - baggage * coveredPhotoRatio) * 100 + '%');
  specPanel.style.setProperty('--baggage-y', (1 - baggage) * 100 + '%');
}

function renderCabin(position) {
  const passengerEntry = smooth(progress(position, 5.80, 6.51));
  const baggageEntry = smooth(progress(position, 7.03, 7.58));
  const leaveBaggage = smooth(progress(position, 8.08, 9.13));
  const length = smooth(progress(position, 8.88, 10.20));
  const width = smooth(progress(position, 10.54, 11.76));
  const widthFade = smooth(progress(position, 12.06, 12.57));
  renderReadings(specReadings, -.48 * (1 - passengerEntry) + baggageEntry + leaveBaggage + width + .48 * widthFade);
  // The incoming photos keep travelling in the same direction as their column.
  const outgoing = smooth(progress(position, 10.54, 11.48));
  specPanel.classList.toggle('cabin-active', position >= 8.08);
  specPanel.style.setProperty('--baggage-exit', leaveBaggage);
  specPanel.style.setProperty('--length-entry', length);
  specPanel.style.setProperty('--length-exit', outgoing);
  specPanel.style.setProperty('--width-entry', width);
}

function revealSectionCaption(section, elapsed, textVisibility, ruleVisibility = textVisibility) {
  section.style.setProperty('--caption-title', smooth(progress(elapsed, .09, .64)) * textVisibility);
  section.style.setProperty('--caption-line', smooth(progress(elapsed, .05, .74)) * ruleVisibility);
  section.style.setProperty('--caption-copy', smooth(progress(elapsed, .27, .86)) * textVisibility);
}

function renderComfort(position, y, reduced, logoTop, logoHeight) {
  const exit = smooth(progress(position, 12.06, 12.86));
  specPanel.style.setProperty('--width-exit', exit);
  specPanel.style.setProperty('--spec-ink', 1 - smooth(progress(position, 12.52, 12.91)));

  // Both triangles expose one stationary photograph. Their narrow join opens last.
  const opening = smooth(progress(position, 12.80, 14.85));
  const spread = 210 * opening ** 1.4;
  const join = spread * .013 + 52 * smooth(progress(opening, .76, 1));
  const center = 49 - opening;
  const outerTop = center - spread;
  const innerTop = center - join;
  comfort.style.setProperty('--outer-top', outerTop + '%');
  comfort.style.setProperty('--inner-top', innerTop + '%');
  comfort.style.setProperty('--outer-bottom', (center + spread) + '%');
  comfort.style.setProperty('--inner-bottom', (center + join) + '%');
  const remaining = 1 - smooth(progress(position, 15.97, 16.36));
  revealSectionCaption(comfort, position - 14.85, remaining);

  const edge = comfortTop - y;
  const inComfort = reduced ? edge < height : position >= 12.06;
  header.classList.toggle('comfort-header', inComfort);
  if (!inComfort) return;
  const menuLight = reduced ? 1 - progress(edge, 0, endInset + 44) : smooth(progress(opening, .47, .61));
  header.style.setProperty('--menu-light', menuLight * 100 + '%');
  const cutAt = x => {
    const boundary = reduced ? edge : mix(outerTop, innerTop, 2 * x / stageWidth) * height / 100;
    return progress(boundary, logoTop, logoTop + logoHeight) * 100 + '%';
  };
  brand.style.setProperty('--cut-left', cutAt(endInset));
  brand.style.setProperty('--cut-right', cutAt(endInset + 80));
}

function renderServices(position, y, reduced, logoTop, logoHeight) {
  const phase = (start, end) => smooth(progress(position, start, end));
  const entry = phase(15.97, 16.66);
  const lift = phase(16.75, 17.00);
  const reveal = phase(17.00, 17.38);
  // In Figma's 1080px frames the photo rises 83px, then another 20px
  // while the white panel expands independently to its final height.
  const pan = height * (83 * lift + 20 * reveal) / 1080;
  const panel = height * 83 / 1080 * lift + (height - transferWindowHeight - height * 83 / 1080) * reveal;
  const coverCaption = phase(17.66, 18.00);
  const coverTransfer = phase(18.00, 18.52);
  const shortenDining = phase(18.58, 18.88);
  const narrowDining = phase(18.92, 19.28);
  const photoSeam = mix(transferWindowHeight, diningPhotoHeight, coverCaption);
  const diningTop = mix(height, photoSeam, coverCaption) * (1 - coverTransfer);
  const diningExtraHeight = (height - diningPhotoHeight) * (coverTransfer - shortenDining);
  const fadeDining = phase(19.48, 19.66);
  const diningExit = phase(19.66, 20.50);
  const petsEntry = phase(19.79, 20.25);
  const petsRise = phase(20.25, 20.66);
  const petsSettle = phase(20.70, 21.23);
  const petsInk = phase(21.23, 21.62);
  const petsExpand = phase(21.38, 21.84);
  const petsLeave = phase(21.90, 22.65);
  const petsClear = phase(22.65, 22.84);
  const petsTop = height * mix(1, 288 / 1080, petsEntry) * (1 - petsRise);
  const diningEdgeTravel = diningPhotoWidth * diningExit;
  // In the 1924px frame the photo shifts 84px while the visible edge moves 467px.
  const diningDrift = diningEdgeTravel * (84 / 467);
  const diningCrop = diningEdgeTravel - diningDrift;
  comfort.style.setProperty('--comfort-photo-drift', -height * entry * coveredPhotoRatio + 'px');
  services.style.setProperty('--services-y', (1 - entry) * 100 + '%');
  transfer.classList.toggle('covered', !reduced && coverTransfer === 1);
  services.style.setProperty('--transfer-y', -(pan + diningPhotoHeight * coverTransfer * coveredPhotoRatio) + 'px');
  services.style.setProperty('--transfer-crop', Math.max(0, panel - pan - (photoSeam - transferWindowHeight)) + 'px');
  services.style.setProperty('--transfer-text-y', height * (32 * (lift - reveal) - 20 * coverCaption) / 1080 + 'px');
  services.style.setProperty('--dining-y', diningTop + 'px');
  services.style.setProperty('--dining-x', diningDrift + 'px');
  services.style.setProperty('--dining-crop', diningCrop + 'px');
  services.style.setProperty('--dining-extra-height', diningExtraHeight + 'px');
  services.style.setProperty('--dining-narrow', narrowDining);
  services.style.setProperty('--dining-text-y', height * 24 / 1080 * (1 - narrowDining) + 'px');
  services.style.setProperty('--pets-y', (petsTop - diningPhotoHeight * (757 * petsLeave + 85 * petsClear) / 842) + 'px');
  services.style.setProperty('--pets-settle', petsSettle);
  services.style.setProperty('--pets-expand', petsExpand);
  services.style.setProperty('--transfer-ink', reveal * (1 - coverCaption));
  services.style.setProperty('--dining-ink', narrowDining * (1 - fadeDining));
  services.style.setProperty('--pets-title', (.3 * petsSettle + .7 * petsInk) * (1 - petsLeave));
  services.style.setProperty('--pets-copy', (.2 * petsSettle + .8 * petsInk) * (1 - petsLeave));
  services.style.setProperty('--pets-text-y', (height - diningPhotoHeight) * petsLeave + 'px');

  const top = reduced ? servicesTop - y : (1 - entry) * height;
  const bottom = top + (reduced ? transferWindowHeight : Math.min(height - panel + photoSeam - transferWindowHeight, diningTop));
  const showLabel = 1 - progress(top, logoTop, logoTop + logoHeight);
  header.style.setProperty('--services-label', showLabel);
  header.classList.toggle('services-header', showLabel > 0);
  photoHeader.hidden = reduced
    ? y < servicesTop || y >= geographyTop
    : position < 17.66 || position >= 22.84;
  if (!photoHeader.hidden) {
    const dining = diningPhoto.getBoundingClientRect();
    const pets = petsPhoto.getBoundingClientRect();
    const crop = reduced ? 0 : diningCrop;
    photoHeader.style.maskPosition = (dining.left + crop) + 'px ' + dining.top + 'px, ' + pets.left + 'px ' + pets.top + 'px';
    photoHeader.style.maskSize = Math.max(0, dining.width - crop) + 'px ' + dining.height + 'px, ' + pets.width + 'px ' + pets.height + 'px';
  }
  if (showLabel > 0) {
    const onPhoto = progress(bottom, logoTop, logoTop + logoHeight);
    header.style.setProperty('--services-logo-cut', onPhoto * 100 + '%');
    header.style.setProperty('--services-ink', 'color-mix(in srgb, var(--ink), white ' + onPhoto * 100 + '%)');
    const diningBottom = reduced ? servicesTop + height + diningPhotoHeight - y : diningPhotoHeight;
    const menuRight = stageWidth - endInset;
    const clearedFromLeft = reduced ? 0 : progress(stageWidth - diningPhotoWidth + diningEdgeTravel, menuRight - 138, menuRight);
    const onPaper = (1 - progress(diningBottom, endInset, endInset + 44) * (1 - clearedFromLeft)) * (1 - onPhoto);
    header.style.setProperty('--menu-on-paper', onPaper * 100 + '%');
  }
}

function renderGeography(position, y, reduced, logoTop, logoHeight) {
  const edge = geographyTop - y;
  const active = reduced ? edge < height : position > 22.65;
  header.classList.toggle('geography-header', active);
  geography.classList.toggle('revealing', active);
  if (!active) return;
  const mark = smooth(progress(position, 22.75, 23.50));
  const stretch = smooth(progress(position, 23.50, 24.12));
  const open = smooth(progress(position, 24.12, 24.80));
  // Frames 6 and 7 stretch the same bow-tie mask around a fixed centre.
  // Its upper and lower notches meet the centreline at different heights.
  const maskHeight = (731 * mark + (1635 - 731) * stretch) / 1081;
  const outerTop = 530.5 / 1081 - maskHeight / 2;
  const innerTop = mix(outerTop + maskHeight * 366.5 / 731, 0, open);
  const innerBottom = mix(outerTop + maskHeight * 386.5 / 731, 1, open);
  geography.style.setProperty('--outer-top', outerTop * 100 + '%');
  geography.style.setProperty('--outer-bottom', (outerTop + maskHeight) * 100 + '%');
  geography.style.setProperty('--inner-top', innerTop * 100 + '%');
  geography.style.setProperty('--inner-bottom', innerBottom * 100 + '%');
  geography.style.setProperty('--geo-cabin-ink', stretch * (1 - open));
  if (!reduced) {
    revealSectionCaption(geography, position - 24.80, 1 - smooth(progress(position, 25.92, 26.04)));
    renderDestinations(position);
  }
  const boundaryAt = x => reduced ? edge : mix(outerTop, innerTop, 2 * x / stageWidth) * height;
  const cut = x => progress(boundaryAt(x), logoTop, logoTop + logoHeight) * 100 + '%';
  brand.style.setProperty('--geo-left', cut(endInset));
  brand.style.setProperty('--geo-right', cut(endInset + 80));
  const paper = reduced ? progress(edge, endInset, endInset + 44) : 1 - open;
  header.style.setProperty('--geo-menu', paper * 100 + '%');
  header.style.setProperty('--geo-label', reduced ? progress(edge, logoTop, logoTop + logoHeight) : 1 - smooth(progress(position, 22.65, 22.84)));
}

function renderDestinations(position) {
  const crop = smooth(progress(position, 26.04, 26.85));
  const settle = smooth(progress(position, 27.06, 27.42));
  const portrait = stageWidth < height;
  const unit = stageWidth / 1924;
  const maskUnit = Math.min(height / 1080, portrait ? stageWidth * .70 / 1028 : unit);
  const maskWidth = mix(1028, 926, settle) * maskUnit;
  const maskHeight = mix(828, 780, settle) * maskUnit;
  const maskTop = height * 24 / 1080;
  const gutter = 24 * unit;

  // The whale meets the landscape from below. From this point all three
  // images share one translation, so their spacing survives reverse scroll.
  const whaleStart = maskTop + 780 * maskUnit + gutter;
  const whaleTop = mix(Math.max(height, maskTop + 828 * maskUnit + gutter), whaleStart, settle);
  const whaleUnit = portrait ? stageWidth * .76 / 926 : unit;
  const resizeDistance = 360 * maskUnit;
  const pagodaStart = Math.max(height + resizeDistance,
    whaleStart + (portrait ? 908 * whaleUnit + gutter : 748 * unit));
  const pagodaWidth = portrait ? stageWidth * .82 : 1052 * unit;
  const departure = smooth(progress(position, 29.84, 31.18));
  const travel = pagodaStart * progress(position, 27.42, 29.84) + pagodaWidth * 1251 / 1052 * departure;
  const resize = smooth(progress(travel, 0, resizeDistance));
  const remaining = 1 - smooth(progress(position, 29.84, 30.32));
  const galleryAlpha = crop * remaining;

  const style = geography.style;
  style.setProperty('--geo-crop', crop);
  style.setProperty('--crop-side', (stageWidth - maskWidth) / 2 * crop + 'px');
  style.setProperty('--crop-top', maskTop * crop + 'px');
  style.setProperty('--crop-bottom', (height - maskTop - maskHeight) * crop + 'px');
  style.setProperty('--gallery-y', -travel + 'px');
  style.setProperty('--whale-top', whaleTop + 'px');
  style.setProperty('--whale-width', mix(926, 800, resize) * whaleUnit + 'px');
  style.setProperty('--whale-height', mix(1515, 908, resize) * whaleUnit + 'px');
  style.setProperty('--whale-resize', resize);
  style.setProperty('--pagoda-top', pagodaStart + 'px');
  style.setProperty('--pagoda-width', pagodaWidth + 'px');

  // Change the left caption while the whale crosses its line. On a tall
  // screen this can happen before the pagoda enters the viewport.
  const distancePastIreland = irelandCaptionTop - (whaleTop - travel);
  const captionCovered = distancePastIreland > 0;
  const japanStart = Math.max(0, Math.min(pagodaStart - height, whaleStart + 908 * whaleUnit - height / 2 - resizeDistance));
  const japanRise = smooth(progress(travel, japanStart, japanStart + resizeDistance));
  style.setProperty('--ireland-rise', captionCovered ? 0 : smooth(progress(position, 26.76, 27.06)));
  style.setProperty('--brazil-rise', smooth(progress(distancePastIreland, 0, resizeDistance / 2)));
  style.setProperty('--japan-rise', captionCovered ? japanRise : 0);
  style.setProperty('--gallery-alpha', galleryAlpha);
  header.style.setProperty('--gallery-header-alpha', .65 * galleryAlpha);
  renderWorldwide(position);
}

function layoutPlaces() {
  const width = placeField.clientWidth;
  const fieldHeight = placeField.clientHeight;
  const occupied = [];
  // Keep the larger city names closest to their coordinates. Place neighbours
  // in the nearest free row, moving sideways only where space is tight.
  const priority = [...places].sort((a, b) => b.classList.contains('hub') - a.classList.contains('hub'));
  priority.forEach((place, i) => {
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
    place.style.setProperty('--delay', longitude * .58 + ((i * 7) % 13) / 13 * .16);
  });
}

const worldwideLines = [...worldwide.querySelectorAll('h2 span')];
// Horizontal positions in the 1924px artboard and opacity for each line.
const worldwideFrames = [
  { at: 31.02, x: [1887, 2758, 3255], ink: [1, 1, .4] },
  { at: 31.98, x: [205, 1076, 1573], ink: [1, 1, .4] },
  { at: 32.46, x: [-292, 497, 770], ink: [.3, .6, 1] },
  { at: 33.46, x: [-1388, -731, -778], ink: [.15, .3, .5] },
  { at: 33.86, x: [-1540, -960, -1180], ink: [0, 0, 0] }
];

function renderWorldwide(position) {
  worldwide.classList.toggle('active', position >= 29.84);
  if (position < 29.84) return;
  const style = worldwide.style;
  const first = worldwideFrames[0];
  const entry = progress(position, first.at, worldwideFrames[1].at);
  style.setProperty('--row-height', entry);
  const nextIndex = worldwideFrames.findIndex(frame => frame.at > position);
  const end = nextIndex < 0 ? worldwideFrames.length - 1 : Math.max(1, nextIndex);
  const from = worldwideFrames[end - 1];
  const to = worldwideFrames[end];
  const t = progress(position, from.at, to.at);
  worldwideLines.forEach((line, i) => {
    line.style.setProperty('--row-x', mix(from.x[i], to.x[i], t) * stageWidth / 1924 + 'px');
    line.style.setProperty('--row-ink', mix(from.ink[i], to.ink[i], t) * smooth(progress(position, first.at - .08, first.at)));
  });
  style.setProperty('--field-ink', smooth(progress(position, 33.90, 34.35)));
  style.setProperty('--place-wave', smooth(progress(position, 34.00, 35.65)));
}

let choiceStartedAt = null;
let choiceFrame = 0;
function animateJetChoice(now) {
  const t = progress(now - choiceStartedAt, 0, 990);
  jetChoice.style.setProperty('--choice-reveal', smooth(t));
  choiceFrame = t < 1 ? requestAnimationFrame(animateJetChoice) : 0;
}

function updateJetChoice(y, reduced) {
  if (choiceStartedAt !== null) {
    if (reduced || y <= jetChoiceTop - height) {
      cancelAnimationFrame(choiceFrame);
      choiceStartedAt = null;
      jetChoice.style.removeProperty('--choice-reveal');
    }
  } else if (!reduced && y >= jetChoiceTop - 1 && choicePhoto.complete && choicePhoto.naturalWidth) {
    choiceStartedAt = performance.now();
    animateJetChoice(choiceStartedAt);
  }
}

function render() {
  frame = 0;
  const y = Math.max(0, window.scrollY);
  const reduced = reducedMotion.matches;
  const shrink = reduced ? Number(y > 0) : smooth(progress(y / height, 0, .40));
  const paperEdge = storyTop - y;
  const playHero = paperEdge > 0 && !reduced && !document.hidden && !heroFilm.ended;
  if (playHero !== heroPlaying) {
    heroPlaying = playHero;
    if (playHero) heroFilm.play().catch(() => {}); // Keep the poster if autoplay is blocked.
    else heroFilm.pause();
  }
  // Descend over the wing, then ride the incoming panel up to its pinned position.
  const descent = y * .48;
  const panelOffset = Math.max(0, paperEdge);
  const blend = height * .07;
  const overlap = Math.max(0, blend - Math.abs(descent - panelOffset));
  const headerOffset = reduced ? 0 : Math.min(descent, panelOffset) - overlap * overlap / (4 * blend);
  header.style.transform = 'translateY(' + headerOffset + 'px)';
  const logoTop = headerOffset + startInset + (endInset - startInset) * shrink;
  const logoHeight = (fullWidth + (80 - fullWidth) * shrink) * 46.916 / 139.11;
  root.style.setProperty('--shrink', shrink);
  brand.style.setProperty('--logo-cut', progress(paperEdge, logoTop, logoTop + logoHeight) * 100 + '%');
  const aircraftEdge = aircraftTop - y;
  const modelEdge = renderModel(-aircraftEdge / height, reduced);
  const lightEdge = reduced ? modelTop - y : modelEdge + Math.max(0, aircraftEdge);
  const darkSection = (1 - progress(aircraftEdge, logoTop, logoTop + logoHeight)) *
    progress(lightEdge, logoTop, logoTop + logoHeight);
  brand.style.setProperty('--aircraft-cut', darkSection * 100 + '%');
  jet.style.setProperty('--jet-travel', (reduced ? 0 : travel * smooth(progress(y / height, 0, .52))) + 'px');

  // 0 as the paper enters, 1 when it fills the viewport, then a short pinned reveal.
  const entrance = 1 - paperEdge / height;
  const phase = reduced ? 1 : progress(entrance, .76, 1.68);
  const ghost = reduced ? 1 : .145 * smooth(progress(entrance, .46, .74));
  letters.forEach((letter, index) => {
    const ink = smooth(progress(phase * (letters.length + 2.5) - index, 0, 3.5));
    letter.style.opacity = ghost + (1 - ghost) * ink;
  });
  const reveal = (start, end) => reduced ? 1 : smooth(progress(entrance, start, end));
  const elapsed = (y - storyTop) / height;
  const fadeCopy = reduced ? 0 : smooth(progress(elapsed, .79, 1.14));
  const fadeStart = 1.45;
  const fadeEnd = 1.98;
  const converge = reduced ? 0 : smooth(progress(elapsed, .89, fadeStart));
  const fade = reduced ? 0 : progress(elapsed, fadeStart, fadeEnd);
  const titleRise = fade * (fadeEnd - fadeStart) * height * .85;
  const titleOpacity = 1 - smooth(fade);
  paths.forEach((path, i) => {
    const top = path.dy * converge - titleRise;
    headings[i].style.transform = 'translate(' + path.dx * converge + 'px,' + top + 'px)';
    headings[i].style.opacity = titleOpacity;
  });
  story.style.setProperty('--copy-alpha', reveal(.62, 1.12) * (1 - fadeCopy));
  story.style.setProperty('--rule-x', reveal(.60, 1.18));
  story.style.setProperty('--rule-y', reveal(.37, 1.14));
  renderAircraft(-aircraftEdge / height, reduced);
  renderSpecifications(-aircraftEdge / height, reduced);
  renderCabin(-aircraftEdge / height);
  renderComfort(-aircraftEdge / height, y, reduced, logoTop, logoHeight);
  renderServices(-aircraftEdge / height, y, reduced, logoTop, logoHeight);
  renderGeography(-aircraftEdge / height, y, reduced, logoTop, logoHeight);
  updateJetChoice(y, reduced);
}

function requestRender() {
  if (!frame) frame = requestAnimationFrame(render);
}
window.addEventListener('scroll', requestRender, { passive: true });
choicePhoto.addEventListener('load', requestRender);
document.addEventListener('visibilitychange', requestRender);
window.addEventListener('resize', measure);
window.addEventListener('pageshow', measure);
reducedMotion.addEventListener('change', measure);
document.fonts.ready.then(measure);
measure();

document.addEventListener('click', event => {
  if (!menu.contains(event.target) || event.target.closest('nav a')) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
