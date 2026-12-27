(() => {
  const garden = document.getElementById('focus-ring');
  const dial = garden.querySelector('input');
  const readout = garden.querySelector('output');
  const compare = garden.querySelector('button');
  const image = garden.querySelector('img');
  const path = image.src.slice(0, image.src.lastIndexOf('/') + 1);
  const frames = new Map();
  const caption = image.alt;
  function frame(i) {
    if (!frames.has(i)) {
      const proof = new Image();
      proof.src = path + String(i).padStart(2, '0') + '.webp';
      frames.set(i, proof);
    }
    return frames.get(i);
  }
  function turn() {
    const i = dial.valueAsNumber;
    const u = i / Number(dial.max);
    const focus = (Math.round(585 + 425 * u * u * (3 - 2 * u)) / 1000).toFixed(3);
    const closed = compare.getAttribute('aria-pressed') === 'true';
    dial.disabled = closed;
    dial.setAttribute('aria-valuetext', 'Focus ' + focus);
    readout.value = closed ? 'Pinhole' : 'Focus ' + focus;
    compare.textContent = closed ? 'Back to the lens' : 'Compare pinhole';
    image.src = frame(closed ? 'pinhole' : i).src;
    image.alt = closed ? 'Every row of the flower is sharp, from the green tips through to the ring of gold.' :
      (i < 10 ? 'Dark green tips stand out in front of a soft coral disk.' :
       i > 22 ? 'The gold ring comes into focus behind a fringe of soft green.' : caption);
  }
  dial.addEventListener('input', turn);
  compare.addEventListener('click', () => {
    compare.setAttribute('aria-pressed', String(compare.getAttribute('aria-pressed') !== 'true'));
    turn();
  });
  garden.querySelector('.lens-controls').hidden = false;
  turn();
  function load() {
    frame('pinhole');
    for (let d = 1; d <= 16; d++) {
      frame(16 - d);
      frame(16 + d);
    }
  }
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        watch.disconnect();
        load();
      }
    }, {rootMargin: '240px'});
    watch.observe(garden);
  } else load();
})();
