'use strict';
const all = (selector, root=document) => Array.from(root.querySelectorAll(selector));
const days = all('article');
const links = all('.dates a');
const dialog = document.querySelector('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let day = -1, touch, zoomed;
function show() {
  const index = Math.max(0, days.findIndex(p => '#'+p.id === location.hash));
  if (index === day) return;
  if (dialog.open) closeView();
  day = index;
  days.forEach((p,i) => {
    const video = p.querySelector('video');
    if (video) {
      video.pause();
      video.hidden = true;
      p.querySelector('.print').hidden = false;
      p.querySelector('.freeze').hidden = true;
    }
    p.querySelector('details').open = false;
    p.hidden = day !== i;
    if (i === day) links[i].setAttribute('aria-current','page');
    else links[i].removeAttribute('aria-current');
  });
  const page = days[day];
  document.title = (location.hash ? page.querySelector('h2').textContent + ' · ' : '') + 'The Days Between · Lumen';
  document.querySelector('.back').href = links[(day+5)%6].hash;
  document.querySelector('.next').href = links[(day+1)%6].hash;
  page.focus({preventScroll:true});
  window.scrollTo(0,0);
  const video=page.querySelector('video');
  if (video && !reduced.matches && !navigator.connection?.saveData && !document.hidden) start(video);
}
function start(video) {
  video.play().catch(() => { /* On low power mode the still stays in place until a tap. */ });
}
function toggle(video) {
  if (video.paused) start(video);
  else video.pause();
}
function moveMedia(media, parent) {
  const video=media.querySelector('video');
  const playing=video && !video.paused;
  if (parent.moveBefore) parent.moveBefore(media,parent.firstChild);
  else parent.prepend(media);
  if (playing && video.paused) start(video);
}
function openView(p, trigger) {
  const media=p.querySelector('.media');
  zoomed={media,trigger,holder:media.parentNode};
  moveMedia(media,dialog);
  dialog.setAttribute('aria-label',p.querySelector('h2').textContent);
  dialog.showModal();
  dialog.querySelector('.close').focus();
}
function closeView() {
  if (!zoomed) return;
  const {holder,media,trigger}=zoomed;
  zoomed=null;
  moveMedia(media,holder);
  if (dialog.open) dialog.close();
  trigger.focus({preventScroll:true});
}
dialog.querySelector('.close').onclick=closeView;
dialog.addEventListener('cancel',event => {event.preventDefault(); closeView()});
dialog.onclose=()=>{if (!dialog.open) closeView()};
for (const p of days) {
  const print=p.querySelector('.print');
  const zoom=p.querySelector('.zoom');
  print.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey) return;
    e.preventDefault();
    if (dialog.open) closeView();
    else openView(p,print);
  };
  zoom.onclick=()=>openView(p,zoom);
  const video=p.querySelector('video');
  if (!video) continue;
  const play=p.querySelector('.play');
  const freeze=p.querySelector('.freeze');
  const scrub=p.querySelector('input');
  let seeking=false, resume=false;
  function reveal() {
    video.hidden=false;
    print.hidden=true;
    freeze.hidden=false;
  }
  function update() {
    play.setAttribute('aria-label',video.paused ? 'Play loop' : 'Pause loop');
    play.querySelector('use').setAttribute('href',video.paused?'#play':'#pause');
  }
  function tick() {
    if (!seeking) scrub.value=video.currentTime;
    scrub.style.setProperty('--lit', (100*scrub.value/scrub.max)+'%');
    scrub.setAttribute('aria-valuetext',Number(scrub.value).toFixed(1)+' seconds');
    if (!video.paused && !video.hidden) frame=requestAnimationFrame(tick);
  }
  let frame;
  video.onplaying=()=>{
    if (p.hidden || document.hidden) {video.pause();return}
    reveal(); update();
    cancelAnimationFrame(frame);
    tick();
  };
  video.onpause=()=>{cancelAnimationFrame(frame); update(); tick()};
  video.onclick=play.onclick=()=>toggle(video);
  freeze.onclick=()=>{
    video.pause();
    video.hidden=true;
    print.hidden=false;
    freeze.hidden=true;
    play.focus({preventScroll:true});
  };
  scrub.onpointerdown=()=>{resume=!video.paused};
  scrub.onkeydown=()=>{resume=false};
  scrub.oninput=()=>{
    seeking=true;
    video.pause();
    reveal();
    if (video.networkState===0) video.preload='auto';
    video.currentTime=Math.min(Number(scrub.value),Number(scrub.max)-1/24);
    tick();
  };
  scrub.onchange=scrub.onpointercancel=()=>{
    seeking=false;
    if (resume) start(video);
    resume=false;
  };
  update();
}
window.addEventListener('hashchange',show);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) all('video').forEach(v=>v.pause());
});
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||dialog.open||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey) return;
  if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
  e.preventDefault();
  const n=e.key==='Home'?0:e.key==='End'?5:(day+(e.key==='ArrowLeft'?5:1))%6;
  location.hash=links[n].hash;
});
const main=document.querySelector('main');
main.addEventListener('touchstart',e=>{
  touch=e.touches.length===1 && e.target.tagName!=='INPUT' ? e.touches[0] : null;
},{passive:true});
main.addEventListener('touchend',e=>{
  if(!touch || window.visualViewport?.scale>1.04) return;
  const end=e.changedTouches[0], dx=end.clientX-touch.clientX;
  if (Math.abs(dx)>52 && Math.abs(dx)>2*Math.abs(end.clientY-touch.clientY)) location.hash=links[(day+(dx<0?1:5))%6].hash;
  touch=null;
},{passive:true});
show();
