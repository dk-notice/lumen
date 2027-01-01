"""Verify full films and individual cuts that share compressed frames."""
import base64
import hashlib
import json
from pathlib import Path


def check_reel(manifest: Path, downloads: dict, screenings: dict, media=None):
    """Check the edit list against the catalog and reconstruct the film when clips are available."""
    gallery = manifest.parent.name
    data = json.loads(manifest.read_text())
    record = downloads[data['original']]
    if not data['original'].startswith(gallery + '/'):
        raise ValueError(f'Wrong original for {manifest}')
    clips = []
    for relative, size in data['sources']:
        key = gallery + '/' + relative
        if screenings.get(key, {}).get('bytes') != size or not key.endswith('.mp4'):
            raise ValueError(f'Changed clip {relative}')
        clips.append((key, size))
    digest = hashlib.sha256()
    length = 0
    for part in data['parts']:
        if isinstance(part, str):
            block = base64.b64decode(part, validate=True)
            length += len(block)
        else:
            index, start, end = part
            if not (all(type(n) is int for n in part) and 0 <= index < len(clips)
                    and 0 <= start < end <= clips[index][1]):
                raise ValueError(f'Bad clip bounds in {manifest}')
            length += end - start
            if media:
                with (media / clips[index][0]).open('rb') as clip:
                    clip.seek(start)
                    block = clip.read(end - start)
        if media:
            digest.update(block)
    if length != record['bytes'] or (media and digest.hexdigest() != record['sha256']):
        raise ValueError(f'Reel differs from the archived film in {gallery}')


def check_chapters(gallery: Path, screenings: dict, media=None):
    # The original chapter index records the exact bytes cut from the film.
    text = (gallery / 'chapters.js').read_text()
    cuts = json.loads(text.split('window.loopRanges = ', 1)[1].strip().removesuffix(';'))
    prefix = gallery.name + '/'
    film = prefix + 'Screen/One More Direction.mp4'
    chapters = sorted(key for key in screenings if key.startswith(prefix + 'Chapters/'))
    if len(chapters) != len(cuts):
        raise ValueError('Incomplete chapter list for ' + gallery.name)
    for i, key in enumerate(chapters, 1):
        start, end, header = cuts[str(i)]
        prefix_bytes = base64.b64decode(header, validate=True)
        if (not 0 <= start < end <= screenings[film]['bytes']
                or len(prefix_bytes) + end - start != screenings[key]['bytes']):
            raise ValueError('Invalid chapter bounds for ' + key)
        if media:
            with (media / film).open('rb') as movie:
                movie.seek(start)
                chapter = prefix_bytes + movie.read(end - start)
            if hashlib.sha256(chapter).hexdigest() != screenings[key]['sha256']:
                raise ValueError('Chapter differs from the full film for ' + key)
