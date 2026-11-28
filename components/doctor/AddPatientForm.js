'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Card, ErrorText, Field, inputClass } from '@/components/ui';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

const EMPTY = { name: '', phone: '', language: '', abhaNumber: '', consent: false };

export default function AddPatientForm({ languages, samples }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY, language: languages[0].code });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) =>
    setForm({ ...form, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value });

  function fillSample() {
    const sample = samples[Math.floor(Math.random() * samples.length)];
    const language = languages.some((l) => l.code === sample.language) ? sample.language : languages[0].code;
    setForm({ ...form, ...sample, language, consent: true });
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const patient = await api('/api/patients', { json: form });
      router.push(`/patients/${patient.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (!open) return <Button onClick={() => setOpen(true)}>+ {t('en', 'patients.add')}</Button>;
  return (
    <Card>
      <form onSubmit={submit} className="space-y-3">
        <Button type="button" variant="secondary" onClick={fillSample}>
          {t('en', 'patients.fillSample')}
        </Button>
        <Field label={t('en', 'patients.name')}>
          <input className={inputClass} value={form.name} onChange={set('name')} required />
        </Field>
        <Field label={t('en', 'patients.phone')}>
          <input className={inputClass} type="tel" value={form.phone} onChange={set('phone')} required />
        </Field>
        <Field label={t('en', 'patients.language')}>
          <select className={inputClass} value={form.language} onChange={set('language')}>
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('en', 'patients.abha')}>
          <input className={inputClass} value={form.abhaNumber} onChange={set('abhaNumber')} />
        </Field>
        <label className="flex gap-2 text-sm">
          <input type="checkbox" checked={form.consent} onChange={set('consent')} required />
          {t('en', 'patients.consent')}
        </label>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy}>
          {t('en', 'patients.save')}
        </Button>
      </form>
    </Card>
  );
}
