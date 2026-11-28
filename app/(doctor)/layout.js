import Link from 'next/link';
import LogoutButton from '@/components/doctor/LogoutButton';
import FallbackBanner from '@/components/FallbackBanner';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { t } from '@/lib/i18n';

export default async function DoctorLayout({ children }) {
  await requireDoctorPage();
  return (
    <>
      <FallbackBanner />
      <header className="flex items-center justify-between bg-white px-4 py-3 shadow-sm">
        <Link href="/patients" className="font-bold text-teal-800">
          VoiceOPD
        </Link>
        <nav className="flex gap-4 text-sm">
          <Link href="/patients">{t('en', 'nav.patients')}</Link>
          <Link href="/alerts">{t('en', 'nav.alerts')}</Link>
          <Link href="/status">{t('en', 'nav.status')}</Link>
          <LogoutButton />
        </nav>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 p-4">{children}</main>
    </>
  );
}
