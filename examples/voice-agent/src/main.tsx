import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Avatoon } from 'avatoon';
import { mirrorMicrophone, talkToAi, type Voice } from './voice';
import { MicrophoneLevel } from './MicrophoneLevel';
import './style.css';

// Swap in your own .glb, for example from the `public` folder.
const AVATAR_URL = 'https://khaledalam.net/avatoon/avatar.glb';

type Mode = 'ai' | 'mirror';

function App() {
  const [voice, setVoice] = useState<Voice | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);
  const [error, setError] = useState('');
  const [avatar, setAvatar] = useState<'loading' | 'ready' | 'failed'>(
    'loading'
  );
  const current = useRef<Voice | null>(null);

  const stop = () => {
    current.current?.stop();
    current.current = null;
    setVoice(null);
    setMode(null);
  };
  useEffect(() => () => current.current?.stop(), []);

  // The browser can wait forever for a microphone without reporting an error.
  const connecting = mode !== null && !voice;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!connecting) return;
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [connecting]);

  const start = async (next: Mode) => {
    setError('');
    setMode(next);
    try {
      const started = await (next === 'ai'
        ? talkToAi(stop)
        : mirrorMicrophone());
      current.current = started;
      setVoice(started);
    } catch (e) {
      setMode(null);
      const denied = e instanceof DOMException && e.name === 'NotAllowedError';
      setError(
        denied
          ? 'Microphone access was blocked. Allow it in your browser and try again.'
          : e instanceof Error
            ? e.message
            : 'Something went wrong.'
      );
    }
  };

  const status = !mode
    ? 'Pick a mode to start.'
    : !voice
      ? 'Connecting…'
      : mode === 'ai'
        ? 'Connected. Say something!'
        : 'Speak, and the avatar speaks with you.';

  return (
    <main>
      <h1>Talk to an AI avatar</h1>
      <div className="stage">
        {avatar !== 'ready' && (
          <p className="stage__note">
            {avatar === 'loading'
              ? 'Loading avatar…'
              : 'The avatar could not be loaded.'}
          </p>
        )}
        <Avatoon
          glbUrl={AVATAR_URL}
          audioStream={voice?.stream}
          fov={16}
          cameraPosition={[0, 1.32, 2.3]}
          cameraTarget={[0, 1.24, 0]}
          onRenderComplete={() => setAvatar('ready')}
          onError={() => setAvatar('failed')}
        />
      </div>
      <p role="status">{status}</p>
      {voice && <MicrophoneLevel microphone={voice.microphone} />}
      {error && <p role="alert">{error}</p>}
      {slow && (
        <p role="alert">
          Still waiting. If your browser is asking to use the microphone, choose
          Allow. If not, quit the browser completely and open it again.
        </p>
      )}
      <div className="actions">
        {mode ? (
          <button onClick={stop} disabled={!voice}>
            Stop
          </button>
        ) : (
          <>
            <button className="primary" onClick={() => start('ai')}>
              Talk to the AI
            </button>
            <button onClick={() => start('mirror')}>Mirror my voice</button>
          </>
        )}
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
