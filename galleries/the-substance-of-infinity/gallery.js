const collection=JSON.parse(document.getElementById('archive').textContent)
const el=s=>document.getElementById(s)
const d=el('viewer'),viewer=el('frame'),A=el('a'),B=el('b'),split=el('split')
let scene=0,compare=false
const active=()=>collection[scene]
function cut(){
  viewer.style.setProperty('--pos',split.value+'%')
  split.setAttribute('aria-valuetext',split.value+' percent '+active().labels[+A.value]+', '+(100-Number(split.value))+' percent '+active().labels[+B.value])
}
function draw(){
 const row=active()
 el('dialog-title').textContent=row.title
 viewer.style.setProperty('--aspect',scene<5?'1':'1.5')
 d.classList.toggle('splits',compare)
 el('mode').textContent=compare?'Gallery print':'Compare finishes'
 if(compare){
  el('left').src=row.trials[+A.value]
  el('left').alt=row.labels[+A.value]+' on the left'
  el('right').src=row.trials[+B.value]
  el('right').alt=row.labels[+B.value]+' on the right'
  el('recipe-a').textContent=row.recipes[+A.value]
  el('recipe-b').textContent=row.recipes[+B.value]
  cut()
 }else{
  el('left').src=el('image-'+scene).src
  el('left').alt=row.alt
 }
}
function choose(i,side){
 scene=(i+collection.length)%collection.length
 const row=active()
 for(const s of [A,B]){
   s.replaceChildren()
   row.labels.forEach((name,k)=>s.add(new Option((k===4?'':String.fromCharCode(65+k)+' · ')+name,String(k))))
 }
 A.value=String(side===4?4:(side===0?(row.pick||2):0))
 B.value=String(side===4?row.pick:side===undefined?(row.pick||2):side)
 split.value='50'
 draw()
 d.scrollTop=0
}
function openView(i,dual,k){
 compare=dual
 choose(i,k)
 d.showModal()
}
function different(changed,sibling){
 if(changed.value===sibling.value)sibling.value=String((Number(changed.value)+1)%4)
 draw()
}
document.querySelectorAll('[data-open]').forEach(button=>button.addEventListener('click',()=>{
 const x=button.dataset
 openView(+x.open,x.view==='pair',x.variant===undefined?undefined:+x.variant)
}))
el('close').addEventListener('click',()=>d.close())
el('prev').addEventListener('click',()=>choose(scene-1))
el('next').addEventListener('click',()=>choose(scene+1))
el('mode').addEventListener('click',()=>{compare=!compare;draw();d.scrollTop=0})
A.addEventListener('change',()=>different(A,B))
B.addEventListener('change',()=>different(B,A))
split.addEventListener('input',cut)
d.addEventListener('keydown',e=>{
 if(e.target.matches('input,select'))return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  choose(scene+(e.key==='ArrowRight'?1:-1))
 }
})
let touch
viewer.addEventListener('touchstart',e=>{touch=e.touches.length===1&&!compare?e.touches[0]:undefined},{passive:true})
viewer.addEventListener('touchend',e=>{
 if(!touch||compare)return
 const x=e.changedTouches[0].clientX-touch.clientX,y=e.changedTouches[0].clientY-touch.clientY
 if(Math.abs(x)>60&&Math.abs(y)<.5*Math.abs(x))choose(scene+(x<0?1:-1))
 touch=undefined
},{passive:true})
