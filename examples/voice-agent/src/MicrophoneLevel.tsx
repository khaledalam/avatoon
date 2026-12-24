import { useEffect, useRef, useState } from 'react';

/** Shows which microphone is in use and whether it is picking anything up. */
export function MicrophoneLevel({ microphone }: { microphone: MediaStream }) {
  const bar = useRef<HTMLDivElement>(null);
  const [silent, setSilent] = useState(false);

  useEffect(() => {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(microphone).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let lastHeard = performance.now();
    let frame = 0;

    const draw = () => {
      analyser.getFloatTimeDomainData(samples);
      const peak = samples.reduce((max, x) => Math.max(max, Math.abs(x)), 0);
      const db = 20 * Math.log10(peak || 1e-6);
      const level = Math.min(1, Math.max(0, (db + 60) / 60));
      if (bar.current) bar.current.style.transform = `scaleX(${level})`;

      if (peak > 0.004) lastHeard = performance.now();
      setSilent(performance.now() - lastHeard > 4000);
      frame = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(frame);
      void context.close();
    };
  }, [microphone]);

  const name = microphone.getAudioTracks()[0]?.label || 'your microphone';
  return (
    <div className="level">
      <div className="level__track">
        <div className="level__bar" ref={bar} />
      </div>
      <small>
        {silent
          ? `No sound from ${name}. Check that it isn't muted, or choose another microphone in your browser or system settings.`
          : `Listening to ${name}`}
      </small>
    </div>
  );
}
