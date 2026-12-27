const id = name => document.getElementById(name);
const plates = Array.from(document.querySelectorAll('.plate'));
const box = id('lightbox');
let index = 0;
function select(n) {
  index = (n + plates.length) % plates.length;
  const plate = plates[index];
  id('name').textContent = plate.querySelector('h2').textContent;
  id('large').alt = plate.querySelector('img').alt;
  id('large').src = plate.querySelector('.picture').href;
  id('file').href = plate.querySelector('.print').href;
  id('edit').href = plate.querySelector('.scene').href;
}
if (typeof box.showModal === 'function') {
  plates.forEach((plate, n) => {
    plate.querySelector('.picture').addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      select(n);
      box.showModal();
    });
  });
}
id('prev').addEventListener('click', () => select(index - 1));
id('next').addEventListener('click', () => select(index + 1));
id('done').addEventListener('click', () => box.close());
box.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') select(index - 1);
  if (e.key === 'ArrowRight') select(index + 1);
});
let start;
const viewer = id('viewer');
viewer.addEventListener('touchstart', e => {
  start = e.touches.length === 1 && (window.visualViewport?.scale ?? 1) === 1 ? e.touches[0] : null;
}, {passive:true});
viewer.addEventListener('touchend', e => {
  if (!start) return;
  const dx = start.clientX - e.changedTouches[0].clientX;
  const dy = start.clientY - e.changedTouches[0].clientY;
  if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) select(index + Math.sign(dx));
  start = null;
});
const nav = document.querySelectorAll('nav a');
const mark = () => {
  const y = window.innerHeight * .46;
  let current = -1;
  plates.forEach((p,i) => { if (p.getBoundingClientRect().top < y) current = i; });
  nav.forEach((a,i) => {
    if (i === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
};
window.addEventListener('scroll', mark, {passive:true});
window.addEventListener('resize', mark);
mark();
const crossing = id('work-3');
const film = id('film');
const toggle = crossing.querySelector('.play');
const still = crossing.querySelector('.picture');
const jump = id('instant');
toggle.hidden = false;
toggle.setAttribute('aria-pressed', 'false');
function showFilm(show) {
  film.hidden = !show;
  jump.hidden = !show;
  still.hidden = show;
  toggle.textContent = show ? 'Show print' : toggle.dataset.show;
  toggle.setAttribute('aria-pressed', String(show));
  if (show) {
    film.scrollIntoView({block:'start'});
    film.currentTime = 0;
    film.play().catch(() => { /* Keep the native controls available. */ });
  } else {
    film.pause();
    still.scrollIntoView({block:'nearest'});
  }
}
toggle.addEventListener('click', () => showFilm(film.hidden));
jump.addEventListener('click', () => {
  film.pause();
  film.currentTime = 3;
  film.scrollIntoView({block:'start'});
});
id('watch').addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (location.hash !== '#work-3') location.hash = 'work-3';
  showFilm(true);
  film.focus({preventScroll:true});
});
if ('IntersectionObserver' in window) {
  const watch = new IntersectionObserver(entries => {
    const last = entries[entries.length - 1];
    if (film.hidden || last.isIntersecting) return;
    // An entry queued before the jump from the title can arrive after playback begins.
    const frame = film.getBoundingClientRect();
    if (frame.bottom <= 0 || frame.top >= innerHeight) film.pause();
  });
  watch.observe(crossing.querySelector('.mount'));
}
const rooms = document.querySelector('.rooms');
document.addEventListener('click', e => {
  if (rooms.open && !rooms.querySelector('summary').contains(e.target)) rooms.open = false;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && rooms.open) {
    rooms.open = false;
    rooms.querySelector('summary').focus();
  }
});
