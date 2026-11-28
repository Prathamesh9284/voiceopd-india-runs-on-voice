import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ConsultWorkspace from '@/components/doctor/ConsultWorkspace';
import { Button } from '@/components/ui/button';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { getConfig } from '@/lib/config/app.config';
import { getConsultation, getPatient } from '@/lib/db/queries';

export default async function ConsultPage({ params }) {
  const { id } = await params;
  const doctorId = await requireDoctorPage();
  const consultation = await getConsultation(doctorId, id);
  if (!consultation) notFound();
  const patient = await getPatient(doctorId, consultation.patientId);
  const { features, clinic } = getConfig();
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href={`/patients/${patient.id}`}>
          <ChevronLeft />
          {patient.name}
        </Link>
      </Button>
      <ConsultWorkspace initial={consultation} patient={{ name: patient.name, phone: patient.phone }} features={features} clinic={clinic} />
    </>
  );
}
