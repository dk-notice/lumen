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
  let current = 0;
  plates.forEach((p,i) => { if (p.getBoundingClientRect().top < y) current = i; });
  nav.forEach((a,i) => {
    if (i === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
};
window.addEventListener('scroll', mark, {passive:true});
window.addEventListener('resize', mark);
mark();
for (const plate of plates) {
  const film = plate.querySelector('video');
  if (!film) continue;
  const toggle = plate.querySelector('.play');
  const still = plate.querySelector('.picture');
  toggle.hidden = false;
  toggle.setAttribute('aria-pressed', 'false');
  toggle.addEventListener('click', () => {
    const play = film.hidden;
    film.hidden = !play;
    still.hidden = play;
    toggle.textContent = play ? 'Show print' : toggle.dataset.show;
    toggle.setAttribute('aria-pressed', String(play));
    if (play) {
      film.scrollIntoView({block:'nearest'});
      film.currentTime = 0;
      film.play().catch(() => {});
    } else film.pause();
  });
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) film.pause();
    });
    watch.observe(film);
  }
}
