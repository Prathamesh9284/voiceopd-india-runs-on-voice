import { redirect } from 'next/navigation';
import SiteHeader from '@/components/doctor/SiteHeader';
import FallbackBanner from '@/components/FallbackBanner';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { getDoctorById } from '@/lib/db/queries';

export default async function DoctorLayout({ children }) {
  const doctor = await getDoctorById(await requireDoctorPage());
  // A valid session for a doctor that no longer exists (for example after a database reset).
  if (!doctor) redirect('/login');
  return (
    <>
      <SiteHeader doctor={doctor} />
      <FallbackBanner />
      <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6">{children}</main>
    </>
  );
}
