import PatientHistory from '@/components/patient/PatientHistory';
import { getConfig } from '@/lib/config/app.config';

export default function PatientHistoryPage() {
  return <PatientHistory digitCount={getConfig().safety.phoneCheckDigits} />;
}
