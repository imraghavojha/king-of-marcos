"""Bake reverse views captured by retake.mjs into the mission and walk versions."""
import json
from pathlib import Path
from PIL import Image, ImageOps, ImageFilter
dest = Path(__file__).parent
samples = {}
swatches = Image.new('RGB',(48*4,60))
for j,slug in enumerate(['tower','san-jacinto']):
    image = Image.open('refs/shots/pass3/final/'+slug+'.png').convert('RGB')
    image.thumbnail((1024,576),Image.Resampling.LANCZOS)
    image.save(dest/(slug+'.jpg'),quality=89,optimize=True)
    w,h = image.size
    for i,t in enumerate([-1,1]):
        x = .5 - t*.196
        bounds = (int((x-.1515)*w),int(.176*h),int((x+.1515)*w),int(.848*h))
        pane = ImageOps.mirror(image.crop(bounds)).resize((48,60),Image.Resampling.LANCZOS)
        swatches.paste(pane.filter(ImageFilter.GaussianBlur(.63)),((2*j+i)*48,0))
pal = swatches.quantize(32,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
colors = pal.getpalette()
samples['palette'] = [bytes(max(28,min(226,round(c*.91+9))) for c in colors[i:i+3]).hex() for i in range(0,len(colors),3)]
for j,slug in enumerate(['tower','san-jacinto']):
    samples[slug]=[[[pal.getpixel(((2*j+i)*48+x,y))for x in range(48)]for y in range(60)]for i in range(2)]
(dest/'mirrors.json').write_text(json.dumps(samples,separators=(',',':'))+'\n')
