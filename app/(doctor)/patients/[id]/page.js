import Link from 'next/link';
import { notFound } from 'next/navigation';
import NewConsultationButton from '@/components/doctor/NewConsultationButton';
import NextVisitPanel from '@/components/doctor/NextVisitPanel';
import { Badge, Card, STATUS_TONE } from '@/components/ui';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { getConfig } from '@/lib/config/app.config';
import { getPatient, listConsultations, nextVisitSummary } from '@/lib/db/queries';
import { t } from '@/lib/i18n';

export default async function PatientPage({ params }) {
  const { id } = await params;
  const doctorId = await requireDoctorPage();
  const patient = await getPatient(doctorId, id);
  if (!patient) notFound();
  const [consultations, summary] = await Promise.all([listConsultations(doctorId, id), nextVisitSummary(doctorId, id)]);
  return (
    <>
      <div>
        <h1 className="text-xl font-semibold">{patient.name}</h1>
        <p className="text-sm text-slate-600">
          {patient.phone} · {getConfig().languageNames[patient.language] ?? patient.language}
          {patient.abhaNumber && ` · ABHA ${patient.abhaNumber}`}
        </p>
      </div>
      <NewConsultationButton patientId={patient.id} />
      <NextVisitPanel summary={summary} />
      <h2 className="text-lg font-semibold">{t('en', 'patient.consultations')}</h2>
      {consultations.length ? (
        <ul className="space-y-2">
          {consultations.map((c) => (
            <li key={c.id}>
              <Link href={`/consult/${c.id}`}>
                <Card className="flex items-center justify-between hover:ring-teal-400">
                  <span>{new Date(c.createdAt).toLocaleString('en-IN')}</span>
                  <Badge tone={STATUS_TONE[c.status]}>{t('en', `status.${c.status}`)}</Badge>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">{t('en', 'patient.noConsultations')}</p>
      )}
    </>
  );
}
