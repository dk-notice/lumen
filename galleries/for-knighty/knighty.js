const dialog = document.querySelector('dialog');
const enlarged = dialog.querySelector('img');
const caption = dialog.querySelector('p');
if (typeof dialog.showModal === 'function') {
  for (const link of document.querySelectorAll('.enlarge')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      const current = link.querySelector('img');
      enlarged.referrerPolicy = 'no-referrer';
      enlarged.src = current.src;
      enlarged.alt = current.alt;
      const active = link.closest('.work')?.querySelector('button[aria-pressed=true]');
      caption.textContent = active ? link.closest('.canvas').dataset.name + '  /  ' + active.textContent + '  ·  ' + (active.dataset.view === 'original' ? 'Knighty, 2010' : 'Lumen, Foldscape') : current.alt;
      dialog.showModal();
    });
  }
  enlarged.onclick = () => dialog.close();
  dialog.addEventListener('close', () => enlarged.removeAttribute('src'));
}
for (const panel of document.querySelectorAll('.work')) {
  const canvas = panel.querySelector('.canvas');
  const main = panel.querySelector('.mainimage');
  const finalAlt = main.alt;
  const overlay = panel.querySelector('.other');
  const original = overlay.querySelector('img');
  const link = panel.querySelector('.enlarge');
  const slider = overlay.querySelector('input');
  const buttons = [...panel.querySelectorAll('button[data-view]')];
  const note = panel.querySelector('figcaption');
  const update = () => {
    overlay.style.setProperty('--cut', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + '% Knighty, ' + (100 - slider.value) + '% Lumen');
  };
  slider.addEventListener('input', update);
  let request = 0;
  async function show(button) {
    const ticket = ++request;
    const mode = button.dataset.view;
    const wipe = mode === 'wipe';
    const image = button.dataset.image;
    const ref = wipe || mode === 'original';
    const pending = new Image();
    pending.referrerPolicy = 'no-referrer';
    const requested = ref ? original.dataset.ref : image;
    note.textContent = ref ? 'Opening Knighty’s original…' : 'Opening the study…';
    try {
      await new Promise((resolve, reject) => {
        pending.onload = resolve;
        pending.onerror = reject;
        pending.src = requested;
      });
      if (ticket !== request) return;
      if (wipe) original.src = pending.src;
    } catch (error) {
      if (ticket === request) note.textContent = ref ? 'The forum image is unavailable. Try the link to Knighty’s original above.' : 'This study could not be opened.';
      return;
    }
    main.referrerPolicy = 'no-referrer';
    main.src = image;
    link.href = image;
    main.alt = mode === 'original' ? canvas.dataset.name + ' · original by Knighty, 2010' : mode === 'print' || wipe ? finalAlt : canvas.dataset.name + ' · ' + button.dataset.caption;
    link.setAttribute('aria-label','Enlarge ' + main.alt);
    for (const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button));
    overlay.hidden = !wipe;
    link.tabIndex = wipe ? -1 : 0;
    link.querySelector('span').hidden = wipe;
    if (wipe) {
      slider.value = 50;
      update();
      slider.focus({preventScroll:true});
    }
    note.textContent = button.dataset.caption;
  }
  for (const button of buttons) button.addEventListener('click', () => show(button));
}
const cross = document.querySelector('#cross');
function movePoint() {
  const t = Number(cross.value) * 1.1;
  const u = Math.abs(t);
  const set = (id, x, y, offset) => {
    const el = document.getElementById(id);
    el.setAttribute(x, 232 + offset);
    el.setAttribute(y, 138 - offset);
  };
  set('thread','x1','y1',t);
  set('thread','x2','y2',u);
  set('ring','cx','cy',t);
  set('bead','cx','cy',u);
  const state = t < 0 ? 'Reflected' : t === 0 ? 'On the mirror' : 'Unchanged';
  document.querySelector('#result').textContent = state;
  cross.setAttribute('aria-valuetext',state + ', position ' + cross.value);
}
cross.addEventListener('input', movePoint);
movePoint();
for (const a of document.querySelectorAll('.recipe a')) a.addEventListener('click', () => document.querySelector('#key').open=true);
