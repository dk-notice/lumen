'use strict';
const menu=document.querySelector('#menu');
const setMenu=open=>menu.setAttribute('aria-expanded',String(open));
menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){
    setMenu(false);
    menu.focus();
  }
});

const slides=Array.from(document.querySelectorAll('.slide'));
if(slides.length){
  let current=0;
  const line=document.querySelector('#line b');
  line.style.width=100/slides.length+'%';
  const change=delta=>{
    const next=(current+delta+slides.length)%slides.length;
    const img=slides[next].querySelector('img');
    if(img.dataset.src){
      img.src=img.dataset.src;
      delete img.dataset.src;
    }
    slides[current].hidden=true;
    slides[next].hidden=false;
    current=next;
    document.querySelector('#current').textContent=String(next+1).padStart(2,'0');
    line.style.transform='translateX('+next*100+'%)';
  };
  document.querySelector('#prev').onclick=()=>change(-1);
  document.querySelector('#next').onclick=()=>change(1);
  const feature=document.querySelector('.feature');
  feature.onkeydown=e=>{
    if(e.key==='ArrowRight')change(1);
    if(e.key==='ArrowLeft')change(-1);
  };
  let begin;
  feature.addEventListener('touchstart',e=>{begin=e.touches.length===1?e.touches[0]:null},{passive:true});
  feature.addEventListener('touchend',e=>{
    if(!begin)return;
    const dx=e.changedTouches[0].clientX-begin.clientX,dy=e.changedTouches[0].clientY-begin.clientY;
    if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))change(dx>0?-1:1);
    begin=null;
  },{passive:true});
}
