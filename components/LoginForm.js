'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Card, ErrorText, Field, inputClass } from '@/components/ui';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

export default function LoginForm({ demo }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/auth/login', { json: { email, password } });
      router.push('/patients');
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <form onSubmit={submit} className="space-y-3">
          <Field label={t('en', 'login.email')}>
            <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label={t('en', 'login.password')}>
            <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full" disabled={busy}>
            {t('en', 'login.submit')}
          </Button>
        </form>
      </Card>
      {demo && (
        <Card className="space-y-2 bg-teal-50 text-sm">
          <p className="font-medium">{t('en', 'login.demoTitle')}</p>
          <p>
            {demo.email} / {demo.password}
          </p>
          <Button variant="secondary" onClick={() => { setEmail(demo.email); setPassword(demo.password); }}>
            {t('en', 'login.useDemo')}
          </Button>
          <p>{t('en', 'login.demoPatient', { link: demo.patientLink, digits: demo.patientDigits })}</p>
        </Card>
      )}
    </div>
  );
}
