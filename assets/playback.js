// Releases also serves these files as downloads. Give the browser the MP4
// type before it follows the redirect, including when switching chapters.
function filmSource(video) {
  return video.querySelector('source')?.getAttribute('src') || '';
}

function setFilm(video, url) {
  video.querySelector('source')?.remove();
  if (url) {
    const source = document.createElement('source');
    source.type = 'video/mp4';
    source.src = url;
    video.prepend(source); // Caption tracks stay attached.
  }
  video.load();
}

// A failed <source> reports its own error. Forward it to the gallery's
// existing video error handler, unless the viewer already switched films.
document.addEventListener('error', event => {
  const source = event.target;
  if (source.matches?.('video > source')) {
    source.parentElement.dispatchEvent(new Event('error'));
  }
}, true);
