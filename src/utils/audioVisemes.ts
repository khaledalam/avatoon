/** Mouth shapes the live analyser can tell apart, as morph-target names. */
export type LiveViseme =
  | 'viseme_sil'
  | 'viseme_aa'
  | 'viseme_E'
  | 'viseme_I'
  | 'viseme_O'
  | 'viseme_U'
  | 'viseme_SS'
  | 'viseme_CH';

/** RMS level (0–1) below which a frame is always treated as silence. */
export const SILENCE_RMS = 0.0012;

/**
 * Decides how far open the mouth is (0–1) from the sound level. Adapts to both
 * the background noise and the speaker's volume, because microphones differ
 * hugely in level: a fixed cut-off would ignore quiet ones.
 */
export function createLevelTracker() {
  let noise: number | null = null;
  let loudest = 0;
  let digitalSilence = 0;

  /** @param rms level of this frame  @param dt seconds since the last frame */
  return (rms: number, dt: number): number => {
    if (noise === null) {
      if (rms < 1e-5) {
        digitalSilence += dt;
        return 0;
      }
      // A microphone picks up the room straight away, so its first sound is the
      // background. Generated speech instead starts from pure silence.
      noise = digitalSilence > 0.25 ? 0 : Math.min(rms, 0.02);
    }

    // Follow the quietest recent level: down quickly (the gaps between words),
    // up slowly (so speech itself isn't mistaken for noise).
    noise =
      rms < noise
        ? noise + (rms - noise) * Math.min(1, dt * 10)
        : Math.min(rms, noise * Math.pow(2, dt / 2), 0.02);
    noise = Math.max(noise, 0.0002);

    const gate = Math.max(SILENCE_RMS, noise * 2.5);
    loudest = Math.max(rms, loudest * Math.pow(0.75, dt), gate * 2.5);
    return rms > gate ? Math.sqrt((rms - gate) / (loudest - gate)) : 0;
  };
}

// Typical first/second formant frequencies (Hz), averaged across voices.
const VOWELS: Array<[LiveViseme, number, number]> = [
  ['viseme_aa', 780, 1300],
  ['viseme_E', 570, 1900],
  ['viseme_I', 330, 2400],
  ['viseme_O', 520, 900],
  ['viseme_U', 350, 1100],
];

/** Root-mean-square level of a block of time-domain samples (-1…1). */
export function rmsLevel(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

/**
 * Estimates the mouth shape for one audio frame from its spectrum.
 *
 * This is a lightweight formant heuristic, not a phoneme recogniser: it tells
 * apart five vowels, two hiss-like consonant shapes and silence.
 *
 * @param spectrumDb magnitudes in dB, as from `getFloatFrequencyData`
 * @param sampleRate sample rate of the analysed audio, in Hz
 * @param rms level of the same frame, see {@link rmsLevel}
 */
export function classifyViseme(
  spectrumDb: Float32Array,
  sampleRate: number,
  rms: number
): LiveViseme {
  if (!(rms >= SILENCE_RMS)) return 'viseme_sil';

  const binHz = sampleRate / 2 / spectrumDb.length;
  const power = (bin: number) => {
    const db = spectrumDb[bin];
    return Number.isFinite(db) ? Math.pow(10, db / 10) : 0;
  };

  // Hiss: most of the energy sits above the vowel range.
  let voiced = 0;
  let hiss = 0;
  let hissWeighted = 0;
  const top = Math.min(spectrumDb.length - 1, Math.floor(10000 / binHz));
  for (let i = Math.ceil(100 / binHz); i <= top; i++) {
    const hz = i * binHz;
    const p = power(i);
    if (hz < 2500) voiced += p;
    else {
      hiss += p;
      hissWeighted += p * hz;
    }
  }
  if (voiced + hiss === 0) return 'viseme_sil';
  if (hiss > voiced) {
    return hissWeighted / hiss > 5000 ? 'viseme_SS' : 'viseme_CH';
  }

  // Strongest point of the smoothed spectrum in a range. Smoothing blurs out
  // individual voice harmonics; the tilt offsets speech's natural roll-off.
  const peak = (from: number, to: number) => {
    let bestHz = from;
    let best = -1;
    for (let hz = from; hz <= to; hz += 25) {
      let sum = 0;
      const lo = Math.max(0, Math.round((hz - 120) / binHz));
      const hi = Math.min(
        spectrumDb.length - 1,
        Math.round((hz + 120) / binHz)
      );
      for (let i = lo; i <= hi; i++) sum += power(i);
      const value = (sum / (hi - lo + 1)) * hz * hz;
      if (value > best) {
        best = value;
        bestHz = hz;
      }
    }
    return bestHz;
  };
  const f1 = peak(250, 950);
  const f2 = peak(Math.max(850, f1 + 200), 2800);

  let result: LiveViseme = 'viseme_aa';
  let nearest = Infinity;
  for (const [viseme, v1, v2] of VOWELS) {
    // Log distance, because formants scale with the speaker's vocal tract.
    const d1 = Math.log2(f1 / v1);
    const d2 = Math.log2(f2 / v2);
    const distance = d1 * d1 + d2 * d2;
    if (distance < nearest) {
      nearest = distance;
      result = viseme;
    }
  }
  return result;
}
