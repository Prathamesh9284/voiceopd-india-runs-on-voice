'use client';

import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

// The phone-digit check for a visit link. Passing it signs this browser in for that phone number.
export default function VerifyDigits({ token, digitCount, title, lang = 'en', onVerified }) {
  const [digits, setDigits] = useState('');
  const [busy, setBusy] = useState(false);

  async function verify(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api(`/api/p/${token}/verify`, { json: { digits } });
      await onVerified();
    } catch (err) {
      toast.error(err.message);
      setDigits('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription>{t(lang, 'patient.verifyHint', { count: digitCount })}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={verify} className="flex flex-col items-center gap-6">
          <InputOTP autoFocus maxLength={digitCount} value={digits} onChange={setDigits} inputMode="numeric" pattern="^[0-9]*$">
            <InputOTPGroup>
              {Array.from({ length: digitCount }, (_, index) => (
                <InputOTPSlot key={index} index={index} className="size-12 text-lg" />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <Button type="submit" size="lg" className="w-full" disabled={digits.length !== digitCount || busy}>
            {busy && <Loader2 className="animate-spin" />}
            {t(lang, 'patient.verify')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
