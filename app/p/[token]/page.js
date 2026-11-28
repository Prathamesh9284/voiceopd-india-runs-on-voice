import PatientPortal from '@/components/patient/PatientPortal';
import { getConfig } from '@/lib/config/app.config';

export default async function PatientPage({ params }) {
  const { token } = await params;
  return <PatientPortal token={token} digitCount={getConfig().safety.phoneCheckDigits} />;
}
