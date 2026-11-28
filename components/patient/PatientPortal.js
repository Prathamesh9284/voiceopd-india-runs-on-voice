'use client';

import { useEffect, useState } from 'react';
import Recorder from '@/components/Recorder';
import SpeakButton from '@/components/SpeakButton';
import { Button, Card, ErrorText, inputClass } from '@/components/ui';
import { api, inputForm } from '@/lib/client/api';
import { t } from '@/lib/i18n';

async function fetchView(base) {
  const res = await fetch(base);
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

export default function PatientPortal({ token, digitCount }) {
  const [view, setView] = useState(null);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [lastReply, setLastReply] = useState(null);
  const base = `/api/p/${token}`;
  const lang = view?.language ?? 'en';

  // Fetches outside React; state is only set in the callback (see effect below).
  function showResult({ status, data }) {
    if (status === 401) return setNeedsVerify(true);
    if (status >= 400) return setError(data.error?.message ?? 'Something went wrong.');
    setNeedsVerify(false);
    setView(data);
  }
  const load = async () => showResult(await fetchView(base));

  useEffect(() => {
    fetchView(base).then(showResult);
  }, [base]);

  async function verify(event) {
    event.preventDefault();
    setError('');
    try {
      await api(`${base}/verify`, { json: { digits } });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function send(kind, input) {
    setBusy(kind);
    setError('');
    try {
      const reply = await api(`${base}/${kind}`, { form: inputForm(input) });
      setLastReply(kind === 'ask' ? reply : { answerText: reply.message, outcome: reply.warning ? 'warning' : 'saved' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  if (needsVerify) {
    return (
      <main className="mx-auto max-w-sm space-y-4 p-6">
        <h1 className="text-xl font-semibold">{t(lang, 'patient.verifyTitle')}</h1>
        <form onSubmit={verify} className="space-y-3">
          <p className="text-sm">{t(lang, 'patient.verifyHint', { count: digitCount })}</p>
          <input className={`${inputClass} text-center text-2xl tracking-widest`} inputMode="numeric" maxLength={digitCount} value={digits} onChange={(e) => setDigits(e.target.value)} />
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full">
            {t(lang, 'patient.verify')}
          </Button>
        </form>
      </main>
    );
  }

  if (!view) {
    return (
      <main className="p-6">
        <ErrorText>{error}</ErrorText>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-xl font-semibold">{t(lang, 'patient.verifyTitle')}</h1>
      {view.englishOnly && <p className="rounded-lg bg-amber-50 p-2 text-sm">{t('en', 'patient.englishOnly')}</p>}

      <Card className="space-y-3">
        <SpeakButton url={view.explanation.audioUrl} text={view.explanation.text} lang={lang} label={t(lang, 'patient.listen')} />
        <p className="leading-relaxed">{view.explanation.text}</p>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">{t(lang, 'patient.ask')}</h2>
        <p className="text-sm text-slate-600">{t(lang, 'patient.askHint')}</p>
        <Recorder lang={lang} label={t(lang, 'patient.ask')} busy={Boolean(busy)} onRecorded={(input) => send('ask', input)} />
        {lastReply && (
          <div className={`space-y-2 rounded-lg p-3 ${lastReply.outcome === 'warning' ? 'bg-red-50' : 'bg-slate-50'}`}>
            <p>{lastReply.answerText}</p>
            <SpeakButton url={lastReply.answerAudioUrl} text={lastReply.answerText} lang={lang} label={t(lang, 'patient.listen')} />
          </div>
        )}
        {view.questions.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium">{t(lang, 'patient.yourQuestions')}</h3>
            {view.questions.map((q) => (
              <div key={q.id} className="rounded-lg bg-slate-50 p-2 text-sm">
                <p className="font-medium">“{q.text}”</p>
                <p>{q.answerText}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {view.features.diary && (
        <Card className="space-y-3">
          <h2 className="font-semibold">{t(lang, 'patient.diary')}</h2>
          <p className="text-sm text-slate-600">{t(lang, 'patient.diaryHint')}</p>
          <Recorder lang={lang} label={t(lang, 'patient.diary')} busy={Boolean(busy)} onRecorded={(input) => send('diary', input)} />
          <ul className="space-y-1 text-sm">
            {view.diary.map((entry) => (
              <li key={entry.id}>
                <span className="text-slate-500">{new Date(entry.createdAt).toLocaleDateString('en-IN')}:</span> {entry.transcript}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ErrorText>{error}</ErrorText>
      <p className="rounded-lg bg-slate-100 p-3 text-sm">{t(lang, 'patient.notice')}</p>
    </main>
  );
}
