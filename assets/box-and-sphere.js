(() => {
  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const works = JSON.parse(find('#works').textContent);
  const films = Boolean(works[0].movie);
  const player = find('#film'), picture = find('#picture'), image = find('#art');
  const box = find('dialog'), rail = find('.folio'), choices = find('.toggles');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pad = n => String(n).padStart(2, '0');
  const arrow = '<svg viewBox="0 0 24 24" height="21" width="21" aria-hidden="true"><path d="M4 12H20M13 5L20 12L13 19"/></svg>';
  const down = '<svg viewBox="0 0 20 20" height="15" width="15" aria-hidden="true"><path d="M10 2V13M5 8L10 13L15 8M3 14V17H17V14"/></svg>';
  let at = 0, mode = 0;

  function label(q,v) {
    find(q).textContent = v;
  }

  function address(i,k) {
    const suffix = works[i].anchors[k];
    return '#work-' + (i+1) + (suffix ? '-' + suffix : '');
  }

  function setMode(k, userChoice = false) {
    const item = works[at], src = item.views[k];
    const moving = films && k === 0;
    // A still can be the starting point for the next pass through the loop.
    const start = moving && userChoice && mode ? parseFloat(item.labels[mode]) : 0;
    mode = k;
    if (player) {
      player.pause();
      player.hidden = !moving;
    }
    picture.hidden = moving;
    if (moving) {
      player.poster = item.poster;
      player.muted = true;
      player.setAttribute('aria-label', item.name + '. ' + item.alt);
      // Keep the full Foldscape export available on every screen via the MP4 link.
      const clip = matchMedia('(max-width: 830px)').matches ? item.mobile : src;
      if (player.getAttribute('src') !== clip) player.src = clip;
      // A time chosen from a direct link may precede the first metadata load.
      player.onloadedmetadata = null;
      if (player.readyState > 0 || !start) player.currentTime = start;
      else if (start) player.onloadedmetadata = () => {
        player.currentTime = start;
        player.onloadedmetadata = null;
      };
      if (userChoice || !reducedMotion.matches) player.play().catch(() => {});
    } else {
      image.src = src;
      image.alt = k ? item.alt + ' ' + item.labels[k] + '. ' + item.hints[k] : item.alt;
      picture.setAttribute('aria-label','Enlarge ' + item.name + '. ' + image.alt);
      if (box.open) {
        find('#large').src = src === item.poster ? item.print : src;
        find('#large').alt = image.alt;
        label('#lightname', item.name + (k ? ' · ' + item.labels[k] : ''));
      }
    }
    label('#hint', item.hints[k]);
    all('.toggles button').forEach((el,i) => el.setAttribute('aria-pressed', String(i === k)));
    const hash = address(at, k);
    if (location.hash !== hash) {
      try { history.replaceState(null,'',hash); } catch {}
    }
  }

  function choose(idx, k = 0) {
    at = (idx + works.length) % works.length;
    const w = works[at];
    label('#count', (films ? 'Film ' : 'Plate ') + pad(at+1) + '  /  ' + pad(works.length));
    label('#title', w.name);
    label('#poem', w.poem);
    label('#driver', w.driver);
    label('#iterations', w.it + ' iterations');
    find('#canvas').style.aspectRatio = w.ratio;
    find('.swatches').innerHTML = w.colors.map(c => '<i style="background:' + c + '"></i>').join('');
    find('dl').innerHTML = w.info.map(([a,b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>').join('');
    const links = [[w.print,'Print'],[w.scene, films ? 'Timeline' : 'Scene']];
    if (films) links.unshift([w.movie,'MP4']);
    find('.linkbar').innerHTML = links.map(([url,text]) =>
      '<a download href="' + url + '">' + down + text + '</a>').join('');
    choices.replaceChildren();
    w.labels.forEach((v,i) => {
      const b = document.createElement('button');
      b.textContent = v;
      b.onclick = () => setMode(i, true);
      choices.append(b);
    });
    all('.folio button').forEach((b,i) => {
      if (i === at) b.setAttribute('aria-current','true');
      else b.removeAttribute('aria-current');
    });
    setMode(box.open && films && !k ? 1 : k);
  }

  works.forEach((item,i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label',item.name);
    b.title = item.name;
    b.onclick = () => choose(i);
    b.innerHTML = '<img src="' + item.thumb + '" alt="">';
    rail.append(b);
  });
  all('[data-delta]').forEach(b => {
    const d = Number(b.dataset.delta);
    b.innerHTML = arrow;
    b.onclick = () => choose(at+d);
    if (d < 0) b.querySelector('svg').style.transform = 'rotate(180deg)';
  });
  find(films ? '#motionLink' : '#stillLink').setAttribute('aria-current','page');
  picture.onclick = () => { box.showModal(); setMode(mode); };
  find('#large').onclick = find('#close').onclick = () => box.close();
  document.addEventListener('keydown', ev => {
    if (ev.target === player || ev.altKey || ev.metaKey || ev.ctrlKey) return;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault();
      choose(at + (ev.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  for (const el of [picture,find('#large')]) {
    let x,y;
    el.ontouchstart = e => {
      x = e.touches.length === 1 ? e.touches[0].clientX : null;
      y = e.touches[0].clientY;
    };
    el.ontouchend = e => {
      const t = e.changedTouches[0];
      if (x !== null && Math.abs(t.clientX-x) > 50 && Math.abs(t.clientY-y) < 40) {
        e.preventDefault();
        choose(at + (t.clientX < x ? 1 : -1));
      }
    };
  }
  function go() {
    for (let i = 0; i < works.length; i++) {
      const k = works[i].anchors.findIndex((_,k) => address(i,k) === location.hash);
      if (k !== -1) return choose(i,k);
    }
    choose(0);
  }
  window.onhashchange = go;
  find('.exhibit').hidden = false;
  go();
})();
