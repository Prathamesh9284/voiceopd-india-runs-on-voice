'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

export default function LoginForm({ demo }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api('/api/auth/login', { json: { email, password } });
      router.push('/patients');
      router.refresh();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="font-display text-2xl font-semibold">{t('en', 'login.title')}</h1>
          <p className="text-sm text-balance text-muted-foreground">{t('en', 'app.tagline')}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">{t('en', 'login.email')}</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="doctor@clinic.in" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">{t('en', 'login.password')}</Label>
          <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}
          {t('en', 'login.submit')}
        </Button>
      </form>

      {demo && (
        <div className="flex flex-col gap-3">
          <Separator className="my-1" />
          <p className="text-sm font-medium">{t('en', 'login.demoTitle')}</p>
          <p className="text-sm text-muted-foreground">
            {demo.email} / {demo.password}
          </p>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              setEmail(demo.email);
              setPassword(demo.password);
            }}
          >
            {t('en', 'login.useDemo')}
          </Button>
          <p className="text-sm text-muted-foreground">{t('en', 'login.demoPatient', { link: demo.patientLink, digits: demo.patientDigits })}</p>
        </div>
      )}
    </div>
  );
}
