import { render, act } from '@testing-library/react';
import * as THREE from 'three';
import { AvatoonModel } from '../src/components/AvatoonModel';
import Avatoon from '../src/components/Avatoon';

let frames: Array<(state: any, delta: number) => void> = [];
let heard = { viseme: 'viseme_aa', weight: 1 };
const mockLives: any[] = [];
const mockCreateLive = jest.fn((_source: any) => {
  const live = {
    play: jest.fn(() => Promise.resolve()),
    pause: jest.fn(),
    dispose: jest.fn(),
    sample: () => heard,
  };
  mockLives.push(live);
  return live;
});
const mockClock = jest.fn((_source: any) => null);

const mockMesh = new THREE.Mesh();
const mockScene = new THREE.Group();
mockScene.add(mockMesh);

jest.mock('../src/platform', () => ({
  Canvas: ({ children }: any) => <div>{children}</div>,
  OrbitControls: () => null,
  Environment: () => null,
  useThree: () => ({ gl: {}, camera: {} }),
  useFrame: (cb: any) => frames.push(cb),
  useGLTF: () => ({ scene: mockScene }),
  createAudioClock: (s: any) => mockClock(s),
  createLiveLipSync: (s: any) => mockCreateLive(s),
}));
jest.mock('three/examples/jsm/utils/SkeletonUtils', () => ({
  clone: (s: any) => s,
}));

const stream = {} as MediaStream;
const run = (n: number) =>
  act(() => {
    const current = [...frames];
    for (let i = 0; i < n; i++)
      current.forEach(cb => cb({ clock: { getElapsedTime: () => i } }, 0.016));
  });

beforeEach(() => {
  frames = [];
  mockLives.length = 0;
  jest.clearAllMocks();
  heard = { viseme: 'viseme_aa', weight: 1 };
  mockMesh.morphTargetDictionary = { viseme_aa: 0, viseme_I: 1 };
  mockMesh.morphTargetInfluences = [0, 0];
});

describe('live lip-sync', () => {
  it('eases the mouth towards the heard shape and closes on silence', async () => {
    await act(async () => {
      render(<AvatoonModel url="x.glb" shouldPlay audioStream={stream} />);
    });
    const mouth = mockMesh.morphTargetInfluences!;
    run(1);
    expect(mouth[0]).toBeGreaterThan(0);
    expect(mouth[0]).toBeLessThan(0.7);
    run(60);
    expect(mouth[0]).toBeCloseTo(0.7, 2);

    heard = { viseme: 'viseme_I', weight: 1 };
    run(60);
    expect(mouth[0]).toBe(0);
    expect(mouth[1]).toBeCloseTo(0.7, 2);

    heard = { viseme: 'viseme_sil', weight: 0 };
    run(60);
    expect(mouth).toEqual([0, 0]);
  });

  it('switches clips while playing and releases the old one', async () => {
    let view: any;
    await act(async () => {
      view = render(<AvatoonModel url="x.glb" shouldPlay audioUrl="/1.mp3" />);
    });
    await act(async () => {
      view.rerender(<AvatoonModel url="x.glb" shouldPlay audioUrl="/2.mp3" />);
    });
    expect(mockLives[0].dispose).toHaveBeenCalled();
    expect(mockCreateLive).toHaveBeenLastCalledWith({ uri: '/2.mp3' });
    expect(mockLives[1].play).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(mockLives[1].dispose).toHaveBeenCalled();
  });

  it('waits for play() with a URL', async () => {
    await act(async () => {
      render(<AvatoonModel url="x.glb" shouldPlay={false} audioUrl="/1.mp3" />);
    });
    expect(mockLives[0].play).not.toHaveBeenCalled();
  });

  it('warns when audio cannot start', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockCreateLive.mockImplementationOnce(() => ({
      play: jest.fn(() => Promise.reject(new Error('blocked'))),
      pause: jest.fn(),
      dispose: jest.fn(),
      sample: () => heard,
    }));
    await act(async () => {
      render(<AvatoonModel url="x.glb" shouldPlay audioUrl="/1.mp3" />);
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('could not start audio'),
      expect.any(Error)
    );
    warn.mockRestore();
  });

  it('uses the timeline, not the analyser, when visemeJson accompanies a URL', async () => {
    await act(async () => {
      render(
        <AvatoonModel
          url="x.glb"
          shouldPlay={false}
          audioUrl="/1.mp3"
          visemeJson={{ visemes: [{ time: 0, viseme: 'A' }] }}
        />
      );
    });
    expect(mockCreateLive).not.toHaveBeenCalled();
    expect(mockClock).toHaveBeenCalledWith(
      expect.objectContaining({ uri: '/1.mp3' })
    );
  });

  it('<Avatoon> follows a stream without an explicit play()', async () => {
    let view: any;
    await act(async () => {
      view = render(<Avatoon glbUrl="x.glb" audioStream={stream} />);
    });
    expect(mockLives[0].play).toHaveBeenCalled();
    await act(async () => {
      view.rerender(<Avatoon glbUrl="x.glb" audioStream={null} />);
    });
    expect(mockLives[0].dispose).toHaveBeenCalled();
  });
});
