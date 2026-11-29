'use client';

import { Keyboard, Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import VoiceWaveform from '@/components/VoiceWaveform';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { t } from '@/lib/i18n';

const PREFERRED_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

// Records with the microphone (keeping the screen awake) or lets the user type instead.
export default function Recorder({ lang = 'en', onRecorded, busy = false, label, size = 'lg' }) {
  const [recording, setRecording] = useState(false);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [stream, setStream] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef(null);
  const wakeLock = useRef(null);

  useEffect(() => {
    if (!recording) return undefined;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
      const media = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks = [];
      media.ondataavailable = (event) => event.data.size && chunks.push(event.data);
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        wakeLock.current?.release().catch(() => {});
        setStream(null);
        setSeconds(0);
        setRecording(false);
        onRecorded({ audio: new Blob(chunks, { type: media.mimeType || 'audio/webm' }) });
      };
      media.start();
      recorder.current = media;
      wakeLock.current = await navigator.wakeLock?.request('screen').catch(() => null);
      setStream(stream);
      setRecording(true);
    } catch {
      toast.error(t(lang, 'recorder.micError'));
      setTyping(true);
    }
  }

  function submitText(event) {
    event.preventDefault();
    if (!text.trim()) return;
    onRecorded({ text: text.trim() });
    setText('');
  }

  const big = size === 'lg' ? 'h-14 w-full text-base' : 'w-full sm:w-auto';

  return (
    <div className="space-y-3">
      {recording ? (
        <Button variant="destructive" className={big} onClick={() => recorder.current.stop()}>
          <Square />
          {t(lang, 'consult.stop')}
        </Button>
      ) : (
        <Button className={big} onClick={start} disabled={busy}>
          <Mic />
          {label ?? t(lang, 'consult.record')}
        </Button>
      )}
      {recording && (
        <div className="space-y-2 rounded-lg border bg-card p-3">
          <VoiceWaveform stream={stream} />
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span className="size-2 animate-pulse rounded-full bg-destructive" />
            {t(lang, 'consult.recording')} · {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
          </p>
        </div>
      )}
      {typing ? (
        <form onSubmit={submitText} className="space-y-2">
          <Textarea rows={3} value={text} onChange={(event) => setText(event.target.value)} />
          <Button type="submit" variant="outline" disabled={busy || !text.trim()}>
            {t(lang, 'recorder.send')}
          </Button>
        </form>
      ) : (
        !recording && (
          <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={() => setTyping(true)}>
            <Keyboard />
            {t(lang, 'recorder.typeInstead')}
          </Button>
        )
      )}
    </div>
  );
}
