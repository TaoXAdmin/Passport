// Shared by the three independent Pages sites. Only completed speech can reveal.
const ui = {
  it: ['Ascolta', 'Interrompi', 'Voce locale', 'Caricamento del modello…', 'Parla ora', 'Analisi…', 'Microfono o servizio non disponibile. Controlla i permessi o cambia modalità.', 'Detta o scrivi', 'Invia', 'La modalità locale scarica un modello. Il browser può elaborare la voce online.', 'Pronto', 'Nessuna corrispondenza sicura.'],
  de: ['Zuhören', 'Stoppen', 'Lokale Spracherkennung', 'Modell wird geladen…', 'Jetzt sprechen', 'Analyse…', 'Mikrofon oder Dienst nicht verfügbar. Prüfe die Berechtigungen oder wechsle den Modus.', 'Diktieren oder tippen', 'Senden', 'Der lokale Modus lädt ein Modell herunter. Der Browser kann Sprache online verarbeiten.', 'Bereit', 'Keine eindeutige Übereinstimmung.'],
  fr: ['Écouter', 'Arrêter', 'Voix locale', 'Chargement du modèle…', 'Parlez maintenant', 'Analyse…', 'Micro ou service indisponible. Vérifiez les autorisations ou changez de mode.', 'Dicter au clavier ou saisir', 'Valider', 'Mode local · téléchargement initial du modèle. En mode navigateur, le service peut traiter la voix en ligne.', 'Prêt', 'Aucune correspondance certaine.'],
  en: ['Listen', 'Stop', 'Local speech', 'Loading model…', 'Speak now', 'Processing…', 'Check microphone permissions or change mode.', 'Keyboard dictation or text', 'Submit', 'Local mode downloads a model once. Browser speech may process audio online.', 'Ready', 'No clear match.'],
  es: ['Escuchar', 'Parar', 'Voz local', 'Cargando modelo…', 'Habla ahora', 'Analizando…', 'Comprueba el micrófono o cambia de modo.', 'Dictado del teclado o texto', 'Enviar', 'El modo local descarga un modelo. El navegador puede procesar la voz en línea.', 'Listo', 'Sin coincidencia clara.']
}[language];

function clean(text) {
  return text.toLowerCase().replace(/œ/g, 'oe').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function images(value) {
  return 'https://www.google.com/search?tbm=isch&hl=' + language + '&q=' + encodeURIComponent(value);
}

const get = id => document.getElementById(id);
const Native = window.SpeechRecognition || window.webkitSpeechRecognition;
const local = get('local');
local.checked = local.disabled = !Native;
get('mode').textContent = ui[2];
get('note').textContent = ui[9];
get('manual').placeholder = ui[7];
get('manual').setAttribute('aria-label', ui[7]);
get('submit').textContent = ui[8];

const copy = {
  "fr": [
    "Réessayer",
    "Connexion au micro…",
    "Révélation",
    "Sur cet appareil",
    "Via le navigateur",
    "Texte reconnu",
    "Accès au micro refusé. Autorisez-le dans les réglages du site."
  ],
  "en": [
    "Try again",
    "Connecting microphone…",
    "Revealing",
    "On this device",
    "Browser speech",
    "Transcript",
    "Microphone blocked. Allow access in site settings."
  ],
  "es": [
    "Reintentar",
    "Conectando el micrófono…",
    "Revelación",
    "En este dispositivo",
    "En el navegador",
    "Transcripción",
    "Micrófono bloqueado. Permite el acceso en los ajustes del sitio."
  ],
  "it": [
    "Riprova",
    "Attivazione del microfono…",
    "Rivelazione",
    "Su questo dispositivo",
    "Nel browser",
    "Trascrizione",
    "Microfono bloccato. Consenti l’accesso nelle impostazioni del sito."
  ],
  "de": [
    "Erneut versuchen",
    "Mikrofon wird aktiviert…",
    "Auflösung",
    "Auf diesem Gerät",
    "Im Browser",
    "Transkript",
    "Mikrofon gesperrt. Erlaube den Zugriff in den Website-Einstellungen."
  ]
}[language];
function render(state, message) {
  document.body.className = (session ? 'active ' : '') + state;
  get('status').textContent = message;
  get('action').textContent = session ? ui[1] : state === 'error' ? copy[0] : ui[0];
  get('caption').textContent = local.checked ? copy[3] : copy[4];
}
local.onchange = () => render('idle', ui[10]);
let session, worker, revealed = false;
function endListening(message = ui[10]) {
  const previous = session;
  session = null;
  previous?.dispose?.();

  local.disabled = !Native;
  render(message === ui[10] ? 'idle' : 'error', message);
}
function accept(s, text) {
  s.history = (s.history + ' ' + text).trim().split(/\s+/).slice(-40).join(' ');
  get('transcript').textContent = s.history;
  const url = decodeSpeech(clean(s.history));
  if (url && !revealed) {
    revealed = true;
    endListening();
    get('manual').value = '';
    get('transcript').textContent = '';
    render('success', copy[2]);
    location.assign(url);
  }
}
function nativeStart(s) {
  let engine, timer, failures = 0;
  s.dispose = () => {
    clearTimeout(timer);
    try { engine?.abort(); } catch {}
  };
  function run() {
    try {
      const current = engine = new Native();
      const live = () => session === s && current === engine;
      current.lang = {fr:'fr-FR', en:'en-US', es:'es-ES', it:'it-IT', de:'de-DE'}[language];
      current.continuous = true;
      current.interimResults = true;
      let consumed = 0;
      current.onstart = () => { if (live()) render('listening', ui[4]); };
      current.onresult = e => {
        if (!live()) return;
        const results = Array.from(e.results);
        const first = consumed;
        while (results[consumed]?.isFinal) consumed++;
        if (consumed > first) {
          failures = 0;
          accept(s, results.slice(first, consumed).map(r => r[0].transcript).join(' '));
        }
        if (live()) get('transcript').textContent =
          [s.history, ...results.slice(consumed).map(r => r[0].transcript)].join(' ').trim();
      };
      current.onerror = e => {
        if (live() && e.error !== 'no-speech') endListening(e.error === 'not-allowed' ? copy[6] : ui[6]);
      };
      current.onend = () => {
        if (!live()) return;
        engine = null;
        if (++failures > 4) return endListening();
        timer = setTimeout(run, 250 * failures);
      };
      current.start();
    } catch { endListening(ui[6]); }
  }
  run();
}

async function localStart(s) {
  let stream, context, node;
  const fail = error => {
    if (session !== s) return;
    worker?.terminate();
    worker = null;
    endListening(error?.name === 'NotAllowedError' ? copy[6] : ui[6]);
  };
  s.dispose = () => {
    stream?.getTracks().forEach(t => t.stop());
    node?.disconnect();
    context?.close().catch(() => {});
    if (worker) worker.onmessage = worker.onerror = null;
    if (s.busy || !s.ready) {
      worker?.terminate();
      worker = null;
    }
  };
  try {
    context = new AudioContext();
    await context.resume();
    if (session !== s) return;
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (session !== s) return stream.getTracks().forEach(t => t.stop());
    stream.getAudioTracks()[0].onended = fail;
    await context.audioWorklet.addModule('./capture.js');
    if (session !== s) return;
    node = new AudioWorkletNode(context, 'capture');
    const source = context.createMediaStreamSource(stream);
    worker ??= new Worker('./whisper.js', {type:'module'});
    worker.onerror = fail;
    worker.onmessage = ({data}) => {
      if (session !== s) return;
      if (data.error) return fail();
      if (!s.ready) {
        s.ready = true;
        source.connect(node).connect(context.destination);
      } else {
        s.busy = false;
        accept(s, data.text);
        if (session !== s) return;
      }
      render('listening', ui[4]);
      node.port.postMessage('listen');
    };
    node.port.onmessage = async ({data}) => {
      if (session !== s || s.busy) return;
      s.busy = true;
      render('processing', ui[5]);
      try {
        const offline = new OfflineAudioContext(1, Math.ceil(data.length * 16000 / context.sampleRate), 16000);
        const input = offline.createBufferSource();
        input.buffer = offline.createBuffer(1, data.length, context.sampleRate);
        input.buffer.copyToChannel(data, 0);
        input.connect(offline.destination);
        input.start();
        const audio = (await offline.startRendering()).getChannelData(0);
        if (session === s) worker.postMessage({language, audio});
      } catch { fail(); }
    };
    worker.postMessage({language});
  } catch (error) { fail(error); }
}

get('listen').onclick = () => {
  if (session) return endListening();
  revealed = false;
  session = {history:''};
  get('manual').setCustomValidity('');
  get('transcript').textContent = '';
  local.disabled = true;
  for (const panel of document.querySelectorAll('details')) panel.open = false;
  render('loading', local.checked ? ui[3] : copy[1]);
  if (local.checked) localStart(session);
  else nativeStart(session);
};
get('form').onsubmit = e => {
  e.preventDefault();
  endListening();
  accept({history:''}, get('manual').value);
  if (!revealed) {
    render('error', ui[11]);
    get('manual').setCustomValidity(ui[11]);
    get('manual').reportValidity();
  }
};
get('manual').oninput = () => get('manual').setCustomValidity('');
window.addEventListener('pagehide', () => endListening());
window.addEventListener('pageshow', () => { revealed = false; endListening(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) endListening(); });
endListening();
