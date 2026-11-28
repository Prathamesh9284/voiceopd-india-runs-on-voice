import FallbackBanner from '@/components/FallbackBanner';
import LoginForm from '@/components/LoginForm';
import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { t } from '@/lib/i18n';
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
      <main className="mx-auto max-w-sm space-y-4 p-6">
        <div>
          <h1 className="text-2xl font-bold text-teal-800">VoiceOPD</h1>
          <p className="text-sm text-slate-600">{t('en', 'app.tagline')}</p>
        </div>
        <h2 className="text-lg font-semibold">{t('en', 'login.title')}</h2>
        <LoginForm demo={demoHint} />
      </main>
    </>
  );
}
