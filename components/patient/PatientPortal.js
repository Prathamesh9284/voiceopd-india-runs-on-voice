'use client';

import { BookHeart, CircleAlert, History, Info, Loader2, MessageCircleQuestion, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import ExplanationSections from '@/components/patient/ExplanationSections';
import PatientMetrics from '@/components/patient/PatientMetrics';
import PatientShell from '@/components/patient/PatientShell';
import Recorder from '@/components/Recorder';
import SpeakButton from '@/components/SpeakButton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { api, inputForm } from '@/lib/client/api';
import { t } from '@/lib/i18n';

async function fetchView(base) {
  const res = await fetch(base);
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

// A reply to the patient, with the same voice as the explanation (or the phone's voice if none).
function ReplyAlert({ reply, lang }) {
  const warning = reply.outcome === 'warning';
  return (
    <Alert variant={warning ? 'destructive' : 'default'}>
      {warning ? <ShieldAlert /> : <Info />}
      <AlertDescription className="space-y-3">
        <p className={warning ? 'text-destructive' : ''}>{reply.answerText}</p>
        <SpeakButton url={reply.answerAudioUrl} text={reply.answerText} lang={lang} label={t(lang, 'patient.listen')} autoPlay />
      </AlertDescription>
    </Alert>
  );
}

export default function PatientPortal({ token, digitCount }) {
  const [view, setView] = useState(null);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [digits, setDigits] = useState('');
  const [busy, setBusy] = useState('');
  const [lastReply, setLastReply] = useState(null);
  const [lastDiaryReply, setLastDiaryReply] = useState(null);
  const base = `/api/p/${token}`;
  const lang = view?.language ?? 'en';

  // Fetches outside React; state is only set in the callback (see effect below).
  function showResult({ status, data }) {
    if (status === 401) return setNeedsVerify(true);
    if (status >= 400) return setLoadError(data.error?.message ?? 'Something went wrong.');
    setNeedsVerify(false);
    setView(data);
  }
  const load = async () => showResult(await fetchView(base));

  useEffect(() => {
    fetchView(base).then(showResult);
  }, [base]);

  async function verify(event) {
    event.preventDefault();
    setBusy('verify');
    try {
      await api(`${base}/verify`, { json: { digits } });
      await load();
    } catch (err) {
      toast.error(err.message);
      setDigits('');
    } finally {
      setBusy('');
    }
  }

  async function send(kind, input) {
    setBusy(kind);
    try {
      const reply = await api(`${base}/${kind}`, { form: inputForm(input) });
      // Each reply stays in its own card, voiced by the same service as the explanation.
      const at = Date.now(); // keys the reply so each new one mounts, and plays, afresh
      if (kind === 'ask') setLastReply({ ...reply, at });
      else setLastDiaryReply({ at, answerText: reply.message, answerAudioUrl: reply.audioUrl, outcome: reply.warning ? 'warning' : 'saved' });
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy('');
    }
  }

  if (needsVerify) {
    return (
      <PatientShell>
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">{t(lang, 'patient.verifyTitle')}</CardTitle>
            <CardDescription>{t(lang, 'patient.verifyHint', { count: digitCount })}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={verify} className="flex flex-col items-center gap-6">
              <InputOTP autoFocus maxLength={digitCount} value={digits} onChange={setDigits} inputMode="numeric" pattern="^[0-9]*$">
                <InputOTPGroup>
                  {Array.from({ length: digitCount }, (_, index) => (
                    <InputOTPSlot key={index} index={index} className="size-12 text-lg" />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              <Button type="submit" size="lg" className="w-full" disabled={digits.length !== digitCount || busy === 'verify'}>
                {busy === 'verify' && <Loader2 className="animate-spin" />}
                {t(lang, 'patient.verify')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </PatientShell>
    );
  }

  if (loadError) {
    return (
      <PatientShell>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      </PatientShell>
    );
  }

  if (!view) {
    return (
      <PatientShell>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-32 w-full" />
      </PatientShell>
    );
  }

  const myVisits = (
    <Button asChild variant="outline" size="sm">
      <Link href="/p">
        <History />
        {t(lang, 'patient.myVisits')}
      </Link>
    </Button>
  );

  return (
    <PatientShell action={myVisits}>
      {view.englishOnly && (
        <Alert>
          <Info />
          <AlertDescription>{t('en', 'patient.englishOnly')}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">{t(lang, 'patient.verifyTitle')}</CardTitle>
          <CardDescription>{view.patientName}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <SpeakButton
            url={view.explanation.audioUrl}
            text={view.explanation.text}
            lang={lang}
            label={t(lang, 'patient.listen')}
            variant="default"
            showWave
          />
          <div className="font-deva">
            <ExplanationSections explanation={view.explanation} lang={lang} />
          </div>
        </CardContent>
      </Card>

      {view.metrics && <PatientMetrics metrics={view.metrics} lang={lang} />}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircleQuestion className="size-5 text-primary" />
            {t(lang, 'patient.ask')}
          </CardTitle>
          <CardDescription>{t(lang, 'patient.askHint')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Recorder lang={lang} label={t(lang, 'patient.ask')} busy={Boolean(busy)} onRecorded={(input) => send('ask', input)} />
          {busy === 'ask' && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="size-2 animate-pulse rounded-full bg-primary" />
              {t(lang, 'patient.thinking')}
            </p>
          )}
          {lastReply && busy !== 'ask' && <ReplyAlert key={lastReply.at} reply={lastReply} lang={lang} />}
          {view.questions.length > 0 && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="text-sm font-medium">{t(lang, 'patient.yourQuestions')}</h3>
                {view.questions.map((q) => (
                  <div key={q.id} className="space-y-1 text-sm">
                    <p className="font-medium">“{q.text}”</p>
                    <p className="text-muted-foreground">{q.answerText}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {view.features.diary && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookHeart className="size-5 text-primary" />
              {t(lang, 'patient.diary')}
            </CardTitle>
            <CardDescription>{t(lang, 'patient.diaryHint')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Recorder lang={lang} label={t(lang, 'patient.diary')} busy={Boolean(busy)} onRecorded={(input) => send('diary', input)} />
            {lastDiaryReply && busy !== 'diary' && <ReplyAlert key={lastDiaryReply.at} reply={lastDiaryReply} lang={lang} />}
            {view.diary.length > 0 && (
              <ul className="space-y-2 text-sm">
                {view.diary.map((entry) => (
                  <li key={entry.id} className="flex gap-3">
                    <span className="w-14 shrink-0 text-muted-foreground">{formatDate(entry.createdAt)}</span>
                    <span>{entry.transcript}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      <Alert>
        <ShieldAlert />
        <AlertDescription>{t(lang, 'patient.notice')}</AlertDescription>
      </Alert>
    </PatientShell>
  );
}
