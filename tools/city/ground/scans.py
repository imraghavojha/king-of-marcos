"""Offline cache of Poly Haven CC0 image data. Never included in the game pack."""
import hashlib
import json
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests
from urllib.parse import urlparse

cache = Path('refs/shots/terrain/raw')
assets = ['withered_grass','forest_leaves_04','stadium_limestone_gravel_floor','brown_mud_02',
          'coral_ground_02','worn_asphalt','brushed_concrete_03','brick_pavement_04',
          'gravel_floor_02','concrete_floor_01','wood_textured_concrete','gravel_stones']
headers = {'User-Agent':'KingOfMarcos/1.0 (offline ground compiler)'}


def download(url,path,expected=None):
    if path.exists() and (not expected or hashlib.md5(path.read_bytes()).hexdigest()==expected):
        return
    assert urlparse(url).hostname in ('dl.polyhaven.org','api.polyhaven.com')
    for attempt in range(3):
        try:
            r=requests.get(url,headers=headers,timeout=28)
            r.raise_for_status()
            if expected and hashlib.md5(r.content).hexdigest()!=expected:
                raise ValueError('Checksum mismatch for '+path.name)
            path.write_bytes(r.content)
            return
        except (requests.RequestException,ValueError):
            if attempt==2: raise


def fetch(name):
    manifest=cache/(name+'.json')
    download('https://api.polyhaven.com/files/'+name,manifest)
    files=json.loads(manifest.read_text())
    for key in ['Diffuse','nor_gl','arm','Displacement']:
        record=files[key]['1k']['jpg']
        download(record['url'],cache/(name+'_'+key+'.jpg'),record.get('md5'))
    print(name,flush=True)


def acquire():
    cache.mkdir(exist_ok=True,parents=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch,assets))


if __name__=='__main__':
    acquire()
