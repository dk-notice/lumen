"""Check links, print/scene pairs, previews, and the gallery catalog."""
from pathlib import Path
import json
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

ROOT=Path(__file__).resolve().parents[1]
links=[]
anchors={}
errors=[]

class Links(HTMLParser):
    def __init__(self,file):
        super().__init__()
        self.file=file
        anchors[file]=set()
    def handle_starttag(self,tag,attrs):
        el=dict(attrs)
        if 'id' in el:
            anchors[self.file].add(el['id'])
        for k in ['href','src','data-src']:
            if el.get(k):links.append((self.file,el[k]))

for page in ROOT.rglob('*.html'):
    parser=Links(page)
    parser.feed(page.read_text())
    parser.close()

for page,link in links:
    url=urlsplit(link)
    if url.scheme=='https':continue
    dest=(page.parent/unquote(url.path)).resolve() if url.path else page
    if not dest.is_file() or not dest.is_relative_to(ROOT):
        errors.append(f'{page.name} links to a missing file: {link}')
    if url.fragment and dest in anchors and 'galleries' not in dest.parts and url.fragment not in anchors[dest]:
        errors.append(f'{link} is missing an anchor')

items=json.loads((ROOT/'studio/collections.json').read_text())
for key in ['slug','no']:
    if len({c[key] for c in items})!=len(items):errors.append(f'Duplicate {key}')

for c in items:
    base=ROOT/'galleries'/c['slug']
    if not (base/'index.html').exists() or not (base/'Prints').exists():
        errors.append('Missing gallery '+c['slug'])
    for print_file in base.rglob('Prints/*.png'):
        scene=print_file.parent.parent/'Scenes'/(print_file.stem+'.foldscape')
        if not scene.is_file() or not json.loads(scene.read_text()).get('scene'):
            errors.append(f'Bad or missing scene for {print_file.name}')
        for folder in ('thumb','preview'):
            web=base/folder/print_file.relative_to(base).with_suffix('.webp')
            if not web.is_file():errors.append('Missing '+str(web))
    for f in base.rglob('*.foldscape'):
        if not (f.parent.parent/'Prints'/(f.stem+'.png')).is_file():
            errors.append('No print for '+str(f))
if errors:raise SystemExit('\n'.join(errors))
print(len(anchors),'pages checked,',len(links),'links,',len(items),'collections,',len(list((ROOT/'galleries').rglob('*.foldscape'))),'scene/print pairs.')

