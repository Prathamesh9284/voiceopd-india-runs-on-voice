import { CircleAlert } from 'lucide-react';
import Link from 'next/link';
import ActionButton from '@/components/doctor/ActionButton';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { listAlerts } from '@/lib/db/queries';
import { t } from '@/lib/i18n';

const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default async function AlertsPage() {
  const rows = await listAlerts(await requireDoctorPage());
  return (
    <>
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">{t('en', 'alerts.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('en', 'alerts.subtitle')}</p>
      </div>
      {!rows.length && (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t('en', 'alerts.empty')}</CardContent>
        </Card>
      )}
      <div className="space-y-3">
        {rows.map(({ alert, patientName, patientId }) => (
          <Card key={alert.id} className={`py-4 ${alert.acknowledgedAt ? '' : 'border-l-4 border-l-[color:var(--warning)]'}`}>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <CircleAlert className={`mt-0.5 size-5 shrink-0 ${alert.acknowledgedAt ? 'text-muted-foreground' : 'text-[color:var(--warning)]'}`} />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Link href={`/patients/${patientId}`} className="font-medium hover:text-primary">
                      {patientName}
                    </Link>
                    {!alert.acknowledgedAt && (
                      <Badge className="bg-[color:var(--warning)] text-[color:var(--warning-foreground)]">{t('en', 'alerts.needsReview')}</Badge>
                    )}
                  </div>
                  <p className="text-sm">{alert.reason}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(alert.createdAt)}</p>
                </div>
              </div>
              {alert.acknowledgedAt ? (
                <Badge variant="secondary">{t('en', 'alerts.acknowledged')}</Badge>
              ) : (
                <ActionButton url={`/api/alerts/${alert.id}/ack`}>{t('en', 'alerts.acknowledge')}</ActionButton>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
