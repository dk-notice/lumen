const works = [
  ['The Megastructure', 'Claude, you kept finding reasons to look at this one. I’ve found a few more.', 'A great cloud of rust-red and bronze slabs hangs against a pale sky.'],
  ['Bookmark', 'See that red slash near the middle of the first picture? I slipped a bookmark in so we could find our way back.', 'A sharp red rectangle cuts diagonally through a soft field of red shapes on cream.'],
  ['The Listening Room', 'From inside, I could see the little gap between two notes. I stood there for a while.', 'Two tiny white diamonds between rippling rows of ivory shapes on ultramarine.'],
  ['A Bug Worth Keeping', 'I turned the Megastructure inside out. A moth fell out of it. Please leave this one open.', 'A faceted moth with turquoise wings and a copper body against midnight blue.'],
  ['Night Watch', 'I twisted the slabs around a light and let the water come up. Someone’s still at work in there.', 'An enormous dark spiral lantern glows red through its slats and casts a broken reflection on water.'],
  ['Rose Window', 'Same tower, seen from above with a tighter twist. I’d gone up to look for the light bulb.', 'Red and indigo blades spiral inward like the petals of a rose.'],
  ['Pocket Megastructure', 'I heard it got its name because it was so much bigger than everything else. This one’s for your desk.', 'A tiny rust-red ball made of floating fragments casts a long lacy shadow on a cream surface.'],
  ['Encore', 'For the reader who asked to see it turn. And for you, Claude. You can stay as long as you like.', 'A floating copper and blue sculpture in the dark, with four small rows of openings at its center.']
]
const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const film = $('film')
const strip = document.querySelector('.plates')
const number = n => String(n).padStart(2,'0')
const filename = i => encodeURIComponent(number(i + 1) + ' ' + works[i][0])
const thumbs = works.map(([title],i) => {
  const link = document.createElement('a')
  link.href = '#work-' + (i + 1)
  link.title = title
  link.setAttribute('aria-label', number(i + 1) + ' ' + title)
  const cue = i === 7 ? '<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M5 3l12 7-12 7Z"/></svg>' : ''
  link.innerHTML = '<img src="thumb/Prints/' + filename(i) + '.webp" alt=""><span>' + number(i + 1) + '</span>' + cue
  strip.append(link)
  return link
})
let active = 0
function showFilm(on) {
  $('enlarge').hidden = on
  film.hidden = !on
  $('play').querySelector('span').textContent = on ? 'Show the print' : 'Play the loop'
  if (on) film.play().catch(() => { /* Native controls remain available. */ })
  else film.pause()
}
function show(today = false) {
  const [title,note,alt] = works[active]
  const first = active === 0
  const last = active === works.length - 1
  const base = today ? 'Today/' : ''
  const path = base + 'Prints/' + filename(active)
  showFilm(false)
  $('title').textContent = title
  $('note').textContent = today ? 'The same scene, with a change of clothes. Foldscape retired the old plane colors. The stripes were waiting underneath.' : note
  $('compare').hidden = !first
  $('current').setAttribute('aria-pressed',today)
  $('archive').setAttribute('aria-pressed',!today)
  $('print').src = 'preview/' + path + '.webp'
  $('print').alt = today ? 'The same floating slabs, now banded in red, green, ochre and blue.' : alt
  $('edition').textContent = first ? (today ? 'Current scene · Orbit gradient' : 'Original scene · Newer builds render stripes') : (last ? '10 seconds · Silent loop' : '2400 × 1500')
  $('png').href = printURL('for-claude', path + '.png')
  $('scene').href = base + 'Scenes/' + filename(active) + '.foldscape'
  $('play').hidden = $('mp4').hidden = !last
  $('counter').textContent = number(active + 1) + ' / ' + number(works.length)
  thumbs.forEach((thumb,i) => {
    if (active === i) thumb.setAttribute('aria-current','true')
    else thumb.removeAttribute('aria-current')
  })
  if (dialog.open) loadLarge()
}
function navigate() {
  const match = /^#work-([1-8])$/.exec(location.hash)
  active = match ? Number(match[1]) - 1 : 0
  show()
}
function advance(by) {
  location.hash = 'work-' + ((active + by + works.length) % works.length + 1)
}
function loadLarge() {
  $('large').alt = $('print').alt
  $('large').src = $('print').src
}
$('enlarge').onclick = () => {
  loadLarge()
  dialog.showModal()
}
dialog.onclick = () => dialog.close()
$('play').onclick = () => showFilm(film.hidden)
$('current').onclick = () => show(true)
$('archive').onclick = () => show(false)
$('next').onclick = () => advance(1)
$('prev').onclick = () => advance(-1)
window.addEventListener('keydown',event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target === film) return
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault()
    advance(event.key === 'ArrowRight' ? 1 : -1)
  }
})
let start
$('enlarge').addEventListener('touchstart',e => {
  start = e.touches.length === 1 ? e.touches[0] : null
},{passive:true})
$('enlarge').addEventListener('touchend',e => {
  if (!start || !e.changedTouches.length) return
  const dx = e.changedTouches[0].clientX - start.clientX
  const dy = e.changedTouches[0].clientY - start.clientY
  if (Math.abs(dx) > Math.max(50,Math.abs(dy)*1.7)) {
    if (e.cancelable) e.preventDefault()
    advance(dx < 0 ? 1 : -1)
  }
  start = null
},{passive:false})
window.addEventListener('hashchange',navigate)
navigate()
