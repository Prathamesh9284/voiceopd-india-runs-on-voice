'use client';

import { useEffect, useState } from 'react';
import { barsFromLevels, PLACEHOLDER_BARS } from '@/lib/domain/waveform';

const BAR_COUNT = 28;
const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// The signature voice motif. `stream` drives live bars while recording; `progress` fills
// bars left-to-right during playback. Pure height maths live in lib/domain/waveform.js.
export default function VoiceWaveform({ stream = null, progress = null, className = '' }) {
  const [bars, setBars] = useState(() => PLACEHOLDER_BARS(BAR_COUNT));

  useEffect(() => {
    if (!stream || reduceMotion()) return undefined;
    const audio = new AudioContext();
    // Chrome's autoplay policy can hand back a suspended context; resume so the analyser runs.
    audio.resume().catch(() => {});
    const analyser = audio.createAnalyser();
    analyser.fftSize = 64;
    audio.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf;
    const tick = () => {
      analyser.getByteFrequencyData(data);
      setBars(barsFromLevels(Array.from(data, (v) => v / 255), BAR_COUNT));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      audio.close().catch(() => {});
    };
  }, [stream]);

  const filledUpTo = progress == null ? bars.length : Math.round(progress * bars.length);
  return (
    <svg className={`h-12 w-full ${className}`} viewBox={`0 0 ${bars.length * 4} 48`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map((h, i) => (
        <rect
          key={i}
          x={i * 4 + 1}
          y={24 - (h * 44) / 2}
          width="2"
          height={h * 44}
          rx="1"
          className={i < filledUpTo ? 'fill-primary' : 'fill-primary/25'}
        />
      ))}
    </svg>
  );
}
