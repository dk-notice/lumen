'use strict'
const works = [
  {
    title:'Marquee', shape:'Rounded box',
    label:'Rows of coral, gold and turquoise lights fan out into pentagons against the dark.',
    note:'The little lights are round. I let them drift out of focus until the five blades in the lens gave them corners.',
    form:'A box with the corners rounded all the way to the center. I repeated this little sphere across a plane and looked along it.'
  },
  {
    title:'Cathedral of Glass', shape:'Slab',
    label:'Translucent blue walls meet in a pointed arch over a pool of gold light.',
    note:'I tipped a pane onto its edge, twisted it and repeated it down a flooded aisle. The opening at the far end appeared between panes.',
    form:'A square slab with a softly rounded edge. The distance between its copies left just enough room for a camera and a little light.'
  },
  {
    title:'Mercury Rising', shape:'Cylinder',
    label:'Four leaning blue chrome cylinders rise in steps out of a turquoise sea.',
    note:'The first one has barely broken the surface. The last has already left it. I like the little gap of air under that one.',
    form:'One cylinder, rounded at both ends. All the copies have the same height. I tilted the entire row against the waterline.'
  },
  {
    title:'The Last Record', shape:'Ring',
    label:'Copper and violet hoops recede into amber mist, trailing broken reflections across water.',
    note:'One ring behind another, all the way into the mist. I raised the water until the ripples took over the bottom of each circle.',
    form:'A thin ring lying on the studio floor. Stand it up and look straight through the center of a row of copies to find the grooves.'
  },
  {
    title:'Afterimage', shape:'Beveled box',
    label:'A twisting white coil edged in red and blue floats in black space.',
    note:'Just one box. I gave it a sharp twist, made the rim glow and turned up chromatic aberration until the white light came apart.',
    form:'The bevel cuts a flat face across each edge. Follow one of those faces around the twist in the print. The stripes all belong to this one box.'
  }
]

const el = id => document.getElementById(id)
const pad = n => String(n).padStart(2,'0')
const zoom = el('zoom'), pan = el('pan'), large = el('large')
let index = 0, primitive = false

function path(i,study,kind) {
  const name = encodeURIComponent(pad(i+1)+' '+works[i].title+(study?' - Primitive':''))
  const dir = study ? 'Primitive/' : ''
  if (kind==='scene') return dir+'Scenes/'+name+'.foldscape'
  if (kind==='png') return printURL('the-zeroth-fold', dir+'Prints/'+name+'.png')
  return kind+'/'+dir+'Prints/'+name+'.webp'
}

const entries = works.map((piece,i)=>{
  const b = document.createElement('button')
  b.className = 'entry'
  b.setAttribute('aria-label',piece.shape+' · '+piece.title)
  const image = new Image()
  image.alt = ''
  image.width = 128
  image.height = 80
  image.src = path(i,true,'thumb')
  const name = document.createElement('span')
  name.className = 'shape'
  name.textContent = piece.shape
  const n = document.createElement('span')
  n.className = 'number'
  n.textContent = pad(i+1)
  b.append(image,name,n)
  b.onclick = () => show(i,primitive)
  el('index').append(b)
  return b
})

function center() {
  if (zoom.open) pan.scrollLeft=(pan.scrollWidth-pan.clientWidth)/2
}

function show(i,study,link=true) {
  const changed = index!==i
  index = (i+works.length)%works.length
  primitive = study
  const work=works[index], image=el('print')
  const label = study ? work.shape+' in pale clay on a warm studio floor.' : work.label
  const preview=path(index,study,'preview')
  image.src=preview
  image.alt=label
  el('title').textContent=study ? work.shape : work.title
  el('caption').textContent=study ? work.form : work.note
  el('position').textContent=el('zPos').textContent=pad(index+1)+' / '+pad(works.length)
  el('zoomTitle').textContent=study ? work.shape : work.title
  if (zoom.open) {
    large.alt=label
    large.src=preview
    if (changed) center()
  }
  el('png').href=path(index,study,'png')
  el('scene').href=path(index,study,'scene')
  entries.forEach((button,j)=>{
    if (index===j) button.setAttribute('aria-current','true')
    else button.removeAttribute('aria-current')
  })
  document.querySelectorAll('[data-view]').forEach(btn=>{
    btn.setAttribute('aria-pressed',String((btn.dataset.view==='primitive')===study))
  })
  const hash=(study?'#primitive-':'#work-')+(index+1)
  if (link && location.hash!==hash) history.replaceState(null,'',hash)
}

// Keep the second view ready without loading all ten prints up front.
el('print').onload=()=>{
  if(navigator.connection?.saveData) return
  const img=new Image()
  img.fetchPriority='low'
  img.src=path(index,!primitive,'preview')
}
for(const id of ['prev','back']) el(id).onclick=()=>show(index-1,primitive)
for(const id of ['next','forward']) el(id).onclick=()=>show(index+1,primitive)
document.querySelectorAll('[data-view]').forEach(btn=>{
  btn.onclick=()=>show(index,btn.dataset.view==='primitive')
})
document.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey) return
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault()
    show(index+(event.key==='ArrowLeft'?-1:1),primitive)
  }
})
const opening=el('open')
opening.onclick=()=>{
  large.src=el('print').src
  large.alt=el('print').alt
  zoom.showModal()
  center()
}
el('close').onclick=()=>zoom.close()
window.addEventListener('resize',center)
let start
opening.addEventListener('touchstart',e=>{
  start=e.touches.length===1?e.touches[0]:null
},{passive:true})
opening.addEventListener('touchcancel',()=>{start=null})
opening.addEventListener('touchend',e=>{
  if(!start)return
  const point=e.changedTouches[0]
  const x=point.clientX-start.clientX,y=point.clientY-start.clientY
  start=null
  if(Math.abs(x)>42&&Math.abs(x)>Math.abs(y)*1.4){
    e.preventDefault()
    show(index+(x<0?1:-1),primitive)
  }
},{passive:false})
function enter(){
  const match=location.hash.match(/^#(work|primitive)-(\d+)$/)
  if(match&&Number(match[2])>=1&&Number(match[2])<=works.length) show(Number(match[2])-1,match[1]==='primitive',false)
  else show(0,false,false)
}
window.addEventListener('hashchange',enter)
enter()
