import type { CreateLiveLipSync, LiveLipSync, LiveVisemeFrame } from './types';
import {
  classifyViseme,
  createLevelTracker,
  rmsLevel,
} from '../utils/audioVisemes';

const SILENT: LiveVisemeFrame = { viseme: 'viseme_sil', weight: 0 };
const GESTURES = ['pointerdown', 'keydown', 'touchend'] as const;

/** Web {@link LiveLipSync} backed by a Web Audio `AnalyserNode`. */
export const createLiveLipSync: CreateLiveLipSync = source => {
  if (typeof window === 'undefined' || typeof AudioContext === 'undefined') {
    return null;
  }

  const stream = 'stream' in source ? source.stream : null;
  const el = new Audio();
  if (stream) {
    // Analysis only: the app already plays the stream (or it's a microphone,
    // which must not echo). Chrome feeds silence to Web Audio for a remote
    // WebRTC stream unless a media element also consumes it, hence this muted
    // element.
    el.muted = true;
    el.srcObject = stream;
  } else if ('uri' in source) {
    // Without CORS approval the analyser would only ever see silence.
    el.crossOrigin = 'anonymous';
    el.src = source.uri;
  }

  let ctx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let input: AudioNode | null = null;
  let samples = new Float32Array(0);
  let spectrum = new Float32Array(0);
  let active = false;
  const mouthOpening = createLevelTracker();
  let lastSample = performance.now();

  const resume = () => {
    if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
  };
  const stopListening = () =>
    GESTURES.forEach(type => window.removeEventListener(type, resume));

  const connect = () => {
    if (ctx) return;
    ctx = new AudioContext();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0;
    samples = new Float32Array(analyser.fftSize);
    spectrum = new Float32Array(analyser.frequencyBinCount);
    if (stream) {
      input = ctx.createMediaStreamSource(stream);
    } else {
      input = ctx.createMediaElementSource(el);
      // Routing an element into Web Audio detaches it from the speakers.
      input.connect(ctx.destination);
    }
    input.connect(analyser);
  };

  const lipSync: LiveLipSync = {
    play: async () => {
      connect();
      active = true;
      // Browsers hold audio until the user interacts with the page. A stream
      // can arrive before that, so retry on the next gesture.
      GESTURES.forEach(type => window.addEventListener(type, resume));
      resume();
      if (stream) el.play().catch(() => {});
      else await el.play();
    },
    pause: () => {
      active = false;
      stopListening();
      el.pause();
    },
    sample: () => {
      if (!active || !ctx || !analyser) return SILENT;
      analyser.getFloatTimeDomainData(samples);
      const rms = rmsLevel(samples);
      const now = performance.now();
      const weight = mouthOpening(
        rms,
        Math.min(0.5, (now - lastSample) / 1000)
      );
      lastSample = now;
      if (weight === 0) return SILENT;
      analyser.getFloatFrequencyData(spectrum);
      return {
        viseme: classifyViseme(spectrum, ctx.sampleRate, rms),
        weight,
      };
    },
    dispose: () => {
      lipSync.pause();
      input?.disconnect();
      if (stream) el.srcObject = null;
      else el.removeAttribute('src');
      ctx?.close().catch(() => {});
      ctx = null;
      analyser = null;
    },
  };

  return lipSync;
};
