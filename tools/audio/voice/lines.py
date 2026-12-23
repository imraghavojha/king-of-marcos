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
SPECIAL = {  # warnings and set pieces
 'duel.challenge': ('fr', ['Toi ! Oui, toi ! Viens ! Seul !', 'Une lame ! Un homme ! Approche !'], 'You! Alone! Come!'),
 'surgeon.call': ('it', ['Fermo, fermo, ti tengo. Ti tengo, fratello.', 'Resta sveglio. Guardami. Guardami!'], 'I have you, brother.'),
 'looter.gun': ('de', ['Ha! Ich hab es! Ich hab das Donnerrohr!'], 'I have the thunder pipe!'),
 'falconer.call': ('fr', ['Va, ma belle ! Trouve-les !'], 'Go, my beauty! Find them!'),
 'whisper.archivist': ('it', ['Silentium. Silentium. Legimus.', 'Quis est? Quis est inter libros?', 'Audio te. Audio te respirare.'], 'I hear you breathing.'),
}
PLAYER = {  # plain, useful, never a joke
 'reload': ['Reloading!', 'I\'m reloading, cover me.'], 'down': ['I\'m down! Over here!', 'I\'m hit bad, I need help.'], 'revive': ['Come on, get up. I got you.', 'You\'re okay. On your feet.'],
 'grenade': ['Grenade out!', 'Fire in the hole!'], 'behind': ['Behind you!', 'Behind us, behind us!'], 'horse': ['Horses! Horses coming!'], 'roof': ['On the roof!', 'Up top, look up!'], 'arrows': ['Arrows! Get inside!'], 'empty': ['I\'m out!'], 'collapse': ['It\'s coming down! Move, move!'],
}
