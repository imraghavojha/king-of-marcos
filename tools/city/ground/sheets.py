"""Private local contact prints of the matched street cameras."""
from pathlib import Path
from PIL import Image,ImageDraw
import json
import os
folder=Path(os.environ.get('GROUND_REVIEW','refs/shots/terrain/v4'))
base=Path('refs/review/art')
cameras=json.loads((base/'CAMERAS.json').read_bytes())
if folder.name=='v5':base=folder.parent/'v4'
shots=[Path(s['out']) for s in json.loads((folder/'shots.json').read_bytes()) if Path(s['out']).stem in cameras]
for batch in range(0,len(shots),4):
    paths=shots[batch:batch+4]
    if not all(p.is_file() for p in paths):continue
    sheet=Image.new('RGB',(1286,len(paths)*385),'#14181c')
    for row,path in enumerate(paths):
        k=path.stem
        y=row*385
        for i,f in enumerate([base/'raw'/path.name,path]):
            tag=(k+'    '+cameras[k]['title']+'    /    before') if i==0 else 'after'
            ImageDraw.Draw(sheet).text((646*i+4,y+5),tag,fill='white')
            with Image.open(f) as picture:
                sheet.paste(picture.resize((640,360),Image.Resampling.LANCZOS),(646*i,y+22))
    dest=folder/'sheets'
    dest.mkdir(exist_ok=True)
    sheet.save(dest/f'{batch//4+1:02}.jpg',quality=93)
