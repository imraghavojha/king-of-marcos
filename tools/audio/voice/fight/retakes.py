"""Short retake sheets. Use the new close reference for Aadin and one speaker per guard."""
from pathlib import Path
import shutil

from batches import DEST, write, build


def prepare():
    sheet = build()
    calls = [r for r in sheet if r['key'].startswith('player:aadin.') and r['key'].endswith('.0')]
    for r in calls:
        r.update(how='hurt' if '.down.' in r['key'] else 'urgent', distance=.7, pace='quick',
                 direction='Raised chest voice. One breath. A close friend must hear you.')
        if '.revive.' in r['key']:
            r['direction'] = 'Low and private. Lift your friend on up.'
        r['alternatives'] = [dict(direction='Press through the last word on one short, strained breath.', pace='rushed')]
    write('close', calls)
    pleas = [r for r in sheet if '.beg.' in r['key']]
    for r in pleas:
        r.update(how='urgent', distance=.8, pace='rushed',
                 direction='Quiet frightened English, voice trembling as he offers his empty hands.',
                 alternatives=[dict(direction='Desperate, air catches. Make him lower his gun.', pace='quick')])
    # Mix all five companies into each batch.
    pleas.sort(key=lambda r: r['key'].split('.')[-1])
    write('begA', pleas[:13])
    write('begB', pleas[13:])
    # Three different created men for each company. Keep the identifier and the
    # source, so the listener can compare him with adjacent speech.
    homes = {'boar': 'bm_george', 'pilgrims': 'im_nicola', 'orsola': 'bm_daniel',
             'household': 'bm_fable', 'guild': 'em_alex'}
    pool = ['am_adam', 'pm_alex', 'em_santa', 'pm_santa', 'bm_lewis']
    refs = {}
    (DEST / 'synthetic').mkdir(exist_ok=True)
    for i, (company, voice) in enumerate(homes.items()):
        for role, ref in zip(['Veteran', 'Recruit', 'Guard'], [voice, pool[i], pool[i-2]]):
            path = Path.home() / '.cache/kingofmarcos-audio/voice/ref' / (ref + '.wav')
            assert path.is_file()
            preview = DEST / 'synthetic' / path.name
            shutil.copyfile(path, preview)
            refs[company+role] = {'urgent': str(preview.relative_to(DEST))}
    write('soldiers', refs)
    orders = '''boar.order.00 boar.order.10 boar.order.30 orsola.order.10 orsola.order.20
        household.order.20 household.spot.20 household.spot.30 boar.charge.40 guild.charge.10
        guild.charge.00 orsola.charge.20 pilgrims.charge.30 pilgrims.spot.30 guild.work.10'''.split()
    rank = []
    for key in orders:
        r = next(r for r in sheet if r['key'] == 'v:' + key)
        language = {'it':'Italian', 'de':'German', 'fr':'French'}[r['language']]
        rank.append(r | dict(how='urgent', distance=.6, pace='quick', direction=(
            f'Native {language}. Raised, rough chest voice, sharp attack. Call to the next man on one breath.'),
            alternatives=[dict(pace='rushed', direction=f'Short {language} command, pushed out between strides.')]))
    write('orders2', rank)


if __name__ == '__main__':
    prepare()
