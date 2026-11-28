'use client';

import { Loader2, Mic } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

export default function NewConsultationButton({ patientId }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    try {
      const consultation = await api('/api/consultations', { json: { patientId } });
      router.push(`/consult/${consultation.id}`);
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }
  return (
    <Button size="lg" className="w-full sm:w-auto" onClick={start} disabled={busy}>
      {busy ? <Loader2 className="animate-spin" /> : <Mic />}
      {t('en', 'patient.newConsultation')}
    </Button>
  );
}
