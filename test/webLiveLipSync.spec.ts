import { createLiveLipSync } from '../src/audio/webLiveLipSync';
import { createLiveLipSync as createNative } from '../src/audio/nativeLiveLipSync';

let level = 0;
let ctx: any;
let el: any;

class FakeAudioContext {
  state = 'suspended';
  sampleRate = 48000;
  destination = { name: 'speakers' };
  input = { connect: jest.fn(), disconnect: jest.fn() };
  resume = jest.fn(() => Promise.resolve());
  close = jest.fn(() => Promise.resolve());
  createMediaStreamSource = jest.fn(() => this.input);
  createMediaElementSource = jest.fn(() => this.input);
  createAnalyser = () => ({
    fftSize: 2048,
    frequencyBinCount: 1024,
    getFloatTimeDomainData: (a: Float32Array) => a.fill(level),
    // Energy at ~780 Hz and ~1300 Hz: an "aa".
    getFloatFrequencyData: (a: Float32Array) => {
      a.fill(-120);
      a[33] = -30;
      a[55] = -38;
    },
  });
  constructor() {
    ctx = this;
  }
}

const stream = { getTracks: jest.fn() } as unknown as MediaStream;

beforeEach(() => {
  level = 0;
  ctx = undefined;
  (global as any).AudioContext = FakeAudioContext;
  (window as any).Audio = class {
    play = jest.fn(() => Promise.resolve());
    pause = jest.fn();
    removeAttribute = jest.fn();
    constructor() {
      el = this;
    }
  };
});
afterEach(() => {
  delete (global as any).AudioContext;
});

describe('createLiveLipSync (web)', () => {
  it('returns null without Web Audio', () => {
    delete (global as any).AudioContext;
    expect(createLiveLipSync({ stream })).toBeNull();
  });

  it('analyses a stream without playing it to the speakers', async () => {
    const live = createLiveLipSync({ stream })!;
    expect(live.sample().weight).toBe(0);
    await live.play();
    expect(el.muted).toBe(true);
    expect(ctx.input.connect).not.toHaveBeenCalledWith(ctx.destination);

    // Half a second of pure silence, as generated speech starts with.
    let now = performance.now();
    const clock = jest
      .spyOn(performance, 'now')
      .mockImplementation(() => (now += 100));
    for (let i = 0; i < 5; i++) {
      expect(live.sample()).toEqual({ viseme: 'viseme_sil', weight: 0 });
    }
    level = 0.2;
    expect(live.sample()).toEqual({ viseme: 'viseme_aa', weight: 1 });
    level = 0.05;
    expect(live.sample().weight).toBeCloseTo(0.5, 1);
    clock.mockRestore();

    live.pause();
    expect(live.sample().weight).toBe(0);
  });

  it('plays a URL through the speakers with CORS enabled', async () => {
    const live = createLiveLipSync({ uri: '/hi.mp3' })!;
    await live.play();
    expect(el.crossOrigin).toBe('anonymous');
    expect(el.src).toBe('/hi.mp3');
    expect(ctx.input.connect).toHaveBeenCalledWith(ctx.destination);
  });

  it('reports a URL that cannot play', async () => {
    const live = createLiveLipSync({ uri: '/missing.mp3' })!;
    el.play = () => Promise.reject(new Error('nope'));
    await expect(live.play()).rejects.toThrow('nope');
  });

  it('unblocks on the next gesture and cleans up on dispose', async () => {
    const live = createLiveLipSync({ stream })!;
    await live.play();
    const before = ctx.resume.mock.calls.length;
    window.dispatchEvent(new Event('pointerdown'));
    expect(ctx.resume).toHaveBeenCalledTimes(before + 1);

    live.dispose();
    window.dispatchEvent(new Event('pointerdown'));
    expect(ctx.resume).toHaveBeenCalledTimes(before + 1);
    expect(ctx.close).toHaveBeenCalled();
    // The caller owns the stream.
    expect(stream.getTracks).not.toHaveBeenCalled();
  });
});

describe('createLiveLipSync (native)', () => {
  it('explains that it is unavailable', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(createNative({ uri: 'x' })).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('web-only'));
    warn.mockRestore();
  });
});
