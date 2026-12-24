import { Suspense } from 'react';
import { Environment } from '../platform';
import { AvatoonErrorBoundary } from './AvatoonErrorBoundary';
import type { AvatoonEnvironmentProps } from '../types';

// Simple light used until the environment file arrives, or instead of it.
const basicLight = <directionalLight position={[1, 2, 3]} intensity={1.5} />;

const warn = (error: Error) =>
  console.warn('avatoon: could not load the lighting environment:', error);

/**
 * Renders the scene lighting environment — either a custom HDR/EXR file set
 * (`environmentFiles`) or one of drei's built-in presets (`environmentPreset`,
 * default `"sunset"`).
 *
 * Presets are downloaded from a third-party CDN, which can be slow or blocked.
 * Loading and errors are contained here so they never hide the avatar.
 */
export function SceneEnvironment({
  environmentPreset = 'sunset',
  environmentFiles,
  environmentBackground = false,
}: AvatoonEnvironmentProps) {
  const source = environmentFiles
    ? { files: environmentFiles }
    : { preset: environmentPreset };

  return (
    // Keyed so that switching to another environment retries after a failure.
    <AvatoonErrorBoundary
      key={String(environmentFiles ?? environmentPreset)}
      fallback={basicLight}
      onError={warn}
    >
      <Suspense fallback={basicLight}>
        <Environment {...source} background={environmentBackground} />
      </Suspense>
    </AvatoonErrorBoundary>
  );
}
