"""Copy a trusted Foldscape exhibition into the site, keeping print files intact."""
import argparse
import json
from pathlib import Path
import re
from shutil import copyfile
from subprocess import run
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[1]

def webp(source, output, width):
    output.parent.mkdir(exist_ok=True, parents=True)
    run(['cwebp','-quiet','-q','90' if width > 1000 else '84','-resize',str(width),'0',
         str(source),'-o',str(output)], check=True)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('slug')
    args=parser.parse_args()
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*',args.slug):
        parser.error('Use a short lowercase slug with hyphens.')
    target=ROOT / 'galleries' / args.slug
    if target.exists():
        parser.error('This gallery already exists. Use a new slug.')
    if not (args.folder/'index.html').is_file():
        parser.error('The folder needs an index.html.')
    target.mkdir(parents=True)
    def import_file(item):
        rel=item.relative_to(args.folder)
        if item.is_symlink() or any(p.startswith('.') for p in rel.parts):
            return
        if rel.name=='Collection.png' or rel.suffix not in ('.png','.foldscape','.html','.mp4'):
            return
        dest=target / rel
        dest.parent.mkdir(exist_ok=True,parents=True)
        if dest.suffix=='.foldscape':
            json.loads(item.read_text())['scene']
        copyfile(item,dest)
        if dest.parent.name in ('Prints','Studies') and dest.suffix=='.png':
            webp(item, target / 'preview' / rel.with_suffix('.webp'), 1680)
            webp(item, target / 'thumb' / rel.with_suffix('.webp'), 640)
    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(import_file, (p for p in args.folder.rglob('*') if p.is_file())))
    print('Imported',args.slug)
if __name__=='__main__':
    main()

