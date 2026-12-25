'use strict'
const el = id => document.getElementById(id)
const viewer = el('viewer'), stage = el('stage'), split = el('split')
const dialog = document.querySelector('dialog')
const number = n => String(n).padStart(2,'0')
const current = () => {
  const match = /^#work-(\d+)$/.exec(location.hash)
  const index = match ? Number(match[1]) - 1 : 0
  return pieces[index] ? index : 0
}
let index = current()
const paths = (piece,side) => {
  const prefix = side ? 'Reverse/' : ''
  const name = encodeURIComponent(piece.sides[side].file)
  return {
    thumb: 'thumb/'+prefix+'Prints/'+name+'.webp',
    preview: 'preview/'+prefix+'Prints/'+name+'.webp',
    print: printURL('the-secret-life-of-matter', prefix+'Prints/'+name+'.png'),
    scene: prefix+'Scenes/'+name+'.foldscape'
  }
}
const tabs = pieces.map((piece,i) => {
  const button = document.createElement('button')
  button.setAttribute('aria-label',number(i+1)+' · '+piece.title)
  button.title = piece.title
  for (let side=0;side<2;side++) {
    const photo = new Image()
    photo.alt = ''
    photo.src = paths(piece,side).thumb
    button.append(photo)
  }
  button.onclick = () => select(i)
  el('strip').append(button)
  return button
})

function compare(amount) {
  split.value = amount
  const [left,right] = pieces[index].sides
  stage.style.setProperty('--cut',amount+'%')
  stage.classList.toggle('solo',amount===0 || amount===100)
  el('left').setAttribute('aria-pressed',amount===100)
  el('rightOnly').setAttribute('aria-pressed',amount===0)
  el('both').setAttribute('aria-pressed',amount>0 && amount<100)
  split.setAttribute('aria-valuetext',amount+'% '+left.name+', '+(100-amount)+'% '+right.name)
}
split.oninput = () => compare(split.valueAsNumber)
// Let a drag begin anywhere on the print, including when the seam is at an edge.
function drag(event) {
  const rect = split.getBoundingClientRect()
  const pos = Math.round(200*(event.clientX-rect.left)/rect.width)/2
  compare(Math.min(100,Math.max(0,pos)))
}
split.onpointerdown = event => {
  if (!event.isPrimary || event.button!==0) return
  event.preventDefault()
  split.setPointerCapture(event.pointerId)
  split.focus({preventScroll:true})
  drag(event)
}
split.onpointermove = event => {
  if (event.isPrimary && split.hasPointerCapture(event.pointerId)) drag(event)
}
el('left').onclick = () => compare(100)
el('both').onclick = () => compare(50)
el('rightOnly').onclick = () => compare(0)

function select(i) {
  index = (i+pieces.length)%pieces.length
  const piece = pieces[index]
  el('number').textContent = 'Pair '+number(index+1)+' / '+number(pieces.length)
  el('name').textContent = piece.title
  el('note').textContent = piece.note
  tabs.forEach((button,j) => {
    if (index===j) button.setAttribute('aria-current','true')
    else button.removeAttribute('aria-current')
  })
  piece.sides.forEach((material,side) => {
    const file = paths(piece,side)
    const img = side ? el('base') : el('over')
    img.alt = material.alt
    img.src = file.preview
    const choice = side ? el('rightOnly') : el('left')
    choice.querySelector('span:not(.gem)').textContent = material.name
    choice.style.setProperty('--swatch',material.color)
    const row = el('files').children[side]
    row.firstElementChild.textContent = material.name
    const [png,scene] = row.querySelectorAll('a')
    png.href = file.print
    scene.href = file.scene
    png.setAttribute('aria-label','Download '+material.name+' print (PNG)')
    scene.setAttribute('aria-label','Download '+material.name+' scene (Foldscape)')
  })
  compare(piece.opening ?? 50)
  stage.classList.remove('arrive')
  void stage.offsetWidth
  stage.classList.add('arrive')
  if (location.protocol.startsWith('http') && current()!==index) {
    history.replaceState(null,'','#work-'+(index+1))
  }
  if (!dialog.open && stage.getBoundingClientRect().top < -8) {
    document.querySelector('.intro').scrollIntoView({block:'start'})
  }
}
el('prev').onclick = () => select(index-1)
el('next').onclick = () => select(index+1)
window.addEventListener('hashchange', () => select(current()))
document.addEventListener('keydown',e => {
  if (e.altKey||e.ctrlKey||e.metaKey||e.target===split) return
  if (e.key==='ArrowRight'||e.key==='ArrowLeft') {
    e.preventDefault()
    select(index+(e.key==='ArrowRight'?1:-1))
  }
})

const expandIcon = el('zoom').innerHTML
el('zoom').onclick = () => {
  if (dialog.open) return restoreView()
  document.querySelector('.view').style.height = viewer.offsetHeight+'px'
  dialog.append(viewer)
  dialog.showModal()
  el('zoom').setAttribute('aria-label','Close enlarged comparison')
  el('zoom').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>'
  el('zoom').focus({preventScroll:true})
}
function restoreView() {
  if (dialog.open) dialog.close()
  document.querySelector('.view').append(viewer)
  document.querySelector('.view').style.height = ''
  el('zoom').setAttribute('aria-label','Enlarge comparison')
  el('zoom').innerHTML = expandIcon
  el('zoom').focus({preventScroll:true})
}
dialog.addEventListener('click',e => {if(e.target===dialog) restoreView()})
dialog.addEventListener('cancel',e => {
  e.preventDefault()
  restoreView()
})
select(index)
