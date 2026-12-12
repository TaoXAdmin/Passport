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
let phrases;
function buildPhrases() {
  phrases = new Map();
  for (const [card, country] of Object.entries(cardToCountry)) {
    const key = canonical(clean(card));
    phrases.set(key, country);
    if (language === 'de') phrases.set(key.split(' ').reverse().join(' '), country);
  }
}

function decodeSpeech(text, hit = () => {}) {
  if (!phrases) buildPhrases();
  // Keep the original token index for compounds such as "Herzdame".
  const words = [], source = [];
  text.split(' ').forEach((word, i) => {
    if (language === 'de') word = word.replace(/\b(herz|pik|kreuz|karo)(ass?|bube?|dame|konig|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|10|[2-9])\b/g, '$1 $2');
    for (const part of canonical(word).split(' ')) {
      words.push(part);
      source.push(i);
    }
  });
  const found = new Set();
  const length = language === 'de' ? 2 : 3;
  for (let i = 0; i + length <= words.length; i++) {
    const country = phrases.get(words.slice(i, i + length).join(' '));
    if (country) {
      hit(source[i], source[i + length - 1] + 1);
      found.add(country);
    }
  }
  if (found.size === 1) return images([...found][0]);
}
