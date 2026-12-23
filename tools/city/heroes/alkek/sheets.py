"""Private reference comparisons. No source photographs go in the build."""
from pathlib import Path
from PIL import Image,ImageDraw
import sys
base=Path('refs/shots')
pairs={
 'alkek':[('east','sv-eN'),('steps','sv-close'),('breeze','sv-breeze-e'),('west','sv-plazaW2'),
          ('lobby','tour-pano-y180'),('coffee','tour-pano-y120'),('study','int-quiet-open-study-1'),('computers','int-library-instruction-440'),
          ('shelves','int-juvenile-collection'),('carrel','int-focus-little-study-room'),('rooms','int-group-study-room'),('one','int-design-space-itac-desk-view')],
 'lbj':[('front','sv-se'),('entry','sv-in1'),('mall','sv-front'),('bus','sv-bus-loop'),
        ('hall','tour-pano-y240'),('store','tour-webres-img-3102-enhanced-nr0-005'),('market','tour-webres-img-3108-enhanced-nr0-007'),('ballroom','int-dscf0016'),
        ('lounge','int-dscf0032'),('dining','tour-webres-img-3114-enhanced-nr0-009'),('wood','int-dscf3261'),('theatre','int-dscf0008-2')],
}
def sheet(directory,name,rows,width=580,height=340):
    img=Image.new('RGB',(width*len(rows[0]),height*len(rows)),'#1d1c1c')
    d=ImageDraw.Draw(img)
    for i,row in enumerate(rows):
        for j,file in enumerate(row):
            if file is None or not file.exists():
                d.text((j*width+16,i*height+height//2),'No matching model view',fill='#bcafa6')
                continue
            im=Image.open(file);im.thumbnail((width-6,height-22))
            img.paste(im,(j*width+(width-im.width)//2,i*height+(height-22-im.height)//2))
            d.text((j*width+6,(i+1)*height-18),file.stem,fill='white')
    img.save(directory/(name+'.jpg'),quality=93)
for k,p in pairs.items():
    folder=base/k
    ref=Path('refs/places','alkek' if k=='alkek' else 'lbj-center','photos')
    def match(n,release='r5'):
        newer=folder/(('r7-' if n=='amphi' else 'r6-')+n+'.png')
        if release=='r5' and newer.exists() and n!='lobby':return newer
        return folder/(release+'-'+n+'.png')
    def original(n):return ref/(n+'.jpg')
    steps=['lobby','computers','shelves'] if k=='alkek' else ['hall','ballroom','garage']
    def reference(n):
        if n=='garage':return match('garage','first')
        return original(dict(p)[n])
    for i in range(1,6):
        rows=[[reference(n),match(n,'r'+str(i))] for n in steps]
        if any(a.exists() for _,a in rows):
            sheet(folder,'pass2-round'+str(i),rows,500,290)
    if 'rounds' in sys.argv:continue
    for i,name in enumerate(['exteriors','interiors','other-rooms']):
        sheet(folder,'comparison-'+name,[[original(f),match(n)] for n,f in p[i*4:i*4+4]])
    rows=[]
    # The same room often has several source angles. Explicitly mark rooms
    # without direct coverage, instead of claiming invented reconstructions.
    for f in sorted(ref.glob('*.jpg')):
        n=f.stem
        if not n.startswith(('int-','tour-')) or 'treeoflife' in n:continue
        key=next((x for x,s in p if s==n),None)
        if not key:
            if k=='alkek':
                key=next((v for q,v in [
                    ('ask-','lobby'),('quiet-','study'),('focus','small'),('juvenile','shelves'),
                    ('group-study','rooms'),('collaboration','rooms'),('dataspace','computers'),
                    ('wittliff','collection'),('one-pano','one'),('p22-132-43598','one'),
                    ('3408','coffee'),('tour-pano-y000','breeze'),('tour-pano-y060','coffee'),
                    ('tour-pano-y300','breeze'),('tour-pano','lobby')] if q in n),None)
            else:
                key=next((v for q,v in [('dscf0029','amphi'),('tour-pano-y060','reception'),
                    ('tour-pano-y000','store'),('tour-pano','hall'),('dscf002','conference'),
                    ('314-','conference'),('324-','conference'),('23123','conference'),
                    ('img-0566','conference'),('img-0010','conference')] if q in n),None)
        rows.append([f,match(key) if key else None])
    for i in range(0,len(rows),8):
        sheet(folder,'reference-review-%02d'%(1+i//8),rows[i:i+8],385,217)
    if k=='lbj':sheet(folder,'garage-review',[[match('shelter'),match('boarding')],[match('garage'),match('tower')],[match('overlook'),match('storm')]])
