'use strict'

const works = [
  {
    title: 'The Last Groove',
    alt: 'A midnight disc with rippling grooves lit in coral, silver and ice blue.',
    note: 'I put a red lamp on one side of a nearly black record and a blue one on the other. Follow the blue around the rim as the varnish comes off.',
    drivers: {Coat:'Radial'}
  },
  {
    title: 'Scarab',
    alt: 'A hollow green shell, tipped on its side, with a golden lattice visible through the gaps.',
    note: 'I wanted the edges to shine where a thumb might rub them smooth. Look through the green shell at the little hooks of gold.',
    drivers: {Roughness:'Curvature'}
  },
  {
    title: 'Undertow in Silver',
    alt: 'A blue arch curls like a breaking wave over a bright opening in a still sea.',
    note: 'I tipped a ring into the sea and it stood up like a wave. Watch the blue at the very top, where the last light falls across the crest.',
    drivers: {Metal:'Strata'}
  },
  {
    title: 'Fingerprints',
    alt: 'Slanting ridges of glowing copper spiral around little islands like the whorls on a fingertip.',
    note: 'Up close, a box fold left a thumbprint. Roughness follows the ridges. Metal follows a vein that cuts right across them.',
    drivers: {Roughness:'Curvature',Metal:'Veining'}
  },
  {
    title: 'The Violet Hour',
    alt: 'A violet shell splits into four curling walls around a square of amber light.',
    note: 'I keep coming back to the lip at the upper left. Take off the coat, then the metal, and see how far that little blue reflection travels.',
    drivers: {Metal:'Radial',Coat:'Veining'}
  },
  {
    title: 'The Night Garden',
    alt: 'A golden flower ringed by dark stars opens in a whirl of indigo and burgundy leaves.',
    note: 'Try all three off. Bring Metal back first, then Roughness. Save Coat for last and watch the dark leaves at the edge of the garden.',
    drivers: {Roughness:'Veining',Metal:'Radial',Coat:'Rim'}
  }
]

const byId = id => document.getElementById(id)
const work = byId('work'), zoom = byId('zoom'), large = byId('large')
const pad = n => String(n).padStart(2,'0')
const nameOf = i => pad(i+1) + ' ' + works[i].title
let index = 0
const active = new Set()

// The default print lives at the top level. A subfolder holds each alternate render.
function directory(toggle) {
  const keys = Object.keys(works[index].drivers)
  const labels = keys.filter(k => k === toggle ? !active.has(k) : active.has(k))
  if (labels.length === keys.length) return ''
  return (labels.join('') || 'Bare') + '/'
}

function refresh() {
  const dir = directory()
  const name = nameOf(index)
  const file = encodeURIComponent(name)
  const suffix = dir === 'Bare/' ? 'Uniform' : dir.slice(0,-1)
  const download = suffix ? name + ' - ' + suffix : name
  const preview = 'preview/' + dir + 'Prints/' + file + '.webp'
  work.setAttribute('aria-busy','true')
  work.src = preview
  work.alt = works[index].alt
  byId('png').href = printURL('where-the-light-catches', dir + 'Prints/' + file + '.png')
  byId('png').download = download + '.png'
  byId('scene').href = dir + 'Scenes/' + file + '.foldscape'
  byId('scene').download = download + '.foldscape'
  if (zoom.open) {
    large.src = preview
    large.alt = work.alt
  }
  document.querySelectorAll('.driver').forEach(button => {
    button.setAttribute('aria-checked', String(active.has(button.dataset.key)))
  })
}

// Cache the views a single tap away, once the chosen print has arrived.
work.onload = () => {
  work.setAttribute('aria-busy','false')
  if (navigator.connection?.saveData || location.protocol === 'file:') return
  const keys = Object.keys(works[index].drivers)
  for (const key of keys) {
    const folder = directory(key)
    const img = new Image()
    img.fetchPriority = 'low'
    img.src = 'preview/' + folder + 'Prints/' + encodeURIComponent(nameOf(index)) + '.webp'
  }
}

function select(i) {
  index = i
  const piece = works[i]
  byId('count').textContent = 'Print ' + pad(i+1) + ' / ' + pad(works.length)
  byId('title').textContent = piece.title
  byId('note').textContent = piece.note
  byId('zoomtitle').textContent = piece.title
  active.clear()
  for (const id of ['switches','zoomcontrols']) {
    const group = byId(id)
    group.replaceChildren()
    for (const [key,source] of Object.entries(piece.drivers)) {
      active.add(key)
      const button = document.createElement('button')
      button.className = 'driver'
      button.setAttribute('role','switch')
      button.setAttribute('aria-label',key + ' driven by ' + source)
      button.dataset.key = key
      button.textContent = key
      const detail = document.createElement('small')
      detail.textContent = source
      button.append(detail)
      button.onclick = () => {
        if (active.has(key)) active.delete(key)
        else active.add(key)
        refresh()
      }
      group.append(button)
    }
  }
  thumbs.forEach((button,j) => {
    if (j === i) button.setAttribute('aria-current','true')
    else button.removeAttribute('aria-current')
  })
  refresh()
}

function visit(next) {
  const i = (next + works.length) % works.length
  const dest = '#work-' + (i+1)
  select(i)
  if (location.hash !== dest) history.replaceState(null,'',dest)
}

const thumbs = works.map((piece,i) => {
  const button = document.createElement('button')
  button.setAttribute('aria-label',nameOf(i))
  button.title = piece.title
  const image = new Image()
  image.alt = ''
  image.src = 'thumb/Prints/' + encodeURIComponent(nameOf(i)) + '.webp'
  button.append(image)
  button.onclick = () => visit(i)
  byId('thumbs').append(button)
  return button
})
byId('prev').onclick = () => visit(index-1)
byId('next').onclick = () => visit(index+1)
document.addEventListener('keydown',event => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    const focused = document.activeElement.closest('.driver')?.parentElement
    visit(index + (event.key === 'ArrowRight' ? 1 : -1))
    if (focused) focused.firstElementChild.focus()
  }
})
const enlarge = byId('enlarge')
let start
enlarge.addEventListener('touchstart',event => {
  start = event.touches.length === 1 ? event.touches[0] : null
},{passive:true})
enlarge.addEventListener('touchcancel',() => { start = null })
enlarge.addEventListener('touchend',event => {
  if (!start) return
  const end = event.changedTouches[0]
  const dx = end.clientX-start.clientX, dy = end.clientY-start.clientY
  start = null
  if (Math.abs(dx) > 42 && Math.abs(dx) > 1.4*Math.abs(dy)) {
    event.preventDefault()
    visit(index + (dx < 0 ? 1 : -1))
  }
},{passive:false})
enlarge.onclick = () => {
  large.alt = work.alt
  large.src = work.src
  zoom.showModal()
  centerZoom()
}
function centerZoom() {
  if (!zoom.open) return
  const frame = byId('pan')
  frame.scrollLeft = (frame.scrollWidth-frame.clientWidth)/2
}
window.addEventListener('resize',centerZoom)
byId('close').onclick = () => zoom.close()
function enter() {
  const match = location.hash.match(/^#work-([1-6])$/)
  select(match ? Number(match[1])-1 : 0)
}
window.addEventListener('hashchange',enter)
enter()
