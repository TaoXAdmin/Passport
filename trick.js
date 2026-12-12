// Canonicalize whole tokens, never substrings (e.g. "pas de cœur").
const numbers = {
  it:'due tre quattro cinque sei sette otto nove dieci',
  de:'zwei drei vier funf sechs sieben acht neun zehn',
  fr:'deux trois quatre cinq six sept huit neuf dix',
  en:'two three four five six seven eight nine ten',
  es:'dos tres cuatro cinco seis siete ocho nueve diez'
}[language].split(' ');
const variants = new Map(numbers.map((word, i) => [word, String(i + 2)]));
const aliases = {
  it: {regina:'donna', '1':'asso', cuore:'cuori', fiore:'fiori', quadro:'quadri', picca:'picche'},
  de: {as:'ass', '1':'ass', konigin:'dame', bub:'bube', piek:'pik', zwo:'2', funf:'5'},
  fr: {piques:'pique', pic:'pique', coeurs:'coeur', choeur:'coeur', carreaux:'carreau', trefles:'trefle', '1':'as'},
  en: {spade:'spades', heart:'hearts', diamond:'diamonds', club:'clubs', '1':'ace'},
  es: {picas:'pica', corazones:'corazon', diamantes:'diamante', treboles:'trebol', sota:'jota', dama:'reina', '1':'as'}
}[language];
for (const [word, value] of Object.entries(aliases)) variants.set(word, value);

function canonical(text) {
  return text.split(' ').map(word => variants.get(word) ?? word).join(' ');
}
function decodeSpeech(text) {
  // German dictation often joins the suit and rank, e.g. Herzdame.
  if (language === 'de') {
    text = text.replace(/\b(herz|pik|kreuz|karo)(ass?|bube?|dame|konig|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|10|[2-9])\b/g, '$1 $2');
  }
  const phrase = ' ' + canonical(text) + ' ';
  const found = new Set();
  for (const [card, country] of Object.entries(cardToCountry)) {
    const key = canonical(clean(card));
    if (phrase.includes(' ' + key + ' ') ||
        (language === 'de' && phrase.includes(' ' + key.split(' ').reverse().join(' ') + ' '))) found.add(country);
  }
  if (found.size === 1) return images([...found][0]);
}
