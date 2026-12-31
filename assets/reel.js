// Two silent collections use the same compressed frames for their clips and
// full reel. Only the MP4 headers and short edits at the cuts are unique.
// studio/reels.py verifies the assembled bytes against the archived film.
function reelPlayer(video, clips, status) {
  let pending, objectURL;
  function stop() {
    if (!pending) return;
    pending.abort();
    pending = null;
    status.hidden = true;
    video.removeAttribute('aria-busy');
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.loop = true;
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = null;
  }
  function play(src) {
    video.src = src;
    video.play().catch(() => {}); // Native controls remain available.
  }
  // Browsers generally prohibit fetch from a folder opened from disk.
  // Keep all clips playable in order, even without a local web server.
  function playlist(signal) {
    let index = 0;
    let failed = 0;
    video.loop = false;
    status.hidden = true;
    function next() {
      index = (index + 1) % clips.length;
      play(clips[index]);
    }
    video.addEventListener('playing', () => { failed = 0; }, {signal});
    video.addEventListener('error', () => {
      status.hidden = false;
      status.textContent = 'A clip is unavailable. You can still download the complete film.';
      if (++failed < clips.length) next();
    }, {signal});
    video.addEventListener('ended', next, {signal});
    play(clips[0]);
  }
  async function start() {
    stop();
    pending = new AbortController();
    const {signal} = pending;
    if (location.protocol === 'file:') return playlist(signal);
    let loaded = 0;
    status.textContent = 'Loading the reel…';
    video.setAttribute('aria-busy', 'true');
    status.hidden = false;
    try {
      const response = await fetch('reel.json', {signal});
      if (!response.ok) throw Error('No reel index');
      const {sources, parts} = await response.json();
      const files = await Promise.all(sources.map(async ([path, size]) => {
        const r = await fetch(path, {signal});
        if (!r.ok) throw Error('Clip unavailable');
        const file = await r.blob();
        if (file.size !== size) throw Error('Incomplete clip');
        if (!signal.aborted) status.textContent = 'Loading reel · ' + (++loaded) + ' / ' + sources.length;
        return file;
      }));
      if (signal.aborted) return;
      const movie = new Blob(parts.map(part => {
        if (typeof part === 'string') return Uint8Array.from(atob(part), c => c.charCodeAt(0));
        const [i, start, end] = part;
        return files[i].slice(start, end);
      }), {type: 'video/mp4'});
      objectURL = URL.createObjectURL(movie);
      video.addEventListener('error', () => playlist(signal), {once: true, signal});
      play(objectURL);
    } catch {
      if (signal.aborted) return;
      // Stop outstanding clip requests before switching to direct playback.
      pending.abort();
      video.removeAttribute('aria-busy');
      pending = new AbortController();
      playlist(pending.signal);
    } finally {
      if (!signal.aborted) {
        status.hidden = true;
        video.removeAttribute('aria-busy');
      }
    }
  }
  return {start, stop};
}
