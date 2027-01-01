"""Build the fight director's sheet from the current script and the pack's actual take IDs.
Run with Python 3.11+. No model or audio device. Additional reads are instructions,
never fabricated pack keys. The caller chooses which read to record in each round.
"""
import csv
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import script
from lines import ARMY, ARGUE, SPECIAL

SOUND = Path.home() / '.t3/king-of-marcos-assets/sound'
DEST = SOUND / 'directors/fight'
FRIENDS = {
    'raghav': 'Plain, level start. Save the force for the word that changes his mind.',
    'aadin': 'Thought tumbles out before you have breath. Catch yourself.',
    'dhruv': 'Low and rough. Let the hard consonants do the work. Stop the instant he gets it.',
    'mohit': 'Quick upward turn. Push the warning up through a tight jaw.',
}
# Intention, situation, delivery, reach in metres, breath and stress.
CALLS = {
    'behind': ('Turn your friend before the blade lands.', 'He is looking the wrong way.', 'shouting', 7,
               'Punch HIND on one breath. If repeated, the second is higher and shorter.'),
    'arrows': ('Get them under a roof.', 'You see the volley clear the wall.', 'shouting', 11,
               'Arrows must land immediately. Ride the same breath through SIDE.'),
    'down': ('Make your friend turn and find you.', 'On your back, wind knocked out.', 'hurt', 6,
             'Squeeze out the first words, take a broken breath, spend what is left on here or help.'),
    'grenade': ('Keep your friends clear of the blast.', 'It has already left your hand.', 'shouting', 9,
                'Throw the final vowel out with your arm. No preparatory breath.'),
    'collapse': ('Pull your friend out of the falling rubble.', 'The ceiling gives way.', 'shouting', 5,
                 'Lean hard on down. The second move gets cut short as you duck.'),
    'revive': ('Keep him conscious while you lift him.', 'Kneeling beside him under fire.', 'urgent', .4,
               'Low and private. Lift on up or feet, let the strain interrupt your breath.'),
    'horse': ('Get the others out of the riders’ path.', 'Hooves coming fast on your flank.', 'shouting', 13,
              'First horses jumps out. Force the rest through the next stride.'),
    'empty': ('Get somebody to take your place.', 'You have just tried the trigger twice.', 'urgent', 4,
              'Almost swallow the first syllable. End OUT in frustration, on air.'),
    'roof': ('Turn the next rifle upwards.', 'Your friend missed the high archer.', 'shouting', 9,
             'Hit the height, short and high. No air before the warning.'),
    'reload': ('Keep a friend firing while your hands are busy.', 'Reaching for the next magazine.', 'urgent', 4,
               'On the outbreath. Lean on LOAD and turn straight back to work.'),
}
CREW = {
    'they-re-at-the-car': ('Save the ride home.', 'Point past your friend, spit out torches.'),
    'hey-they-re': ('Get the pack back.', 'Hey is disbelief. Hurry through to OUR.'),
    'they-re-blocking': ('Save the last way out.', 'Door takes all the remaining air.'),
    'where-are-you': ('Call a friend back to the group.', 'Listen for the answer, then let worry break through.'),
    'smoke': ('Get the others moving unseen.', 'Cough held back, race the cloud to Move.'),
    'they-re-all-bunched': ('Get a grenade over the shield.', 'Lose interest in the explanation halfway through. Hit throw.'),
    'they-re-watching': ('Slip the group past the watch.', 'Roofs up, street down, barely any air in between.'),
    'they-re-keeping': ('Get your friend to aim carefully.', 'Sound almost pleased to spot the gap. Cut off at off.'),
    'he-shouts': ('Point your friend at the real leader.', 'Dismiss the loud one. Hit OTHER.'),
    'dogs-up': ('Stop your friends walking into the dogs.', 'Check your stride at dogs, then hurry the rest.'),
    'spears-across': ('Get everybody out before you hit the spears.', 'One panicked breath, almost lose go around.'),
    'they-re-shutting': ('Break the door before you are trapped.', 'Short of breath, impatience on hit.'),
    'check-the-fallen': ('Get a dry shooter back in the fight.', 'See it first, catch your breath, offer ammo with relief.'),
}
PHONE = {
    'is-that': ('Get him to look back at his car.', 'Lose the start as you see the flame, break up on lighting.'),
    'somebody-s': ('Get him to protect his ammunition.', 'Man is a worried afterthought, all one breath.'),
    'that-s-your': ('Make him hear the danger at his door.', 'Say it again much faster when he misses it.'),
    'still-there': ('Make him take care of himself.', 'Wait a beat for him. Breathe out on good.'),
    'okay-breathe': ('Slow his breathing to match yours.', 'Give him a breath to follow. Let the last part surprise you.'),
    'i-can-hear': ('Get permission to relax.', 'Listen for the birds. Half a smile, bargain on little.'),
    'you-re-breathing': ('Make him get out of sight.', 'Listen into the receiver, fear catches at weird. Push through.'),
    'don-t-be': ('Get him behind cover without scaring him.', 'Try the joke for his sake. Quiet, quite serious on wall.'),
    'how-many': ('Get an honest count from him.', 'Give him time to answer, swallow the disappointment.'),
    'take-one': ('Let him take what he needs.', 'Lower your voice on theirs, reluctant breath out.'),
    'okay-not': ('Get him willing to try again.', 'Recover from the fright. Small exhale on then.'),
    'new-plan': ('Talk him into slowing down.', 'Change your mind in the gap. Stress slower gently.'),
    'that-was': ('Check that the scream was somebody else.', 'Half joke evaporates before you finish asking.'),
    'i-counted': ('Get any sign of life from him.', 'Keep it together to hundred, air fails on something.'),
}
# Keep all three readings on one identity. Each is a separate audition.
def directed(key, text, speaker, wants, situation, how, distance, direction, pace='quick',
             language='en', offset=0, **extra):
    if how in ('whispering', 'calm'):
        alternatives = [('normal', 'Wait for the listener to look up, then settle low.'),
                        ('quick', 'You may be overheard. Drop the pitch and finish early.'),
                        ('slow', 'Hesitate on a thin breath, lift the last stressed syllable.')]
    elif how == 'hurt':
        alternatives = [('quick', 'A high catch, then lose air fast.'),
                        ('normal', 'Low, fighting to get the last sound out.'),
                        ('rushed', 'Sudden short release as you try to stand.')]
    else:
        alternatives = [('quick', 'A single falling call, clean through the end.'),
                        ('rushed', 'He has not heard you. Higher, over the next shot.'),
                        ('normal', 'Get his eye first. Bear down low on the key word.')]
    options = []
    for j in range(3):
        speed, note = alternatives[(j + offset) % 3]
        options.append(dict(pace=pace if j == 0 and not offset else speed, direction=direction + ' ' + note))
    return dict(key=key, text=text, speaker=speaker, wants=wants, situation=situation,
                how=how, distance=distance, language=language, **options[0], alternatives=options[1:], **extra)


def friends(pack):
    for kind, cues in CALLS.items():
        for who, style in FRIENDS.items():
            for k, r in pack.items():
                if k.startswith(f'player:{who}.{kind}.'):
                    want, scene, how, d, note = cues
                    n = int(k.rsplit('.', 1)[1])
                    if kind == 'reload' and n == 1:
                        note = 'Turn your head on cover, it is a request for help. Keep the final me.'
                    if kind == 'reload' and n >= 2:
                        note = {2: 'Pulled mag sticks. Snap the word off in irritation.',
                                3: 'Already ducking, out of air after LOAD.',
                                4: 'From cover, low and economical on one short breath.',
                                5: 'The other gun goes quiet. Make the call carry.'}[n]
                    yield directed(k, r['text'], who, want, scene, how, d, style + ' ' + note, offset=n % 3)


def matching(slug, table):
    return next(v for k, v in table.items() if slug.startswith(k))


def conversation():
    for who, words in [*script.crew(), ('player', 'Check the fallen. They carry ammo.')]:
        slug = script.slug(words)
        if who == 'phone':
            want, note = matching(slug, PHONE)
            urgent = slug.startswith(('is-that', 'somebody', 'that-s-your', 'you-re-breathing', 'i-counted'))
            yield directed(f'line.phone.{slug}', words, who, want, 'Alone with his breathing in your ear.',
                           'urgent' if urgent else 'calm', .08, note, 'quick' if urgent else 'normal')
        else:
            want, note = matching(slug, CREW)
            for actor, style in FRIENDS.items():
                far = slug.startswith('where-are')
                quiet = slug.startswith(('they-re-watching', 'dogs-up'))
                yield directed(f'line.{actor}.{slug}', words, actor, want, 'He is going on alone.' if far else
                               'Your friend has missed what you just saw.', 'whispering' if quiet else 'shouting'
                               if far or '!' in words else 'urgent', 42 if far else 1 if quiet else 6, style + ' ' + note)


HOUSE = {
    'boar': 'Fighting for wages. Save air, hit the first hard consonant.',
    'guild': 'Hands occupied. Use the moment the weight comes off to breathe.',
    'pilgrims': 'Listen for the man beside you to answer. Let doubt into the last vowel.',
    'orsola': 'Speak from the saddle. Steady the breath against the rise of the horse.',
    'household': 'The king can hear you. Keep a lid on your fear.',
}
FIELD = {
    'spot': ('Turn the nearest spears towards a stranger.', 'First glimpse through the gap.', 'shouting', 11, 'Start high on discovery. Give the direction on the way down.'),
    'charge': ('Bring the second rank with you.', 'Breaking into a run.', 'shouting', 14, 'Project over armour on a running breath. Finish before the first strike.'),
    'taunt': ('Draw the shooter out of cover.', 'Across a narrow street.', 'shouting', 17, 'Make the insult personal. Give him time to hear the last word.'),
    'rally': ('Stop the men running.', 'Your front rank has gone down.', 'shouting', 9, 'Alarm first. Force a steadier second beat.'),
    'order': ('Get the rank to act as one.', 'They are watching your hand.', 'shouting', 16, 'Let the last verb fall with your arm. Decisive stop.'),
    'work': ('Get the other men to pull with you.', 'You feel the timber slip.', 'urgent', 5, 'Heave against the vowel. Short recovery in the gap.'),
    'flee': ('Get the last man out with you.', 'Already turning away.', 'urgent', 7, 'A frantic breath over the shoulder, lose air as you run.'),
    'pain': ('Make the man beside you help.', 'You cannot stay upright.', 'hurt', 2, 'First sound escapes, then form the words with what is left.'),
    'beg': ('Stop the shooter pulling the trigger.', 'Your weapon just hit the ground.', 'hurt', 3, 'Barely enough air. Rush the English in under a second and a half.'),
    'pray': ('Settle the man beside you and yourself.', 'The wait before contact.', 'whispering', .7, 'A familiar prayer, half to yourself, no declamation.'),
    'wait': ('Keep your neighbour from breaking cover.', 'Both of you are watching the enemy.', 'whispering', .6, 'Barely move your lips. No breath between repeated words.'),
    'calm': ('Pass the time with the man on watch.', 'Nobody expects trouble.', 'calm', 1.5, 'Leave space for his reply. Ease out on the last word.'),
    'heard': ('Check if the sentry heard it too.', 'A little noise in the dark.', 'whispering', 2, 'Break off to listen. A held breath at the end.'),
    'argue': ('Win a petty dispute without waking the camp.', 'A companion disputes your claim.', 'whispering', .8, 'Half a breath, a dry correction. Never raise the volume.'),
}
SPECIALS = {
    'duel': ('champion', 'Make one boy step out alone.', 'Lowering the point of your sword.', 'shouting', 10, 'Single him out. Cut the last command off hard.'),
    'surgeon': ('surgeon', 'Keep a casualty awake.', 'Holding him against you.', 'urgent', .4, 'Lower on each repetition as you get a grip.'),
    'looter': ('looter', 'Get the others to notice your prize.', 'You have just stolen a gun.', 'shouting', 9, 'Surprise bursts out. A delighted catch before Donnerrohr.'),
    'falconer': ('falconer', 'Send your bird after the quarry.', 'Glove up in the air.', 'urgent', 2, 'Tender at first. Send the last two syllables up with her.'),
    'whisper': ('archivist', 'Make the intruder give himself away.', 'Listening between shelves.', 'whispering', 3, 'Close and still. Use the silence to locate him.'),
}


def host(pack):
    # The pack stores a shared subtitle. It often has no words in common with the recording.
    for key in pack:
        if not key.startswith(('v:', 'calm:')):
            continue
        group, kind, code = key.split(':')[1].split('.')
        if group == 'any':
            continue  # human recordings only
        if group in SPECIALS:
            who, *brief = SPECIALS[group]
            lang, texts, _ = SPECIAL[group + '.' + kind]
            yield directed(key, texts[int(code)], who, *brief, language=lang)
            continue
        i, take = int(code[:-1]), int(code[-1])
        want, scene, how, dist, direction = FIELD[kind]
        actor = lambda n: group + ('Veteran', 'Recruit', 'Guard')[(i + n) % 3]
        if kind == 'argue':
            for part, (person, words) in enumerate(ARGUE[group][i]):
                yield directed(f'{key}.part{part}', words, actor(person), want, scene, how, dist,
                               HOUSE[group] + ' ' + direction, 'normal' if not part else 'quick',
                               parent=key, part=part)
            continue
        lang, lines = ARMY[group]
        words = lines[kind][0][i]
        if kind == 'beg':
            lang = 'en'
        # As in generate.py, Italian pronunciation for the Latin lines.
        yield directed(key, words, actor(take), want, scene, how, dist, HOUSE[group] + ' ' + direction,
                       'normal' if how in ('calm', 'whispering') else 'quick', lang, (i + take) % 3)


def build():
    with (SOUND / 'now/voice.tsv').open(encoding='utf8') as f:
        pack = {r['key']: r for r in csv.DictReader(f, delimiter='\t')}
    rows = [*friends(pack), *conversation(), *host(pack)]
    keys = {r['key'] for r in rows}
    assert len(keys) == len(rows)
    addresses = {r.get('parent', r['key']) for r in rows}
    assert addresses <= pack.keys(), addresses - pack.keys()
    assert script.called() <= keys
    for key in addresses:
        if '.argue.' in key:
            assert ' '.join(r['text'] for r in rows if r.get('parent') == key) == pack[key]['text']
    return rows


if __name__ == '__main__':
    rows = build()
    DEST.mkdir(parents=True, exist_ok=True)
    temp = DEST / 'sheet.tmp'
    temp.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    temp.replace(DEST / 'sheet.json')
    print(len(rows), 'stems for', len({r.get('parent', r['key']) for r in rows}), 'keys')
