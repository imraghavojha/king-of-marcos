"""Voice design notes and shared sides. No voice recordings or preset speaker IDs."""
import json
import sys

FRIENDS = ('raghav', 'aadin', 'dhruv', 'mohit')
LOCAL = "Nineteen-year-old man speaking ordinary American English, raised in central Texas. "
VOICES = {
    'raghav': LOCAL + 'Low, warm, chesty and slightly rough. Dry, lets the last syllable drop.',
    'aadin': LOCAL + 'Light high tenor, bright and forward, quick clipped words, smile in his voice.',
    'dhruv': LOCAL + 'Soft mid-low pitch, airy and mellow, vowels stretch, thinking as he speaks.',
    'mohit': LOCAL + 'Middle pitch with a pinched nasal buzz. Punchy, restless, sudden pitch jumps.',
    'student': 'Young woman from Austin, American English. Bright quick alto, a catch on high notes.',
    'quartermaster': 'Middle aged man with a low reedy voice, precise learned English with a light Italian accent.',
    'neighbour': 'Woman in her fifties, central Texas English, gentle husky low register with a lilt.',
    'levy': 'Young man, thin raspy tenor, conversational English with a soft Portuguese accent.',
    'driver': 'Woman about thirty, natural American English, firm dark alto with a twang, economical.',
    'herald': 'Man in his forties, trained ringing tenor. Formal English with a light Spanish accent.',
    'walt': 'Older Texas man, sleepy gravelly baritone, mild natural drawl, unhurried.',
    'reader': 'Mature man, soft dry voice, deliberate English with a French accent.',
    'mate': 'Man of thirty, central Texas English, high cracked voice and uneven pace.',
    'okafor': 'Woman around forty, American English, low and warm, clearly articulated, steady rhythm.',
    'phone': 'Young woman from central Texas, conversational American English, soft husky middle register with quick rising questions.',
    'mechanic': 'Man in his late thirties from central Texas, worn deep voice, short economical words, mild drawl.',
    'rosa': 'Texas woman around fifty with a clear resonant alto and lightly rolled consonants, crisp rhythm.',
    'clerk': 'Young man with a papery high voice, careful syllables and a subtle Portuguese accent in English.',
    'sergeant': 'Career soldier in his forties, rough chest voice, short abrupt groups in Spanish-accented English.',
    'guard': 'Adult man, lean nasal baritone with lightly accented Spanish English and a deliberate rhythm.',
    'cook': 'Older man with a warm broad tenor and an easy conversational American drawl.',
    'ines': 'Young woman, clear light American English with a little Texas twang, very fast and precise.',
    'teo': 'Teenage boy from Texas with a high thin almost breaking voice, light breath at the end of phrases.',
    'harold': 'Man around sixty, worn mellow baritone, quiet unhurried Texas drawl.',
    'marshal': 'Old knight, hoarse bass, measured English with a soft Italian accent.',
    'master': 'Older man, resonant nasal baritone, quick crisp English with a subtle Spanish accent. Counts on being obeyed.',
    'king': 'Man in his late fifties. Thin, worn and unusually quiet, deliberate learned English with a French accent, a soft rasp on vowels.',
    'surgeon': 'Man around forty, controlled and warm with a light clear tenor, speaking careful English with an Italian accent.',
    'teacher': 'Texas woman around fifty with a resonant chest voice, a brisk rhythm and crisp final consonants.',
    'owner': 'Older male theatre owner from Texas. Easy intimate low speech, weary with a small smile and a faint dry whistle on s sounds.',
    'kellamGuard': 'Texas man in his early thirties. Low soft-spoken, sleep-starved and wry. Slightly frayed ends of words, a slow smile.',
    'mason': 'Man in his forties. A rough high baritone with a short rasp and hard dental consonants. English with a light northern Italian accent.',
    'pubCaller': 'Woman in her late thirties from south Texas. Close warm dark alto with a little creak and long weary vowels. Hesitates before every new thought.',
}
MODES = {
    'calm': ('Easy conversational voice', "I left the truck out front. I thought you might need it."),
    'urgent': ('Urgent, breathless, pushing the words out', "Come on, we can still get through. Give me your hand."),
    'shouting': ('Full throated loud yell over gunfire', "Get out of there! Run! Get behind the truck!"),
    'whispering': ('Barely audible unvoiced whisper', "Stay down. See his feet under the door?"),
    'hurt': ('In pain, voice breaks, catches breath', "Ah, wait. Easy. I can't put my weight on it."),
}

def side(key, text, speaker, wants, how, distance, pace, direction):
    return dict(key=key, text=text, speaker=speaker, wants=wants, how=how,
                distance=distance, pace=pace, direction=direction)


def audition():
    return [
        side('01', "Well, there goes your deposit.", 'raghav', "Make a friend grin.", 'whispering', .6, 'normal', "Under his breath, bone dry."),
        side('02', "Get across! I'll cover you!", 'raghav', "Save a friend across the street.", 'shouting', 25, 'rushed', "Scream above the shots."),
        side('03', "Hang on. I ran the whole way.", 'aadin', "Get a second to recover.", 'urgent', 1, 'quick', "Pant between phrases after a sprint."),
        side('04', "Ow! Don't touch it. Please.", 'dhruv', "Stop his friend moving his leg.", 'hurt', .7, 'slow', "A sharp cry, then pleading through clenched teeth."),
        side('05', "Yeah. Yeah, I can do it.", 'mohit', "Convince himself.", 'calm', 2, 'normal', "Concealing fear, a tremor on the first word."),
        side('06', "Son, it's four in the morning.", 'walt', "Get the kid off his doorstep.", 'calm', 2, 'slow', "Exhausted, barely awake, impatient."),
        side('07', "Hold the gate until the last cart is through!", 'marshal', "Make the men hold.", 'shouting', 12, 'normal', "A weathered command, stress last."),
        side('08', "He's right outside the door.", 'dhruv', "Keep his friend hidden.", 'whispering', .3, 'slow', "Breathy, terrified, no vocal tone."),
        side('09', "Duck!", 'mohit', "Warn a friend.", 'shouting', 6, 'rushed', "One sudden explosive yell."),
        side('10', "You brought a fork? For that?", 'aadin', "Share his disbelief.", 'calm', 1, 'quick', "Break into a small surprised laugh after fork."),
        side('11', "I used to sit out here with my dad and count the cars going by, till one night he fell asleep and I kept counting.", 'raghav', "Keep an injured friend awake.", 'calm', .6, 'slow', "Quiet intimate reminiscence, a sad smile at the end."),
        side('12a', "If I could just get the key in the lock—", 'dhruv', "Buy more time.", 'urgent', 1, 'quick', "Rushed, interrupted mid-thought."),
        side('12b', "Move, I've got it!", 'aadin', "Take over.", 'urgent', 1, 'rushed', "Cut in sharply, frustrated."),
    ]


def references(speakers):
    for speaker in speakers:
        for how, (_, text) in MODES.items():
            distance = {'shouting': 20, 'whispering': .3}.get(how, 2)
            pace = {'urgent': 'quick', 'shouting': 'quick', 'hurt': 'slow'}.get(how, 'normal')
            yield side(f'{speaker}.{how}', text, speaker, 'Help a friend.', how, distance, pace, '')


if __name__ == '__main__':
    rows = list(references(sys.argv[1:])) if sys.argv[1:] else audition()
    print(json.dumps(rows, indent=2, ensure_ascii=False))
