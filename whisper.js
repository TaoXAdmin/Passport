import { env, pipeline } from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js';

env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
let transcribe;
self.onmessage = async ({data}) => {
  try {
    transcribe ??= await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny');
    if (!data.audio) return self.postMessage({ready:true});
    const {text} = await transcribe(data.audio, {
      language: {fr:'french', en:'english', es:'spanish', it:'italian', de:'german'}[data.language],
      task:'transcribe', do_sample:false
    });
    self.postMessage({text});
  } catch { self.postMessage({error:true}); }
};
