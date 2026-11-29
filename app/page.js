import { redirect } from 'next/navigation';
import HomeFeatures from '@/components/home/HomeFeatures';
import HomeHero from '@/components/home/HomeHero';
import HomeLanguages from '@/components/home/HomeLanguages';
import HomeNav from '@/components/home/HomeNav';
import HomeSafety from '@/components/home/HomeSafety';
import HomeSteps from '@/components/home/HomeSteps';
import { optionalDoctorId } from '@/lib/auth/doctor';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  // Signed-in doctors go straight to their dashboard; everyone else sees the public page.
  if (await optionalDoctorId()) redirect('/dashboard');
  return (
    <div className="min-h-dvh bg-background">
      <HomeNav />
      <main>
        <HomeHero />
        <HomeSteps />
        <HomeFeatures />
        <HomeSafety />
        <HomeLanguages />
      </main>
    </div>
  );
}
