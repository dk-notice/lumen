'use strict';
const el = id => document.getElementById(id);
const rail = Array.from(document.querySelectorAll('.rail a'));
const dialog = el('viewer');
const mark = el('mark');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const path = i => '#work-' + (i + 1);
function indexFromURL(){
  const found = rail.findIndex(a => a.hash === location.hash);
  return found < 0 ? 0 : found;
}
let current = -1;
let requested = 0;
let pins = true;
function loadPhoto(item){
  const image = new Image();
  image.alt = item.dataset.alt;
  image.src = item.dataset.preview;
  return image;
}
function travel(outgoing, incoming, previous, index){
  if (!outgoing || motion.matches) {
    outgoing?.remove();
    return;
  }
  const inward = index === previous + 1;
  const outward = index === previous - 1;
  const target = rail[Math.min(previous, index)].dataset;
  const dx = 50 - Number(target.x), dy = 50 - Number(target.y);
  const zoom = 'scale(3.6) translate(' + dx + '%, ' + dy + '%)';
  const duration = inward || outward ? 930 : 330;
  const timing = {duration, easing:'cubic-bezier(.45,0,.24,1)'};
  outgoing.animate([{opacity:1,transform:'none'},{
    opacity:0,transform:inward ? zoom : 'scale(.93)'
  }],timing).finished.then(() => outgoing.remove());
  incoming.animate([{opacity:0,transform:outward ? zoom : 'scale(1.035)'},
    {opacity:1,transform:'none'}],timing);
  mark.animate([{opacity:0},{opacity:0,offset:.72},{opacity:1}],timing);
}

function updateMarker(){
  const item = rail[current].dataset;
  const last = current === rail.length - 1;
  mark.hidden = !pins || last;
  mark.style.setProperty('--x', item.x + '%');
  mark.style.setProperty('--y', item.y + '%');
  el('toggle').hidden = last;
  el('toggle').textContent = pins ? 'Hide marker' : 'Show marker';
  el('hint').textContent = last ? 'End of the descent' : pins ? 'Follow the light' : 'Use the arrows to move';
}
async function show(){
  const index = indexFromURL();
  const ticket = ++requested;
  if (index === current) {
    el('room').removeAttribute('aria-busy');
    return;
  }
  const item = rail[index].dataset;
  el('room').setAttribute('aria-busy','true');
  const img = loadPhoto(rail[index]);
  try { await img.decode(); }
  catch {
    img.src = item.print;
    try { await img.decode(); }
    catch {
      if (ticket === requested) {
        el('hint').textContent = 'Image unavailable. Reload to retry.';
        el('room').removeAttribute('aria-busy');
      }
      return;
    }
  }
  if (ticket !== requested) return;
  if (dialog.open) dialog.close();
  const previous = current;
  current = index;
  const first = index === 0, last = index === rail.length - 1;
  const outgoing = el('expand').lastElementChild;
  if (outgoing) outgoing.alt = '';
  el('expand').append(img);
  document.title = item.name + ' · The Long Way In — Lumen';
  rail.forEach(a => a.removeAttribute('aria-current'));
  rail[index].setAttribute('aria-current','step');
  el('counter').textContent = String(index+1).padStart(2,'0') + ' / 06';
  el('title').textContent = item.name;
  el('note').textContent = item.note;
  el('print').href = item.print;
  el('scene').href = item.scene;
  el('back').hidden = first;
  el('back').href = path(Math.max(0,index-1));
  el('step').href = mark.href = last ? path(0) : path(index+1);
  el('verb').textContent = last ? 'Back to orbit' : 'Descend';
  mark.setAttribute('aria-label', last ? 'Return to Orbit' : 'Descend to ' + rail[index+1].dataset.name);
  el('after').hidden = !last;
  const moveFocus = (last && [mark,el('toggle')].includes(document.activeElement))
    || (first && document.activeElement === el('back'));
  updateMarker();
  if (moveFocus) el('step').focus({preventScroll:true});
  travel(outgoing,img,previous,index);
  el('room').removeAttribute('aria-busy');
  if (!last) loadPhoto(rail[index+1]);
}
el('toggle').onclick = () => { pins = !pins; updateMarker(); };
window.addEventListener('hashchange',show);
document.addEventListener('keydown',event => {
  if (dialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
  const i = indexFromURL();
  if (event.key === 'ArrowRight' && i < rail.length-1) location.hash = path(i+1);
  if (event.key === 'ArrowLeft' && i > 0) location.hash = path(i-1);
});

const paper = el('paper');
function enlarge(){
  if (current < 0) return;
  const item = rail[current].dataset;
  el('printTitle').textContent = item.name;
  paper.classList.remove('large');
  paper.setAttribute('aria-label','Zoom in');
  const picture = el('picture');
  picture.src = item.preview;
  picture.alt = item.alt;
  dialog.showModal();
  const print = new Image();
  print.src = item.print;
  print.decode().then(() => {
    if (current >= 0 && item === rail[current].dataset) picture.src = print.src;
  }).catch(() => { el('printTitle').textContent = item.name + ' · Preview'; });
}
el('expand').onclick = el('enlarge').onclick = enlarge;
el('close').onclick = () => dialog.close();
paper.onclick = event => {
  const rect = paper.getBoundingClientRect();
  const scale = Math.min(rect.width/3,rect.height/2);
  const x = event.detail ? .5 + (event.clientX-rect.left-rect.width/2)/(scale*3) : .5;
  const y = event.detail ? .5 + (event.clientY-rect.top-rect.height/2)/(scale*2) : .5;
  const large = paper.classList.toggle('large');
  paper.setAttribute('aria-label',large ? 'Zoom out' : 'Zoom in');
  paper.scrollLeft = large ? x*paper.scrollWidth - rect.width/2 : 0;
  paper.scrollTop = large ? y*paper.scrollHeight - rect.height/2 : 0;
};
show();
