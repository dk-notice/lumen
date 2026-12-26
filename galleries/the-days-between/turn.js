'use strict';
{
  const range=document.querySelector('#turn');
  const gallery=document.querySelector('.turn');
  const current=gallery.querySelector('img');
  const label=gallery.querySelector('output');
  const atlas=[];
  function path(i){
    return current.getAttribute('src').replace(/[0-9]+\.webp$/, i+'.webp');
  }
  function load() {
    if (atlas.length) return;
    for(let i=0;i<=Number(range.max);i++) {
      const pic=new Image();
      pic.src=path(i);
      atlas.push(pic);
    }
  }
  range.onfocus=range.onpointerdown=load;
  range.oninput=()=>{
    load();
    const i=Number(range.value);
    const angle=90-3*i;
    current.src=atlas[i].src;
    current.alt='The star tilted '+angle+' degrees over the water.';
    label.textContent=angle+'°';
    range.setAttribute('aria-valuetext', angle+' degrees');
  };
  range.parentNode.hidden=false;
  if (Number(range.value)>0) range.oninput();
}
