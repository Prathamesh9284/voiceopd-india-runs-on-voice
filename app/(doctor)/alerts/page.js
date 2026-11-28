import Link from 'next/link';
import ActionButton from '@/components/doctor/ActionButton';
import { Card } from '@/components/ui';
import { requireDoctorPage } from '@/lib/auth/doctor';
import { listAlerts } from '@/lib/db/queries';
import { t } from '@/lib/i18n';

export default async function AlertsPage() {
  const rows = await listAlerts(await requireDoctorPage());
  return (
    <>
      <h1 className="text-xl font-semibold">{t('en', 'alerts.title')}</h1>
      {!rows.length && <p className="text-slate-500">{t('en', 'alerts.empty')}</p>}
      <ul className="space-y-2">
        {rows.map(({ alert, patientName, patientId }) => (
          <li key={alert.id}>
            <Card className="flex items-center justify-between gap-2">
              <div className="text-sm">
                <Link href={`/patients/${patientId}`} className="font-medium text-teal-800">
                  {patientName}
                </Link>
                <p>⚠ {alert.reason}</p>
                <p className="text-slate-500">{new Date(alert.createdAt).toLocaleString('en-IN')}</p>
              </div>
              {alert.acknowledgedAt ? (
                <span className="text-sm text-slate-500">{t('en', 'alerts.acknowledged')}</span>
              ) : (
                <ActionButton url={`/api/alerts/${alert.id}/ack`}>{t('en', 'alerts.acknowledge')}</ActionButton>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
