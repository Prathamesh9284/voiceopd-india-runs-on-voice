import AddPatientForm from '@/components/doctor/AddPatientForm';
import PatientList from '@/components/doctor/PatientList';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { getConfig } from '@/lib/config/app.config';
import { listPatients } from '@/lib/db/queries';
import { t } from '@/lib/i18n';
import { speechLanguages } from '@/lib/providers/capabilities';
import { SAMPLE_PATIENTS } from '@/seed/demo-data';

export default async function PatientsPage() {
  const doctorId = await requireDoctorPage();
  const { languageNames } = getConfig();
  const patients = await listPatients(doctorId);
  const languages = speechLanguages().map((code) => ({ code, name: languageNames[code] ?? code }));
  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t('en', 'patients.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('en', 'patients.subtitle')}</p>
        </div>
      </div>
      <AddPatientForm languages={languages} samples={SAMPLE_PATIENTS} />
      <PatientList patients={patients} languageNames={languageNames} />
    </>
  );
}
