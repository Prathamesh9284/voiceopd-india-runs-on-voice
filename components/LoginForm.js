'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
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
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl">{t('en', 'login.title')}</CardTitle>
        <CardDescription>{t('en', 'app.tagline')}</CardDescription>
      </CardHeader>
      <form onSubmit={submit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t('en', 'login.email')}</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{t('en', 'login.password')}</Label>
            <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
        </CardContent>
        <CardFooter className="mt-6">
          <Button type="submit" className="w-full" disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}
            {t('en', 'login.submit')}
          </Button>
        </CardFooter>
      </form>
      {demo && (
        <>
          <Separator />
          <CardContent className="space-y-3 text-sm">
            <p className="font-medium">{t('en', 'login.demoTitle')}</p>
            <p className="text-muted-foreground">
              {demo.email} / {demo.password}
            </p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setEmail(demo.email);
                setPassword(demo.password);
              }}
            >
              {t('en', 'login.useDemo')}
            </Button>
            <p className="text-muted-foreground">{t('en', 'login.demoPatient', { link: demo.patientLink, digits: demo.patientDigits })}</p>
          </CardContent>
        </>
      )}
    </Card>
  );
}
