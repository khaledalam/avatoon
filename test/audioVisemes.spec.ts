import { classifyViseme, rmsLevel } from '../src/utils/audioVisemes';

const RATE = 48000;
const BINS = 1024;

/** Spectrum with energy bumps (Hz → dB) over a quiet floor. */
function spectrum(bumps: Array<[number, number]>) {
  const binHz = RATE / 2 / BINS;
  return Float32Array.from({ length: BINS }, (_, i) =>
    bumps.reduce(
      (db, [hz, level]) =>
        Math.max(db, level - Math.pow((i * binHz - hz) / 60, 2)),
      -120
    )
  );
}

describe('rmsLevel', () => {
  it('measures level and tolerates an empty block', () => {
    expect(rmsLevel(new Float32Array(0))).toBe(0);
    expect(rmsLevel(Float32Array.from([0.5, -0.5]))).toBeCloseTo(0.5);
  });
});

describe('classifyViseme', () => {
  it.each([
    ['viseme_aa', 780, 1300],
    ['viseme_E', 570, 1900],
    ['viseme_I', 330, 2400],
    ['viseme_O', 520, 900],
    ['viseme_U', 350, 1100],
  ])('recognises %s from its formants', (viseme, f1, f2) => {
    const db = spectrum([
      [f1, -30],
      [f2, -38],
    ]);
    expect(classifyViseme(db, RATE, 0.1)).toBe(viseme);
  });

  it('separates "s" from "sh" by how high the hiss sits', () => {
    expect(classifyViseme(spectrum([[7000, -40]]), RATE, 0.1)).toBe(
      'viseme_SS'
    );
    expect(classifyViseme(spectrum([[3200, -40]]), RATE, 0.1)).toBe(
      'viseme_CH'
    );
  });

  it('treats quiet, invalid and empty frames as silence', () => {
    const db = spectrum([[780, -30]]);
    expect(classifyViseme(db, RATE, 0.001)).toBe('viseme_sil');
    expect(classifyViseme(db, RATE, NaN)).toBe('viseme_sil');
    const empty = new Float32Array(BINS).fill(-Infinity);
    expect(classifyViseme(empty, RATE, 0.1)).toBe('viseme_sil');
  });
});
