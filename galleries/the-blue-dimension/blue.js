'use strict';
const works = Array.from(document.querySelectorAll('.piece'));
const shortcuts = document.querySelectorAll('.index a');
const clips = Array.from(document.querySelectorAll('video'));
let big = null;
let restoreFocus;
let others = [];
function updateIndex() {
  const y = window.innerHeight * 0.46;
  let index = 0;
  works.forEach((work, i) => {
    if (work.getBoundingClientRect().top < y) index = i;
  });
  shortcuts.forEach((item, i) => {
    if (i === index) item.setAttribute('aria-current', 'location');
    else item.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateIndex, { passive: true });
window.addEventListener('resize', updateIndex);
updateIndex();

function stopOthers(active) {
  clips.forEach(clip => {
    if (clip !== active && !clip.paused) clip.pause();
  });
}

function magnifier(work) {
  const fig = work.querySelector('figure');
  const image = fig.querySelector('.picture');
  const zoom = fig.querySelector('.expand');
  const icon = zoom.querySelector('path');
  const normal = icon.getAttribute('d');
  const label = zoom.getAttribute('aria-label');
  zoom.hidden = false;
  zoom.onclick = () => {
    if (big) {
      fig.classList.remove('enlarged');
      fig.removeAttribute('role');
      fig.removeAttribute('aria-modal');
      fig.removeAttribute('aria-labelledby');
      others.forEach(el => { el.inert = false; });
      others = [];
      zoom.setAttribute('aria-label', label);
      image.setAttribute('aria-label', label);
      icon.setAttribute('d', normal);
      big = null;
      (restoreFocus.hidden ? zoom : restoreFocus).focus({ preventScroll: true });
      return;
    }
    stopOthers(fig.querySelector('video'));
    restoreFocus = document.activeElement === image ? image : zoom;
    big = fig;
    fig.classList.add('enlarged');
    fig.setAttribute('role', 'dialog');
    fig.setAttribute('aria-modal', 'true');
    fig.setAttribute('aria-labelledby', work.getAttribute('aria-labelledby'));
    zoom.setAttribute('aria-label', 'Close enlarged view');
    image.setAttribute('aria-label', 'Close enlarged view');
    icon.setAttribute('d', 'M5 5l14 14M5 19L19 5');
    for (let up = fig; up !== document.body; up = up.parentElement) {
      for (const el of up.parentElement.children) {
        if (el !== up && !el.inert) {
          el.inert = true;
          others.push(el);
        }
      }
    }
    zoom.focus({ preventScroll: true });
  };
  image.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    zoom.click();
  };
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && big) big.querySelector('.expand').click();
});

function colors(work) {
  const output = work.querySelector('.values output');
  const buttons = work.querySelectorAll('[data-color]');
  buttons.forEach(button => {
    button.onclick = () => {
      buttons.forEach(el => el.setAttribute('aria-pressed', String(el === button)));
      output.textContent = button.dataset.color;
    };
  });
}

function projection(work) {
  const fig = work.querySelector('figure');
  const film = fig.querySelector('video');
  if (!film) return;
  const picture = fig.querySelector('.picture');
  const controls = fig.querySelector('.transport');
  const play = controls.querySelector('.play');
  const slider = controls.querySelector('input');
  const readout = controls.querySelector('output');
  const still = controls.querySelector('.still');
  const slices = JSON.parse(fig.dataset.slices);
  const printFrame = Number(slider.value);
  const title = work.querySelector('h2').textContent;
  const fps = 24;
  let requested = printFrame;
  let showing = false;
  let ticker;

  function position(frame) {
    const n = Math.max(0, Math.min(frame, slices.length - 1));
    slider.value = n;
    slider.style.setProperty('--read', (100 * n / (slices.length - 1)) + '%');
    readout.textContent = 'W ' + slices[n].toFixed(3);
    slider.setAttribute('aria-valuetext', 'Frame ' + (n + 1) + ', ' + readout.textContent);
  }
  function tick() {
    if (!showing || film.paused) return;
    if (!film.seeking && film.readyState >= 2) position(Math.floor(film.currentTime * fps + 0.0001));
    ticker = requestAnimationFrame(tick);
  }
  function label(running) {
    const word = running ? 'Pause' : 'Play';
    play.querySelector('span').textContent = word;
    play.querySelector('path').setAttribute('d', running ? 'M4 3h4v14H4ZM12 3h4v14h-4Z' : 'M5 3L17 10L5 17Z');
    play.setAttribute('aria-label', word + ' ' + title);
  }
  function showFrame() {
    if (!showing) return;
    picture.hidden = true;
    film.hidden = false;
  }
  function seek() {
    if (showing && film.readyState >= 1) film.currentTime = (requested + 0.1) / fps;
  }
  function enter() {
    stopOthers(film);
    showing = true;
    still.disabled = false;
    if (film.readyState < 1) {
      if (film.networkState !== 2) film.load();
    } else {
      seek();
      if (film.readyState >= 2) showFrame();
    }
  }
  function reset() {
    showing = false;
    film.pause();
    cancelAnimationFrame(ticker);
    picture.hidden = false;
    film.hidden = true;
    still.disabled = true;
    label(false);
    requested = printFrame;
    position(printFrame);
  }
  film.onloadedmetadata = seek;
  film.onloadeddata = showFrame;
  film.onseeked = showFrame;
  film.onplay = () => {
    if (!showing) return;
    stopOthers(film);
    label(true);
    cancelAnimationFrame(ticker);
    tick();
  };
  film.onpause = () => {
    label(false);
    cancelAnimationFrame(ticker);
  };
  function failure() {
    reset();
    fig.querySelector('.issue').hidden = false;
  }
  film.onerror = failure;
  play.onclick = () => {
    if (!film.paused) {
      film.pause();
      return;
    }
    fig.querySelector('.issue').hidden = true;
    if (!showing) enter();
    film.play().catch(e => { if (e.name !== 'AbortError') failure(); });
  };
  film.onclick = () => play.click();
  slider.oninput = () => {
    film.pause();
    requested = Number(slider.value);
    position(requested);
    if (!showing) enter();
    else seek();
  };
  still.onclick = () => { reset(); play.focus({ preventScroll: true }); };
  controls.hidden = false;
  position(printFrame);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting && big !== fig) film.pause();
    }).observe(fig);
  }
}
works.forEach(work => {
  magnifier(work);
  colors(work);
  projection(work);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopOthers(null);
});
