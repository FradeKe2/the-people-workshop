const { makeFilter } = require('./src/filter');
const check = makeFilter(require('./src/lists.json'));

const mustBlock = [
  // French, with tricks
  'connard', 'CONNARD', 'c0nn4rd', 'c.o.n.n.a.r.d', 'c o n n a r d', 'connnnnnard', 'c-o-n-n-a-r-d', 'Ç0NNÄRD', 'сonnard' /* Cyrillic с */,
  'espèce de connasse', 'sale pd', 'P.D', 'pédé', 'p3d3', 'tarlouze', 't@rl0uze', 'enculé', 'enkulé'.replace('k', 'c'), 'l\'enculé', 'fdp', 'ntm', 'nique ta mère',
  'n1qu3 t4 m3r3', 'fils de pute', 'fils de p u t e', 'sale arabe', 'sale nègre', 'n3gr3', 'bougnoule', 'youpin', 'salope', '$alope', 's@l0p3',
  'ta gueule', 'gros con', 't\'es un con', 'va te faire foutre', 'batard', 'bâtard', 'gouine', 'tapette', 'putain de merde',
  // English, with tricks
  'fuck', 'f*ck', 'fuuuuuck', 'f.u.c.k', 'f u c k', 'FUCK', 'ｆｕｃｋ', '𝓯𝓾𝓬𝓴', 'fu\u200Bck', 'phuck'.replace('ph', 'f'), 'f4ggot', 'faggot', 'f@gg0t',
  'nigger', 'n1gg3r', 'n-i-g-g-e-r', 'niggerlover', 'nigga', 'shit', 'sh1t', 'bitch', 'b1tch', 'cunt', 'kys', 'kill yourself', 'retarded',
  'motherfucker', 'm0th3rfuck3r', 'dyke', 'tranny', 'kike', 'chink', 'whore', 'slut', 'you idiot', 'quel abruti', 't\'es débile', 'moron', 'asshole', 'a$$hole',
  // Other languages
  'hijo de puta', 'maricón', 'puta madre', 'cazzo', 'vaffanculo', 'stronzo', 'frocio', 'scheiße', 'scheisse', 'arschloch', 'schwuchtel', 'hurensohn',
  'kurwa', 'k u r w a', 'блядь', 'сука', 'xyй', 'cyka', 'orospu', 'klootzak', 'kanker', 'filho da puta', 'caralho', 'viado',
  // Links, contact details
  'visit https://spam.example', 'go to www.spam.com', 'cheap-mods.ru', 'mods(dot)com', 'mail me at a.b@gmail.com', 'call +33 6 12 34 56 78',
];
const mustPass = [
  'Great model, the cylinder cocks and drain cocks animate nicely.',
  'The big black boiler looks amazing. Tied up at the depot it still impresses.',
  'Love it. It runs great on my route. Me too, my friend!',
  'Superbe machine, la pédale d\'homme mort fonctionne, la gerbe d\'étincelles est folle.',
  'Une vitesse folle sur la ligne, bravo. Le tender est très réussi. Un peu de retard au chargement.',
  'Locomotora negra preciosa, la bomba y la pompa funcionan. Gracias!',
  'Bellissima, il pesce è nel tender? Scherzo. La pompa ad aria è perfetta.',
  'Wunderschön! Die Pumpe und der Tender sind toll. Bitte mehr Loks!',
  'Builds 3.0 and 4.6 both work. v1.0 is fine. Tested with TRS19 and TRS22.',
  'The Z-6 Challenger is a 4-6-6-4, the Z-8 too. The Q1 is a 4-6-4-4 duplex.',
  'Assess the smokebox: a class act. Pass the brass, the bass is massive.',
  'Scunthorpe to Penistone run, then Sussex and Essex. Hancock and Peacock approve.',
  'Nice cab view? No cab, but the shaft, rods, nuts, screws and pump are detailed.',
  'Le sifflet est top, la cheminée aussi. Merci pour ce travail gratuit !',
  'Can you pin this for later? You pinned it already.',
  'Une grève a bloqué ma ligne, mais la loco est super. Salopette de mécano incluse ?',
  'I\'m gay and I love this loco. Great job, mate.',
  'Coupling, coupler, buffer, bogie, blow-down valve, blower, injector, firebox, throat sheet.',
  'A fond la caisse, le chauffeur pellette du charbon, le mécanicien régule.',
  'Это лучший паровоз! Спасибо!',
  'Nice one, 5 stars. Hard work paid off.',
  'Honestly the sound sucks and the textures are bad. 2/5, needs work.',
  'Pas fan du son, textures moyennes, mais le modèle est correct. 3/5.',
  'Sadly the 1:87 scale is off but at 100 km/h she flies. 2026 release, thanks.',
  'Great, 10/10. Can\'t wait for the next one!!!',
  'The German Kriegslok history is interesting, Nazi era railways were grim.',
  'Peter here, the sound is great. Bite-sized download too.',
  'Je suis en retard mais quelle machine ! La bite d\'amarrage... non je plaisante, le crochet d\'attelage est top.',
];
let fail = 0;
for (const s of mustBlock) { const r = check(s); if (!r) { fail++; console.log('NOT BLOCKED:', s); } }
for (const s of mustPass) { const r = check(s); if (r) { fail++; console.log('WRONGLY BLOCKED (' + r + '):', s); } }
console.log(fail ? `${fail} failure(s)` : `all ${mustBlock.length + mustPass.length} cases OK`);
process.exitCode = fail ? 1 : 0;
