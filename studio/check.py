"""Check links, print/scene pairs, previews, screenings and the gallery catalog."""
from pathlib import Path
import argparse, hashlib, json, re
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
from reels import check_chapters, check_reel
from print_archive import ARCHIVE, LOOPS, DOWNLOADS, SCREENINGS, PREFIX, SCRIPT, print_script

args=argparse.ArgumentParser(description=__doc__)
args.add_argument('--media', type=Path, help='Verify screening files and both reels using a folder of slug/Screen/... files')
media=args.parse_args().media
ROOT=Path(__file__).resolve().parents[1]
links=[]
downloads=set()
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
        if tag=='a':
            for k in ('href','data-src'):
                if el.get(k):downloads.add((self.file,el[k]))
        for k in ['href','src','data-src','data-print','data-preview','data-scene','poster']:
            if el.get(k):links.append((self.file,el[k]))

for page in ROOT.rglob('*.html'):
    parser=Links(page)
    parser.feed(page.read_text())
    parser.close()

for page,link in links:
    url=urlsplit(link)
    if url.scheme=='https':continue
    path=unquote(url.path)
    if path.startswith('/lumen/'):
        dest=(ROOT/path.removeprefix('/lumen/')).resolve()
        if dest.is_dir():dest=dest/'index.html'
    else:
        dest=(page.parent/path).resolve() if path else page
    if not dest.is_file() or not dest.is_relative_to(ROOT):
        errors.append(f'{page.name} links to a missing file: {link}')
    if url.fragment and dest in anchors and 'galleries' not in dest.parts and url.fragment not in anchors[dest]:
        errors.append(f'{link} is missing an anchor')

items=json.loads((ROOT/'studio/collections.json').read_text())
for key in ['slug','no']:
    if len({c[key] for c in items})!=len(items):errors.append(f'Duplicate {key}')

if SCRIPT.read_text()!=print_script():
    errors.append('Outdated print links. Run python3 studio/build.py.')
urls=set()
def check_record(key,record,extension):
    url=record['url']
    if url in urls or not re.fullmatch(re.escape(PREFIX)+r'[\w.-]+/[\w.-]+'+re.escape(extension),url):
        errors.append('Duplicate or invalid release URL for '+key)
    if not re.fullmatch('[0-9a-f]{64}',record['sha256']) or record['bytes']<=0:
        errors.append('Invalid release metadata for '+key)
    urls.add(url)

galleries=ROOT/'galleries'
for key,record in ARCHIVE.items():
    check_record(key,record,'.png')

retired=set(ARCHIVE)
for key,record in DOWNLOADS.items():
    path=Path(key)
    check_record(key,record,path.suffix)
    if path.suffix not in ('.png','.mp4','.pdf') or key in retired or key in LOOPS or (galleries/key).exists():
        errors.append('Unexpected or duplicated download path: '+key)
    retired.add(key)
    page=galleries/path.parts[0]/'index.html'
    if path.parent.name=='Studies':
        preview=page.parent/'preview'/'Studies'/path.with_suffix('.webp').name
        lookup=f"printURL('{path.parts[0]}', 'Studies/"
        if not preview.is_file() or lookup not in page.read_text():
            errors.append('Missing study preview or download lookup for '+key)
    elif (page,record['url']) not in downloads:
        errors.append('Missing supplemental download for '+key)

for key,record in LOOPS.items():
    check_record(key,record,'.mp4')
    page=galleries/Path(key).parts[0]/'index.html'
    if key not in SCREENINGS or (page,record['url']) not in downloads:
        errors.append('Missing screen copy or original loop download for '+key)
    if 'previousPath' in record:
        old=record['previousPath']
        if old in retired or (galleries/old).exists() or not old.startswith(Path(key).parts[0]+'/'):
            errors.append('Invalid former loop path: '+old)
        retired.add(old)

screenings={c['slug']:set() for c in items}
for key,record in SCREENINGS.items():
    path=Path(key)
    if (path.suffix!='.mp4' or '..' in path.parts or path.parts[0] not in screenings
            or key in retired):
        errors.append('Invalid screening path: '+key)
        continue
    # Some full-quality originals also serve as their own screen copies.
    if record['url']==LOOPS.get(key,{}).get('url'):
        if any(record[field]!=LOOPS[key][field] for field in ('sha256','bytes')):
            errors.append('Conflicting metadata for '+key)
    else:
        check_record(key,record,'.mp4')
    screenings[path.parts[0]].add(record['url'])
    if media:
        clip=media/key
        if (not clip.is_file() or clip.stat().st_size!=record['bytes']
                or hashlib.sha256(clip.read_bytes()).hexdigest()!=record['sha256']):
            errors.append('Missing or different screening: '+key)

for g in ['the-second-pulse', 'wind-up-worlds']:
    check_reel(galleries/g/'reel.json', DOWNLOADS, SCREENINGS, media)

check_chapters(galleries/'one-more-direction', SCREENINGS, media)
expected=set()
for c in items:
    base=galleries/c['slug']
    page=base/'index.html'
    scenes=list(base.rglob('*.foldscape'))
    if not page.is_file() or not scenes:
        errors.append('Missing gallery or scenes for '+c['slug'])
        continue
    body=page.read_text()
    # Some galleries store the link in embedded JSON instead of an anchor.
    direct=set(re.findall(re.escape(PREFIX)+r"""[^"'\s<>]+""",body))
    for url in direct-urls:errors.append(f'Unknown release download in {page}: {url}')
    for url in screenings[c['slug']]-direct:errors.append(f'Missing screening in {page}: {url}')
    dynamic='src="../../assets/print-links.js"' in body
    if dynamic:
        scripts=body+'\n'.join(p.read_text() for p in base.glob('*.js'))
        if "printURL('"+c['slug']+"'," not in scripts:
            errors.append('Missing dynamic print lookup for '+c['slug'])
    for scene in scenes:
        if not json.loads(scene.read_text()).get('scene'):
            errors.append(f'Bad scene for {scene}')
        print_file=scene.parent.parent/'Prints'/(scene.stem+'.png')
        key=print_file.relative_to(galleries).as_posix()
        expected.add(key)
        if key not in ARCHIVE:
            errors.append('No archived print for '+key)
        elif not dynamic and ARCHIVE[key]['url'] not in direct:
            errors.append('Missing gallery download for '+key)
        for folder in ('thumb','preview'):
            web=base/folder/print_file.relative_to(base).with_suffix('.webp')
            if not web.is_file():errors.append('Missing '+str(web))
for key in ARCHIVE.keys()-expected:errors.append('No scene for '+key)
for p in galleries.rglob('Prints/*.png'):
    errors.append(f'Publish the original through Releases and exclude it from Pages: {p}')
for p in ROOT.rglob('*.[mM][pP]4'):
    errors.append(f'Publish the film through Releases and exclude it from Pages: {p}')
if errors:raise SystemExit('\n'.join(errors))
print(len(anchors),'pages checked,',len(links),'links,',len(items),'collections,',len(list((ROOT/'galleries').rglob('*.foldscape'))),'scene/print pairs.')
print(len(SCREENINGS),'screenings, two reel manifests and five chapter cuts checked.' if not media else 'screenings, two reassembled reels and five chapter cuts verified by SHA-256.')

