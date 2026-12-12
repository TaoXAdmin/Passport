// Shared by the three independent Pages sites. Only completed speech can reveal.
const ui = {
  it: ['Ascolta', 'Annulla', 'Voce locale', 'Caricamento del modello…', 'Parla ora', 'Analisi…', 'Microfono o servizio non disponibile. Controlla i permessi o cambia modalità.', 'Detta o scrivi', 'Invia', 'La modalità locale scarica un modello. Il browser può elaborare la voce online.', 'Pronto', 'Nessuna corrispondenza sicura.'],
  de: ['Zuhören', 'Abbrechen', 'Lokale Spracherkennung', 'Modell wird geladen…', 'Jetzt sprechen', 'Analyse…', 'Mikrofon oder Dienst nicht verfügbar. Prüfe die Berechtigungen oder wechsle den Modus.', 'Diktieren oder tippen', 'Senden', 'Der lokale Modus lädt ein Modell herunter. Der Browser kann Sprache online verarbeiten.', 'Bereit', 'Keine eindeutige Übereinstimmung.'],
  fr: ['Écouter', 'Annuler', 'Voix locale', 'Chargement du modèle…', 'Parlez maintenant', 'Analyse…', 'Micro ou service indisponible. Vérifiez les autorisations ou changez de mode.', 'Dicter au clavier ou saisir', 'Valider', 'Mode local · téléchargement initial du modèle. En mode navigateur, le service peut traiter la voix en ligne.', 'Prêt', 'Aucune correspondance certaine.'],
  en: ['Listen', 'Cancel', 'Local speech', 'Loading model…', 'Speak now', 'Processing…', 'Check microphone permissions or change mode.', 'Keyboard dictation or text', 'Submit', 'Local mode downloads a model once. Browser speech may process audio online.', 'Ready', 'No clear match.'],
  es: ['Escuchar', 'Cancelar', 'Voz local', 'Cargando modelo…', 'Habla ahora', 'Analizando…', 'Comprueba el micrófono o cambia de modo.', 'Dictado del teclado o texto', 'Enviar', 'El modo local descarga un modelo. El navegador puede procesar la voz en línea.', 'Listo', 'Sin coincidencia clara.']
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
try { if (Native) local.checked = localStorage.getItem('prophet.local') === '1'; } catch {}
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
  get('caption').textContent = local.checked ? labels[2] : copy[4];
}
local.onchange = () => {
  try { localStorage.setItem('prophet.local', local.checked ? '1' : '0'); } catch {}
  if (!get('answer').textContent) render('idle', ui[10]);
};
let session, worker, revealed = false;

// Keep the foreground page awake while the phone is lying face down.
// The OS may decline. Speech must still work without this optional API.
async function keepAwake(s) {
  try {
    if (!window.navigator?.wakeLock) return;
    const lock = await window.navigator.wakeLock.request('screen');
    if (session === s) s.lock = lock;
    else await lock.release();
  } catch { /* unsupported or disabled by power saving */ }
}
function endListening(message = ui[10]) {
  const previous = session;
  session = null;
  previous?.dispose?.();
  previous?.lock?.release().catch(() => {});

  rehearsal.disabled = false;
  local.disabled = !Native;
  render(message === ui[10] ? 'idle' : 'error', message);
}
const transcript = get('transcript');
const rehearsal = get('rehearsal');
const labels = {
  fr: ['Détecté', 'Recommencer', 'Détection automatique · faites une courte pause', 'Trop de phrases en attente. Laissez une pause entre les phrases.'],
  en: ['Detected', 'Try again', 'Automatic detection · pause briefly', 'Too many phrases queued. Pause between phrases.'],
  it: ['Rilevato', 'Ricomincia', 'Rilevamento automatico · fai una breve pausa', 'Troppe frasi in attesa. Fai una pausa tra le frasi.'],
  es: ['Detectado', 'Repetir', 'Detección automática · haz una breve pausa', 'Demasiadas frases pendientes. Deja una pausa entre frases.'],
  de: ['Erkannt', 'Wiederholen', 'Automatische Erkennung · kurz pausieren', 'Zu viele Sätze in der Warteschlange. Lege Sprechpausen ein.']
}[language];

// Preserve punctuation, accents and case while matching normalized tokens.
// The 40-token decision window is independent of the full text on screen.
function displaySpeech(s, draft = '') {
  const text = [s.history, draft.trim()].filter(Boolean).join(' ');
  const tokens = Array.from(text.matchAll(/[\p{L}\p{M}\p{N}]+/gu))
    .filter(match => clean(match[0]));
  const recent = tokens.slice(-40);
  const hits = [];
  const url = decodeSpeech(clean(recent.map(m => m[0]).join(' ')), (start, end) => {
    const last = recent[end - 1];
    hits.push([recent[start].index, last.index + last[0].length]);
  });
  // Keep confirmed marks when their words leave the decision window.
  const cutoff = recent[0]?.index ?? 0;
  const ranges = [...(s.hits || []).filter(([, end]) => end <= cutoff), ...hits];
  if (!draft) s.hits = ranges;
  const follow = transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight < 38;
  const fragment = document.createDocumentFragment();
  function append(start, end, marked) {
    if (start >= end) return;
    if (start < s.history.length && end > s.history.length) {
      append(start, s.history.length, marked);
      append(s.history.length, end, marked);
      return;
    }
    const node = document.createElement(marked ? 'mark' : 'span');
    if (start >= s.history.length) node.className = 'draft';
    node.textContent = text.slice(start, end);
    fragment.append(node);
  }
  let cursor = 0;
  for (const [start, end] of ranges) {
    append(cursor, start, false);
    append(Math.max(cursor, start), end, true);
    cursor = Math.max(cursor, end);
  }
  append(cursor, text.length, false);
  transcript.replaceChildren(fragment);
  get('stage').classList.toggle('has-text', !!text);
  if (follow) transcript.scrollTop = transcript.scrollHeight;
  return url;
}

function resetText() {
  transcript.replaceChildren();
  get('stage').classList.remove('has-text');
  get('answer').textContent = '';
}
get('clear').onclick = () => {
  endListening();
  resetText();
  get('manual').value = '';
};
rehearsal.onchange = () => {
  resetText();
  render('idle', ui[10]);
};

function answerFor(url) {
  const target = new URL(url);
  return target.searchParams.get('q') || target.searchParams.get('search') ||
    decodeURIComponent(target.pathname.split('/wiki/').pop()).replace(/_/g, ' ');
}

function accept(s, text) {
  s.history = [s.history, text.trim()].filter(Boolean).join(' ');
  const url = displaySpeech(s);
  if (!url || revealed) return;
  endListening();
  get('manual').value = '';
  if (rehearsal.checked) {
    render('success', labels[0]);
    get('answer').textContent = answerFor(url);
    get('action').textContent = labels[1];
    return;
  }
  revealed = true;
  render('success', copy[2]);
  location.assign(url);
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
        if (live() && (results.length > consumed || first === consumed)) {
          displaySpeech(s, results.slice(consumed).map(r => r[0].transcript).join(' '));
        }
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
    await context.audioWorklet.addModule('./capture.js?v=4');
    if (session !== s) return;
    node = new AudioWorkletNode(context, 'capture');
    node.onprocessorerror = fail;
    const source = context.createMediaStreamSource(stream);
    worker ??= new Worker('./whisper.js', {type:'module'});
    worker.onerror = fail;
    // Keep capturing while Whisper is working. Process completed phrases in order.
    const queued = [];
    async function processNext() {
      if (session !== s || s.busy || !queued.length) return;
      const data = queued.shift();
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
    }
    worker.onmessage = ({data}) => {
      if (session !== s) return;
      if (data.error) return fail();
      if (!s.ready) {
        s.ready = true;
        source.connect(node).connect(context.destination);
        node.port.postMessage('listen');
      } else {
        s.busy = false;
        accept(s, data.text);
        if (session !== s) return;
      }
      if (queued.length) processNext();
      else render('listening', ui[4]);
    };
    node.port.onmessage = ({data}) => {
      if (session !== s) return;
      // Batch short phrases on slower phones instead of stopping after four pauses.
      const last = queued[queued.length - 1];
      if (last && last.length + data.length <= 16 * context.sampleRate) {
        const batch = new Float32Array(last.length + data.length);
        batch.set(last);
        batch.set(data, last.length);
        queued[queued.length - 1] = batch;
      } else {
        if (queued.length >= 4) return endListening(labels[3]);
        queued.push(data);
      }
      processNext();
    };
    worker.postMessage({language});
  } catch (error) { fail(error); }
}

get('listen').onclick = () => {
  if (session) return endListening();
  revealed = false;
  session = {history:''};
  keepAwake(session);
  get('manual').setCustomValidity('');
  resetText();
  rehearsal.disabled = true;
  local.disabled = true;
  for (const panel of document.querySelectorAll('details')) panel.open = false;
  render('loading', local.checked ? ui[3] : copy[1]);
  if (local.checked) localStart(session);
  else nativeStart(session);
};
get('form').onsubmit = e => {
  e.preventDefault();
  endListening();
  resetText();
  accept({history:''}, get('manual').value);
  if (get('answer').textContent) {
    get('manual').blur();
    get('settings').open = false;
    get('stage').scrollIntoView({block:'nearest'});
  }
  if (!revealed && !get('answer').textContent) {
    render('error', ui[11]);
    get('manual').setCustomValidity(ui[11]);
    get('manual').reportValidity();
  }
};
get('manual').oninput = () => get('manual').setCustomValidity('');
window.addEventListener('pagehide', () => {
  if (session) endListening();
  if (!rehearsal.checked) resetText();
});
window.addEventListener('pageshow', () => { revealed = false; if (!get('answer').textContent) endListening(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && session) endListening(); });
endListening();
