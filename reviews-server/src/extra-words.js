// Hand-made additions and exceptions on top of the public multilingual list
// (LDNOOBW, "naughty-words" on npm, CC BY 4.0).
// More words can be added later from the admin page, without touching the code.

// Insults, slurs and hate words the public list misses.
exports.BLOCK = [
  // French
  'pd', 'pede', 'pedes', 'pedale', 'tarlouze', 'tarlouzes', 'tafiole', 'tantouze', 'enculer', 'encules', 'enculee', 'enculees',
  'negre', 'negres', 'negresse', 'bougnoule', 'bougnoules', 'bougnoul', 'youpin', 'youpine', 'youpins', 'bicot', 'bicots',
  'fdp', 'ntm', 'tg', 'batard', 'batards', 'batarde', 'travelo', 'travelos', 'bamboula', 'gouines', 'chinetoque', 'chinetoques',
  'niakoue', 'feuj', 'sous merde', 'connards', 'connasses', 'salopes', 'putes', 'gogol', 'gogole', 'trisomique',
  'nique ta mere', 'nique ta race', 'ta mere la pute', 'fils de pute', 'va te faire foutre', 'va te faire enculer', 'ferme ta gueule',
  'ta gueule', 'sale arabe', 'sale noir', 'sale juif', 'sale pd', 'sale gay', 'sale gouine', 'sale nègre', 'sale race', 'sale con',
  'gros con', 'pauvre con', 'espece de con', 't es un con', 't es con', 'sale chien', 'grosse merde', 'petite merde', 'sieg heil', 'heil hitler', 'white power', 'suicide toi', 'suicides toi', 'va crever', 'va mourir',
  'idiot', 'idiots', 'imbecile', 'imbeciles', 'cretin', 'cretins', 'abruti', 'abrutis', 'abrutie', 'debile', 'debiles', 'moron', 'morons',
  // English
  'chink', 'chinks', 'gook', 'gooks', 'dyke', 'dykes', 'tranny', 'trannies', 'kike', 'kikes', 'spic', 'spics', 'wetback', 'wetbacks',
  'raghead', 'towelhead', 'sandnigger', 'beaner', 'beaners', 'paki', 'pakis', 'coon', 'coons', 'jigaboo', 'porchmonkey',
  'fag', 'fags', 'faggots', 'niggers', 'niggas', 'retarded', 'ass', 'kys', 'kill yourself', 'kill urself', 'go die',
  'neck yourself', 'hang yourself', 'gas the jews',
  // Russian (the public list only has transliterations)
  'блядь', 'блять', 'бля', 'блядина', 'сука', 'суки', 'сучка', 'хуй', 'хуя', 'хуе', 'хуйня', 'нахуй', 'похуй', 'пизда', 'пиздец', 'пизди', 'ебать',
  'ебаный', 'ёбаный', 'ебал', 'ебло', 'мудак', 'мудаки', 'пидор', 'пидоры', 'пидорас', 'пидар', 'гондон', 'долбоёб', 'долбоеб', 'уёбок', 'уебок',
  'шлюха', 'залупа', 'чмо', 'жид', 'жиды', 'чурка', 'хачи', 'черножопый', 'даун', 'идиот',
  'suka', 'cyka', 'blyat', 'blyad', 'blya', 'khuy', 'pizdec', 'pizdets', 'pidor', 'pidoras', 'mudak', 'gandon', 'zhid', 'churka',
  // Dutch
  'kanker', 'kankerlijer', 'tyfus', 'tering', 'mongool', 'flikker', 'kutwijf',
  // Spanish / Italian / Portuguese / German
  'maricon', 'maricones', 'marica', 'sudaca', 'sudacas', 'frocio', 'froci', 'ricchione', 'terrone', 'viado', 'viadinho',
  'schwuchtel', 'kanake', 'kanaken', 'neger', 'judensau', 'mongo', 'spast', 'spasti',
];

// Single "whole compact text" checks: caught even when glued to other words
// or split oddly ("n_i_g_g_e_r", "xxfaggotxx"). Only for words that never
// appear inside ordinary words in the languages checked.
exports.STRONG = ['nigger', 'nigga', 'faggot', 'motherfucker', 'fuck', 'tarlouze', 'bougnoul', 'enculé', 'sandnigger', 'kanake', 'schwuchtel', 'maricon'];

// Words from the public list that are ordinary words here (train vocabulary
// above all: "cylinder cocks", "drain cocks"), or too short to judge.
exports.ALLOW = [
  'cock', 'cocks', 'cocked', 'cocking', 'stopcock', 'stopcocks', 'petcock', 'petcocks', 'pet cock', 'drain cock', 'drain cocks',
  'cylinder cock', 'cylinder cocks', 'try cock', 'try cocks', 'hooker', 'humping', 'butt', 'butts', 'bitte', 'pot', 'pots', 'fan', 'fans',
  'del', 'con', 'cul', 'sas', 'got', 'am', 'pis', 'kut', 'aso', 'cu', 'pau', 'hol', 'gat', 'pik', 'pok', 'kur', 'bur', 'gol', 'byk',
  'sik', 'syf', 'cyc', 'rov', 'mof', 'lul', 'kuk', 'fek', 'fik', 'qqu', 'sm', 'xx', 'bbw', 'sex', 'tit', 'cum', 'xxx', 'huj',
  'scunthorpe', 'penistone', 'sussex', 'essex', 'middlesex', 'cockburn', 'hancock', 'peacock', 'woodcock', 'shuttlecock', 'weathercock',
  'assess', 'assessment', 'bass', 'class', 'grass', 'glass', 'pass', 'mass', 'brass', 'compass', 'bypass', 'passage', 'massive',
  // Ordinary words in another big language (Italian "pompa" = pump, Spanish "comer" = to eat, French "pédale" = pedal…)
  'bite', 'bites', 'folle', 'folles', 'gerbe', 'gerbes', 'pedale', 'pedales', 'peter', 'tanche', 'bourree', 'concha', 'cono', 'trio', 'escort',
  'hardcore', 'hard core', 'playboy', 'scat', 'sexy', 'negro', 'negra', 'nazi', 'nazis', 'domination', 'sadico', 'travesti', 'balle', 'battere', 'biga',
  'brinca', 'fava', 'finocchio', 'monta', 'montare', 'palle', 'pesce', 'pompa', 'pompe', 'porco', 'regina', 'sega', 'tirare', 'bonze', 'mose',
  'mufti', 'rosette', 'aborto', 'amador', 'ariano', 'burro', 'chupar', 'cocaina', 'comer', 'consolo', 'corno', 'fecal', 'gozar', 'heterosexual',
  'homosexual', 'homosexuel', 'lesbica', 'gay', 'gays', 'lesbian', 'inferno', 'mama', 'pinto', 'porra', 'saco',
  // Ordinary phrases in the public list ("big black locomotive", "tied up at the depot")
  'big black', 'tight white', 'tied up', 'girl on', 'huge fat', 'taste my', 'tongue in a', 'tainted love', 'jelly donut', 'pleasure chest',
  'violet wand', 'how to kill', 'alaskan pipeline', 'nave scuola', 'zio cantante', 'frango assado', 'passar um cheque', 'dum raio',
  'suck', 'sucks', 'goodie', 'goodies', 'mona', 'topple', 'topples', 'chott', 'chotts', 'annus', 'annale', 'annales', 'gotee', 'chatee', 'bobees', 'huy', 'hui',
  'title', 'titles', 'titan', 'titanic', 'therapist', 'analysis', 'analyst', 'canal', 'canals', 'banal', 'annal', 'annals', 'arsenal',
];
