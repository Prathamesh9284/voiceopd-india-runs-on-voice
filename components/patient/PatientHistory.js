'use client';

import { ChevronRight, CircleAlert, History, Link2, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import PatientShell from '@/components/patient/PatientShell';
import VerifyDigits from '@/components/patient/VerifyDigits';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { lastVisit } from '@/lib/client/lastVisit';
import { t } from '@/lib/i18n';

const formatVisit = (value) =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

async function fetchHistory() {
  try {
    const res = await fetch('/api/p/history');
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      // Not signed in: ask for the digits against the last visit link this device opened.
      const token = lastVisit();
      return token ? { status: 'verify', token } : { status: 'signedOut' };
    }
    if (!res.ok) return { status: 'error', message: data.error?.message ?? 'Something went wrong.' };
    return { status: 'ready', history: data };
  } catch {
    return { status: 'error', message: 'Something went wrong.' };
  }
}

export default function PatientHistory({ digitCount }) {
  const [state, setState] = useState({ status: 'loading' });
  const load = async () => setState(await fetchHistory());

  useEffect(() => {
    fetchHistory().then(setState);
  }, []);

  if (state.status === 'loading') {
    return (
      <PatientShell>
        <Skeleton className="h-48 w-full" />
      </PatientShell>
    );
  }

  if (state.status === 'verify') {
    return (
      <PatientShell>
        <VerifyDigits token={state.token} digitCount={digitCount} title={t('en', 'patient.myVisits')} onVerified={load} />
      </PatientShell>
    );
  }

  if (state.status === 'signedOut') {
    return (
      <PatientShell>
        <Alert>
          <Link2 />
          <AlertDescription>{t('en', 'patient.openLinkFirst')}</AlertDescription>
        </Alert>
      </PatientShell>
    );
  }

  if (state.status === 'error') {
    return (
      <PatientShell>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      </PatientShell>
    );
  }

  const { patientName, language: lang, doctors } = state.history;
  return (
    <PatientShell>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-xl">
            <History className="size-5 text-primary" />
            {t(lang, 'patient.myVisits')}
          </CardTitle>
          <CardDescription>{patientName ? `${patientName} · ${t(lang, 'patient.myVisitsHint')}` : t(lang, 'patient.myVisitsHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          {doctors.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t(lang, 'patient.noVisits')}</p>
          ) : (
            <Accordion type="multiple" defaultValue={['doctor-0']}>
              {doctors.map((doctor, index) => (
                <AccordionItem key={doctor.doctorName + index} value={`doctor-${index}`}>
                  <AccordionTrigger>
                    <span className="flex items-center gap-2">
                      <Stethoscope className="size-4 text-primary" />
                      {doctor.doctorName}
                      <Badge variant="secondary">{doctor.visits.length}</Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <ul className="divide-y rounded-md border">
                      {doctor.visits.map((visit) => (
                        <li key={visit.token}>
                          <Link href={`/p/${visit.token}`} className="flex items-center gap-3 p-3 hover:bg-muted/50">
                            <span className="min-w-0 flex-1 space-y-0.5">
                              <span className="block font-medium">{visit.diagnosis}</span>
                              <span className="block text-sm text-muted-foreground">{formatVisit(visit.visitedAt)}</span>
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>
    </PatientShell>
  );
}
