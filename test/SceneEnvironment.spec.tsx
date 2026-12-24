import React from 'react';
import { render } from '@testing-library/react';
import { SceneEnvironment } from '../src/components/SceneEnvironment';

let lastProps: Record<string, unknown> | null = null;
let mockBehaviour: 'ok' | 'fail' | 'hang' = 'ok';

jest.mock('@react-three/drei', () => ({
  Environment: (props: Record<string, unknown>) => {
    lastProps = props;
    if (mockBehaviour === 'fail') throw new Error('blocked');
    if (mockBehaviour === 'hang') throw new Promise(() => {});
    return null;
  },
}));

describe('SceneEnvironment', () => {
  beforeEach(() => {
    lastProps = null;
    mockBehaviour = 'ok';
  });

  it('defaults to the sunset preset', () => {
    render(<SceneEnvironment />);
    expect(lastProps).toMatchObject({ preset: 'sunset', background: false });
  });

  it('uses a custom preset and background', () => {
    render(<SceneEnvironment environmentPreset="city" environmentBackground />);
    expect(lastProps).toMatchObject({ preset: 'city', background: true });
  });

  it('prefers custom files over a preset', () => {
    render(
      <SceneEnvironment
        environmentFiles="/venice.hdr"
        environmentPreset="city"
      />
    );
    expect(lastProps).toMatchObject({ files: '/venice.hdr' });
    expect(lastProps).not.toHaveProperty('preset');
  });

  it.each(['fail', 'hang'] as const)(
    'keeps the avatar visible with a basic light when lighting files %s',
    behaviour => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const error = jest.spyOn(console, 'error').mockImplementation(() => {});
      mockBehaviour = behaviour;
      const { container } = render(
        <>
          <span data-testid="avatar" />
          <SceneEnvironment />
        </>
      );
      expect(container.querySelector('[data-testid="avatar"]')).not.toBeNull();
      expect(container.querySelector('directionalLight')).not.toBeNull();
      warn.mockRestore();
      error.mockRestore();
    }
  );
});
