"""What the host says. Each contingent has its own tongue, so a player can tell who is ahead by ear.
Pilgrims pray in Latin, the Red Boar bark in Low German, the Horse of Saint Orsola call in French,
the Guild haul and curse in Italian, the household order in a Latin-flavoured French. Lantern Brothers never speak.
(id, language, [text], English subtitle)"""
P, B, O, G, H = 'pilgrims', 'boar', 'orsola', 'guild', 'household'
ARMY = {
 P: ('it', {
  'spot': (['Eccoli! Eccoli là! Domine, salva nos!', 'Diabolus! Diabolus venit!', 'Ecce! Ecce inimici!'], 'There! Lord, save us!'),
  'charge': (['Deus lo vult! Deus lo vult!', 'Pro sancta fonte! Avanti tutti!', 'Kyrie eleison! Kyrie eleison!'], 'God wills it!'),
  'pain': (['Mater mea! Ah, mater mea!', 'Domine! Ah, Domine!', 'Miserere! Miserere mei!'], 'Mother! Have mercy!'),
  'flee': (['Fugite! Fugite, fratres!', 'No, no, no! Via! Via di qua!'], 'Run, brothers!'),
  'pray': (['Kyrie eleison. Christe eleison. Kyrie eleison.', 'Miserere nobis, Domine, miserere nobis.', 'Ora pro nobis, sancta mater, ora pro nobis.', 'De profundis clamavi ad te, Domine.'], 'Lord, have mercy.'),
  'rally': (['State, fratres! State cum Deo!', 'Nolite timere! Sancti nobiscum sunt!'], 'Stand, brothers! The saints are with us!')}),
 B: ('de', {
  'spot': (['Da! Da drüben! Zwei Mann!', 'Achtung! Hinter dem Wagen!', 'Ich seh ihn! Links, links!'], 'There, behind the wagon!'),
  'charge': (['Drauf! Drauf, ihr Hunde!', 'Vorwärts! Schilde hoch!', 'Jetzt! Er lädt nach! Drauf!'], 'Now! He is reloading!'),
  'pain': (['Verflucht! Mein Bein!', 'Aah! Ich bin getroffen!', 'Hilfe! Zieht mich weg!'], 'I am hit!'),
  'flee': (['Zurück! Zurück! Das ist es nicht wert!', 'Weg hier! Lauft!'], 'Back! This is not worth the pay!'),
  'order': (['Schilde setzen! Setzen, und halten!', 'Armbrüste! Spannen! Und, schießt!', 'Ruhig. Ruhig. Wartet auf mich.', 'Haken nach vorn!'], 'Plant shields and hold!'),
  'rally': (['Halt! Bleibt stehen! Doppelter Sold!', 'Reihe schließen! Los, los!'], 'Hold! Double pay!')}),
 O: ('fr', {
  'spot': (['Là-bas ! Je les vois ! Là-bas !', 'La bête est levée ! Suivez l\'oiseau !', 'Taïaut ! Taïaut !'], 'There! The quarry is up!'),
  'charge': (['Sus ! Sus ! À moi, Sainte Orsola !', 'Chargez ! Lances basses !', 'Au galop ! Au galop !'], 'Charge! Lower lances!'),
  'pain': (['Ah ! Mon cheval ! Mon cheval !', 'Je suis touché ! Ah, Dieu !'], 'My horse!'),
  'flee': (['Tournez bride ! Tournez bride !', 'En arrière ! Vite !'], 'Turn about!'),
  'order': (['Lâchez les chiens ! Lâchez !', 'Encerclez-les ! Par la rue !', 'Serrez les rangs, au pas !'], 'Loose the dogs!'),
  'rally': (['À la bannière ! À moi, tous !', 'Encore une fois ! En ligne !'], 'To the banner!')}),
 G: ('it', {
  'spot': (['Attenti! Sono sul tetto!', 'Laggiù! Dietro il muro!', 'Eccoli! Buttate giù la porta!'], 'They are on the roof!'),
  'charge': (['Avanti! Giù il muro!', 'Scale! Portate le scale!', 'Fuoco! Dategli il fuoco!'], 'Bring the ladders!'),
  'pain': (['Aah! La mano! La mano!', 'Mi brucia! Mi brucia!', 'Maestro! Aiuto!'], 'It burns!'),
  'flee': (['Crolla! Crolla tutto! Fuori!', 'Via! Via, viene giù!'], 'It is coming down! Out!'),
  'work': (['Oh, issa! Oh, issa! Oh, issa!', 'Tira! E tira! E tira!', 'Piano. Piano. Adesso, spingi!', 'Tenete ferma la corda!'], 'Heave! And heave!'),
  'rally': (['Fermi! Il lavoro non è finito!', 'Con me! Ai vostri posti!'], 'Hold! The work is not done!')}),
 H: ('fr', {
  'spot': (['Les voici ! Pour le roi !', 'Halte ! Au nom du roi !'], 'For the king!'),
  'charge': (['Montjoie ! Pour le roi, avancez !', 'Épées ! En avant !'], 'Swords! Forward!'),
  'pain': (['Ah ! Pardonnez-moi, sire !', 'Ah ! Mon bras !'], 'Forgive me, sire!'),
  'flee': (['Reculez vers le roi ! Reculez !'], 'Fall back to the king!'),
  'order': (['Gardes ! Formez le cercle !', 'Tenez le pont ! Tenez !', 'Archers ! Encochez ! Tirez !'], 'Archers! Nock! Loose!'),
  'rally': (['Debout ! Le roi vous regarde !'], 'Stand! The king is watching!')}),
}
# Second pass: more of the common shouts, and what men say when nobody is fighting. A calm voice is close, low and unhurried.
MORE = {
 P: {'spot': (['Laggiù! Tra le macchine!', 'Santi del cielo, eccoli!'], 'There, between the wagons!'), 'charge': (['Avanti, fratelli! Avanti!', 'Con la croce! Tutti insieme!', 'Santa Maria! Colpite!'], 'Forward, brothers!'),
     'flee': (['Scappate! Scappate!', 'Misericordia! Via!', 'Torniamo al fiume! Presto!'], 'Back to the river!'),
     'calm': (['Hai mangiato, fratello?', 'Fa freddo, questa notte.', 'Prega per me, stanotte.', 'Non è questa, Gerusalemme.', 'Mia madre non mi crederà.'], 'Have you eaten, brother?')},
 B: {'spot': (['Dort! Am Fenster!', 'Vorsicht! Sie haben Rohre!'], 'There! At the window!'), 'charge': (['Los! Alle zusammen!', 'Macht sie nieder!', 'Weiter! Nicht stehen bleiben!'], 'All together!'),
     'flee': (['Raus hier! Raus!', 'Lasst alles liegen! Weg!', 'Lauft um euer Leben!'], 'Leave it all! Run!'),
     'calm': (['Der Sold ist schon wieder zu spät.', 'Hast du noch Brot?', 'Seltsames Land hier.', 'Bleib wach. Ich schlafe zuerst.', 'Was glaubst du, was das ist?'], 'Strange country, this.')},
 O: {'spot': (['Au coin de la rue ! Là !', 'Devant ! Droit devant !'], 'Straight ahead!'), 'charge': (['En avant ! Serrez !', 'Pour Orsola ! Frappez !', 'Ne les laissez pas fuir !'], 'For Orsola!'),
     'flee': (['Sauvez les chevaux !', 'On recule ! On recule !', 'Fuyez ! Fuyez tous !'], 'Save the horses!'),
     'calm': (['Doucement, ma belle. Doucement.', 'Il boite un peu, ce cheval.', 'Tu entends les chiens ?', 'La nuit sera longue.', 'Donne-lui de l\'eau.'], 'Easy, my beauty.')},
 G: {'spot': (['Là sopra! Alla finestra!', 'Attenzione, a sinistra!'], 'Up there, the window!'), 'charge': (['Spingete! Spingete!', 'Dentro! Tutti dentro!', 'Buttatelo giù!'], 'Push! Inside!'),
     'flee': (['Lasciate gli attrezzi! Via!', 'Correte! Correte!', 'Fuori di qui, presto!'], 'Leave the tools!'),
     'calm': (['Passami il martello.', 'Questa pietra non è pietra.', 'Chi ha costruito tutto questo?', 'Ancora un colpo, e basta.', 'Attento alle dita.'], 'Pass me the hammer.')},
 H: {'spot': (['Alerte ! Alerte !', 'Là ! Ils sont là !'], 'Alarm!'), 'charge': (['Avec moi, gardes !', 'Pas de quartier !', 'Frappez fort !'], 'With me, guards!'),
     'flee': (['En arrière ! En ordre !', 'Protégez le roi !', 'Repliez-vous ! Vite !'], 'Fall back! In order!'),
     'calm': (['Le roi ne dort plus.', 'Tenez-vous droit.', 'Rien à signaler.', 'Qui va là ? Ah, c\'est toi.', 'On relève la garde à l\'aube.'], 'Nothing to report.')},
}
# Third pass: the mass in front of the player. `wait` is said low, between men who are afraid. `taunt` is thrown across the gap.
# `heard`: somebody who suspects nothing hears a bottle or a telephone.
MASS = {
 P: {'wait': (['Aspettate. Aspettate.', 'State insieme, fratelli.', 'È solo. È un uomo solo.', 'Non guardarlo negli occhi.'], 'He is alone.'), 'taunt': (['Vieni fuori! Vieni!', 'Demonio! Torna all\'inferno!', 'Dio ti vede!'], 'God sees you!'), 'heard': (['Hai sentito?', 'Chi è là?', 'Vado io a vedere.'], 'Did you hear that?')},
 B: {'wait': (['Warten. Noch nicht.', 'Er muss nachladen.', 'Wer geht zuerst? Ich nicht.', 'Schilde zusammen.'], 'Who goes first? Not me.'), 'taunt': (['Komm her, du Feigling!', 'Na los! Schieß doch!', 'Wir haben Zeit!'], 'We have time!'), 'heard': (['Was war das?', 'Hast du das gehört?', 'Ich seh mal nach.'], 'What was that?')},
 O: {'wait': (['Attendez. Pas encore.', 'Il est rapide, celui-là.', 'Tenez les chevaux.', 'Il regarde ailleurs.'], 'Not yet.'), 'taunt': (['Sors de là ! Bats-toi !', 'Tu fuis comme un lièvre !', 'À découvert, lâche !'], 'Come out and fight!'), 'heard': (['Tu as entendu ?', 'Qui va là ?', 'Je vais voir.'], 'I will go and see.')},
 G: {'wait': (['Piano. Piano.', 'Aspetta che ricarichi.', 'Guarda le mani, le mani.', 'Uno alla volta, no. Insieme.'], 'Watch his hands.'), 'taunt': (['Ti buttiamo giù la casa!', 'Esci, topo!', 'Quanti colpi ti restano?'], 'How many shots have you left?'), 'heard': (['Cos\'è stato?', 'Senti? Là dietro.', 'Vado a vedere.'], 'There, behind.')},
 H: {'wait': (['Tenez la ligne.', 'Attendez l\'ordre.', 'Silence dans les rangs.', 'Il est à bout.'], 'Wait for the order.'), 'taunt': (['Rends-toi, au nom du roi !', 'Jette ton arme !', 'Tu es seul !'], 'You are alone!'), 'heard': (['Qu\'est-ce que c\'est ?', 'Vous avez entendu ?', 'Allez voir. Vite.'], 'Go and look.')},
}
for c, d in MASS.items(): ARMY[c][1].update(d)
for c, d in MORE.items():
    for k, (ts, sub) in d.items():
        # Later takes continue the numbering, so earlier recordings keep their names.
        old = ARMY[c][1].get(k, ([], sub)); ARMY[c][1][k] = (old[0] + ts, old[1])
SPECIAL = {  # warnings and set pieces
 'duel.challenge': ('fr', ['Toi ! Oui, toi ! Viens ! Seul !', 'Une lame ! Un homme ! Approche !'], 'You! Alone! Come!'),
 'surgeon.call': ('it', ['Fermo, fermo, ti tengo. Ti tengo, fratello.', 'Resta sveglio. Guardami. Guardami!'], 'I have you, brother.'),
 'looter.gun': ('de', ['Ha! Ich hab es! Ich hab das Donnerrohr!'], 'I have the thunder pipe!'),
 'falconer.call': ('fr', ['Va, ma belle ! Trouve-les !'], 'Go, my beauty! Find them!'),
 'whisper.archivist': ('it', ['Silentium. Silentium. Legimus.', 'Quis est? Quis est inter libros?', 'Audio te. Audio te respirare.'], 'I hear you breathing.'),
}
# He has thrown his weapon down and speaks to whoever stands in front of him, so in the only words of theirs he knows. Under a second and a half, and nothing about the story.
BEG = {
 P: ['Please, no!', 'Don\'t! Don\'t!', 'Mercy! Mercy!', 'I have nothing!', 'No, no, please!'],
 B: ['Don\'t!', 'I yield!', 'Look, it\'s down!', 'All right! All right!', 'Enough! Enough!'],
 O: ['I yield, I yield!', 'See? Empty hands!', 'Wait! Wait!', 'Please, don\'t!', 'It\'s down! Look!'],
 G: ['I\'m not a soldier!', 'Here, take it!', 'No, no, no!', 'Please! My hands!', 'Stop! I\'m done!'],
 H: ['I yield!', 'It\'s down, it\'s down!', 'Don\'t shoot!', 'Quarter! Quarter!', 'Please, not here!'],
}
for c, ts in BEG.items(): ARMY[c][1]['beg'] = (ts, 'Please, no!')
ENGLISH = {'beg'}
# Two who have not noticed anybody and are quarrelling, low, so that the others do not wake. (who, what), 2 to 4 seconds. Spoken by army.py.
ARGUE = {
 P: [[(0, 'That\'s my blanket.'), (1, 'It was mine yesterday.')], [(0, 'You snore.'), (1, 'I pray.'), (0, 'You snore.')], [(0, 'You took the big half.'), (1, 'There is no big half.')]],
 B: [[(0, 'You owe me two.'), (1, 'One. I paid you one.')], [(0, 'It\'s your watch.'), (1, 'It was my watch last night.')], [(0, 'You said turn left.'), (1, 'I said wait.')]],
 O: [[(0, 'You fed him twice.'), (1, 'He was hungry twice.')], [(0, 'That\'s my saddle.'), (1, 'Then you carry it.')], [(0, 'You left the gate open.'), (1, 'You left it open.')]],
 G: [[(0, 'It\'s crooked.'), (1, 'The floor is crooked.')], [(0, 'Where is the hammer?'), (1, 'You had the hammer.')], [(0, 'Measure it again.'), (1, 'I measured it twice.')]],
 H: [[(0, 'Stand up straight.'), (1, 'I am straight.')], [(0, 'You were late.'), (1, 'The bell was late.')], [(0, 'Give me the lamp.'), (1, 'Say please.'), (0, 'No.')]],
}
def shorts():
    """{ id: (who, text) } of what army.py speaks: line 3 of the pilgrims' .beg is `pilgrims.beg.30`, as generate.py would call its first take of it."""
    return {**{f'{c}.beg.{i}0': (c, t) for c, ts in BEG.items() for i, t in enumerate(ts)}, **{f'{c}.argue.{i}0': (c, ' '.join(t for _, t in q)) for c, qs in ARGUE.items() for i, q in enumerate(qs)}}
PLAYER = {  # plain, useful, never a joke
 'reload': ['Reloading!', 'I\'m reloading, cover me.'], 'down': ['I\'m down! Over here!', 'I\'m hit bad, I need help.'], 'revive': ['Come on, get up. I got you.', 'You\'re okay. On your feet.'],
 'grenade': ['Grenade out!', 'Fire in the hole!'], 'behind': ['Behind you!', 'Behind us, behind us!'], 'horse': ['Horses! Horses coming!'], 'roof': ['On the roof!', 'Up top, look up!'], 'arrows': ['Arrows! Get inside!'], 'empty': ['I\'m out!'], 'collapse': ['It\'s coming down! Move, move!'],
}
