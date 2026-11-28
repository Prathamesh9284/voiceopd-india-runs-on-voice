'use client';

import { useRef, useState } from 'react';
import { Button, ErrorText, inputClass } from '@/components/ui';
import { t } from '@/lib/i18n';

const PREFERRED_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

// Records with the microphone (keeping the screen awake) or lets the user type instead.
export default function Recorder({ lang = 'en', onRecorded, busy = false, label }) {
  const [recording, setRecording] = useState(false);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const recorder = useRef(null);
  const wakeLock = useRef(null);

  async function start() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
      const media = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks = [];
      media.ondataavailable = (event) => event.data.size && chunks.push(event.data);
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        wakeLock.current?.release().catch(() => {});
        setRecording(false);
        onRecorded({ audio: new Blob(chunks, { type: media.mimeType || 'audio/webm' }) });
      };
      media.start();
      recorder.current = media;
      wakeLock.current = await navigator.wakeLock?.request('screen').catch(() => null);
      setRecording(true);
    } catch {
      setError(t(lang, 'recorder.micError'));
      setTyping(true);
    }
  }

  function submitText(event) {
    event.preventDefault();
    if (!text.trim()) return;
    onRecorded({ text: text.trim() });
    setText('');
  }

  return (
    <div className="space-y-3">
      {recording ? (
        <Button variant="danger" className="w-full py-6 text-lg" onClick={() => recorder.current.stop()}>
          ■ {t(lang, 'consult.stop')}
        </Button>
      ) : (
        <Button className="w-full py-6 text-lg" onClick={start} disabled={busy}>
          ● {label ?? t(lang, 'consult.record')}
        </Button>
      )}
      {recording && <p className="text-center text-sm text-slate-600">{t(lang, 'consult.recording')}</p>}
      <ErrorText>{error}</ErrorText>
      {typing ? (
        <form onSubmit={submitText} className="space-y-2">
          <textarea className={inputClass} rows={3} value={text} onChange={(event) => setText(event.target.value)} />
          <Button type="submit" variant="secondary" disabled={busy}>
            {t(lang, 'recorder.send')}
          </Button>
        </form>
      ) : (
        !recording && (
          <button type="button" className="text-sm text-teal-800 underline" onClick={() => setTyping(true)}>
            {t(lang, 'recorder.typeInstead')}
          </button>
        )
      )}
    </div>
  );
}
