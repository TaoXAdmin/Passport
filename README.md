# Passport

Toucher **Écouter**, attendre le signal et prononcer une seule carte entière, par exemple « Tu avais le huit de cœur ». Le résultat est le drapeau de la France. Les nombres en lettres et en chiffres sont équivalents. Le jeu conserve les correspondances carte–pays de chaque langue. Si deux cartes différentes sont reconnues ensemble, arrêter et recommencer.

### Micro et compatibilité

- [Français](./index.html) · [English](./en.html) · [Español](./sp.html) · [Italiano](./it.html) · [Deutsch](./de.html). Utiliser HTTPS ou localhost. Autoriser le micro, garder la page visible et vérifier le résultat en répétition.
- Le mode navigateur peut transmettre la parole au service vocal du navigateur. Sur Safari vérifier Siri et les autorisations. Seules les transcriptions finales déclenchent la révélation.
- **Voix locale** est présélectionnée sans API native, notamment sur Firefox. Précharger avant le spectacle avec une bonne connexion. Le moteur télécharge Transformers.js depuis jsDelivr et Whisper Tiny depuis Hugging Face. Le son reste sur l’appareil dans ce mode. Attendre « Parlez maintenant », dire la phrase d’un trait (15 secondes maximum), puis laisser un silence de plus d’une seconde. Attendre la fin du calcul avant de reparler. Le délai et la précision dépendent de l’appareil et du bruit.
- En cas d’échec utiliser la dictée du clavier ou saisir la phrase puis valider. La révélation ouvre un site externe. Arrêter et relancer efface le contexte vocal.
- Depuis la racine du dépôt, lancer les tests avec `node test.cjs`. Ils simulent le navigateur et les transcriptions, sans microphone.
