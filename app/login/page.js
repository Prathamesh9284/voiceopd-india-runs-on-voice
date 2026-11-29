import { Mic } from 'lucide-react';
import FallbackBanner from '@/components/FallbackBanner';
import LoginForm from '@/components/LoginForm';
import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { DEMO_PATIENT_DIGITS } from '@/seed/demo-data';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const { demo } = getConfig();
  const demoHint = getEnv().demoLogin
    ? { email: demo.doctorEmail, password: demo.password, patientLink: `/p/${demo.patientLinkToken}`, patientDigits: DEMO_PATIENT_DIGITS }
    : null;
  return (
    <>
      <FallbackBanner />
      <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-10">
        <div className="flex items-center justify-center gap-2 text-lg font-semibold">
          <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Mic className="size-5" />
          </span>
          <span className="font-display text-xl">VoiceOPD</span>
        </div>
        <LoginForm demo={demoHint} />
      </main>
    </>
  );
}
