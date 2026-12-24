import {
  classifyViseme,
  createLevelTracker,
  rmsLevel,
} from '../src/utils/audioVisemes';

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

describe('createLevelTracker', () => {
  const FRAME = 1 / 60;
  /** Alternates 0.3s of speech with 0.2s of background; returns openings. */
  const talk = (speech: number, background: number) => {
    const open = createLevelTracker();
    const spoken: number[] = [];
    const gaps: number[] = [];
    for (let i = 0; i < 600; i++) {
      const speaking = i % 30 < 18;
      const value = open(speaking ? speech : background, FRAME);
      if (i > 300) (speaking ? spoken : gaps).push(value);
    }
    return { spoken: Math.min(...spoken), gap: Math.max(...gaps) };
  };

  it.each([
    ['a loud voice', 0.2, 0.001],
    ['a typical laptop microphone', 0.016, 0.0005],
    ['a very quiet microphone', 0.004, 0.0004],
    ['a voice over a fan', 0.05, 0.006],
  ])('opens for %s and closes in between', (_, speech, background) => {
    const { spoken, gap } = talk(speech, background);
    expect(spoken).toBeGreaterThan(0.7);
    expect(gap).toBe(0);
  });

  it('never opens for a fan that is already running', () => {
    const open = createLevelTracker();
    for (let i = 0; i < 600; i++) {
      expect(open(0.006 + 0.001 * Math.sin(i), FRAME)).toBe(0);
    }
  });

  it('settles down when a fan starts later', () => {
    const open = createLevelTracker();
    for (let i = 0; i < 120; i++) open(0.0005, FRAME);
    let last = 1;
    for (let i = 0; i < 480; i++) last = open(0.006, FRAME);
    expect(last).toBe(0);
  });

  it('catches the first word of generated speech', () => {
    const open = createLevelTracker();
    for (let i = 0; i < 30; i++) expect(open(0, FRAME)).toBe(0);
    expect(open(0.03, FRAME)).toBeGreaterThan(0.7);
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
