import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import NewConsultationButton from '@/components/doctor/NewConsultationButton';
import NextVisitPanel from '@/components/doctor/NextVisitPanel';
import StatusBadge from '@/components/doctor/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { patientMetrics } from '@/lib/db/metrics';
import { getPatient, listConsultations, nextVisitSummary } from '@/lib/db/queries';
import { FOLLOWUP_BADGE } from '@/lib/domain/followupBadge';
import { t } from '@/lib/i18n';
import { languageName } from '@/lib/providers/capabilities';

const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default async function PatientPage({ params }) {
  const { id } = await params;
  const doctorId = await requireDoctorPage();
  const patient = await getPatient(doctorId, id);
  if (!patient) notFound();
  const [consultations, summary, language, metrics] = await Promise.all([
    listConsultations(doctorId, id),
    nextVisitSummary(doctorId, id),
    languageName(patient.language),
    patientMetrics(id),
  ]);
  const followUp = metrics.nextFollowUp;

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href="/patients">
          <ChevronLeft />
          {t('en', 'nav.patients')}
        </Link>
      </Button>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{patient.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{patient.phone}</span>
            <Badge variant="secondary">{language}</Badge>
            {patient.abhaNumber && <Badge variant="outline">ABHA {patient.abhaNumber}</Badge>}
            {followUp && (
              <Badge className={FOLLOWUP_BADGE[followUp.status].className}>
                {t('en', FOLLOWUP_BADGE[followUp.status].label)} · {formatDate(followUp.date)}
              </Badge>
            )}
          </div>
        </div>
        <NewConsultationButton patientId={patient.id} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <NextVisitPanel summary={summary} />
        </div>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('en', 'patient.consultations')}</CardTitle>
          </CardHeader>
          <CardContent>
            {consultations.length ? (
              <ul className="divide-y">
                {consultations.map((c) => (
                  <li key={c.id}>
                    <Link href={`/consult/${c.id}`} className="flex items-center justify-between gap-2 py-3 hover:text-primary">
                      <span className="text-sm">{formatDateTime(c.createdAt)}</span>
                      <span className="flex items-center gap-2">
                        <StatusBadge status={c.status} />
                        <ChevronRight className="size-4 text-muted-foreground" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t('en', 'patient.noConsultations')}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
