// Each reel is a single seekable film on Releases.
function reelPlayer(video, url, status) {
  let active = false;
  function stop() {
    if (!active) return;
    active = false;
    status.hidden = true;
    video.removeAttribute('aria-busy');
    video.pause();
    setFilm(video, null);
  }
  function start() {
    active = true;
    status.textContent = 'Loading the reel…';
    status.hidden = false;
    video.setAttribute('aria-busy', 'true');
    setFilm(video, url);
    video.play().catch(() => {}); // Native controls remain available.
  }
  video.addEventListener('loadeddata', () => {
    if (!active) return;
    status.hidden = true;
    video.removeAttribute('aria-busy');
  });
  video.addEventListener('error', () => {
    if (!active) return;
    status.hidden = false;
    status.textContent = 'This reel couldn’t play. Try the individual clips or download the full film.';
    video.removeAttribute('aria-busy');
  });
  return {start, stop};
}
