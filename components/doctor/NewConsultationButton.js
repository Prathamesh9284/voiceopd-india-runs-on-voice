'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, ErrorText } from '@/components/ui';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

export default function NewConsultationButton({ patientId }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    try {
      const consultation = await api('/api/consultations', { json: { patientId } });
      router.push(`/consult/${consultation.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <div className="space-y-1">
      <Button className="w-full py-4 text-lg" onClick={start} disabled={busy}>
        {t('en', 'patient.newConsultation')}
      </Button>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
