import { Mic } from 'lucide-react';
import Link from 'next/link';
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
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <Link href="/" className="flex items-center justify-center gap-2 font-semibold md:justify-start">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Mic className="size-4" />
          </span>
          <span className="font-display text-lg">VoiceOPD</span>
        </Link>
        <FallbackBanner />
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm">
            <LoginForm demo={demoHint} />
          </div>
        </div>
      </div>

      {/* Teal base shows through if the hero image is absent, so the panel is never an empty box. */}
      <div className="relative hidden bg-primary lg:block">
        {/* Branded SVG placeholder. To use your AI image: drop login-hero.jpg into /public and
            change the src below to "/login-hero.jpg". Plain <img> (not next/image) so a missing
            file degrades to the teal panel instead of erroring. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/login-hero.svg"
          alt="VoiceOPD — voice-first care in every Indian language"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.3]"
        />
        {/* Darkening wash at the bottom so the brand line stays legible over any image. */}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-10">
          <p className="font-display text-2xl leading-snug text-white drop-shadow-sm">
            From the doctor&rsquo;s voice to the patient&rsquo;s understanding.
          </p>
          <p className="mt-2 text-sm text-white/80 drop-shadow-sm">Voice-first care, in every Indian language.</p>
        </div>
      </div>
    </div>
  );
}
