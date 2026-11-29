import { CalendarCheck, FilePenLine, TriangleAlert, Users } from 'lucide-react';
import Link from 'next/link';
import MetricsSection from '@/components/doctor/metrics/MetricsSection';
import UpcomingFollowUps from '@/components/doctor/UpcomingFollowUps';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { doctorMetrics, upcomingFollowUps } from '@/lib/db/metrics';
import { dashboardSummary, getDoctorById } from '@/lib/db/queries';
import { t } from '@/lib/i18n';

const DEFAULT_DAYS = 14;
const today = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

export default async function DashboardPage() {
  const doctorId = await requireDoctorPage();
  const [doctor, summary, metrics, followUps] = await Promise.all([
    getDoctorById(doctorId),
    dashboardSummary(doctorId),
    doctorMetrics(doctorId, DEFAULT_DAYS),
    upcomingFollowUps(doctorId),
  ]);
  const { pendingReviews, openAlerts, recentPatients } = summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{today()}</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">{t('en', 'dashboard.greeting', { name: doctor.name })}</h1>
        </div>
        <Button asChild size="lg">
          <Link href="/patients">
            <Users />
            {t('en', 'dashboard.startConsultation')}
          </Link>
        </Button>
      </div>

      <MetricsSection initial={metrics} initialDays={DEFAULT_DAYS} />

      <h2 className="pt-2 text-sm font-medium text-muted-foreground">{t('en', 'dashboard.todaysWork')}</h2>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FilePenLine className="size-5 text-primary" />
              {t('en', 'dashboard.pendingReviews')}
            </CardTitle>
            <CardDescription>{t('en', 'dashboard.pendingReviewsHint')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingReviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('en', 'dashboard.noPending')}</p>
            ) : (
              pendingReviews.map((c) => (
                <Button key={c.id} asChild variant="secondary" className="w-full justify-between">
                  <Link href={`/consult/${c.id}`}>
                    {t('en', 'dashboard.reviewNote')}
                    <Badge>{c.status}</Badge>
                  </Link>
                </Button>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TriangleAlert className="size-5 text-[color:var(--warning)]" />
              {t('en', 'dashboard.openAlerts')}
            </CardTitle>
            <CardDescription>{t('en', 'dashboard.openAlertsHint')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {openAlerts.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('en', 'dashboard.noAlerts')}</p>
            ) : (
              openAlerts.map(({ alert, patientName, patientId }) => (
                <Link key={alert.id} href={`/patients/${patientId}`} className="block rounded-md border p-3 text-sm hover:bg-muted/50">
                  <span className="font-medium">{patientName}</span>
                  <span className="block text-muted-foreground">{alert.reason}</span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <UpcomingFollowUps rows={followUps} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarCheck className="size-5 text-primary" />
            {t('en', 'dashboard.recentPatients')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {recentPatients.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('en', 'dashboard.noPatients')}</p>
          ) : (
            recentPatients.map((p) => (
              <Link key={p.id} href={`/patients/${p.id}`} className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-muted/50">
                <span className="font-medium">{p.name}</span>
                <span className="text-muted-foreground">{p.phone}</span>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
