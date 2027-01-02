"""Record listening decisions for the current pack and the separately cut CC0 auditions."""
import csv
import json
from sheet import DEST, SOUND, build, script

# Only the short list is worth comparing against a new cast. Retaining individual
# readings across a recast also requires the same speaker in neighbouring lines.
SHORTLIST = {
    'raghav': 'arrows.0 behind.0 behind.1 grenade.0 horse.0 roof.0 revive.0',
    'dhruv': 'arrows.0 behind.0 behind.1 grenade.0 horse.0 reload.3 roof.0',
    'mohit': 'arrows.0 behind.0 grenade.0 down.0 roof.0',
    'aadin': 'behind.0 reload.1 roof.0 down.1 revive.0',
    'boar': 'calm.10 heard.00 wait.10 charge.30 charge.40 order.30 spot.30',
    'guild': 'calm.00 calm.40 wait.10 charge.00 charge.10 charge.50 flee.00 flee.10 spot.00 taunt.00',
    'household': 'calm.00 calm.30 heard.00 charge.10 charge.30 order.00 order.10 order.20 spot.01',
    'orsola': 'calm.00 calm.20 heard.20 charge.00 charge.10 charge.50 rally.00 taunt.00 taunt.10',
    'pilgrims': 'calm.00 calm.20 calm.40 heard.10 pray.00 pray.20 wait.20 charge.02 charge.10 charge.30 rally.10 taunt.00 taunt.10',
    'any': 'cry.163728a cry.402645a pain.399626g0 pain.404327g0 pain.404327g1 pain.404327g3 pain.90790a',
    'duel': 'challenge.1', 'surgeon': 'call.0', 'whisper': 'archivist.1',
    'phone': 'still-there-good-drink-something okay-not-that-way-then is-that-are-they-lighting-a-car',
    'quartermaster': 'loyal-that-s-expensive of-course-you-did-you-stopped-chewing i-know-i-counted-them-going-in',
    'herald': 'that-was-not-rehearsed my-lords-is-this-on',
    'champion': 'go-on-then',
    'king': 'have-you-eaten',
}
HEARD = {
    'raghav': 'Firm bark in the warnings, a much older and grainier sound in the explanations.',
    'aadin': 'Bright, understandable, with a careful downward slide. Too much space to sound like a sprint.',
    'dhruv': 'Fastest, light and close. Some useful clean attacks. Under stress he loses the distinction between danger and routine.',
    'mohit': 'Warm, round vowels. His certainty works better as a warning than when he needs help.',
    'phone': 'Close, tired, muffled with a grain at the edges. The same slow gap and settling pitch recur even in danger.',
    'boar': 'Some very clear consonants, then a jump between dry recitation and distant grainy shouting.',
    'guild': 'Strong short Italian calls. The change to thin, metallic long vowels and the even hauling beats give it away.',
    'orsola': 'The projected French carries beautifully in places. Other riders sound like close, measured dictation.',
    'household': 'Short commands cut cleanly. Longer warnings repeat and sprout extra tails.',
    'pilgrims': 'The quiet Latin prayer can work. The level recital of danger or pain has no listener.',
    'champion': 'Dark and muffled, little change in breath between a challenge and yielding.',
    'archivist': 'Two different identities. A bright young voice in the current cues, low male in the old cues and whispers.',
    'king': 'Hollow, growling resonance. The long words about the wounded get no more air or urgency than the greetings.',
    'quartermaster': 'Regular, metallic fall on almost every phrase. Dry economy sometimes fits a calculation, never a fire.',
    'herald': 'Small, tidy English reading with little projection. The aside can work. The commands need an audience.',
    'pilgrimCaptain': 'The deliberate cadence suits the court more than the urgent calls.',
    'duel': 'The second challenge has useful weight. The first has a weak first consonant and four detached beats.',
    'falconer': 'Soft, smeared release with a low sound after the words.',
    'looter': 'Pause for breath but little discovery. The end of Donnerrohr sounds wrong.',
    'surgeon': 'A reassuring repetition with a clear low finish. Useful close by.',
    'whisper': 'Quiet, dry and comprehensible, but changes speaker on the last line. Match the rescue voice before using.',
    'any': 'A single effort can work. Many are sustained screams or sound like cheering. Pitch twins repeat the same performance.',
}
FAULT = {
    'dhruv.where-are-you-don-t-go-off-alone': 'Unnatural extra s after alone.',
    'aadin.smoke-they-can-t-see-us-either-move': 'Smoke loses its S and starts on m.',
    'aadin.spears-across-the-road-get-out-go-around-the-side': 'Spears sounds like beers.',
    'pilgrimCaptain.there-that-one': 'One ends with an extra s sound.',
    'boar.spot.10': 'Stumbles into repeated unrelated sounds after Wagen.',
    'boar.heard.20': 'Thumps and a little rattle after nach.',
    'boar.wait.00': 'Close scrape and a pop after nicht.',
    'boar.wait.30': 'A pair of low impacts after zusammen.',
    'boar.charge.40': 'An unrelated nasal sound after nieder.',
    'boar.flee.40': 'Starts the sentence again and cuts off.',
    'boar.taunt.20': 'Knock after Zeit.',
    'guild.calm.40': 'Restarts alle dita.',
    'guild.wait.00': 'Says piano three times instead of twice.',
    'guild.charge.10': 'First Scale loses its s.',
    'guild.taunt.20': 'Rising wind after restano.',
    'guild.work.00': 'Starts a fourth heave.',
    'guild.work.10': 'Impact and hiss after the last tira.',
    'household.calm.10': 'A low oh follows droit.',
    'household.heard.20': 'Short buzz after vite.',
    'household.flee.20': 'Starts another protégez.',
    'household.spot.20': 'Three alerts instead of two.',
    'household.pain.00': 'A second sire cuts off.',
    'household.pain.10': 'Knock after bras.',
    'orsola.calm.20': 'Breathing becomes a mechanical rumble.',
    'orsola.calm.30': 'Two low moaning noises after longue.',
    'orsola.heard.10': 'Whistle, knocking and crash after the question.',
    'orsola.wait.10': 'Extra low rumble at the end.',
    'orsola.order.20': 'Repeats au pas.',
    'orsola.rally.10': 'Low thump after ligne.',
    'pilgrims.calm.30': 'Hard click after Gerusalemme.',
    'pilgrims.pray.30': 'Clack after Domine.',
    'boar.pain.20': 'Extra voice after weg.',
    'guild.charge.40': 'After dentro, distant muttering and a long rumbling tail.',
    'guild.spot.10': 'Thumps, wind and a low buzzy noise after muro.',
    'guild.work.30': 'Whistles and clicks after corda.',
    'guild.pain.10': 'An extra grunt after the second brucia.',
    'household.flee.00': 'After reculez, a string of puffs, hisses and knocks.',
    'household.flee.10': 'Two loud knocks with faint speech in between.',
    'household.spot.00': 'Extra distorted sounds after roi.',
    'household.spot.10': 'Stalls then continues after roi.',
    'household.spot.30': 'Restarts after là.',
    'orsola.charge.20': 'Flat galop, rumbling and whistle afterwards.',
    'orsola.order.10': 'Adds mais qui after rue.',
    'orsola.pain.00': 'Starts a third cheval.',
    'orsola.spot.30': 'Noisy breath and extra là.',
    'pilgrims.charge.20': 'Starts another Kyrie and cuts it off.',
    'pilgrims.calm.10': 'Swelling wash of noise after notte.',
    'pilgrims.flee.10': 'Fluttering clatter after qua.',
    'pilgrims.spot.20': 'Hiss, whistle and several unrelated pitches after inimici.',
    'any.pain.399626g1': 'Only a click, 0.06 s.',
    'quartermaster.hm': 'Hm sounds like two spoken syllables.',
    'herald.bring-down-the-guild-s-tower': 'Sudden change to another much stronger, darker voice.',
}
EFFORT = {
    '218894g0': 'Weight drops out of the second half. Heavy impact.',
    '218894g2': 'A low, involuntary open sound, loses air fast.',
    '218894g3': 'Strain breaks upwards, good for a hard shove.',
    '218894g7': 'A small dry release for a light contact.',
    '218895g3': 'Air collapses down, the moment after the hit.',
    '218895g5': 'Break in the middle as the chest locks.',
    '218895g8': 'Short forceful push with a clean stop.',
    '218895g9': 'Exhaled effort, slightly longer, clear end.',
}


def assess(k):
    who, suffix = k.replace('line.', '', 1).split(':')[-1].split('.', 1)
    label = who + '.' + suffix
    if label in FAULT:
        return 'reject', FAULT[label]
    if suffix.startswith('beg.'):
        return 'reject', 'The same short spray of hiss before and after the words. A processed, boxed-in voice.'
    if suffix.startswith('argue.'):
        return 'redo', 'A clean change of voice but the gap and stress make each reply sound read in isolation.'
    if who == 'any':
        if suffix.endswith('b'):
            return 'reject', 'Recognisable pitch twin of the same performance.'
        if suffix.startswith(('cry.205740', 'cry.222672', 'cry.108049')):
            return 'reject', 'Sounds like a cheer or a word, breaks the charge.'
        if suffix.startswith(('pain.391362', 'pain.178410')):
            return 'reject', 'Two cries in the same event, makes another impact with no cause.'
    if who in ('raghav', 'dhruv', 'mohit', 'aadin'):
        if suffix.startswith('reload.') and suffix != 'reload.1' and suffix not in SHORTLIST[who].split():
            return 'redo', 'Repeated near-identical stress on LOAD. The same exchange keeps returning.'
        if suffix.startswith('down.') and suffix not in SHORTLIST[who].split():
            return 'redo', 'Words are recognisable, but no interruption from the hit or struggle for breath.'
        if suffix.startswith('revive.') and suffix not in SHORTLIST[who].split():
            return 'redo', 'Reassurance is measured and detached. I do not hear him lifting his friend.'
        if k.startswith('line.'):
            return 'redo', HEARD[who] + ' The explanation sounds more deliberate than the danger allows.'
    return ('compare' if suffix in SHORTLIST.get(who, '').split() else 'redo'), HEARD[who]


def inventory():
    rows = build()
    stems = {}
    for r in rows:
        stems.setdefault(r.get('parent', r['key']), []).append(r)
    result = []
    active = script.lines()
    other = ('line.archivist.', 'line.herald.', 'line.phone.', 'line.king.', 'line.champion.',
             'line.quartermaster.', 'line.pilgrimCaptain.')
    with (SOUND / 'now/voice.tsv').open(encoding='utf8') as f:
        for r in csv.DictReader(f, delimiter='\t'):
            k = r['key']
            if k not in stems and not k.startswith(('v:any.', *other)):
                continue
            status, note = assess(k)
            if k not in stems and not k.startswith('v:any.'):
                status = 'mission' if k in active else 'retired'
            text = ' '.join(x['text'] for x in stems[k]) if k in stems else r['text']
            result.append(dict(key=k, text=text, current=dict(file=r['file'], seconds=float(r['seconds']),
                              decision=status, heard=note), stems=[x['key'] for x in stems.get(k, [])]))
    return result


if __name__ == '__main__':
    lines = inventory()
    print(len(lines), 'packed voices')
    (DEST / 'current.json').write_text(json.dumps(lines, indent=2, ensure_ascii=False) + '\n')
