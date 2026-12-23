import type { CreateLiveLipSync } from './types';

/**
 * React Native has no Web Audio analyser, so live lip-sync isn't available.
 * Audio with a viseme timeline (`visemeJson`) works on both platforms.
 */
export const createLiveLipSync: CreateLiveLipSync = () => {
  console.warn(
    'avatoon: lip-sync from audio alone is web-only for now. On React Native, pass `visemeJson` (it can be combined with `audioUrl`).'
  );
  return null;
};
