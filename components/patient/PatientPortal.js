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

// Native scripts so a patient recognises their own language at a glance.
const NATIVE_NAMES = { en: 'English', hi: 'हिन्दी', mr: 'मराठी', ta: 'தமிழ்', bn: 'বাংলা', te: 'తెలుగు', gu: 'ગુજરાતી', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', pa: 'ਪੰਜਾਬੀ' };

export default function PatientPortal({ token, digitCount }) {
  const [view, setView] = useState(null);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [digits, setDigits] = useState('');
  const [busy, setBusy] = useState('');
  const [lastReply, setLastReply] = useState(null);
  // A language preview the patient chose for the explanation only; it never changes the
  // canonical page language (view.language), which the clinic set and answers come back in.
  const [preview, setPreview] = useState(null);
  const base = `/api/p/${token}`;
  const lang = view?.language ?? 'en';
  const explanation = preview ?? view?.explanation;
  const explanationLang = preview?.language ?? lang;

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
      setLastReply(kind === 'ask' ? reply : { answerText: reply.message, outcome: reply.warning ? 'warning' : 'saved' });
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy('');
    }
  }

  // Re-explains the approved note in the chosen language via the explain pipeline + TTS chain.
  // Updates only the preview (the explanation card), not the canonical page language.
  async function switchLanguage(code) {
    if (code === explanationLang || busy) return;
    setBusy('lang');
    try {
      const next = await api(`${base}/explain`, { json: { language: code } });
      setPreview(next.language === lang ? null : next);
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
          {view.languages.length > 1 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">{t(lang, 'patient.chooseLanguage')}</p>
              <div className="flex flex-wrap gap-2">
                {view.languages.map(({ code }) => (
                  <Button
                    key={code}
                    type="button"
                    variant={code === explanationLang ? 'default' : 'outline'}
                    size="sm"
                    className="font-deva"
                    disabled={Boolean(busy)}
                    onClick={() => switchLanguage(code)}
                  >
                    {busy === 'lang' && code !== explanationLang && <Loader2 className="animate-spin" />}
                    {NATIVE_NAMES[code] ?? code}
                  </Button>
                ))}
              </div>
            </div>
          )}
          {busy === 'lang' ? (
            <Skeleton className="h-28 w-full" />
          ) : (
            <>
              <SpeakButton
                url={explanation.audioUrl}
                text={explanation.text}
                lang={explanationLang}
                label={t(lang, 'patient.listen')}
                variant="default"
                showWave
              />
              <div className="font-deva">
                <ExplanationSections explanation={explanation} lang={explanationLang} />
              </div>
            </>
          )}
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
          {lastReply && busy !== 'ask' && (
            <Alert variant={lastReply.outcome === 'warning' ? 'destructive' : 'default'}>
              {lastReply.outcome === 'warning' ? <ShieldAlert /> : <Info />}
              <AlertDescription className="space-y-3">
                <p className={lastReply.outcome === 'warning' ? 'text-destructive' : ''}>{lastReply.answerText}</p>
                <SpeakButton url={lastReply.answerAudioUrl} text={lastReply.answerText} lang={lang} label={t(lang, 'patient.listen')} />
              </AlertDescription>
            </Alert>
          )}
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
