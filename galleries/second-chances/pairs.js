'use strict';
const find = selector => document.querySelector(selector);
const pairs = Array.from(document.querySelectorAll('article'));
const indexLinks = document.querySelectorAll('.index a');
const viewer = find('dialog');
const paper = find('#paper');
const range = find('#paper input');
const switches = document.querySelectorAll('[data-view]');
const number = n => String(n).padStart(2, '0');
let current = 0;
let origin = 0;

function markPosition() {
  const line = window.innerHeight * 0.38;
  let visible = 0;
  pairs.forEach((pair, i) => {
    if (pair.getBoundingClientRect().top <= line) visible = i;
  });
  indexLinks.forEach((link, i) => {
    if (i === visible) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', markPosition, {passive: true});
window.addEventListener('resize', markPosition);
markPosition();

function divide(percent) {
  paper.style.setProperty('--cut', percent + '%');
  range.setAttribute('aria-valuetext', percent + '% original, ' + (100 - percent) + '% second chance');
}
function present(i, mode) {
  current = (i + pairs.length) % pairs.length;
  const pair = pairs[current];
  const images = pair.querySelectorAll('.print img');
  const titles = Array.from(pair.querySelectorAll('h3'), h => h.textContent);
  const split = mode === 'split';
  paper.style.setProperty('--ratio', pair.style.getPropertyValue('--ratio'));
  paper.dataset.mode = mode;
  [find('#early'), find('#recent')].forEach((img, n) => {
    img.src = images[n].src;
    img.alt = images[n].alt;
    img.setAttribute('aria-hidden', !split && mode !== (n ? 'new' : 'old'));
  });
  switches.forEach(button => button.setAttribute('aria-pressed', button.dataset.view === mode));
  range.value = '50';
  divide(split ? 50 : mode === 'old' ? 100 : 0);
  find('#counter').textContent = 'Pair ' + number(current + 1) + ' / ' + number(pairs.length)
    + (split ? ' · Drag to compare' : '');
  find('#names').textContent = split ? titles.join('   /   ') : titles[mode === 'old' ? 0 : 1];
}

function openPair(i, mode) {
  origin = i;
  present(i, mode);
  viewer.showModal();
}
function turn(step) {
  present(current + step, paper.dataset.mode);
}
if (typeof viewer.showModal === 'function') {
  pairs.forEach((pair, i) => {
    const compare = pair.querySelector('.compare');
    compare.hidden = false;
    compare.onclick = () => openPair(i, 'split');
    pair.querySelectorAll('.print').forEach((link, n) => {
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openPair(i, n ? 'new' : 'old');
      };
    });
  });
}
range.oninput = () => divide(Number(range.value));
switches.forEach(button => {
  button.onclick = () => {
    present(current, button.dataset.view);
    if (button.dataset.view === 'split') range.focus();
  };
});
find('#close').onclick = () => viewer.close();
find('#back').onclick = () => turn(-1);
find('#forward').onclick = () => turn(1);
viewer.onkeydown = event => {
  if (event.target === range || event.metaKey || event.altKey || event.ctrlKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    turn(event.key === 'ArrowLeft' ? -1 : 1);
  }
};
viewer.onclose = () => {
  if (current === origin) return;
  const pair = pairs[current];
  pair.scrollIntoView();
  pair.querySelector('.compare').focus({preventScroll:true});
  history.replaceState(null, '', '#' + pair.id);
};
