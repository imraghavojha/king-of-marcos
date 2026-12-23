"""Spoken lines written into the missions, read from content/missions so new ones are picked up by running this again."""
import glob, os, re, unicodedata
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
# speaker: (Kokoro voice used as the reference, semitones, how much feeling)
class Cast(dict):
    """Someone the missions added since: a steady voice until they are cast here."""
    def __missing__(s, who): return ('bm_daniel', -1.5, .5)
CAST = Cast({'raghav': ('am_michael', .5, .55), 'aadin': ('am_puck', 0, .55), 'dhruv': ('am_liam', -.5, .5), 'mohit': ('am_eric', 0, .55), 'neighbour': ('af_heart', -.5, .6), 'cobbler': ('im_nicola', -1, .5),
 'quartermaster': ('bm_george', -1.5, .5), 'herald': ('bm_fable', -1, .7), 'champion': ('am_onyx', -2, .5), 'cook': ('am_echo', 1, .5), 'mechanic': ('am_adam', -1, .45), 'driver': ('af_sarah', -1, .5), 'archivist': ('bm_lewis', -1, .35),
 'student': ('af_nova', 0, .5), 'captain': ('bm_daniel', -1, .55), 'king': ('bm_lewis', -2, .45),
 'pilgrimCaptain': ('im_nicola', -1.5, .5), 'boarCaptain': ('am_fenrir', -2, .55), 'orsolaCaptain': ('bm_fable', 0, .55), 'guildCaptain': ('am_echo', -2, .5), 'lanternCaptain': ('bm_lewis', -.5, .3)})
def slug(t): return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', t.lower())))[:60]
def lines():
    out = {}; q = r"(['\"`])((?:\\.|(?!\{0}).)*)\{0}"
    for f in sorted(glob.glob(ROOT + '/content/missions/*/*.ts')):
        s = open(f).read()
        a = re.finditer(r"speaker:\s*" + q.format(1) + r"\s*,\s*line:\s*" + q.format(3), s); b = re.finditer(r"line:\s*" + q.format(1) + r"\s*,\s*speaker:\s*" + q.format(3), s)
        for who, text in [(m[2], m[4]) for m in a] + [(m[4], m[2]) for m in b]: text = text.replace("\\'", "'"); out[f'line.{who}.{slug(text)}'] = (who, text)
    return out
if __name__ == '__main__':
    L = lines(); print(len(L)); print('no voice for:', sorted({w for w, _ in L.values()} - set(CAST))); print(list(L)[:4])
