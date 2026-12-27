(() => {
  const sample = document.querySelector('#material-pad');
  const pad = sample.querySelector('.pad');
  const image = sample.querySelector('img');
  const link = sample.querySelector('a');
  const stops = ['0.00', '0.17', '0.33', '0.50', '0.67', '0.83', '1.00'];
  const held = new Map();
  const buttons = new Map();
  const presets = [...sample.querySelectorAll('[data-key]')];
  let selected = '24';
  function source(key) {
    if (!held.has(key)) {
      const photo = new Image();
      photo.src = 'Studies/' + key + '.webp';
      held.set(key, photo);
    }
    return held.get(key);
  }
  function pick(key, keyboard = false) {
    const old = buttons.get(selected);
    old.tabIndex = -1;
    old.setAttribute('aria-pressed', 'false');
    selected = key;
    const current = buttons.get(key);
    current.tabIndex = 0;
    current.setAttribute('aria-pressed', 'true');
    if (keyboard) current.focus({preventScroll: true});
    sample.querySelector('#rough').value = stops[key[0]];
    sample.querySelector('#metal').value = stops[key[1]];
    for (const button of presets) button.setAttribute('aria-pressed', String(button.dataset.key === key));
    image.src = source(key).src;
    link.href = 'Studies/' + key + '.foldscape';
    link.download = 'Swatch — Roughness ' + stops[key[0]] + ' Metal ' + stops[key[1]] + '.foldscape';
  }
  for (let y = 6; y >= 0; y--) {
    for (let x = 0; x <= 6; x++) {
      const key = String(x) + y;
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Roughness ' + stops[x] + ', metal ' + stops[y]);
      button.setAttribute('aria-pressed', 'false');
      button.tabIndex = -1;
      button.addEventListener('click', e => { if (!e.detail) pick(key, true); });
      buttons.set(key, button);
      pad.append(button);
    }
  }
  function clamp(n) { return Math.max(0, Math.min(6, n)); }
  pad.addEventListener('keydown', e => {
    const delta = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];
    if (!delta) return;
    e.preventDefault();
    pick(String(clamp(Number(selected[0]) + delta[0])) + clamp(Number(selected[1]) + delta[1]), true);
  });
  for (const el of [pad, image]) {
    function choose(e) {
      const box = el.getBoundingClientRect();
      const x = clamp(Math.floor(7 * (e.clientX - box.left) / box.width));
      const y = 6 - clamp(Math.floor(7 * (e.clientY - box.top) / box.height));
      const key = String(x) + y;
      if (key !== selected) pick(key);
    }
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      choose(e);
    });
    el.addEventListener('pointermove', e => {
      if (el.hasPointerCapture(e.pointerId)) choose(e);
    });
    el.addEventListener('pointerup', e => {
      if (el.hasPointerCapture(e.pointerId)) {
        choose(e);
        el.releasePointerCapture(e.pointerId);
        if (e.pointerType === 'mouse') buttons.get(selected).focus({preventScroll: true});
      }
    });
  }
  image.draggable = false;
  for (const b of presets) b.addEventListener('click', () => pick(b.dataset.key));
  pick(selected);
  sample.querySelector('.material-tools').hidden = false;
  sample.querySelector('.pick-swatch').hidden = false;
  function preload() { for (const key of buttons.keys()) source(key); }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        preload();
      }
    }, {rootMargin: '300px'});
    observer.observe(sample);
  } else preload();
})();

// Keep the stitches in register as you change the pattern.
(() => {
  const box = document.querySelector('#fitting');
  if (!box || typeof box.showModal !== 'function') return;
  const photos = [...document.querySelectorAll('#fittings a')];
  const buttons = [];
  const image = box.querySelector('img');
  const download = box.querySelector('a');
  let current = 0;
  function select(i) {
    current = (i + photos.length) % photos.length;
    const photo = photos[current];
    const src = photo.querySelector('img');
    image.src = src.src;
    image.alt = src.alt;
    download.href = photo.href;
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === current)));
  }
  photos.forEach((photo, i) => {
    photo.setAttribute('aria-haspopup', 'dialog');
    photo.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(i);
      box.showModal();
    });
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = photo.querySelector('span').textContent;
    button.addEventListener('click', () => select(i));
    buttons.push(button);
    box.querySelector('.stitches').append(button);
  });
  box.querySelector('button').addEventListener('click', () => box.close());
  box.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      select(current + (event.key === 'ArrowLeft' ? -1 : 1));
      buttons[current].focus();
    }
  });
  document.querySelector('#fittings figcaption span').textContent = 'Open a fitting to compare all three or save a scene.';
})();
