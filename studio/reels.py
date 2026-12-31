"""Verify the two silent reels that share frames with their individual loops."""
import base64
import hashlib
import json
from pathlib import Path


def check_reel(manifest: Path, downloads: dict):
    gallery = manifest.parent
    data = json.loads(manifest.read_text())
    record = downloads[data['original']]
    clips = []
    for relative, size in data['sources']:
        path = (gallery / relative).resolve()
        if not path.is_relative_to(gallery) or path.suffix != '.mp4' or path.stat().st_size != size:
            raise ValueError(f'Changed clip {relative}')
        clips.append(path.read_bytes())
    digest = hashlib.sha256()
    length = 0
    for part in data['parts']:
        if isinstance(part, str):
            block = base64.b64decode(part, validate=True)
        else:
            index, start, end = part
            if not (0 <= index < len(clips) and 0 <= start < end <= len(clips[index])):
                raise ValueError(f'Bad clip bounds in {manifest}')
            block = clips[index][start:end]
        digest.update(block)
        length += len(block)
    if length != record['bytes'] or digest.hexdigest() != record['sha256']:
        raise ValueError(f'Reel differs from the archived film in {gallery}')
