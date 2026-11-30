'use client';

import { Loader2, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import VoiceWaveform from '@/components/VoiceWaveform';
import { Button } from '@/components/ui/button';

// Plays stored audio when there is some; otherwise the phone reads the text aloud.
// Shows a waveform-progress visual while audio plays (the signature motif).
// autoPlay speaks as soon as it appears (a fresh reply); the patient's tap to record allows it.
export default function SpeakButton({ url, text, lang, label, variant = 'outline', showWave = false, autoPlay = false }) {
  const [state, setState] = useState('idle'); // idle | loading | playing | error
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  // Runs once on mount; a new reply mounts a new button (see ReplyAlert's key).
  useEffect(() => {
    if (autoPlay) speak();
    return () => {
      audioRef.current?.pause();
      if (!url) window.speechSynthesis?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function speak() {
    if (url) {
      // Stop any clip already playing so repeated taps replay instead of overlapping.
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      const audio = new Audio(url);
      audioRef.current = audio;
      setState('loading');
      audio.ontimeupdate = () => audio.duration && setProgress(audio.currentTime / audio.duration);
      audio.onplaying = () => setState('playing');
      audio.onended = () => {
        audioRef.current = null;
        setState('idle');
        setProgress(0);
      };
      audio.onerror = () => setState('error');
      audio.play().catch(() => setState('error'));
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = `${lang}-IN`;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="space-y-2">
      <Button variant={variant} onClick={speak} disabled={state === 'loading'}>
        {state === 'loading' ? <Loader2 className="animate-spin" /> : <Volume2 />}
        {label}
      </Button>
      {showWave && url && <VoiceWaveform progress={state === 'playing' ? progress : 0} />}
      {state === 'error' && <p className="text-sm text-destructive">{text}</p>}
    </div>
  );
}
