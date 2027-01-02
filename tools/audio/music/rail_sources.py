"""Restore the small public trial sources outside git. No model runs or sample-cache writes."""
from pathlib import Path
import os
import re
import subprocess

ROOT = Path(os.environ.get('KOM_RAIL', '~/.t3/king-of-marcos-assets/sound/theme')).expanduser()
MAIR = ('https://raw.githubusercontent.com/APL-Huddersfield/MAIR-Library-and-Renderer/'
        'ef37a42552e6b17d94611856cbd3404e308e10f5/')
PERFORMANCES = {97769:'timcam',415378:'Smukey9',429671:'violinsimma',367533:'leewarner'}


def fetch(url, name):
    path = ROOT/name
    if not path.exists():
        path.parent.mkdir(parents=True,exist_ok=True)
        tmp = path.with_suffix(path.suffix+'.partial')
        subprocess.run(['curl','-fsSL','--retry','2','--max-time','90',url,'-o',str(tmp)],check=True)
        tmp.replace(path)
    return path


def sources():
    fetch(MAIR+'licence.txt','licences/MAIR')
    for channel in ('M01_S03_FL','M02_S03_FR'):
        fetch(MAIR+f'MainArrays/2ch_ORTF/Main_ORTF_{channel}.wav',f'sources/{channel}.wav')
    for k,artist in PERFORMANCES.items():
        url = f'https://freesound.org/people/{artist}/sounds/{k}/'
        page = fetch(url,f'licences/{k}.html').read_text()
        if 'creativecommons.org/publicdomain/zero/1.0/' not in page:
            raise ValueError(f'Check CC0 dedication again at {url}')
        audio = re.search(fr'data-static-file-url="(https://cdn.freesound.org/previews/\d+/{k}_\d+-hq.mp3)"',page)
        if not audio:
            raise ValueError(f'No matching HQ recording at {url}')
        fetch(audio[1],f'sources/{k}.mp3')


if __name__ == '__main__':
    sources()
